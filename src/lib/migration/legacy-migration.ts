import { db as defaultLegacyDb } from '@/lib/db'
import type { EncryptedRepository } from '@/lib/storage/encrypted-repository'
import { localDb as defaultLocalDb, type MyWorkHubLocalDB } from '@/lib/storage/local-db'
import type { EntityType, MigrationStatusRow } from '@/lib/storage/types'

export const LEGACY_MIGRATION_ID = 'legacy_v1'

export const LEGACY_LOCAL_STORAGE_KEYS = [
  'myworkhub.settings.v1',
  'myworkhub.calendar.events.v1',
  'myworkhub.learning.resources.v1',
  'myworkhub.myday.notes.v1',
  'myworkhub.myday.blocks.v1',
  'myworkhub.notifications.state.v1',
] as const

export type LegacyInventory = {
  totalRecords: number
  counts: Record<EntityType, number>
  malformedKeys: string[]
  recordsByType: Record<EntityType, Array<{ id: string } & Record<string, unknown>>>
}

function emptyCounts(): Record<EntityType, number> {
  return {
    task: 0,
    project: 0,
    inbox: 0,
    note: 0,
    client: 0,
    course: 0,
    skill: 0,
    study_session: 0,
    goal: 0,
    habit: 0,
    journal_entry: 0,
    calendar_event: 0,
    learning_resource: 0,
    daily_note: 0,
    time_block: 0,
    notification_state: 0,
    private_settings: 0,
  }
}

function emptyRecordsByType(): Record<EntityType, Array<{ id: string } & Record<string, unknown>>> {
  return {
    task: [],
    project: [],
    inbox: [],
    note: [],
    client: [],
    course: [],
    skill: [],
    study_session: [],
    goal: [],
    habit: [],
    journal_entry: [],
    calendar_event: [],
    learning_resource: [],
    daily_note: [],
    time_block: [],
    notification_state: [],
    private_settings: [],
  }
}

function readJsonStorage(
  storage: Pick<Storage, 'getItem'> | undefined,
  key: string,
  malformedKeys: string[],
): unknown | null {
  if (!storage) return null
  const raw = storage.getItem(key)
  if (!raw) return null
  try {
    return JSON.parse(raw)
  } catch {
    malformedKeys.push(key)
    return null
  }
}

export async function discoverLegacyInventory(
  legacyDb = defaultLegacyDb,
  storage: Pick<Storage, 'getItem'> | undefined = typeof localStorage !== 'undefined'
    ? localStorage
    : undefined,
): Promise<LegacyInventory> {
  const counts = emptyCounts()
  const recordsByType = emptyRecordsByType()
  const malformedKeys: string[] = []

  try {
    const [
      tasks,
      projects,
      inbox,
      notes,
      clients,
      courses,
      skills,
      studySessions,
      goals,
      habits,
      journalEntries,
    ] = await Promise.all([
      legacyDb.tasks.toArray(),
      legacyDb.projects.toArray(),
      legacyDb.inbox.toArray(),
      legacyDb.notes.toArray(),
      legacyDb.clients.toArray(),
      legacyDb.courses.toArray(),
      legacyDb.skills.toArray(),
      legacyDb.studySessions.toArray(),
      legacyDb.goals.toArray(),
      legacyDb.habits.toArray(),
      legacyDb.journalEntries.toArray(),
    ])

    recordsByType.task = tasks
    recordsByType.project = projects
    recordsByType.inbox = inbox
    recordsByType.note = notes
    recordsByType.client = clients
    recordsByType.course = courses
    recordsByType.skill = skills
    recordsByType.study_session = studySessions
    recordsByType.goal = goals
    recordsByType.habit = habits
    recordsByType.journal_entry = journalEntries
  } catch {
    // Legacy IndexedDB may not exist yet
  }

  const calEvents = readJsonStorage(storage, 'myworkhub.calendar.events.v1', malformedKeys)
  if (Array.isArray(calEvents)) {
    recordsByType.calendar_event = calEvents.filter(
      (item): item is { id: string } & Record<string, unknown> =>
        Boolean(item && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string'),
    )
  }

  const learningRes = readJsonStorage(storage, 'myworkhub.learning.resources.v1', malformedKeys)
  if (Array.isArray(learningRes)) {
    recordsByType.learning_resource = learningRes.filter(
      (item): item is { id: string } & Record<string, unknown> =>
        Boolean(item && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string'),
    )
  }

  const dailyNotes = readJsonStorage(storage, 'myworkhub.myday.notes.v1', malformedKeys)
  if (dailyNotes && typeof dailyNotes === 'object' && !Array.isArray(dailyNotes)) {
    recordsByType.daily_note = Object.entries(dailyNotes as Record<string, unknown>)
      .filter(([, text]) => typeof text === 'string' && text.length > 0)
      .map(([date, text]) => ({ id: date, date, content: text }))
  }

  const timeBlocks = readJsonStorage(storage, 'myworkhub.myday.blocks.v1', malformedKeys)
  if (timeBlocks && typeof timeBlocks === 'object' && !Array.isArray(timeBlocks)) {
    const flattened: Array<{ id: string } & Record<string, unknown>> = []
    for (const [date, blocks] of Object.entries(timeBlocks as Record<string, unknown>)) {
      if (!Array.isArray(blocks)) continue
      for (const blk of blocks) {
        if (blk && typeof blk === 'object' && typeof (blk as { id?: unknown }).id === 'string') {
          flattened.push({ ...(blk as { id: string } & Record<string, unknown>), date })
        }
      }
    }
    recordsByType.time_block = flattened
  }

  const notifState = readJsonStorage(storage, 'myworkhub.notifications.state.v1', malformedKeys)
  if (notifState && typeof notifState === 'object') {
    recordsByType.notification_state = [
      { id: 'default', ...(notifState as Record<string, unknown>) },
    ]
  }

  const settings = readJsonStorage(storage, 'myworkhub.settings.v1', malformedKeys)
  if (settings && typeof settings === 'object') {
    recordsByType.private_settings = [
      { id: 'default', ...(settings as Record<string, unknown>) },
    ]
  }

  let totalRecords = 0
  for (const type of Object.keys(recordsByType) as EntityType[]) {
    counts[type] = recordsByType[type].length
    totalRecords += counts[type]
  }

  return { totalRecords, counts, malformedKeys, recordsByType }
}

export function buildPreMigrationExportJson(inventory: LegacyInventory): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      source: 'myworkhub_legacy_plaintext',
      counts: inventory.counts,
      records: inventory.recordsByType,
    },
    null,
    2,
  )
}

