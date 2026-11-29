import { createLocalSnapshot } from '@/lib/backup/backup-service'
import { ALL_ENTITY_TYPES } from '@/lib/backup/backup-service'
import {
  CURRENT_CRYPTO_VERSION,
  createKdfParameters,
  createVerificationRecord,
  createWebCryptoCipher,
  deriveWorkspaceKey,
  verifyWorkspaceKey,
} from '@/lib/crypto/web-crypto'
import { EncryptedRepository } from '@/lib/storage/encrypted-repository'
import { localDb as defaultLocalDb, type MyWorkHubLocalDB } from '@/lib/storage/local-db'
import type { EntityType, WorkspaceMetadata } from '@/lib/storage/types'
import { WorkspaceStore } from '@/lib/storage/workspace-store'

export class InvalidCurrentPassphraseError extends Error {
  constructor() {
    super('Current passphrase is incorrect')
    this.name = 'InvalidCurrentPassphraseError'
  }
}

export async function rotateWorkspacePassphrase(input: {
  workspace: WorkspaceMetadata
  currentPassphrase: string
  newPassphrase: string
  localDb?: MyWorkHubLocalDB
}): Promise<{ updatedWorkspace: WorkspaceMetadata; newKey: CryptoKey }> {
  const localDb = input.localDb ?? defaultLocalDb
  const { workspace, currentPassphrase, newPassphrase } = input

  // 1. Verify old passphrase
  const oldKey = await deriveWorkspaceKey(currentPassphrase, workspace.kdf)
  const validOld = await verifyWorkspaceKey(
    oldKey,
    workspace.id,
    workspace.cryptoVersion,
    workspace.verificationRecord,
  )
  if (!validOld) {
    throw new InvalidCurrentPassphraseError()
  }

  const oldRepo = new EncryptedRepository(
    localDb,
    createWebCryptoCipher(oldKey, workspace.cryptoVersion),
  )

  // 2. Preserve a recovery snapshot before rotation
  await createLocalSnapshot({
    workspace,
    key: oldKey,
    repository: oldRepo,
    localDb,
    auto: false,
  })

  // 3. Decrypt all records with old key
  const decryptedByType = new Map<
    EntityType,
    Array<{ id: string } & Record<string, unknown>>
  >()
  let expectedTotal = 0
  for (const type of ALL_ENTITY_TYPES) {
    const items = await oldRepo.listByType<{ id: string } & Record<string, unknown>>(
      workspace.id,
      type,
    )
    if (items.length > 0) {
      decryptedByType.set(type, items)
      expectedTotal += items.length
    }
  }

  // 4. Derive new key with fresh salt & verification record
  const newKdf = createKdfParameters(workspace.kdf.iterations)
  const newKey = await deriveWorkspaceKey(newPassphrase, newKdf)
  const newVerification = await createVerificationRecord(
    newKey,
    workspace.id,
    CURRENT_CRYPTO_VERSION,
  )
  const newRepo = new EncryptedRepository(
    localDb,
    createWebCryptoCipher(newKey, CURRENT_CRYPTO_VERSION),
  )

  // 5. Re-encrypt all records under new key
  const existingRows = await localDb.encrypted_records
    .where('workspaceId')
    .equals(workspace.id)
    .toArray()

  try {
    await localDb.encrypted_records.where('workspaceId').equals(workspace.id).delete()
    for (const [type, items] of decryptedByType.entries()) {
      await newRepo.bulkPut(workspace.id, type, items, 1)
    }

    // 6. Validate re-encrypted record count & read-back
    let verifiedTotal = 0
    for (const [type, items] of decryptedByType.entries()) {
      const readBack = await newRepo.listByType(workspace.id, type)
      if (readBack.length !== items.length) {
        throw new Error(`Re-encryption verification failed for ${type}`)
      }
      verifiedTotal += readBack.length
    }
    if (verifiedTotal !== expectedTotal) {
      throw new Error('Re-encryption total count mismatch')
    }
  } catch (err) {
    // Rollback to old ciphertext rows if anything failed before metadata commit
    await localDb.encrypted_records.where('workspaceId').equals(workspace.id).delete()
    if (existingRows.length > 0) {
      await localDb.encrypted_records.bulkPut(existingRows)
    }
    throw err
  }

  // 7. Commit updated metadata only after successful validation
  const updatedWorkspace: WorkspaceMetadata = {
    ...workspace,
    kdf: newKdf,
    cryptoVersion: CURRENT_CRYPTO_VERSION,
    verificationRecord: newVerification,
    updatedAt: new Date().toISOString(),
  }
  await new WorkspaceStore(localDb).putWorkspace(updatedWorkspace)

  return { updatedWorkspace, newKey }
}
