import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { createGoogleProvider, getFirebaseAuth, isFirebaseConfigured } from '@/lib/firebase'
import { rotateWorkspacePassphrase } from '@/lib/crypto/passphrase-rotation'
import {
  CURRENT_CRYPTO_VERSION,
  createKdfParameters,
  createVerificationRecord,
  createWebCryptoCipher,
  deriveWorkspaceKey,
  generateWorkspaceId,
  verifyWorkspaceKey,
} from '@/lib/crypto/web-crypto'
import {
  discoverLegacyInventory,
  getLegacyMigrationStatus,
  migrateLegacyInventoryToWorkspace,
} from '@/lib/migration/legacy-migration'
import { EncryptedRepository } from '@/lib/storage/encrypted-repository'
import { localDb } from '@/lib/storage/local-db'
import { preferencesStore } from '@/lib/storage/preferences-store'
import type { CipherAdapter, WorkspaceMetadata } from '@/lib/storage/types'
import { workspaceStore } from '@/lib/storage/workspace-store'

const LAST_WORKSPACE_PREF = 'last_workspace_id'
export const DEFAULT_AUTO_LOCK_MINUTES = 15
export const DEFAULT_BACKUP_RETENTION = 7

export class DuplicateWorkspaceEmailError extends Error {
  constructor(email: string) {
    super(`A local workspace for ${email} already exists. Sign in instead.`)
    this.name = 'DuplicateWorkspaceEmailError'
  }
}

export class WorkspaceNotFoundError extends Error {
  constructor(email: string) {
    super(`No local workspace found for ${email}.`)
    this.name = 'WorkspaceNotFoundError'
  }
}

export class FirebaseNotConfiguredError extends Error {
  constructor() {
    super(
      'Firebase is not configured yet. Add your VITE_FIREBASE_* keys to .env.local to enable Google Sign-In.',
    )
    this.name = 'FirebaseNotConfiguredError'
  }
}

