import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createKdfParameters, createWebCryptoCipher, deriveWorkspaceKey } from '@/lib/crypto/web-crypto'
import { db as legacyDb } from '@/lib/db'
import {
  buildPreMigrationExportJson,
  discoverLegacyInventory,
  getLegacyMigrationStatus,
  migrateLegacyInventoryToWorkspace,
} from '@/lib/migration/legacy-migration'
import { EncryptedRepository } from '@/lib/storage/encrypted-repository'
import { MyWorkHubLocalDB } from '@/lib/storage/local-db'
import type { CipherAdapter } from '@/lib/storage/types'

function createMemoryStorage(initial: Record<string, string> = {}) {
  const map = new Map<string, string>(Object.entries(initial))
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value)
    },
    removeItem: (key: string) => {
      map.delete(key)
    },
  }
}

describe('Phase 5: Legacy Data Migration', () => {
  let localDb: MyWorkHubLocalDB

  beforeEach(async () => {
    localDb = new MyWorkHubLocalDB(`myworkhub_mig_test_${Math.random().toString(36).slice(2)}`)
    await legacyDb.tasks.clear()
    await legacyDb.projects.clear()
  })

  afterEach(async () => {
    await localDb.delete()
    await Dexie.delete(legacyDb.name)
  })

  it('discovers legacy IndexedDB & localStorage records, migrates & verifies without deleting source', async () => {
    await legacyDb.tasks.add({
      id: 't_legacy_1',
      title: 'Legacy Task',
      description: 'Keep me',
      priority: 'high',
      status: 'todo',
      category: 'Personal',
      projectId: 'p_legacy_1',
      dueDate: null,
      startDate: null,
      createdAt: '2026-11-28T00:00:00.000Z',
      updatedAt: '2026-11-28T00:00:00.000Z',
    })
    await legacyDb.projects.add({
      id: 'p_legacy_1',
      name: 'Legacy Project',
      description: 'Desc',
      category: 'Personal',
      status: 'active',
      priority: 'medium',
      progress: 50,
      startDate: '2026-11-20',
      deadline: null,
      createdAt: '2026-11-20T00:00:00.000Z',
      updatedAt: '2026-11-28T00:00:00.000Z',
    })

    const storage = createMemoryStorage({
      'myworkhub.calendar.events.v1': JSON.stringify([
        { id: 'ev_1', title: 'Meeting', date: '2026-12-01', type: 'event' },
      ]),
      'myworkhub.myday.notes.v1': JSON.stringify({ '2026-11-29': 'Focus note' }),
      'myworkhub.settings.v1': JSON.stringify({ profileName: 'Ritesh', compactMode: false }),
    })

    const inventory = await discoverLegacyInventory(legacyDb, storage)
    expect(inventory.counts.task).toBe(1)
    expect(inventory.counts.project).toBe(1)
    expect(inventory.counts.calendar_event).toBe(1)
    expect(inventory.counts.daily_note).toBe(1)
    expect(inventory.counts.private_settings).toBe(1)
    expect(inventory.totalRecords).toBe(5)

    const exportJson = buildPreMigrationExportJson(inventory)
    expect(exportJson).toContain('Legacy Task')

    const key = await deriveWorkspaceKey('mig-passphrase-99', createKdfParameters(100_000))
    const repo = new EncryptedRepository(localDb, createWebCryptoCipher(key))

    const status = await migrateLegacyInventoryToWorkspace({
      workspaceId: 'ws_mig',
      inventory,
      repository: repo,
      localDb,
    })

    expect(status.status).toBe('completed')
    expect((await getLegacyMigrationStatus(localDb))?.status).toBe('completed')
    expect(await repo.countByType('ws_mig', 'task')).toBe(1)

    // Retry migration is idempotent (no duplicate records)
    await migrateLegacyInventoryToWorkspace({
      workspaceId: 'ws_mig',
      inventory,
      repository: repo,
      localDb,
    })
    expect(await repo.countByType('ws_mig', 'task')).toBe(1)

    // Original localStorage & legacy IndexedDB preserved
    expect(storage.getItem('myworkhub.settings.v1')).not.toBeNull()
    expect(await legacyDb.tasks.count()).toBe(1)
  })

  it('rolls back encrypted records and marks failed on migration error', async () => {
    await legacyDb.tasks.add({
      id: 't_fail',
      title: 'Will fail',
      description: '',
      priority: 'low',
      status: 'todo',
      category: 'Personal',
      projectId: null,
      dueDate: null,
      startDate: null,
      createdAt: '2026-11-28T00:00:00.000Z',
      updatedAt: '2026-11-28T00:00:00.000Z',
    })

    const inventory = await discoverLegacyInventory(legacyDb, createMemoryStorage())
    const failingCipher: CipherAdapter = {
      async encrypt() {
        throw new Error('Simulated cipher failure')
      },
      async decrypt() {
        return ''
      },
    }
    const repo = new EncryptedRepository(localDb, failingCipher)

    await expect(
      migrateLegacyInventoryToWorkspace({
        workspaceId: 'ws_fail',
        inventory,
        repository: repo,
        localDb,
      }),
    ).rejects.toThrow('Simulated cipher failure')

    expect(await repo.countByType('ws_fail', 'task')).toBe(0)
    const status = await getLegacyMigrationStatus(localDb)
    expect(status?.status).toBe('failed')
    expect(status?.error).toContain('Simulated cipher failure')
  })
})
