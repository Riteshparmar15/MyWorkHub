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

type CreateWorkspaceInput = {
  name: string
  email: string
  passphrase: string
  migrateLegacy?: boolean
}

type AuthContextValue = {
  loading: boolean
  workspaces: WorkspaceMetadata[]
  selectedWorkspaceId: string | null
  activeWorkspace: WorkspaceMetadata | null
  activeKey: CryptoKey | null
  cipher: CipherAdapter | null
  isUnlocked: boolean
  selectWorkspace: (workspaceId: string) => void
  findWorkspaceByEmail: (email: string) => WorkspaceMetadata | undefined
  createWorkspace: (input: CreateWorkspaceInput) => Promise<WorkspaceMetadata>
  unlockWorkspace: (workspaceId: string, passphrase: string) => Promise<boolean>
  unlockWorkspaceByEmail: (email: string, passphrase: string) => Promise<boolean>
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
  const [workspaces, setWorkspaces] = useState<WorkspaceMetadata[]>([])
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(null)
  const [activeWorkspace, setActiveWorkspace] = useState<WorkspaceMetadata | null>(null)
  const [activeKey, setActiveKey] = useState<CryptoKey | null>(null)

  const lastActivityRef = useRef<number>(Date.now())

  const refreshWorkspaces = useCallback(async () => {
    const list = await workspaceStore.listWorkspaces()
    setWorkspaces(list)
    return list
  }, [])

  useEffect(() => {
    let cancelled = false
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
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const lockWorkspace = useCallback(() => {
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
      const existingWorkspaces = await workspaceStore.listWorkspaces()
      if (existingWorkspaces.some((w) => w.email.toLowerCase() === normalizedEmail)) {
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

      lastActivityRef.current = Date.now()
      setSelectedWorkspaceId(workspaceId)
      setActiveWorkspace(updatedMeta)
      setActiveKey(derivedKey)
      return true
    },
    [refreshWorkspaces],
  )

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
      const allWorkspaces = await workspaceStore.listWorkspaces()
      const match = allWorkspaces.find((w) => w.email.toLowerCase() === normalized)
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
      await workspaceStore.putWorkspace(next)
      setActiveWorkspace(next)
      await refreshWorkspaces()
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
    await workspaceStore.deleteWorkspace(targetId)
    const remaining = await refreshWorkspaces()
    setActiveKey(null)
    setActiveWorkspace(null)
    setSelectedWorkspaceId(remaining[0]?.id ?? null)
    if (remaining[0]?.id) {
      await preferencesStore.set(LAST_WORKSPACE_PREF, remaining[0].id)
    } else {
      await preferencesStore.remove(LAST_WORKSPACE_PREF)
    }
  }, [activeWorkspace, refreshWorkspaces])

  // Inactivity & tab visibility auto-lock
  useEffect(() => {
    if (!activeKey || !activeWorkspace) return
    const timeoutMinutes = activeWorkspace.autoLockMinutes || DEFAULT_AUTO_LOCK_MINUTES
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
      workspaces,
      selectedWorkspaceId,
      activeWorkspace,
      activeKey,
      cipher,
      isUnlocked: Boolean(activeKey && activeWorkspace),
      selectWorkspace,
      findWorkspaceByEmail,
      createWorkspace,
      unlockWorkspace,
      unlockWorkspaceByEmail,
      lockWorkspace,
      switchWorkspace,
      updateWorkspaceMetadata,
      rotatePassphrase,
      deleteActiveWorkspace,
      refreshWorkspaces,
    }),
    [
      loading,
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
