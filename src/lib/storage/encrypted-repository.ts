import type { MyWorkHubLocalDB } from '@/lib/storage/local-db'
import type {
  CipherAdapter,
  EncryptedRecordRow,
  EntityType,
  ListQueryOptions,
} from '@/lib/storage/types'

export class WorkspaceIsolationError extends Error {
  constructor(message = 'Cross-workspace access denied') {
    super(message)
    this.name = 'WorkspaceIsolationError'
  }
}

function toStorageKey(workspaceId: string, entityType: EntityType, recordId: string) {
  return `${workspaceId}::${entityType}::${recordId}`
}

export class EncryptedRepository {
  private readonly db: MyWorkHubLocalDB
  private readonly cipher: CipherAdapter

  constructor(db: MyWorkHubLocalDB, cipher: CipherAdapter) {
    this.db = db
    this.cipher = cipher
  }

  private assertWorkspaceId(workspaceId: string) {
    if (!workspaceId || !workspaceId.trim()) {
      throw new WorkspaceIsolationError('A valid workspaceId is required')
    }
  }

  async create<T extends { id: string }>(
    workspaceId: string,
    entityType: EntityType,
    record: T,
    schemaVersion = 1,
  ): Promise<T> {
    this.assertWorkspaceId(workspaceId)
    const storageId = toStorageKey(workspaceId, entityType, record.id)
    const payload = await this.cipher.encrypt({
      workspaceId,
      recordId: record.id,
      entityType,
      schemaVersion,
      plaintext: JSON.stringify(record),
    })

    const row: EncryptedRecordRow = {
      id: storageId,
      workspaceId,
      entityType,
      ivB64: payload.ivB64,
      ciphertextB64: payload.ciphertextB64,
      schemaVersion,
      updatedAt: new Date().toISOString(),
    }

    await this.db.encrypted_records.put(row)
    return record
  }

  async getById<T extends { id: string }>(
    workspaceId: string,
    entityType: EntityType,
    recordId: string,
  ): Promise<T | null> {
    this.assertWorkspaceId(workspaceId)
    const storageId = toStorageKey(workspaceId, entityType, recordId)
    const row = await this.db.encrypted_records.get(storageId)
    if (!row) return null
    if (row.workspaceId !== workspaceId || row.entityType !== entityType) {
      throw new WorkspaceIsolationError()
    }

    const plaintext = await this.cipher.decrypt({
      workspaceId,
      recordId,
      entityType,
      schemaVersion: row.schemaVersion,
      payload: { ivB64: row.ivB64, ciphertextB64: row.ciphertextB64 },
    })
    return JSON.parse(plaintext) as T
  }

  async listByType<T extends { id: string }>(
    workspaceId: string,
    entityType: EntityType,
    options?: ListQueryOptions<T>,
  ): Promise<T[]> {
    this.assertWorkspaceId(workspaceId)
    const rows = await this.db.encrypted_records
      .where('[workspaceId+entityType]')
      .equals([workspaceId, entityType])
      .toArray()

    const decrypted = await Promise.all(
      rows.map(async (row) => {
        if (row.workspaceId !== workspaceId) {
          throw new WorkspaceIsolationError()
        }
        const recordId = row.id.split('::').slice(2).join('::')
        const plaintext = await this.cipher.decrypt({
          workspaceId,
          recordId,
          entityType,
          schemaVersion: row.schemaVersion,
          payload: { ivB64: row.ivB64, ciphertextB64: row.ciphertextB64 },
        })
        return JSON.parse(plaintext) as T
      }),
    )

    let result = options?.filter ? decrypted.filter(options.filter) : decrypted
    if (options?.sort) {
      result = [...result].sort(options.sort)
    }
    if (options?.offset !== undefined || options?.limit !== undefined) {
      const start = Math.max(0, options.offset ?? 0)
      const end = options.limit !== undefined ? start + Math.max(0, options.limit) : undefined
      result = result.slice(start, end)
    }
    return result
  }

  async listByTypeSafe<T extends { id: string }>(
    workspaceId: string,
    entityType: EntityType,
    options?: ListQueryOptions<T>,
  ): Promise<{ items: T[]; corruptedCount: number; corruptedIds: string[] }> {
    this.assertWorkspaceId(workspaceId)
    const rows = await this.db.encrypted_records
      .where('[workspaceId+entityType]')
      .equals([workspaceId, entityType])
      .toArray()

    const decrypted: T[] = []
    const corruptedIds: string[] = []

    await Promise.all(
      rows.map(async (row) => {
        if (row.workspaceId !== workspaceId) {
          throw new WorkspaceIsolationError()
        }
        const recordId = row.id.split('::').slice(2).join('::')
        try {
          const plaintext = await this.cipher.decrypt({
            workspaceId,
            recordId,
            entityType,
            schemaVersion: row.schemaVersion,
            payload: { ivB64: row.ivB64, ciphertextB64: row.ciphertextB64 },
          })
          const parsed = JSON.parse(plaintext) as T
          if (!parsed || typeof parsed !== 'object' || typeof parsed.id !== 'string') {
            corruptedIds.push(recordId)
            return
          }
          decrypted.push(parsed)
        } catch {
          corruptedIds.push(recordId)
        }
      }),
    )

    let result = options?.filter ? decrypted.filter(options.filter) : decrypted
    if (options?.sort) {
      result = [...result].sort(options.sort)
    }
    if (options?.offset !== undefined || options?.limit !== undefined) {
      const start = Math.max(0, options.offset ?? 0)
      const end = options.limit !== undefined ? start + Math.max(0, options.limit) : undefined
      result = result.slice(start, end)
    }

    return { items: result, corruptedCount: corruptedIds.length, corruptedIds }
  }

