import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  buildEncryptedBackupEnvelope,
  importEncryptedBackupAsNewWorkspace,
} from '@/lib/backup/backup-service'
import {
  CURRENT_CRYPTO_VERSION,
  createKdfParameters,
  createVerificationRecord,
  createWebCryptoCipher,
  deriveWorkspaceKey,
  generateSaltB64,
  verifyWorkspaceKey,
} from '@/lib/crypto/web-crypto'
import { EncryptedRepository } from '@/lib/storage/encrypted-repository'
import { MyWorkHubLocalDB } from '@/lib/storage/local-db'
import type { EntityType, WorkspaceMetadata } from '@/lib/storage/types'
import { WorkspaceStore } from '@/lib/storage/workspace-store'

type BenchRecord = {
  id: string
  title: string
  status: 'todo' | 'in_progress' | 'done'
  priority: number
  updatedAt: string
}

describe('Performance & Scale Suite (1,000 Workspaces + 10,000 Encrypted Records)', () => {
  let db: MyWorkHubLocalDB
  let workspaceStore: WorkspaceStore

  beforeEach(() => {
    db = new MyWorkHubLocalDB(`myworkhub_perf_${Math.random().toString(36).slice(2)}`)
    workspaceStore = new WorkspaceStore(db)
  })

  afterEach(async () => {
    await db.delete()
  })

  it('handles 1,000 local user workspaces and diverse login scenarios efficiently', async () => {
    const TOTAL_USERS = 1000
    const tSeedStart = performance.now()

    // Create 3 real cryptographic workspaces (first, middle, last) and 997 metadata workspaces
    // to test 1,000-user IndexedDB scaling without running 1,000x 600k-iteration PBKDF2 in one test.
    const realIndices = new Set([0, 499, 999])
    const realPassphrases: Record<number, string> = {
      0: 'Alpha-User-Passphrase!2026',
      499: 'Middle-User-Passphrase!2026',
      999: 'Omega-User-Passphrase!2026',
    }

    const batch: WorkspaceMetadata[] = []
    const baseTime = Date.parse('2026-01-01T00:00:00.000Z')

    for (let i = 0; i < TOTAL_USERS; i += 1) {
      const id = `ws_user_${String(i).padStart(4, '0')}`
      const email = `user_${String(i).padStart(4, '0')}@example.com`
      const ts = new Date(baseTime + i * 1000).toISOString()

      if (realIndices.has(i)) {
        const kdf = createKdfParameters()
        const key = await deriveWorkspaceKey(realPassphrases[i], kdf)
        const verificationRecord = await createVerificationRecord(key, id, CURRENT_CRYPTO_VERSION)
        batch.push({
          id,
          name: `User ${i}`,
          email,
          kdf,
          cryptoVersion: CURRENT_CRYPTO_VERSION,
          verificationRecord,
          autoLockMinutes: 15,
          backupRetention: 7,
          createdAt: ts,
          updatedAt: ts,
          lastUnlockedAt: ts,
        })
      } else {
        batch.push({
          id,
          name: `User ${i}`,
          email,
          kdf: {
            algorithm: 'PBKDF2',
            hash: 'SHA-256',
            iterations: 600_000,
            saltB64: generateSaltB64(),
            version: 1,
          },
          cryptoVersion: CURRENT_CRYPTO_VERSION,
          verificationRecord: { ivB64: 'c2FtcGxl', ciphertextB64: 'c2FtcGxl' },
          autoLockMinutes: 15,
          backupRetention: 7,
          createdAt: ts,
          updatedAt: ts,
          lastUnlockedAt: ts,
        })
      }
    }

    await db.workspaces.bulkPut(batch)
    const seedMs = performance.now() - tSeedStart

    // 1. List 1,000 workspaces
    const tListStart = performance.now()
    const allWorkspaces = await workspaceStore.listWorkspaces()
    const listMs = performance.now() - tListStart
    expect(allWorkspaces).toHaveLength(TOTAL_USERS)

    // 2. Indexed email lookup across 1,000 users (case-insensitive & trimmed)
    const tLookupStart = performance.now()
    const u0 = await workspaceStore.getWorkspaceByEmail('USER_0000@EXAMPLE.COM')
    const u499 = await workspaceStore.getWorkspaceByEmail('  user_0499@example.com ')
    const u999 = await workspaceStore.getWorkspaceByEmail('user_0999@example.com')
    const uMissing = await workspaceStore.getWorkspaceByEmail('missing@example.com')
    const lookupMs = performance.now() - tLookupStart

    expect(u0?.id).toBe('ws_user_0000')
    expect(u499?.id).toBe('ws_user_0499')
    expect(u999?.id).toBe('ws_user_0999')
    expect(uMissing).toBeNull()

    // 3. Real cryptographic login verification for valid, wrong-passphrase, and cross-user cases
    const tAuthStart = performance.now()
    const key999 = await deriveWorkspaceKey(realPassphrases[999], u999!.kdf)
    const valid999 = await verifyWorkspaceKey(
      key999,
      u999!.id,
      u999!.cryptoVersion,
      u999!.verificationRecord,
    )
    const wrongKey999 = await deriveWorkspaceKey('Wrong-Passphrase!2026', u999!.kdf)
    const invalid999 = await verifyWorkspaceKey(
      wrongKey999,
      u999!.id,
      u999!.cryptoVersion,
      u999!.verificationRecord,
    )
    // Cross-user passphrase attempt (User 0's passphrase against User 999's workspace)
    const crossKey = await deriveWorkspaceKey(realPassphrases[0], u999!.kdf)
    const crossValid = await verifyWorkspaceKey(
      crossKey,
      u999!.id,
      u999!.cryptoVersion,
      u999!.verificationRecord,
    )
    const authMs = performance.now() - tAuthStart

    expect(valid999).toBe(true)
    expect(invalid999).toBe(false)
    expect(crossValid).toBe(false)

    console.info(
      `[PERF 1000 USERS] seed=${seedMs.toFixed(1)}ms, list1000=${listMs.toFixed(1)}ms, indexedEmailLookup(4)=${lookupMs.toFixed(1)}ms, 3xPBKDF2+Verify=${authMs.toFixed(1)}ms`,
    )

    expect(listMs).toBeLessThan(2000)
    expect(lookupMs).toBeLessThan(500)
  }, 30_000)

  it('encrypts, queries, updates, isolates, and backs up 10,000 records reliably', async () => {
    const workspaceId = 'ws_scale_10k'
    const passphrase = 'Scale-10k-Passphrase!2026'
    const kdf = createKdfParameters()
    const key = await deriveWorkspaceKey(passphrase, kdf)
    const verificationRecord = await createVerificationRecord(key, workspaceId, CURRENT_CRYPTO_VERSION)
    const now = new Date().toISOString()

    const workspace: WorkspaceMetadata = {
      id: workspaceId,
      name: 'Scale Workspace',
      email: 'scale10k@example.com',
      kdf,
      cryptoVersion: CURRENT_CRYPTO_VERSION,
      verificationRecord,
      autoLockMinutes: 15,
      backupRetention: 7,
      createdAt: now,
      updatedAt: now,
      lastUnlockedAt: now,
    }
    await workspaceStore.putWorkspace(workspace)

    const cipher = createWebCryptoCipher(key, CURRENT_CRYPTO_VERSION)
    const repo = new EncryptedRepository(db, cipher)

    const distribution: Array<{ type: EntityType; count: number }> = [
      { type: 'task', count: 4000 },
      { type: 'note', count: 2000 },
      { type: 'project', count: 1500 },
      { type: 'journal_entry', count: 1500 },
      { type: 'calendar_event', count: 1000 },
    ]

    // 1. Encrypt & write 10,000 records
    const tWriteStart = performance.now()
    for (const { type, count } of distribution) {
      const records: BenchRecord[] = Array.from({ length: count }, (_, idx) => ({
        id: `${type}_${idx}`,
        title: `${type} item #${idx} — local encrypted payload`,
        status: idx % 3 === 0 ? 'done' : idx % 2 === 0 ? 'in_progress' : 'todo',
        priority: (idx % 5) + 1,
        updatedAt: now,
      }))
      await repo.bulkPut(workspaceId, type, records)
    }
    const writeMs = performance.now() - tWriteStart

    // Verify counts = 10,000
    let totalStored = 0
    for (const { type, count } of distribution) {
      const c = await repo.countByType(workspaceId, type)
      expect(c).toBe(count)
      totalStored += c
    }
    expect(totalStored).toBe(10_000)

    // 2. Decrypt & load all 10,000 records
    const tReadStart = performance.now()
    const loadedArrays = await Promise.all(
      distribution.map(({ type }) => repo.listByType<BenchRecord>(workspaceId, type)),
    )
    const readMs = performance.now() - tReadStart
    const totalDecrypted = loadedArrays.reduce((sum, arr) => sum + arr.length, 0)
    expect(totalDecrypted).toBe(10_000)

    // 3. Filtered + sorted + paginated query on 4,000 tasks
    const tQueryStart = performance.now()
    const topTasks = await repo.listByType<BenchRecord>(workspaceId, 'task', {
      filter: (t) => t.status === 'todo' && t.priority >= 4,
      sort: (a, b) => b.priority - a.priority,
      offset: 0,
      limit: 50,
    })
    const queryMs = performance.now() - tQueryStart
    expect(topTasks).toHaveLength(50)

    // 4. Single record get / update / delete among 10,000 records
    const tPointStart = performance.now()
    const updated = await repo.update<BenchRecord>(workspaceId, 'task', 'task_2500', (curr) => ({
      ...curr,
      title: 'Updated task 2500',
    }))
    expect(updated?.title).toBe('Updated task 2500')
    const fetched = await repo.getById<BenchRecord>(workspaceId, 'task', 'task_2500')
    expect(fetched?.title).toBe('Updated task 2500')
    const deleted = await repo.delete(workspaceId, 'task', 'task_3999')
    expect(deleted).toBe(true)
    const pointMs = performance.now() - tPointStart

    // 5. Cross-workspace isolation with 10,000 records in DB
    const otherKey = await deriveWorkspaceKey('Other-Workspace-Pass!26', createKdfParameters())
    const otherRepo = new EncryptedRepository(
      db,
      createWebCryptoCipher(otherKey, CURRENT_CRYPTO_VERSION),
    )
    const leaked = await otherRepo.listByType('ws_other_empty', 'task')
    expect(leaked).toHaveLength(0)

    // 6. Export & Restore encrypted backup of 9,999 records
    const tBackupStart = performance.now()
    const envelope = await buildEncryptedBackupEnvelope({
      workspace,
      key,
      repository: repo,
    })
    const rawJson = JSON.stringify(envelope)
    const restoreDb = new MyWorkHubLocalDB(`myworkhub_perf_restore_${Math.random().toString(36).slice(2)}`)
    try {
      const restored = await importEncryptedBackupAsNewWorkspace({
        rawJson,
        passphrase,
        localDb: restoreDb,
      })
      const backupMs = performance.now() - tBackupStart
      expect(restored.restoredCount).toBe(9999)

      console.info(
        `[PERF 10000 RECORDS] encrypt+write10k=${writeMs.toFixed(1)}ms, decryptAll10k=${readMs.toFixed(1)}ms, filterSortPage(4k)=${queryMs.toFixed(1)}ms, pointCRUD=${pointMs.toFixed(1)}ms, export+restore10k=${backupMs.toFixed(1)}ms`,
      )
    } finally {
      await restoreDb.delete()
    }
  }, 60_000)
})
