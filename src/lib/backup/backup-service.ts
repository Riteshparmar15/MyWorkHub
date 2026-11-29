import {
  CURRENT_CRYPTO_VERSION,
  createKdfParameters,
  createVerificationRecord,
  createWebCryptoCipher,
  decryptWithKey,
  deriveWorkspaceKey,
  encryptWithKey,
  generateWorkspaceId,
} from '@/lib/crypto/web-crypto'
import { EncryptedRepository } from '@/lib/storage/encrypted-repository'
import { localDb as defaultLocalDb, type MyWorkHubLocalDB } from '@/lib/storage/local-db'
import type {
  BackupSnapshotRow,
  EncryptedPayload,
  EntityType,
  KdfParameters,
  WorkspaceMetadata,
} from '@/lib/storage/types'
import { WorkspaceStore } from '@/lib/storage/workspace-store'

export const ENCRYPTED_BACKUP_FORMAT = 'myworkhub_encrypted_backup'
export const ENCRYPTED_BACKUP_VERSION = 1

export const ALL_ENTITY_TYPES: EntityType[] = [
  'task',
  'project',
  'inbox',
  'note',
  'client',
  'course',
  'skill',
  'study_session',
  'goal',
  'habit',
  'journal_entry',
  'calendar_event',
  'learning_resource',
  'daily_note',
  'time_block',
  'notification_state',
  'private_settings',
]

export type WorkspaceRecordsBundle = Partial<
  Record<EntityType, Array<{ id: string } & Record<string, unknown>>>
>

export type EncryptedBackupEnvelope = {
  format: typeof ENCRYPTED_BACKUP_FORMAT
  formatVersion: number
  exportedAt: string
  workspace: {
    id: string
    name: string
    email: string
    kdf: KdfParameters
    cryptoVersion: number
  }
  recordCount: number
  checksum: string
  encryptedPayload: EncryptedPayload
}

export type BackupInspection = {
  exportedAt: string
  workspaceName: string
  workspaceEmail: string
  recordCount: number
  cryptoVersion: number
  formatVersion: number
}

export class CorruptedBackupError extends Error {
  constructor(message = 'Backup file is corrupted or incomplete') {
    super(message)
    this.name = 'CorruptedBackupError'
  }
}

export class UnsupportedBackupVersionError extends Error {
  constructor(version: number) {
    super(`Unsupported backup format version: ${version}`)
    this.name = 'UnsupportedBackupVersionError'
  }
}

export class WrongBackupPassphraseError extends Error {
  constructor(message = 'Incorrect passphrase for this encrypted backup') {
    super(message)
    this.name = 'WrongBackupPassphraseError'
  }
}

async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text)
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

async function computePayloadChecksum(payload: EncryptedPayload): Promise<string> {
  return sha256Hex(`${payload.ivB64}.${payload.ciphertextB64}`)
}

export async function collectWorkspaceBundle(
  workspaceId: string,
  repository: EncryptedRepository,
): Promise<{ bundle: WorkspaceRecordsBundle; recordCount: number }> {
  const bundle: WorkspaceRecordsBundle = {}
  let recordCount = 0

  for (const type of ALL_ENTITY_TYPES) {
    const items = await repository.listByType<{ id: string } & Record<string, unknown>>(
      workspaceId,
      type,
    )
    if (items.length > 0) {
      bundle[type] = items
      recordCount += items.length
    }
  }

  return { bundle, recordCount }
}

export async function buildEncryptedBackupEnvelope(input: {
  workspace: WorkspaceMetadata
  key: CryptoKey
  repository: EncryptedRepository
}): Promise<EncryptedBackupEnvelope> {
  const { workspace, key, repository } = input
  const { bundle, recordCount } = await collectWorkspaceBundle(workspace.id, repository)

  const encryptedPayload = await encryptWithKey({
    key,
    workspaceId: workspace.id,
    recordId: '__backup__',
    entityType: 'backup',
    schemaVersion: ENCRYPTED_BACKUP_VERSION,
    cryptoVersion: workspace.cryptoVersion,
    plaintext: JSON.stringify(bundle),
  })

  const checksum = await computePayloadChecksum(encryptedPayload)

  return {
    format: ENCRYPTED_BACKUP_FORMAT,
    formatVersion: ENCRYPTED_BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    workspace: {
      id: workspace.id,
      name: workspace.name,
      email: workspace.email,
      kdf: workspace.kdf,
      cryptoVersion: workspace.cryptoVersion,
    },
    recordCount,
    checksum,
    encryptedPayload,
  }
}

