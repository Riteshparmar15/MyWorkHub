import Dexie, { type EntityTable } from 'dexie'
import {
  demoCourses,
  demoClients,
  demoGoals,
  demoHabits,
  demoJournal,
  demoSkills,
  demoStudySessions,
} from '@/data/life'
import { demoInbox, demoNotes, demoProjects, demoTasks } from '@/data/workspace'
import type {
  Client,
  Course,
  Goal,
  Habit,
  InboxItem,
  JournalEntry,
  Note,
  Project,
  Skill,
  StudySession,
  Task,
  WorkspaceSnapshot,
} from '@/types'

export const DB_NAME = 'myworkhub'
export const DB_VERSION = 1

type MetaRow = {
  key: string
  value: string
}

class MyWorkHubDB extends Dexie {
  tasks!: EntityTable<Task, 'id'>
  projects!: EntityTable<Project, 'id'>
  inbox!: EntityTable<InboxItem, 'id'>
  notes!: EntityTable<Note, 'id'>
  clients!: EntityTable<Client, 'id'>
  courses!: EntityTable<Course, 'id'>
  skills!: EntityTable<Skill, 'id'>
  studySessions!: EntityTable<StudySession, 'id'>
  goals!: EntityTable<Goal, 'id'>
  habits!: EntityTable<Habit, 'id'>
  journalEntries!: EntityTable<JournalEntry, 'id'>
  meta!: EntityTable<MetaRow, 'key'>

  constructor() {
    super(DB_NAME)
    this.version(DB_VERSION).stores({
      tasks: 'id, status, dueDate, projectId, updatedAt',
      projects: 'id, status, deadline, updatedAt',
      inbox: 'id, archived, createdAt',
      notes: 'id, pinned, category, updatedAt',
      clients: 'id, status, followUpDate, updatedAt',
      courses: 'id, status, category, updatedAt',
      skills: 'id, category',
      studySessions: 'id, date, courseId',
      goals: 'id, horizon, status, updatedAt',
      habits: 'id, frequency, updatedAt',
      journalEntries: 'id, date, category, updatedAt',
      meta: 'key',
    })
  }
}

export const db = new MyWorkHubDB()

export async function hasSeeded() {
  const row = await db.meta.get('seeded')
  return row?.value === 'true'
}

export async function seedDatabase() {
  await db.transaction(
    'rw',
    [
      db.tasks,
      db.projects,
      db.inbox,
      db.notes,
      db.clients,
      db.courses,
      db.skills,
      db.studySessions,
      db.goals,
      db.habits,
      db.journalEntries,
      db.meta,
    ],
    async () => {
      await Promise.all([
        db.tasks.clear(),
        db.projects.clear(),
        db.inbox.clear(),
        db.notes.clear(),
        db.clients.clear(),
        db.courses.clear(),
        db.skills.clear(),
        db.studySessions.clear(),
        db.goals.clear(),
        db.habits.clear(),
        db.journalEntries.clear(),
      ])
      await db.tasks.bulkAdd(demoTasks)
      await db.projects.bulkAdd(demoProjects)
      await db.inbox.bulkAdd(demoInbox)
      await db.notes.bulkAdd(demoNotes)
      await db.clients.bulkAdd(demoClients)
      await db.courses.bulkAdd(demoCourses)
      await db.skills.bulkAdd(demoSkills)
      await db.studySessions.bulkAdd(demoStudySessions)
      await db.goals.bulkAdd(demoGoals)
      await db.habits.bulkAdd(demoHabits)
      await db.journalEntries.bulkAdd(demoJournal)
      await db.meta.put({ key: 'seeded', value: 'true' })
      await db.meta.put({ key: 'schemaVersion', value: String(DB_VERSION) })
    },
  )
}

export async function loadWorkspaceSnapshot(): Promise<WorkspaceSnapshot> {
  const seeded = await hasSeeded()
  if (!seeded) {
    await db.meta.put({ key: 'seeded', value: 'true' })
    await db.meta.put({ key: 'schemaVersion', value: String(DB_VERSION) })
  }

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
    db.tasks.toArray(),
    db.projects.toArray(),
    db.inbox.toArray(),
    db.notes.toArray(),
    db.clients.toArray(),
    db.courses.toArray(),
    db.skills.toArray(),
    db.studySessions.toArray(),
    db.goals.toArray(),
    db.habits.toArray(),
    db.journalEntries.toArray(),
  ])

  return {
    version: DB_VERSION,
    exportedAt: new Date().toISOString(),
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
  }
}

export async function persistWorkspaceSnapshot(snapshot: WorkspaceSnapshot) {
  await db.transaction(
    'rw',
    [
      db.tasks,
      db.projects,
      db.inbox,
      db.notes,
      db.clients,
      db.courses,
      db.skills,
      db.studySessions,
      db.goals,
      db.habits,
      db.journalEntries,
      db.meta,
    ],
    async () => {
      await Promise.all([
        db.tasks.clear(),
        db.projects.clear(),
        db.inbox.clear(),
        db.notes.clear(),
        db.clients.clear(),
        db.courses.clear(),
        db.skills.clear(),
        db.studySessions.clear(),
        db.goals.clear(),
        db.habits.clear(),
        db.journalEntries.clear(),
      ])
      if (snapshot.tasks.length) await db.tasks.bulkAdd(snapshot.tasks)
      if (snapshot.projects.length) await db.projects.bulkAdd(snapshot.projects)
      if (snapshot.inbox.length) await db.inbox.bulkAdd(snapshot.inbox)
      if (snapshot.notes.length) await db.notes.bulkAdd(snapshot.notes)
      if (snapshot.clients.length) await db.clients.bulkAdd(snapshot.clients)
      if (snapshot.courses.length) await db.courses.bulkAdd(snapshot.courses)
      if (snapshot.skills.length) await db.skills.bulkAdd(snapshot.skills)
      if (snapshot.studySessions.length) await db.studySessions.bulkAdd(snapshot.studySessions)
      if (snapshot.goals.length) await db.goals.bulkAdd(snapshot.goals)
      if (snapshot.habits.length) await db.habits.bulkAdd(snapshot.habits)
      if (snapshot.journalEntries.length) {
        await db.journalEntries.bulkAdd(snapshot.journalEntries)
      }
      await db.meta.put({ key: 'seeded', value: 'true' })
      await db.meta.put({ key: 'schemaVersion', value: String(snapshot.version || DB_VERSION) })
      await db.meta.put({ key: 'updatedAt', value: new Date().toISOString() })
    },
  )
}
