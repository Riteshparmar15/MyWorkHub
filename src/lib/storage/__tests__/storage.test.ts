import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  EncryptedRepository,
  WorkspaceIsolationError,
} from '@/lib/storage/encrypted-repository'
import { MyWorkHubLocalDB } from '@/lib/storage/local-db'
import { PreferencesStore } from '@/lib/storage/preferences-store'
import type { CipherAdapter, WorkspaceMetadata } from '@/lib/storage/types'
import { WorkspaceStore } from '@/lib/storage/workspace-store'

type SampleTask = {
  id: string
  title: string
  priority: number
}

/**
 * Deterministic test adapter that binds AAD fields (workspaceId, recordId, entityType, schemaVersion)
 * so repository isolation and payload wiring can be verified before Phase 3 Web Crypto integration.
 */
function createTestCipherAdapter(): CipherAdapter {
  return {
    async encrypt({ workspaceId, recordId, entityType, schemaVersion, plaintext }) {
      const envelope = JSON.stringify({
        aad: `${workspaceId}:${recordId}:${entityType}:${schemaVersion}`,
        plaintext,
      })
      const bytes = new TextEncoder().encode(envelope)
      const ciphertextB64 = btoa(String.fromCharCode(...bytes))
      return {
        ivB64: `iv_${recordId}`,
        ciphertextB64,
      }
    },
    async decrypt({ workspaceId, recordId, entityType, schemaVersion, payload }) {
      const bin = atob(payload.ciphertextB64)
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
      const decoded = JSON.parse(new TextDecoder().decode(bytes)) as {
        aad: string
        plaintext: string
      }
      const expectedAad = `${workspaceId}:${recordId}:${entityType}:${schemaVersion}`
      if (decoded.aad !== expectedAad) {
        throw new Error('AAD mismatch')
      }
      return decoded.plaintext
    },
  }
}

