import { localDb, type MyWorkHubLocalDB } from '@/lib/storage/local-db'
import type { WorkspaceMetadata } from '@/lib/storage/types'

export class WorkspaceStore {
  private readonly db: MyWorkHubLocalDB

  constructor(db: MyWorkHubLocalDB = localDb) {
    this.db = db
  }

  async listWorkspaces(): Promise<WorkspaceMetadata[]> {
    return this.db.workspaces.orderBy('updatedAt').reverse().toArray()
  }

  async getWorkspace(workspaceId: string): Promise<WorkspaceMetadata | null> {
    const row = await this.db.workspaces.get(workspaceId)
    return row ?? null
  }

  async getWorkspaceByEmail(email: string): Promise<WorkspaceMetadata | null> {
    const normalized = email.trim().toLowerCase()
    if (!normalized) return null
    const row = await this.db.workspaces.where('email').equals(normalized).first()
    return row ?? null
  }

  async putWorkspace(workspace: WorkspaceMetadata): Promise<void> {
    await this.db.workspaces.put(workspace)
  }

  async deleteWorkspace(workspaceId: string): Promise<void> {
    await this.db.transaction(
      'rw',
      [this.db.workspaces, this.db.encrypted_records, this.db.backup_snapshots],
      async () => {
        await this.db.encrypted_records.where('workspaceId').equals(workspaceId).delete()
        await this.db.backup_snapshots.where('workspaceId').equals(workspaceId).delete()
        await this.db.workspaces.delete(workspaceId)
      },
    )
  }
}

export const workspaceStore = new WorkspaceStore()