function generateLocalUnlockSecret(): string {
  const bytes = new Uint8Array(32)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

type CreateWorkspaceInput = {
  name: string
  email: string
  passphrase: string
  migrateLegacy?: boolean
}

type AuthContextValue = {
  loading: boolean
  firebaseConfigured: boolean
  googleUser: User | null
  workspaces: WorkspaceMetadata[]
  selectedWorkspaceId: string | null
  activeWorkspace: WorkspaceMetadata | null
  activeKey: CryptoKey | null
  cipher: CipherAdapter | null
  isUnlocked: boolean
  isGuest: boolean
  selectWorkspace: (workspaceId: string) => void
  findWorkspaceByEmail: (email: string) => WorkspaceMetadata | undefined
  createWorkspace: (input: CreateWorkspaceInput) => Promise<WorkspaceMetadata>
  unlockWorkspace: (workspaceId: string, passphrase: string) => Promise<boolean>
  unlockWorkspaceByEmail: (email: string, passphrase: string) => Promise<boolean>
  enterGuestMode: () => Promise<void>
  exitGuestMode: () => void
  signInWithGoogle: (migrateLegacy?: boolean) => Promise<void>
  signOutGoogle: () => Promise<void>
  lockWorkspace: () => void
  switchWorkspace: (workspaceId?: string) => void
  updateWorkspaceMetadata: (patch: Partial<WorkspaceMetadata>) => Promise<void>
  rotatePassphrase: (currentPassphrase: string, newPassphrase: string) => Promise<void>
  deleteActiveWorkspace: () => Promise<void>
  refreshWorkspaces: () => Promise<WorkspaceMetadata[]>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [googleUser, setGoogleUser] = useState<User | null>(null)
  const [workspaces, setWorkspaces] = useState<WorkspaceMetadata[]>([])
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(null)
  const [activeWorkspace, setActiveWorkspace] = useState<WorkspaceMetadata | null>(null)
  const [activeKey, setActiveKey] = useState<CryptoKey | null>(null)

  const lastActivityRef = useRef<number>(Date.now())
  const manuallyLockedRef = useRef(false)

  const refreshWorkspaces = useCallback(async () => {
    const list = await workspaceStore.listWorkspaces()
    setWorkspaces(list)
    return list
  }, [])

  const enterGuestMode = useCallback(async () => {
    // Clean up any leftover ephemeral guest records from prior temporary visits
    try {
      await localDb.encrypted_records.where('workspaceId').startsWith('ws_guest_').delete()
      await localDb.backup_snapshots.where('workspaceId').startsWith('ws_guest_').delete()
    } catch {
      // Ignore cleanup errors on restricted storage contexts
    }

    const subtle = globalThis.crypto?.subtle
    if (!subtle) {
      throw new Error('Web Crypto API is unavailable in this browser context.')
    }

    const guestKey = await subtle.generateKey(
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt'],
    )
    const guestId = `ws_guest_${generateWorkspaceId().slice(3, 15)}`
    const kdf = createKdfParameters()
    const verificationRecord = await createVerificationRecord(
      guestKey,
      guestId,
      CURRENT_CRYPTO_VERSION,
    )
    const now = new Date().toISOString()

    const guestMeta: WorkspaceMetadata = {
      id: guestId,
      name: 'Guest User',
      email: 'Temporary visit · Guest mode',
      authProvider: 'guest',
      kdf,
      cryptoVersion: CURRENT_CRYPTO_VERSION,
      verificationRecord,
      autoLockMinutes: 0,
      backupRetention: 3,
      createdAt: now,
      updatedAt: now,
      lastUnlockedAt: now,
    }

    manuallyLockedRef.current = false
    lastActivityRef.current = Date.now()
    setActiveWorkspace(guestMeta)
    setActiveKey(guestKey)
  }, [])

  const unlockOrCreateGoogleWorkspace = useCallback(
    async (user: User, migrateLegacy = false): Promise<WorkspaceMetadata> => {
      const list = await workspaceStore.listWorkspaces()
      const normalizedEmail = (user.email ?? `${user.uid}@google.local`).trim().toLowerCase()
      const existing =
        list.find((w) => w.firebaseUid === user.uid) ??
        list.find((w) => w.email.toLowerCase() === normalizedEmail)

      if (existing) {
        if (existing.authProvider !== 'google' || !existing.localUnlockSecret) {
          throw new Error(
            `A local passphrase-protected workspace already exists for ${normalizedEmail}. Sign in with your passphrase instead.`,
          )
        }

        const key = await deriveWorkspaceKey(existing.localUnlockSecret, existing.kdf)
        const ok = await verifyWorkspaceKey(
          key,
          existing.id,
          existing.cryptoVersion,
          existing.verificationRecord,
        )
        if (!ok) {
          throw new Error('Could not verify your Google-linked local workspace.')
        }

        const now = new Date().toISOString()
        const updatedMeta: WorkspaceMetadata = {
          ...existing,
          name: user.displayName?.trim() || existing.name,
          photoURL: user.photoURL ?? existing.photoURL ?? null,
          firebaseUid: user.uid,
          authProvider: 'google',
          lastUnlockedAt: now,
          updatedAt: now,
        }
        await workspaceStore.putWorkspace(updatedMeta)
        await preferencesStore.set(LAST_WORKSPACE_PREF, existing.id)
        await refreshWorkspaces()

        manuallyLockedRef.current = false
        lastActivityRef.current = Date.now()
        setSelectedWorkspaceId(existing.id)
        setActiveWorkspace(updatedMeta)
        setActiveKey(key)
        return updatedMeta
      }

      const id = generateWorkspaceId()
      const kdf = createKdfParameters()
      const localUnlockSecret = generateLocalUnlockSecret()
      const key = await deriveWorkspaceKey(localUnlockSecret, kdf)
      const verificationRecord = await createVerificationRecord(key, id, CURRENT_CRYPTO_VERSION)
      const now = new Date().toISOString()

      const metadata: WorkspaceMetadata = {
        id,
        name: user.displayName?.trim() || normalizedEmail.split('@')[0] || 'My Workspace',
        email: normalizedEmail,
        authProvider: 'google',
        firebaseUid: user.uid,
        photoURL: user.photoURL ?? null,
        localUnlockSecret,
        kdf,
        cryptoVersion: CURRENT_CRYPTO_VERSION,
        verificationRecord,
        autoLockMinutes: DEFAULT_AUTO_LOCK_MINUTES,
        backupRetention: DEFAULT_BACKUP_RETENTION,
        createdAt: now,
        updatedAt: now,
        lastUnlockedAt: now,
      }

      await workspaceStore.putWorkspace(metadata)

      if (migrateLegacy) {
        const status = await getLegacyMigrationStatus(localDb)
        if (status?.status !== 'completed') {
          const inventory = await discoverLegacyInventory()
          if (inventory.totalRecords > 0) {
            const repo = new EncryptedRepository(
              localDb,
              createWebCryptoCipher(key, CURRENT_CRYPTO_VERSION),
            )
            await migrateLegacyInventoryToWorkspace({
              workspaceId: id,
              inventory,
              repository: repo,
              localDb,
            })
          }
        }
      }

      await preferencesStore.set(LAST_WORKSPACE_PREF, id)
      await refreshWorkspaces()

      manuallyLockedRef.current = false
      lastActivityRef.current = Date.now()
      setSelectedWorkspaceId(id)
      setActiveWorkspace(metadata)
      setActiveKey(key)
      return metadata
    },
    [refreshWorkspaces],
  )

  useEffect(() => {
    let cancelled = false
    let unsubscribeAuth: (() => void) | undefined

    void (async () => {
      try {
        const [list, lastId] = await Promise.all([
          workspaceStore.listWorkspaces(),
          preferencesStore.get(LAST_WORKSPACE_PREF),
        ])
        if (cancelled) return
        setWorkspaces(list)
        if (lastId && list.some((w) => w.id === lastId)) {
          setSelectedWorkspaceId(lastId)
        } else if (list.length > 0) {
          setSelectedWorkspaceId(list[0].id)
        }

        const auth = getFirebaseAuth()
        if (auth) {
          let initialAuthHandled = false
          try {
            const redirectResult = await getRedirectResult(auth)
            if (!cancelled && redirectResult?.user) {
              setGoogleUser(redirectResult.user)
              await unlockOrCreateGoogleWorkspace(redirectResult.user)
              initialAuthHandled = true
            }
          } catch {
            // Redirect result errors are non-fatal on startup
          }

          unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
            if (cancelled) return
            setGoogleUser(user)
            if (!initialAuthHandled) {
              initialAuthHandled = true
              if (user && !manuallyLockedRef.current) {
                try {
                  await unlockOrCreateGoogleWorkspace(user)
                } catch {
                  // Stay on AuthScreen if Google workspace auto-unlock fails
                }
              }
            } else if (!user) {
              // Signed out from Google: return to AuthScreen
              setActiveKey(null)
              setActiveWorkspace(null)
            }
            if (!cancelled) setLoading(false)
          })
          return
        }
      } finally {
        if (!cancelled && !isFirebaseConfigured) {
          setLoading(false)
        }
      }
    })()

    return () => {
      cancelled = true
      unsubscribeAuth?.()
    }
  }, [unlockOrCreateGoogleWorkspace])

  const exitGuestMode = useCallback(() => {
    manuallyLockedRef.current = true
    setActiveKey(null)
    setActiveWorkspace(null)
  }, [])

  const lockWorkspace = useCallback(() => {
    manuallyLockedRef.current = true
    setActiveKey(null)
    setActiveWorkspace(null)
  }, [])

  const selectWorkspace = useCallback((workspaceId: string) => {
    setSelectedWorkspaceId(workspaceId)
  }, [])

  const switchWorkspace = useCallback(
    (workspaceId?: string) => {
      setActiveKey(null)
      setActiveWorkspace(null)
      if (workspaceId) {
        setSelectedWorkspaceId(workspaceId)
      }
    },
    [],
  )

  const createWorkspace = useCallback(
    async ({ name, email, passphrase, migrateLegacy = false }: CreateWorkspaceInput) => {
      const normalizedEmail = email.trim().toLowerCase()
      const existing = await workspaceStore.getWorkspaceByEmail(normalizedEmail)
      if (existing) {
        throw new DuplicateWorkspaceEmailError(normalizedEmail)
      }

      const id = generateWorkspaceId()
      const kdf = createKdfParameters()
      const key = await deriveWorkspaceKey(passphrase, kdf)
      const verificationRecord = await createVerificationRecord(key, id, CURRENT_CRYPTO_VERSION)
      const now = new Date().toISOString()

      const metadata: WorkspaceMetadata = {
        id,
        name: name.trim(),
        email: normalizedEmail,
        kdf,
        cryptoVersion: CURRENT_CRYPTO_VERSION,
        verificationRecord,
        autoLockMinutes: DEFAULT_AUTO_LOCK_MINUTES,
        backupRetention: DEFAULT_BACKUP_RETENTION,
        createdAt: now,
        updatedAt: now,
        lastUnlockedAt: now,
      }

      await workspaceStore.putWorkspace(metadata)

      if (migrateLegacy) {
        const status = await getLegacyMigrationStatus(localDb)
        if (status?.status !== 'completed') {
          const inventory = await discoverLegacyInventory()
          if (inventory.totalRecords > 0) {
            const repo = new EncryptedRepository(
              localDb,
              createWebCryptoCipher(key, CURRENT_CRYPTO_VERSION),
            )
            await migrateLegacyInventoryToWorkspace({
              workspaceId: id,
              inventory,
              repository: repo,
              localDb,
            })
          }
        }
      }

      await preferencesStore.set(LAST_WORKSPACE_PREF, id)
      await refreshWorkspaces()

      lastActivityRef.current = Date.now()
      setSelectedWorkspaceId(id)
      setActiveWorkspace(metadata)
      setActiveKey(key)
      return metadata
    },
    [refreshWorkspaces],
  )

  const unlockWorkspace = useCallback(
    async (workspaceId: string, passphrase: string): Promise<boolean> => {
      const meta = await workspaceStore.getWorkspace(workspaceId)
      if (!meta) return false

      const derivedKey = await deriveWorkspaceKey(passphrase, meta.kdf)
      const ok = await verifyWorkspaceKey(
        derivedKey,
        meta.id,
        meta.cryptoVersion,
        meta.verificationRecord,
      )
      if (!ok) {
        return false
      }

      const now = new Date().toISOString()
      const updatedMeta: WorkspaceMetadata = {
        ...meta,
        lastUnlockedAt: now,
        updatedAt: now,
      }
      await workspaceStore.putWorkspace(updatedMeta)
      await preferencesStore.set(LAST_WORKSPACE_PREF, workspaceId)
      await refreshWorkspaces()

      manuallyLockedRef.current = false
      lastActivityRef.current = Date.now()
      setSelectedWorkspaceId(workspaceId)
      setActiveWorkspace(updatedMeta)
      setActiveKey(derivedKey)
      return true
    },
    [refreshWorkspaces],
  )

  const signInWithGoogle = useCallback(
    async (migrateLegacy = false) => {
      const auth = getFirebaseAuth()
      if (!auth) {
        throw new FirebaseNotConfiguredError()
      }

      const provider = createGoogleProvider()
      try {
        const result = await signInWithPopup(auth, provider)
        setGoogleUser(result.user)
        await unlockOrCreateGoogleWorkspace(result.user, migrateLegacy)
      } catch (err) {
        const code = (err as { code?: string })?.code
        if (
          code === 'auth/popup-blocked' ||
          code === 'auth/operation-not-supported-in-this-browser'
        ) {
          await signInWithRedirect(auth, provider)
          return
        }
        throw err
      }
    },
    [unlockOrCreateGoogleWorkspace],
  )

  const signOutGoogle = useCallback(async () => {
    const auth = getFirebaseAuth()
    if (auth) {
      await signOut(auth)
    }
    manuallyLockedRef.current = true
    setGoogleUser(null)
    setActiveKey(null)
    setActiveWorkspace(null)
  }, [])

  const findWorkspaceByEmail = useCallback(
    (email: string): WorkspaceMetadata | undefined => {
      const normalized = email.trim().toLowerCase()
      return workspaces.find((w) => w.email.toLowerCase() === normalized)
    },
    [workspaces],
  )

  const unlockWorkspaceByEmail = useCallback(
    async (email: string, passphrase: string): Promise<boolean> => {
      const normalized = email.trim().toLowerCase()
      const match = await workspaceStore.getWorkspaceByEmail(normalized)
      if (!match) {
        throw new WorkspaceNotFoundError(normalized)
      }
      return unlockWorkspace(match.id, passphrase)
    },
    [unlockWorkspace],
  )

  const updateWorkspaceMetadata = useCallback(
    async (patch: Partial<WorkspaceMetadata>) => {
      if (!activeWorkspace) return
      const next: WorkspaceMetadata = {
        ...activeWorkspace,
        ...patch,
        updatedAt: new Date().toISOString(),
      }
      if (activeWorkspace.authProvider !== 'guest') {
        await workspaceStore.putWorkspace(next)
        await refreshWorkspaces()
      }
      setActiveWorkspace(next)
    },
    [activeWorkspace, refreshWorkspaces],
  )

  const rotatePassphrase = useCallback(
    async (currentPassphrase: string, newPassphrase: string) => {
      if (!activeWorkspace) throw new Error('No active workspace')
      const { updatedWorkspace, newKey } = await rotateWorkspacePassphrase({
        workspace: activeWorkspace,
        currentPassphrase,
        newPassphrase,
        localDb,
      })
      setActiveWorkspace(updatedWorkspace)
      setActiveKey(newKey)
      await refreshWorkspaces()
    },
    [activeWorkspace, refreshWorkspaces],
  )

  const deleteActiveWorkspace = useCallback(async () => {
    if (!activeWorkspace) return
    const targetId = activeWorkspace.id
    if (activeWorkspace.authProvider !== 'guest') {
      await workspaceStore.deleteWorkspace(targetId)
      const remaining = await refreshWorkspaces()
      setSelectedWorkspaceId(remaining[0]?.id ?? null)
      if (remaining[0]?.id) {
        await preferencesStore.set(LAST_WORKSPACE_PREF, remaining[0].id)
      } else {
        await preferencesStore.remove(LAST_WORKSPACE_PREF)
      }
    }
    await enterGuestMode()
  }, [activeWorkspace, refreshWorkspaces, enterGuestMode])

  // Inactivity & tab visibility auto-lock
  useEffect(() => {
    if (!activeKey || !activeWorkspace) return
    const timeoutMinutes = activeWorkspace.autoLockMinutes ?? DEFAULT_AUTO_LOCK_MINUTES
    if (timeoutMinutes <= 0) return
    const timeoutMs = timeoutMinutes * 60 * 1000

    const recordActivity = () => {
      lastActivityRef.current = Date.now()
    }

    const checkIdle = () => {
      if (Date.now() - lastActivityRef.current >= timeoutMs) {
        lockWorkspace()
      }
    }

    const events = ['mousedown', 'keydown', 'touchstart', 'scroll'] as const
    events.forEach((evt) => window.addEventListener(evt, recordActivity, { passive: true }))
    document.addEventListener('visibilitychange', checkIdle)
    const interval = window.setInterval(checkIdle, 15_000)

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, recordActivity))
      document.removeEventListener('visibilitychange', checkIdle)
      window.clearInterval(interval)
    }
  }, [activeKey, activeWorkspace, lockWorkspace])

  const cipher = useMemo(
    () => (activeKey && activeWorkspace ? createWebCryptoCipher(activeKey, activeWorkspace.cryptoVersion) : null),
    [activeKey, activeWorkspace],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      loading,
      firebaseConfigured: isFirebaseConfigured,
      googleUser,
      workspaces,
      selectedWorkspaceId,
      activeWorkspace,
      activeKey,
      cipher,
      isUnlocked: Boolean(activeKey && activeWorkspace),
      isGuest: activeWorkspace?.authProvider === 'guest',
      selectWorkspace,
      findWorkspaceByEmail,
      createWorkspace,
      unlockWorkspace,
      unlockWorkspaceByEmail,
      enterGuestMode,
      exitGuestMode,
      signInWithGoogle,
      signOutGoogle,
      lockWorkspace,
      switchWorkspace,
      updateWorkspaceMetadata,
      rotatePassphrase,
      deleteActiveWorkspace,
      refreshWorkspaces,
    }),
    [
      loading,
      googleUser,
      workspaces,
      selectedWorkspaceId,
      activeWorkspace,
      activeKey,
      cipher,
      selectWorkspace,
      findWorkspaceByEmail,
      createWorkspace,
      unlockWorkspace,
      unlockWorkspaceByEmail,
      enterGuestMode,
      exitGuestMode,
      signInWithGoogle,
      signOutGoogle,
      lockWorkspace,
      switchWorkspace,
      updateWorkspaceMetadata,
      rotatePassphrase,
      deleteActiveWorkspace,
      refreshWorkspaces,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
