export type EntityType =
  | 'task'
  | 'project'
  | 'inbox'
  | 'note'
  | 'client'
  | 'course'
  | 'skill'
  | 'study_session'
  | 'goal'
  | 'habit'
  | 'journal_entry'
  | 'calendar_event'
  | 'learning_resource'
  | 'daily_note'
  | 'time_block'
  | 'notification_state'
  | 'private_settings'

export type KdfParameters = {
  algorithm: 'PBKDF2'
  hash: 'SHA-256'
  iterations: number
  saltB64: string
  version: number
}

export type EncryptedPayload = {
  ivB64: string
  ciphertextB64: string
}

export type WorkspaceAuthProvider = 'local' | 'google' | 'guest'

export type WorkspaceMetadata = {
  id: string
  name: string
  email: string
  authProvider?: WorkspaceAuthProvider
  firebaseUid?: string
  photoURL?: string | null
  localUnlockSecret?: string
  kdf: KdfParameters
  cryptoVersion: number
  verificationRecord: EncryptedPayload
  autoLockMinutes: number
  backupRetention: number
  createdAt: string
  updatedAt: string
  lastUnlockedAt: string | null
}

export type EncryptedRecordRow = {
  id: string
  workspaceId: string
  entityType: EntityType
  ivB64: string
  ciphertextB64: string
  schemaVersion: number
  updatedAt: string
}

export type BackupSnapshotRow = {
  id: string
  workspaceId: string
  createdAt: string
  recordCount: number
  checksum: string
  encryptedPayload: string
  auto: boolean
}

export type MigrationStatusRow = {
  id: string
  source: string
  status: 'pending' | 'in_progress' | 'completed' | 'failed'
  migratedCounts: Record<string, number>
  error: string | null
  updatedAt: string
}

export type AppPreferenceRow = {
  key: string
  value: string
}

export interface CipherAdapter {
  encrypt(input: {
    workspaceId: string
    recordId: string
    entityType: EntityType
    schemaVersion: number
    plaintext: string
  }): Promise<EncryptedPayload>

  decrypt(input: {
    workspaceId: string
    recordId: string
    entityType: EntityType
    schemaVersion: number
    payload: EncryptedPayload
  }): Promise<string>
}

export type ListQueryOptions<T> = {
  filter?: (item: T) => boolean
  sort?: (a: T, b: T) => number
  offset?: number
  limit?: number
}
