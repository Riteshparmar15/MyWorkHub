import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  CorruptedBackupError,
  UnsupportedBackupVersionError,
  WrongBackupPassphraseError,
  buildEncryptedBackupEnvelope,
  createLocalSnapshot,
  importEncryptedBackupAsNewWorkspace,
  inspectEncryptedBackup,
  listLocalSnapshots,
  restoreLocalSnapshot,
} from '@/lib/backup/backup-service'
import {
  CURRENT_CRYPTO_VERSION,
  createKdfParameters,
  createVerificationRecord,
  createWebCryptoCipher,
  deriveWorkspaceKey,
  generateWorkspaceId,
} from '@/lib/crypto/web-crypto'
import { EncryptedRepository } from '@/lib/storage/encrypted-repository'
import { MyWorkHubLocalDB } from '@/lib/storage/local-db'
import type { WorkspaceMetadata } from '@/lib/storage/types'
import { WorkspaceStore } from '@/lib/storage/workspace-store'

describe('Phase 6: Encrypted Backup & Snapshots', () => {
  const testIterations = 100_000
  let dbA: MyWorkHubLocalDB
  let dbB: MyWorkHubLocalDB

  beforeEach(() => {
    dbA = new MyWorkHubLocalDB(`myworkhub_bkp_a_${Math.random().toString(36).slice(2)}`)
    dbB = new MyWorkHubLocalDB(`myworkhub_bkp_b_${Math.random().toString(36).slice(2)}`)
  })

  afterEach(async () => {
    await dbA.delete()
    await dbB.delete()
  })

  async function createTestWorkspace(db: MyWorkHubLocalDB, passphrase: string, retention = 3) {
    const id = generateWorkspaceId()
    const kdf = createKdfParameters(testIterations)
    const key = await deriveWorkspaceKey(passphrase, kdf)
    const verificationRecord = await createVerificationRecord(key, id, CURRENT_CRYPTO_VERSION)
    const meta: WorkspaceMetadata = {
      id,
      name: 'Work Profile',
      email: 'work@example.com',
      kdf,
      cryptoVersion: CURRENT_CRYPTO_VERSION,
      verificationRecord,
      autoLockMinutes: 15,
      backupRetention: retention,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastUnlockedAt: new Date().toISOString(),
    }
    await new WorkspaceStore(db).putWorkspace(meta)
    const repo = new EncryptedRepository(db, createWebCryptoCipher(key))
    return { meta, key, repo }
  }

  it('exports encrypted backup and restores into a new workspace on another DB (cross-browser)', async () => {
    const passphrase = 'Backup!Passphrase#2026'
    const { meta, key, repo } = await createTestWorkspace(dbA, passphrase)

    await repo.create(meta.id, 'task', { id: 't1', title: 'Encrypted Backup Task' })
    await repo.create(meta.id, 'note', { id: 'n1', title: 'Private Note', content: 'Secret' })

    const envelope = await buildEncryptedBackupEnvelope({ workspace: meta, key, repository: repo })
    const rawJson = JSON.stringify(envelope)

    // Ensure no plaintext leaked in exported JSON
    expect(rawJson).not.toContain('Encrypted Backup Task')
    expect(rawJson).not.toContain('Private Note')
    expect(rawJson).not.toContain(passphrase)

    const inspection = await inspectEncryptedBackup(rawJson)
    expect(inspection.recordCount).toBe(2)
    expect(inspection.workspaceName).toBe('Work Profile')

    // Wrong passphrase rejected
    await expect(
      importEncryptedBackupAsNewWorkspace({ rawJson, passphrase: 'wrong-password', localDb: dbB }),
    ).rejects.toThrow(WrongBackupPassphraseError)

    // Correct passphrase restores into a brand-new isolated workspace on dbB
    const restored = await importEncryptedBackupAsNewWorkspace({
      rawJson,
      passphrase,
      localDb: dbB,
    })
    expect(restored.restoredCount).toBe(2)
    expect(restored.workspace.id).not.toBe(meta.id)

    const restoredKey = await deriveWorkspaceKey(passphrase, restored.workspace.kdf)
    const repoB = new EncryptedRepository(dbB, createWebCryptoCipher(restoredKey))
    const task = await repoB.getById<{ id: string; title: string }>(
      restored.workspace.id,
      'task',
      't1',
    )
    expect(task?.title).toBe('Encrypted Backup Task')
  })

  it('rejects corrupted checksums and unsupported versions', async () => {
    const { meta, key, repo } = await createTestWorkspace(dbA, 'Passphrase#12345')
    await repo.create(meta.id, 'task', { id: 't1', title: 'Task' })
    const envelope = await buildEncryptedBackupEnvelope({ workspace: meta, key, repository: repo })

    const tampered = { ...envelope, checksum: '0'.repeat(64) }
    await expect(inspectEncryptedBackup(JSON.stringify(tampered))).rejects.toThrow(
      CorruptedBackupError,
    )

    const unsupported = { ...envelope, formatVersion: 99 }
    await expect(inspectEncryptedBackup(JSON.stringify(unsupported))).rejects.toThrow(
      UnsupportedBackupVersionError,
    )
  })

  it('creates automatic snapshots with retention pruning and restores from snapshot', async () => {
    const { meta, key, repo } = await createTestWorkspace(dbA, 'Snap!Passphrase#1', 2)

    await repo.create(meta.id, 'task', { id: 't1', title: 'V1' })
    await createLocalSnapshot({ workspace: meta, key, repository: repo, localDb: dbA, auto: true })

    await repo.update<{ id: string; title: string }>(meta.id, 'task', 't1', () => ({
      id: 't1',
      title: 'V2',
    }))
    await createLocalSnapshot({ workspace: meta, key, repository: repo, localDb: dbA, auto: true })

    await repo.update<{ id: string; title: string }>(meta.id, 'task', 't1', () => ({
      id: 't1',
      title: 'V3',
    }))
    const { snapshot: latest } = await createLocalSnapshot({
      workspace: meta,
      key,
      repository: repo,
      localDb: dbA,
      auto: true,
    })

    const snapshots = await listLocalSnapshots(meta.id, dbA)
    expect(snapshots).toHaveLength(2) // retention = 2

    await repo.delete(meta.id, 'task', 't1')
    expect(await repo.countByType(meta.id, 'task')).toBe(0)

    const count = await restoreLocalSnapshot({
      snapshotId: latest.id,
      workspace: meta,
      key,
      repository: repo,
      localDb: dbA,
    })
    expect(count).toBe(1)
    expect((await repo.getById<{ id: string; title: string }>(meta.id, 'task', 't1'))?.title).toBe(
      'V3',
    )
  })

  it('resolves email collisions when importing backup into the same browser', async () => {
    const passphrase = 'Same-Browser#Restore1'
    const { meta, key, repo } = await createTestWorkspace(dbA, passphrase)
    await repo.create(meta.id, 'task', { id: 't1', title: 'Original Task' })

    const envelope = await buildEncryptedBackupEnvelope({ workspace: meta, key, repository: repo })
    const restored = await importEncryptedBackupAsNewWorkspace({
      rawJson: JSON.stringify(envelope),
      passphrase,
      localDb: dbA,
    })

    expect(restored.workspace.id).not.toBe(meta.id)
    expect(restored.workspace.email).not.toBe(meta.email)
    expect(restored.workspace.email).toContain('+restored-')
    expect(restored.restoredCount).toBe(1)
  })
})
