import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { evaluatePassphrase } from '@/lib/crypto/passphrase-policy'
import {
  CURRENT_CRYPTO_VERSION,
  createKdfParameters,
  createVerificationRecord,
  createWebCryptoCipher,
  deriveWorkspaceKey,
  generateWorkspaceId,
  verifyWorkspaceKey,
} from '@/lib/crypto/web-crypto'
import { EncryptedRepository } from '@/lib/storage/encrypted-repository'
import { MyWorkHubLocalDB } from '@/lib/storage/local-db'
import type { WorkspaceMetadata } from '@/lib/storage/types'
import { WorkspaceStore } from '@/lib/storage/workspace-store'
import {
  DuplicateWorkspaceEmailError,
  WorkspaceNotFoundError,
} from '@/providers/AuthProvider'

describe('Local Authentication & Workspace Sign Up / Sign In Flow', () => {
  let db: MyWorkHubLocalDB
  let store: WorkspaceStore

  beforeEach(() => {
    db = new MyWorkHubLocalDB(`myworkhub_auth_test_${Math.random().toString(36).slice(2)}`)
    store = new WorkspaceStore(db)
  })

  afterEach(async () => {
    await db.delete()
  })

  async function registerWorkspace(name: string, email: string, passphrase: string) {
    const normalizedEmail = email.trim().toLowerCase()
    const existing = await store.listWorkspaces()
    if (existing.some((w) => w.email.toLowerCase() === normalizedEmail)) {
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
      autoLockMinutes: 15,
      backupRetention: 7,
      createdAt: now,
      updatedAt: now,
      lastUnlockedAt: now,
    }
    await store.putWorkspace(metadata)
    return { metadata, key }
  }

  async function signInByEmail(email: string, passphrase: string) {
    const normalizedEmail = email.trim().toLowerCase()
    const all = await store.listWorkspaces()
    const match = all.find((w) => w.email.toLowerCase() === normalizedEmail)
    if (!match) {
      throw new WorkspaceNotFoundError(normalizedEmail)
    }
    const key = await deriveWorkspaceKey(passphrase, match.kdf)
    const ok = await verifyWorkspaceKey(key, match.id, match.cryptoVersion, match.verificationRecord)
    return { ok, workspace: match, key }
  }

  it('enforces passphrase strength policy before Sign Up', () => {
    expect(evaluatePassphrase('short').valid).toBe(false)
    expect(evaluatePassphrase('alllowercase').valid).toBe(false)
    expect(evaluatePassphrase('Atlantic-Ink-Workspace!26').valid).toBe(true)
  })

  it('creates an encrypted workspace and unlocks it via email + passphrase', async () => {
    const passphrase = 'My-Private-Passphrase!2026'
    const { metadata } = await registerWorkspace('Alex Morgan', 'Alex@Example.com', passphrase)

    expect(metadata.email).toBe('alex@example.com')
    expect(metadata.kdf.saltB64.length).toBeGreaterThan(10)

    const result = await signInByEmail('  alex@example.com ', passphrase)
    expect(result.ok).toBe(true)
    expect(result.workspace.id).toBe(metadata.id)
  })

  it('rejects duplicate workspace email during Sign Up', async () => {
    await registerWorkspace('Alex Morgan', 'alex@example.com', 'First-Strong-Pass!26')
    await expect(
      registerWorkspace('Alex Clone', 'ALEX@example.com', 'Second-Strong-Pass!26'),
    ).rejects.toThrow(DuplicateWorkspaceEmailError)
  })

  it('rejects Sign In for unknown email or incorrect passphrase', async () => {
    await registerWorkspace('Alex Morgan', 'alex@example.com', 'Correct-Passphrase!26')

    await expect(signInByEmail('missing@example.com', 'Correct-Passphrase!26')).rejects.toThrow(
      WorkspaceNotFoundError,
    )

    const badPass = await signInByEmail('alex@example.com', 'Wrong-Passphrase!26')
    expect(badPass.ok).toBe(false)
  })

  it('isolates multiple local workspaces on the same browser', async () => {
    const ws1 = await registerWorkspace('Personal', 'personal@example.com', 'Personal-Passphrase!26')
    const ws2 = await registerWorkspace('Client Work', 'work@example.com', 'Work-Passphrase!26')

    expect(ws1.metadata.id).not.toBe(ws2.metadata.id)
    expect(ws1.metadata.kdf.saltB64).not.toBe(ws2.metadata.kdf.saltB64)

    const repo1 = new EncryptedRepository(db, createWebCryptoCipher(ws1.key, CURRENT_CRYPTO_VERSION))
    const repo2 = new EncryptedRepository(db, createWebCryptoCipher(ws2.key, CURRENT_CRYPTO_VERSION))

    await repo1.create(ws1.metadata.id, 'task', {
      id: 'task-1',
      title: 'Private personal task',
    })

    const ws2Tasks = await repo2.listByType(ws2.metadata.id, 'task')
    expect(ws2Tasks).toHaveLength(0)

    const ws1Tasks = await repo1.listByType<{ id: string; title: string }>(
      ws1.metadata.id,
      'task',
    )
    expect(ws1Tasks).toHaveLength(1)
    expect(ws1Tasks[0].title).toBe('Private personal task')
  })
})