describe('Phase 2: Storage Foundation (myworkhub_local)', () => {
  let db: MyWorkHubLocalDB
  let repo: EncryptedRepository
  let workspaces: WorkspaceStore
  let prefs: PreferencesStore

  beforeEach(() => {
    const dbName = `myworkhub_local_test_${Math.random().toString(36).slice(2)}`
    db = new MyWorkHubLocalDB(dbName)
    repo = new EncryptedRepository(db, createTestCipherAdapter())
    workspaces = new WorkspaceStore(db)
    prefs = new PreferencesStore(db)
  })

  afterEach(async () => {
    await db.delete()
  })

  it('supports CRUD, filtering, sorting, and pagination', async () => {
    await repo.create<SampleTask>('ws_1', 'task', { id: 't1', title: 'Alpha', priority: 2 })
    await repo.create<SampleTask>('ws_1', 'task', { id: 't2', title: 'Beta', priority: 1 })
    await repo.create<SampleTask>('ws_1', 'task', { id: 't3', title: 'Gamma', priority: 3 })

    const fetched = await repo.getById<SampleTask>('ws_1', 'task', 't2')
    expect(fetched).toEqual({ id: 't2', title: 'Beta', priority: 1 })

    const updated = await repo.update<SampleTask>('ws_1', 'task', 't2', (prev) => ({
      ...prev,
      title: 'Beta Updated',
    }))
    expect(updated?.title).toBe('Beta Updated')

    const paged = await repo.listByType<SampleTask>('ws_1', 'task', {
      filter: (t) => t.priority <= 2,
      sort: (a, b) => a.priority - b.priority,
      offset: 0,
      limit: 1,
    })
    expect(paged).toEqual([{ id: 't2', title: 'Beta Updated', priority: 1 }])

    const deleted = await repo.delete('ws_1', 'task', 't1')
    expect(deleted).toBe(true)
    expect(await repo.getById<SampleTask>('ws_1', 'task', 't1')).toBeNull()
    expect(await repo.countByType('ws_1', 'task')).toBe(2)
  })

  it('enforces strict isolation between workspaces', async () => {
    await repo.create<SampleTask>('ws_a', 'task', { id: 'shared_id', title: 'Secret A', priority: 1 })
    await repo.create<SampleTask>('ws_b', 'task', { id: 'shared_id', title: 'Secret B', priority: 1 })

    const aTasks = await repo.listByType<SampleTask>('ws_a', 'task')
    const bTasks = await repo.listByType<SampleTask>('ws_b', 'task')

    expect(aTasks).toHaveLength(1)
    expect(aTasks[0].title).toBe('Secret A')
    expect(bTasks).toHaveLength(1)
    expect(bTasks[0].title).toBe('Secret B')

    await repo.clearWorkspaceRecords('ws_a')
    expect(await repo.countByType('ws_a', 'task')).toBe(0)
    expect(await repo.countByType('ws_b', 'task')).toBe(1)

    await expect(
      repo.create<SampleTask>('', 'task', { id: 'x', title: 'Bad', priority: 1 }),
    ).rejects.toThrow(WorkspaceIsolationError)
  })

  it('supports bulkPut, bulkDelete, and large record collections (500 records)', async () => {
    const batch: SampleTask[] = Array.from({ length: 500 }, (_, i) => ({
      id: `task_${i}`,
      title: `Task ${i}`,
      priority: i % 4,
    }))

    await repo.bulkPut('ws_large', 'task', batch)
    expect(await repo.countByType('ws_large', 'task')).toBe(500)

    const page = await repo.listByType<SampleTask>('ws_large', 'task', {
      offset: 50,
      limit: 25,
    })
    expect(page).toHaveLength(25)

    await repo.bulkDelete('ws_large', 'task', ['task_0', 'task_1', 'task_2'])
    expect(await repo.countByType('ws_large', 'task')).toBe(497)
  })

  it('manages workspace metadata and app_preferences cleanly', async () => {
    const meta: WorkspaceMetadata = {
      id: 'ws_1',
      name: 'Personal',
      email: 'user@example.com',
      kdf: {
        algorithm: 'PBKDF2',
        hash: 'SHA-256',
        iterations: 600000,
        saltB64: 'c2FsdA==',
        version: 1,
      },
      cryptoVersion: 1,
      verificationRecord: { ivB64: 'aXY=', ciphertextB64: 'Y2lwaGVy' },
      autoLockMinutes: 15,
      backupRetention: 7,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastUnlockedAt: null,
    }

    await workspaces.putWorkspace(meta)
    await repo.create<SampleTask>('ws_1', 'task', { id: 't1', title: 'Task 1', priority: 1 })
    expect((await workspaces.listWorkspaces()).map((w) => w.id)).toEqual(['ws_1'])

    await workspaces.deleteWorkspace('ws_1')
    expect(await workspaces.getWorkspace('ws_1')).toBeNull()
    expect(await repo.countByType('ws_1', 'task')).toBe(0)

    await prefs.set('theme', 'dark')
    expect(await prefs.get('theme')).toBe('dark')
    await prefs.remove('theme')
    expect(await prefs.get('theme')).toBeNull()
  })

  it('atomically replaces records via replaceByType and recovers safely from corrupted records', async () => {
    await repo.create<SampleTask>('ws_safe', 'task', { id: 't1', title: 'Valid 1', priority: 1 })
    await repo.create<SampleTask>('ws_safe', 'task', { id: 't2', title: 'Valid 2', priority: 2 })

    // Replace atomically with a new set
    await repo.replaceByType<SampleTask>('ws_safe', 'task', [
      { id: 't3', title: 'Replaced 1', priority: 1 },
    ])
    expect(await repo.countByType('ws_safe', 'task')).toBe(1)

    // Inject a corrupted ciphertext row directly into IndexedDB
    await db.encrypted_records.put({
      id: 'ws_safe::task::corrupted_1',
      workspaceId: 'ws_safe',
      entityType: 'task',
      ivB64: 'AAAAAAAAAAAAAAAA',
      ciphertextB64: 'bad_ciphertext',
      schemaVersion: 1,
      updatedAt: new Date().toISOString(),
    })

    const safeResult = await repo.listByTypeSafe<SampleTask>('ws_safe', 'task')
    expect(safeResult.items).toEqual([{ id: 't3', title: 'Replaced 1', priority: 1 }])
    expect(safeResult.corruptedCount).toBe(1)
    expect(safeResult.corruptedIds).toEqual(['corrupted_1'])
  })

  it('persists and separates project-scoped and client-scoped tasks', async () => {
    type ScopedTask = SampleTask & {
      projectId: string | null
      clientId?: string | null
    }

    await repo.create<ScopedTask>('ws_clients', 'task', {
      id: 't_shared',
      title: 'Shared Kickoff',
      priority: 1,
      projectId: 'proj_1',
      clientId: null,
    })
    await repo.create<ScopedTask>('ws_clients', 'task', {
      id: 't_c1',
      title: 'Client A Deliverable',
      priority: 1,
      projectId: 'proj_1',
      clientId: 'client_a',
    })
    await repo.create<ScopedTask>('ws_clients', 'task', {
      id: 't_c2',
      title: 'Client B Deliverable',
      priority: 2,
      projectId: 'proj_1',
      clientId: 'client_b',
    })

    const clientATasks = await repo.listByType<ScopedTask>('ws_clients', 'task', {
      filter: (t) => t.projectId === 'proj_1' && t.clientId === 'client_a',
    })
    expect(clientATasks.map((t) => t.id)).toEqual(['t_c1'])

    const clientBTasks = await repo.listByType<ScopedTask>('ws_clients', 'task', {
      filter: (t) => t.projectId === 'proj_1' && t.clientId === 'client_b',
    })
    expect(clientBTasks.map((t) => t.id)).toEqual(['t_c2'])

    await repo.update<ScopedTask>('ws_clients', 'task', 't_c1', (prev) => ({
      ...prev,
      clientId: null,
    }))
    const clearedTask = await repo.getById<ScopedTask>('ws_clients', 'task', 't_c1')
    expect(clearedTask?.projectId).toBe('proj_1')
    expect(clearedTask?.clientId).toBeNull()
  })
})
