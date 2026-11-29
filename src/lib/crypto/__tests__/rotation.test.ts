import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { listLocalSnapshots } from '@/lib/backup/backup-service'
import {
  InvalidCurrentPassphraseError,
  rotateWorkspacePassphrase,
} from '@/lib/crypto/passphrase-rotation'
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

describe('Phase 8: Passphrase Rotation', () => {
  let db: MyWorkHubLocalDB

  beforeEach(() => {
    db = new MyWorkHubLocalDB(`myworkhub_rot_test_${Math.random().toString(36).slice(2)}`)
  })

  afterEach(async () => {
    await db.delete()
  })

  it('verifies old passphrase, creates recovery snapshot, and re-encrypts all records under new key', async () => {
    const id = generateWorkspaceId()
    const oldPass = 'Old!Passphrase#1'
    const newPass = 'New!Passphrase#2'
    const oldKdf = createKdfParameters(100_000)
    const oldKey = await deriveWorkspaceKey(oldPass, oldKdf)
    const meta: WorkspaceMetadata = {
      id,
      name: 'Rotation Test',
      email: 'rot@example.com',
      kdf: oldKdf,
      cryptoVersion: CURRENT_CRYPTO_VERSION,
      verificationRecord: await createVerificationRecord(oldKey, id, CURRENT_CRYPTO_VERSION),
      autoLockMinutes: 15,
      backupRetention: 7,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastUnlockedAt: new Date().toISOString(),
    }
    await new WorkspaceStore(db).putWorkspace(meta)
    const oldRepo = new EncryptedRepository(db, createWebCryptoCipher(oldKey))
    await oldRepo.create(id, 'task', { id: 't1', title: 'Rotate me' })

    await expect(
      rotateWorkspacePassphrase({
        workspace: meta,
        currentPassphrase: 'wrong-old-passphrase',
        newPassphrase: newPass,
        localDb: db,
      }),
    ).rejects.toThrow(InvalidCurrentPassphraseError)

    const { updatedWorkspace, newKey } = await rotateWorkspacePassphrase({
      workspace: meta,
      currentPassphrase: oldPass,
      newPassphrase: newPass,
      localDb: db,
    })

    expect(updatedWorkspace.kdf.saltB64).not.toBe(oldKdf.saltB64)
    expect(
      await verifyWorkspaceKey(oldKey, id, CURRENT_CRYPTO_VERSION, updatedWorkspace.verificationRecord),
    ).toBe(false)
    expect(
      await verifyWorkspaceKey(newKey, id, CURRENT_CRYPTO_VERSION, updatedWorkspace.verificationRecord),
    ).toBe(true)

    const newRepo = new EncryptedRepository(db, createWebCryptoCipher(newKey))
    const task = await newRepo.getById<{ id: string; title: string }>(id, 'task', 't1')
    expect(task?.title).toBe('Rotate me')

    // Recovery snapshot was created prior to rotation
    const snaps = await listLocalSnapshots(id, db)
    expect(snaps.length).toBeGreaterThanOrEqual(1)
  })
})