export async function getLegacyMigrationStatus(
  localDb: MyWorkHubLocalDB = defaultLocalDb,
): Promise<MigrationStatusRow | null> {
  const row = await localDb.migration_status.get(LEGACY_MIGRATION_ID)
  return row ?? null
}

export async function migrateLegacyInventoryToWorkspace(input: {
  workspaceId: string
  inventory: LegacyInventory
  repository: EncryptedRepository
  localDb?: MyWorkHubLocalDB
}): Promise<MigrationStatusRow> {
  const localDb = input.localDb ?? defaultLocalDb
  const { workspaceId, inventory, repository } = input

  const inProgress: MigrationStatusRow = {
    id: LEGACY_MIGRATION_ID,
    source: 'myworkhub_legacy',
    status: 'in_progress',
    migratedCounts: {},
    error: null,
    updatedAt: new Date().toISOString(),
  }
  await localDb.migration_status.put(inProgress)

  try {
    const types = Object.keys(inventory.recordsByType) as EntityType[]
    for (const type of types) {
      const records = inventory.recordsByType[type]
      if (records.length > 0) {
        await repository.bulkPut(workspaceId, type, records, 1)
      }
    }

    // Read-back and count verification
    const verifiedCounts: Record<string, number> = {}
    for (const type of types) {
      const expected = inventory.counts[type]
      const actual = await repository.countByType(workspaceId, type)
      if (actual < expected) {
        throw new Error(
          `Migration count mismatch for ${type}: expected ${expected}, found ${actual}`,
        )
      }
      verifiedCounts[type] = actual
    }

    const completed: MigrationStatusRow = {
      id: LEGACY_MIGRATION_ID,
      source: 'myworkhub_legacy',
      status: 'completed',
      migratedCounts: verifiedCounts,
      error: null,
      updatedAt: new Date().toISOString(),
    }
    await localDb.migration_status.put(completed)
    return completed
  } catch (err) {
    // Safe rollback of partial encrypted records for this migration target
    await repository.clearWorkspaceRecords(workspaceId)
    const failed: MigrationStatusRow = {
      id: LEGACY_MIGRATION_ID,
      source: 'myworkhub_legacy',
      status: 'failed',
      migratedCounts: {},
      error: err instanceof Error ? err.message : 'Unknown migration error',
      updatedAt: new Date().toISOString(),
    }
    await localDb.migration_status.put(failed)
    throw err
  }
}

export async function clearLegacyPlaintextStorage(
  legacyDb = defaultLegacyDb,
  storage: Pick<Storage, 'removeItem'> | undefined = typeof localStorage !== 'undefined'
    ? localStorage
    : undefined,
): Promise<void> {
  for (const key of LEGACY_LOCAL_STORAGE_KEYS) {
    storage?.removeItem(key)
  }
  await legacyDb.delete()
}
