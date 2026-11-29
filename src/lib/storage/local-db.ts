import Dexie, { type EntityTable } from 'dexie'
import type {
  AppPreferenceRow,
  BackupSnapshotRow,
  EncryptedRecordRow,
  MigrationStatusRow,
  WorkspaceMetadata,
} from '@/lib/storage/types'

export const LOCAL_DB_NAME = 'myworkhub_local'
export const LOCAL_DB_VERSION = 1

export class MyWorkHubLocalDB extends Dexie {
  workspaces!: EntityTable<WorkspaceMetadata, 'id'>
  encrypted_records!: EntityTable<EncryptedRecordRow, 'id'>
  backup_snapshots!: EntityTable<BackupSnapshotRow, 'id'>
  migration_status!: EntityTable<MigrationStatusRow, 'id'>
  app_preferences!: EntityTable<AppPreferenceRow, 'key'>

  constructor(name = LOCAL_DB_NAME) {
    super(name)
    this.version(LOCAL_DB_VERSION).stores({
      workspaces: 'id, email, updatedAt',
      encrypted_records:
        'id, workspaceId, entityType, [workspaceId+entityType], [workspaceId+updatedAt], updatedAt',
      backup_snapshots: 'id, workspaceId, createdAt, [workspaceId+createdAt]',
      migration_status: 'id, source, status, updatedAt',
      app_preferences: 'key',
    })
  }
}

export const localDb = new MyWorkHubLocalDB()