  async update<T extends { id: string }>(
    workspaceId: string,
    entityType: EntityType,
    recordId: string,
    updater: (current: T) => T,
    schemaVersion = 1,
  ): Promise<T | null> {
    this.assertWorkspaceId(workspaceId)
    const current = await this.getById<T>(workspaceId, entityType, recordId)
    if (!current) return null

    const next = updater(current)
    const storageId = toStorageKey(workspaceId, entityType, recordId)
    const payload = await this.cipher.encrypt({
      workspaceId,
      recordId,
      entityType,
      schemaVersion,
      plaintext: JSON.stringify(next),
    })

    const row: EncryptedRecordRow = {
      id: storageId,
      workspaceId,
      entityType,
      ivB64: payload.ivB64,
      ciphertextB64: payload.ciphertextB64,
      schemaVersion,
      updatedAt: new Date().toISOString(),
    }

    await this.db.transaction('rw', this.db.encrypted_records, async () => {
      const existing = await this.db.encrypted_records.get(storageId)
      if (existing && existing.workspaceId !== workspaceId) {
        throw new WorkspaceIsolationError()
      }
      await this.db.encrypted_records.put(row)
    })

    return next
  }

  async delete(workspaceId: string, entityType: EntityType, recordId: string): Promise<boolean> {
    this.assertWorkspaceId(workspaceId)
    const storageId = toStorageKey(workspaceId, entityType, recordId)
    return this.db.transaction('rw', this.db.encrypted_records, async () => {
      const existing = await this.db.encrypted_records.get(storageId)
      if (!existing) return false
      if (existing.workspaceId !== workspaceId) {
        throw new WorkspaceIsolationError()
      }
      await this.db.encrypted_records.delete(storageId)
      return true
    })
  }

  async bulkPut<T extends { id: string }>(
    workspaceId: string,
    entityType: EntityType,
    records: T[],
    schemaVersion = 1,
  ): Promise<void> {
    this.assertWorkspaceId(workspaceId)
    if (records.length === 0) return

    const now = new Date().toISOString()
    const rows: EncryptedRecordRow[] = await Promise.all(
      records.map(async (record) => {
        const payload = await this.cipher.encrypt({
          workspaceId,
          recordId: record.id,
          entityType,
          schemaVersion,
          plaintext: JSON.stringify(record),
        })
        return {
          id: toStorageKey(workspaceId, entityType, record.id),
          workspaceId,
          entityType,
          ivB64: payload.ivB64,
          ciphertextB64: payload.ciphertextB64,
          schemaVersion,
          updatedAt: now,
        }
      }),
    )

    await this.db.transaction('rw', this.db.encrypted_records, async () => {
      await this.db.encrypted_records.bulkPut(rows)
    })
  }

  async replaceByType<T extends { id: string }>(
    workspaceId: string,
    entityType: EntityType,
    records: T[],
    schemaVersion = 1,
  ): Promise<void> {
    this.assertWorkspaceId(workspaceId)
    const now = new Date().toISOString()
    const rows: EncryptedRecordRow[] = await Promise.all(
      records.map(async (record) => {
        const payload = await this.cipher.encrypt({
          workspaceId,
          recordId: record.id,
          entityType,
          schemaVersion,
          plaintext: JSON.stringify(record),
        })
        return {
          id: toStorageKey(workspaceId, entityType, record.id),
          workspaceId,
          entityType,
          ivB64: payload.ivB64,
          ciphertextB64: payload.ciphertextB64,
          schemaVersion,
          updatedAt: now,
        }
      }),
    )

    await this.db.transaction('rw', this.db.encrypted_records, async () => {
      await this.db.encrypted_records
        .where('[workspaceId+entityType]')
        .equals([workspaceId, entityType])
        .delete()
      if (rows.length > 0) {
        await this.db.encrypted_records.bulkPut(rows)
      }
    })
  }

  async bulkDelete(
    workspaceId: string,
    entityType: EntityType,
    recordIds: string[],
  ): Promise<void> {
    this.assertWorkspaceId(workspaceId)
    if (recordIds.length === 0) return
    const storageIds = recordIds.map((id) => toStorageKey(workspaceId, entityType, id))

    await this.db.transaction('rw', this.db.encrypted_records, async () => {
      const existing = await this.db.encrypted_records.bulkGet(storageIds)
      for (const row of existing) {
        if (row && row.workspaceId !== workspaceId) {
          throw new WorkspaceIsolationError()
        }
      }
      await this.db.encrypted_records.bulkDelete(storageIds)
    })
  }

  async countByType(workspaceId: string, entityType: EntityType): Promise<number> {
    this.assertWorkspaceId(workspaceId)
    return this.db.encrypted_records
      .where('[workspaceId+entityType]')
      .equals([workspaceId, entityType])
      .count()
  }

  async clearWorkspaceRecords(workspaceId: string): Promise<number> {
    this.assertWorkspaceId(workspaceId)
    return this.db.transaction('rw', this.db.encrypted_records, async () => {
      return this.db.encrypted_records.where('workspaceId').equals(workspaceId).delete()
    })
  }
}