export async function parseAndValidateBackupEnvelope(
  rawJson: string,
): Promise<EncryptedBackupEnvelope> {
  let parsed: unknown
  try {
    parsed = JSON.parse(rawJson)
  } catch {
    throw new CorruptedBackupError('Backup file is not valid JSON')
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new CorruptedBackupError()
  }

  const obj = parsed as Partial<EncryptedBackupEnvelope>
  if (obj.format !== ENCRYPTED_BACKUP_FORMAT) {
    throw new CorruptedBackupError('Unrecognized backup file format')
  }
  if (typeof obj.formatVersion !== 'number' || obj.formatVersion !== ENCRYPTED_BACKUP_VERSION) {
    throw new UnsupportedBackupVersionError(Number(obj.formatVersion ?? 0))
  }
  if (
    !obj.workspace?.id ||
    !obj.workspace?.kdf?.saltB64 ||
    typeof obj.workspace?.cryptoVersion !== 'number' ||
    !obj.encryptedPayload?.ivB64 ||
    !obj.encryptedPayload?.ciphertextB64 ||
    typeof obj.checksum !== 'string'
  ) {
    throw new CorruptedBackupError('Missing required backup metadata or ciphertext')
  }

  const expectedChecksum = await computePayloadChecksum(obj.encryptedPayload)
  if (expectedChecksum !== obj.checksum) {
    throw new CorruptedBackupError('Backup checksum verification failed')
  }

  return obj as EncryptedBackupEnvelope
}

export async function inspectEncryptedBackup(rawJson: string): Promise<BackupInspection> {
  const envelope = await parseAndValidateBackupEnvelope(rawJson)
  return {
    exportedAt: envelope.exportedAt,
    workspaceName: envelope.workspace.name,
    workspaceEmail: envelope.workspace.email,
    recordCount: envelope.recordCount,
    cryptoVersion: envelope.workspace.cryptoVersion,
    formatVersion: envelope.formatVersion,
  }
}

export async function createLocalSnapshot(input: {
  workspace: WorkspaceMetadata
  key: CryptoKey
  repository: EncryptedRepository
  localDb?: MyWorkHubLocalDB
  auto?: boolean
}): Promise<{ snapshot: BackupSnapshotRow; skippedDuplicate: boolean }> {
  const localDb = input.localDb ?? defaultLocalDb
  const auto = input.auto ?? true
  const envelope = await buildEncryptedBackupEnvelope(input)

  const latest = await localDb.backup_snapshots
    .where('[workspaceId+createdAt]')
    .between([input.workspace.id, ''], [input.workspace.id, '\uffff'])
    .last()

  // Compute deterministic content digest from bundle? Checksums differ per random IV,
  // so compare recordCount + serialized bundle hash via a lightweight digest stored?
  // Note: When auto=true and recordCount === 0 and latest?.recordCount === 0, skip duplicate empty snapshot.
  if (auto && latest && latest.recordCount === 0 && envelope.recordCount === 0) {
    return { snapshot: latest, skippedDuplicate: true }
  }

  const row: BackupSnapshotRow = {
    id: `snap_${generateWorkspaceId().slice(3, 15)}_${Date.now().toString(36)}`,
    workspaceId: input.workspace.id,
    createdAt: envelope.exportedAt,
    recordCount: envelope.recordCount,
    checksum: envelope.checksum,
    encryptedPayload: JSON.stringify(envelope),
    auto,
  }

  await localDb.backup_snapshots.put(row)

  // Enforce retention limit on auto snapshots while preserving manual backups & latest good snapshot
  const retention = Math.max(1, input.workspace.backupRetention || 7)
  const allAuto = (
    await localDb.backup_snapshots
      .where('[workspaceId+createdAt]')
      .between([input.workspace.id, ''], [input.workspace.id, '\uffff'])
      .toArray()
  ).filter((s) => s.auto)

  if (allAuto.length > retention) {
    const toDelete = allAuto.slice(0, allAuto.length - retention).map((s) => s.id)
    await localDb.backup_snapshots.bulkDelete(toDelete)
  }

  return { snapshot: row, skippedDuplicate: false }
}

export async function listLocalSnapshots(
  workspaceId: string,
  localDb: MyWorkHubLocalDB = defaultLocalDb,
): Promise<BackupSnapshotRow[]> {
  const rows = await localDb.backup_snapshots
    .where('[workspaceId+createdAt]')
    .between([workspaceId, ''], [workspaceId, '\uffff'])
    .toArray()
  return rows.reverse()
}

export async function restoreLocalSnapshot(input: {
  snapshotId: string
  workspace: WorkspaceMetadata
  key: CryptoKey
  repository: EncryptedRepository
  localDb?: MyWorkHubLocalDB
}): Promise<number> {
  const localDb = input.localDb ?? defaultLocalDb
  const row = await localDb.backup_snapshots.get(input.snapshotId)
  if (!row || row.workspaceId !== input.workspace.id) {
    throw new CorruptedBackupError('Snapshot not found for this workspace')
  }

  const envelope = await parseAndValidateBackupEnvelope(row.encryptedPayload)
  const plaintext = await decryptWithKey({
    key: input.key,
    workspaceId: envelope.workspace.id,
    recordId: '__backup__',
    entityType: 'backup',
    schemaVersion: envelope.formatVersion,
    cryptoVersion: envelope.workspace.cryptoVersion,
    payload: envelope.encryptedPayload,
  })

  const bundle = JSON.parse(plaintext) as WorkspaceRecordsBundle
  await input.repository.clearWorkspaceRecords(input.workspace.id)

  let restored = 0
  for (const type of ALL_ENTITY_TYPES) {
    const items = bundle[type]
    if (items && items.length > 0) {
      await input.repository.bulkPut(input.workspace.id, type, items, 1)
      restored += items.length
    }
  }
  return restored
}

export async function importEncryptedBackupAsNewWorkspace(input: {
  rawJson: string
  passphrase: string
  localDb?: MyWorkHubLocalDB
  newWorkspaceName?: string
}): Promise<{ workspace: WorkspaceMetadata; restoredCount: number }> {
  const localDb = input.localDb ?? defaultLocalDb
  const envelope = await parseAndValidateBackupEnvelope(input.rawJson)

  if (envelope.workspace.cryptoVersion !== CURRENT_CRYPTO_VERSION) {
    throw new UnsupportedBackupVersionError(envelope.workspace.cryptoVersion)
  }

  let sourceKey: CryptoKey
  let plaintext: string
  try {
    sourceKey = await deriveWorkspaceKey(input.passphrase, envelope.workspace.kdf)
    plaintext = await decryptWithKey({
      key: sourceKey,
      workspaceId: envelope.workspace.id,
      recordId: '__backup__',
      entityType: 'backup',
      schemaVersion: envelope.formatVersion,
      cryptoVersion: envelope.workspace.cryptoVersion,
      payload: envelope.encryptedPayload,
    })
  } catch {
    throw new WrongBackupPassphraseError()
  }

  let bundle: WorkspaceRecordsBundle
  try {
    bundle = JSON.parse(plaintext) as WorkspaceRecordsBundle
  } catch {
    throw new CorruptedBackupError('Decrypted backup payload is malformed')
  }

  // Create a brand-new isolated workspace with its own ID, salt, and key
  const newId = generateWorkspaceId()
  const newKdf = createKdfParameters(envelope.workspace.kdf.iterations)
  const newKey = await deriveWorkspaceKey(input.passphrase, newKdf)
  const verificationRecord = await createVerificationRecord(newKey, newId, CURRENT_CRYPTO_VERSION)
  const now = new Date().toISOString()

  const workspace: WorkspaceMetadata = {
    id: newId,
    name: input.newWorkspaceName?.trim() || `${envelope.workspace.name} (Restored)`,
    email: envelope.workspace.email,
    kdf: newKdf,
    cryptoVersion: CURRENT_CRYPTO_VERSION,
    verificationRecord,
    autoLockMinutes: 15,
    backupRetention: 7,
    createdAt: now,
    updatedAt: now,
    lastUnlockedAt: null,
  }

  const store = new WorkspaceStore(localDb)
  const repo = new EncryptedRepository(localDb, createWebCryptoCipher(newKey, CURRENT_CRYPTO_VERSION))

  await store.putWorkspace(workspace)

  let restoredCount = 0
  try {
    for (const type of ALL_ENTITY_TYPES) {
      const items = bundle[type]
      if (items && items.length > 0) {
        await repo.bulkPut(newId, type, items, 1)
        restoredCount += items.length
      }
    }
  } catch (err) {
    await store.deleteWorkspace(newId)
    throw err
  }

  return { workspace, restoredCount }
}

export function isFileSystemBackupSupported(): boolean {
  return typeof window !== 'undefined' && 'showDirectoryPicker' in window
}

export async function saveEncryptedBackupToDirectory(
  directoryHandle: FileSystemDirectoryHandle,
  filename: string,
  content: string,
): Promise<void> {
  const permission = await (
    directoryHandle as FileSystemDirectoryHandle & {
      requestPermission?: (opts: { mode: 'readwrite' }) => Promise<PermissionState>
    }
  ).requestPermission?.({ mode: 'readwrite' })

  if (permission && permission !== 'granted') {
    throw new Error('Directory write permission was not granted')
  }

  const fileHandle = await directoryHandle.getFileHandle(filename, { create: true })
  const writable = await fileHandle.createWritable()
  await writable.write(content)
  await writable.close()
}
