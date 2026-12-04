import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { createLocalSnapshot } from '@/lib/backup/backup-service'
import { isFirebaseConfigured } from '@/lib/firebase'
import { defaultSettings, saveSettings, type AppSettings } from '@/lib/settings'
import { EncryptedRepository } from '@/lib/storage/encrypted-repository'
import { localDb } from '@/lib/storage/local-db'
import type { EntityType } from '@/lib/storage/types'
import {
  fetchAllCloudEntities,
  pushEntityToCloud,
  subscribeCloudEntities,
} from '@/lib/sync/firestore-sync'
import { createId, todayISO } from '@/lib/workspace-utils'
import { useAuth } from '@/providers/AuthProvider'
import type {
  CalendarEvent,
  Client,
  ClientDraft,
  Course,
  CourseDraft,
  Goal,
  GoalDraft,
  Habit,
  HabitDraft,
  InboxItem,
  InboxItemType,
  JournalDraft,
  JournalEntry,
  LearningResource,
  Note,
  NoteDraft,
  NotificationState,
  Priority,
  Project,
  ProjectDraft,
  Skill,
  StudySession,
  Task,
  TaskCategory,
  TaskDraft,
  TaskStatus,
  TimeBlock,
  WorkspaceSnapshot,
} from '@/types'

type DailyNoteRow = { id: string; date: string; content: string }
type TimeBlockRow = TimeBlock & { date: string }
type NotificationStateRow = NotificationState & { id: string }
type PrivateSettingsRow = AppSettings & { id: string }

type WorkspaceContextValue = {
  tasks: Task[]
  projects: Project[]
  inbox: InboxItem[]
  notes: Note[]
  clients: Client[]
  courses: Course[]
  skills: Skill[]
  studySessions: StudySession[]
  goals: Goal[]
  habits: Habit[]
  journalEntries: JournalEntry[]
  calendarEvents: CalendarEvent[]
  learningResources: LearningResource[]
  dailyNotes: Record<string, string>
  timeBlocks: Record<string, TimeBlock[]>
  notificationState: NotificationState
  privateSettings: AppSettings
  lastBackupAt: string | null
  lastBackupError: string | null
  addTask: (draft: TaskDraft) => Task
  updateTask: (id: string, patch: Partial<Task>) => void
  deleteTask: (id: string) => void
  toggleTaskComplete: (id: string) => void
  bulkUpdateTasks: (ids: string[], patch: Partial<Task>) => void
  bulkDeleteTasks: (ids: string[]) => void
  addProject: (draft: ProjectDraft) => Project
  updateProject: (id: string, patch: Partial<Project>) => void
  deleteProject: (id: string) => void
  captureInbox: (content: string, itemType?: InboxItemType) => InboxItem
  updateInboxItem: (id: string, patch: Partial<InboxItem>) => void
  convertInboxToTask: (
    id: string,
    options?: {
      priority?: Priority
      category?: TaskCategory
      projectId?: string | null
      clientId?: string | null
      dueDate?: string | null
    },
  ) => Task | null
  convertInboxToNote: (id: string) => Note | null
  archiveInboxItem: (id: string) => void
  unarchiveInboxItem: (id: string) => void
  deleteInboxItem: (id: string) => void
  bulkArchiveInbox: (ids: string[]) => void
  bulkDeleteInbox: (ids: string[]) => void
  addNote: (draft: NoteDraft) => Note
  updateNote: (id: string, patch: Partial<Note>) => void
  deleteNote: (id: string) => void
  toggleNotePin: (id: string) => void
  addClient: (draft: ClientDraft) => Client
  updateClient: (id: string, patch: Partial<Client>) => void
  deleteClient: (id: string) => void
  addCourse: (draft: CourseDraft) => Course
  updateCourse: (id: string, patch: Partial<Course>) => void
  deleteCourse: (id: string) => void
  addStudySession: (session: Omit<StudySession, 'id'>) => StudySession
  addGoal: (draft: GoalDraft) => Goal
  updateGoal: (id: string, patch: Partial<Goal>) => void
  deleteGoal: (id: string) => void
  addHabit: (draft: HabitDraft) => Habit
  updateHabit: (id: string, patch: Partial<Habit>) => void
  deleteHabit: (id: string) => void
  toggleHabitDate: (id: string, date?: string) => void
  addJournalEntry: (draft: JournalDraft) => JournalEntry
  updateJournalEntry: (id: string, patch: Partial<JournalEntry>) => void
  deleteJournalEntry: (id: string) => void
  addCalendarEvent: (event: Omit<CalendarEvent, 'id'>) => CalendarEvent
  updateCalendarEvent: (id: string, patch: Partial<CalendarEvent>) => void
  deleteCalendarEvent: (id: string) => void
  addLearningResource: (resource: Omit<LearningResource, 'id' | 'createdAt'>) => LearningResource
  updateLearningResource: (id: string, patch: Partial<LearningResource>) => void
  deleteLearningResource: (id: string) => void
  setDailyNote: (date: string, content: string) => void
  addTimeBlock: (date: string, block: Omit<TimeBlock, 'id'>) => TimeBlock
  removeTimeBlock: (date: string, blockId: string) => void
  markNotificationRead: (id: string) => void
  markAllNotificationsRead: (ids: string[]) => void
  dismissNotification: (id: string) => void
  updatePrivateSettings: (patch: Partial<AppSettings>) => void
  ready: boolean
  corruptedRecordCount: number
  loadError: string | null
  cloudSyncStatus: 'disabled' | 'syncing' | 'synced' | 'error'
  cloudSyncError: string | null
  replaceWorkspace: (snapshot: WorkspaceSnapshot) => void
  repository: EncryptedRepository | null
  triggerManualSnapshot: () => Promise<void>
  reloadFromStorage: () => Promise<void>
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)

function nowIso() {
  return new Date().toISOString()
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { activeWorkspace, activeKey, cipher } = useAuth()
  const workspaceId = activeWorkspace?.id ?? ''

  const repository = useMemo(
    () => (cipher ? new EncryptedRepository(localDb, cipher) : null),
    [cipher],
  )

  const [tasks, setTasks] = useState<Task[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [inbox, setInbox] = useState<InboxItem[]>([])
  const [notes, setNotes] = useState<Note[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [skills, setSkills] = useState<Skill[]>([])
  const [studySessions, setStudySessions] = useState<StudySession[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [habits, setHabits] = useState<Habit[]>([])
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([])
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([])
  const [learningResources, setLearningResources] = useState<LearningResource[]>([])
  const [dailyNotes, setDailyNotes] = useState<Record<string, string>>({})
  const [timeBlocks, setTimeBlocks] = useState<Record<string, TimeBlock[]>>({})
  const [notificationState, setNotificationState] = useState<NotificationState>({
    readIds: [],
    dismissedIds: [],
  })
  const [privateSettings, setPrivateSettings] = useState<AppSettings>(() => ({
    ...defaultSettings,
    profileName: activeWorkspace?.name || defaultSettings.profileName,
    profileEmail: activeWorkspace?.email || defaultSettings.profileEmail,
  }))
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null)
  const [lastBackupError, setLastBackupError] = useState<string | null>(null)
  const cloudUid =
    activeWorkspace?.authProvider === 'google' && isFirebaseConfigured
      ? (activeWorkspace.firebaseUid ?? null)
      : null
  const [cloudSyncStatus, setCloudSyncStatus] = useState<
    'disabled' | 'syncing' | 'synced' | 'error'
  >(cloudUid ? 'syncing' : 'disabled')
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null)

  const [ready, setReady] = useState(false)
  const [hydrated, setHydrated] = useState(false)
  const [corruptedRecordCount, setCorruptedRecordCount] = useState(0)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadNonce, setReloadNonce] = useState(0)
  const dirtyTypesRef = useRef<Set<EntityType>>(new Set())
  const persistTimer = useRef<number | null>(null)

  const reloadFromStorage = useCallback(async () => {
    dirtyTypesRef.current.clear()
    if (persistTimer.current) {
      window.clearTimeout(persistTimer.current)
      persistTimer.current = null
    }
    setReloadNonce((n) => n + 1)
  }, [])

  const markDirty = useCallback((...types: EntityType[]) => {
    for (const type of types) dirtyTypesRef.current.add(type)
  }, [])

  const applyEntityToState = useCallback((entityType: EntityType, items: unknown[]) => {
    switch (entityType) {
      case 'task':
        setTasks(items as Task[])
        break
      case 'project':
        setProjects(items as Project[])
        break
      case 'inbox':
        setInbox(items as InboxItem[])
        break
      case 'note':
        setNotes(items as Note[])
        break
      case 'client':
        setClients(items as Client[])
        break
      case 'course':
        setCourses(items as Course[])
        break
      case 'skill':
        setSkills(items as Skill[])
        break
      case 'study_session':
        setStudySessions(items as StudySession[])
        break
      case 'goal':
        setGoals(items as Goal[])
        break
      case 'habit':
        setHabits(items as Habit[])
        break
      case 'journal_entry':
        setJournalEntries(items as JournalEntry[])
        break
      case 'calendar_event':
        setCalendarEvents(items as CalendarEvent[])
        break
      case 'learning_resource':
        setLearningResources(items as LearningResource[])
        break
      case 'daily_note': {
        const notesMap: Record<string, string> = {}
        for (const row of items as DailyNoteRow[]) {
          if (row.date) notesMap[row.date] = row.content
        }
        setDailyNotes(notesMap)
        break
      }
      case 'time_block': {
        const blocksMap: Record<string, TimeBlock[]> = {}
        for (const row of items as TimeBlockRow[]) {
          const list = blocksMap[row.date] ?? []
          list.push({ id: row.id, title: row.title, start: row.start, end: row.end, type: row.type })
          blocksMap[row.date] = list
        }
        setTimeBlocks(blocksMap)
        break
      }
      case 'notification_state': {
        const first = (items as NotificationStateRow[])[0]
        if (first) {
          setNotificationState({
            readIds: first.readIds ?? [],
            dismissedIds: first.dismissedIds ?? [],
          })
        }
        break
      }
      case 'private_settings': {
        const first = (items as PrivateSettingsRow[])[0]
        if (first) {
          const merged = { ...defaultSettings, ...first }
          setPrivateSettings(merged)
          saveSettings(merged)
        }
        break
      }
    }
  }, [])

  // Load & decrypt all records for active workspace
  useEffect(() => {
    if (!repository || !workspaceId) return
    let cancelled = false

    void (async () => {
      try {
        setLoadError(null)
        const [
          resTasks,
          resProjects,
          resInbox,
          resNotes,
          resClients,
          resCourses,
          resSkills,
          resStudySessions,
          resGoals,
          resHabits,
          resJournal,
          resCalEvents,
          resResources,
          resDailyNotes,
          resTimeBlocks,
          loadedNotif,
          loadedSettings,
        ] = await Promise.all([
          repository.listByTypeSafe<Task>(workspaceId, 'task'),
          repository.listByTypeSafe<Project>(workspaceId, 'project'),
          repository.listByTypeSafe<InboxItem>(workspaceId, 'inbox'),
          repository.listByTypeSafe<Note>(workspaceId, 'note'),
          repository.listByTypeSafe<Client>(workspaceId, 'client'),
          repository.listByTypeSafe<Course>(workspaceId, 'course'),
          repository.listByTypeSafe<Skill>(workspaceId, 'skill'),
          repository.listByTypeSafe<StudySession>(workspaceId, 'study_session'),
          repository.listByTypeSafe<Goal>(workspaceId, 'goal'),
          repository.listByTypeSafe<Habit>(workspaceId, 'habit'),
          repository.listByTypeSafe<JournalEntry>(workspaceId, 'journal_entry'),
          repository.listByTypeSafe<CalendarEvent>(workspaceId, 'calendar_event'),
          repository.listByTypeSafe<LearningResource>(workspaceId, 'learning_resource'),
          repository.listByTypeSafe<DailyNoteRow>(workspaceId, 'daily_note'),
          repository.listByTypeSafe<TimeBlockRow>(workspaceId, 'time_block'),
          repository.getById<NotificationStateRow>(workspaceId, 'notification_state', 'default').catch(() => null),
          repository.getById<PrivateSettingsRow>(workspaceId, 'private_settings', 'default').catch(() => null),
        ])

        if (cancelled) return

        const totalCorrupted =
          resTasks.corruptedCount +
          resProjects.corruptedCount +
          resInbox.corruptedCount +
          resNotes.corruptedCount +
          resClients.corruptedCount +
          resCourses.corruptedCount +
          resSkills.corruptedCount +
          resStudySessions.corruptedCount +
          resGoals.corruptedCount +
          resHabits.corruptedCount +
          resJournal.corruptedCount +
          resCalEvents.corruptedCount +
          resResources.corruptedCount +
          resDailyNotes.corruptedCount +
          resTimeBlocks.corruptedCount

        setCorruptedRecordCount(totalCorrupted)

        const loadedTasks = resTasks.items
        const loadedProjects = resProjects.items
        const loadedInbox = resInbox.items
        const loadedNotes = resNotes.items
        const loadedClients = resClients.items
        const loadedCourses = resCourses.items
        const loadedSkills = resSkills.items
        const loadedStudySessions = resStudySessions.items
        const loadedGoals = resGoals.items
        const loadedHabits = resHabits.items
        const loadedJournal = resJournal.items
        const loadedCalEvents = resCalEvents.items
        const loadedResources = resResources.items
        const loadedDailyNotes = resDailyNotes.items
        const loadedTimeBlocks = resTimeBlocks.items

        setTasks(loadedTasks)
        setProjects(loadedProjects)
        setInbox(loadedInbox)
        setNotes(loadedNotes)
        setClients(loadedClients)
        setCourses(loadedCourses)
        setSkills(loadedSkills)
        setStudySessions(loadedStudySessions)
        setGoals(loadedGoals)
        setHabits(loadedHabits)
        setJournalEntries(loadedJournal)
        setCalendarEvents(loadedCalEvents)
        setLearningResources(loadedResources)

        const notesMap: Record<string, string> = {}
        for (const row of loadedDailyNotes) notesMap[row.date] = row.content
        setDailyNotes(notesMap)

        const blocksMap: Record<string, TimeBlock[]> = {}
        for (const row of loadedTimeBlocks) {
          const list = blocksMap[row.date] ?? []
          list.push({ id: row.id, title: row.title, start: row.start, end: row.end, type: row.type })
          blocksMap[row.date] = list
        }
        setTimeBlocks(blocksMap)

        if (loadedNotif) {
          setNotificationState({
            readIds: loadedNotif.readIds ?? [],
            dismissedIds: loadedNotif.dismissedIds ?? [],
          })
        }

        if (loadedSettings) {
          const merged = { ...defaultSettings, ...loadedSettings }
          setPrivateSettings(merged)
          saveSettings(merged)
        } else {
          const initial: AppSettings = {
            ...defaultSettings,
            profileName: activeWorkspace?.name || defaultSettings.profileName,
            profileEmail: activeWorkspace?.email || defaultSettings.profileEmail,
          }
          setPrivateSettings(initial)
        }

        if (cloudUid) {
          setCloudSyncStatus('syncing')
          try {
            const cloudEntities = await fetchAllCloudEntities(cloudUid)
            if (cancelled) return

            const localByType: Record<EntityType, { id: string }[]> = {
              task: loadedTasks,
              project: loadedProjects,
              inbox: loadedInbox,
              note: loadedNotes,
              client: loadedClients,
              course: loadedCourses,
              skill: loadedSkills,
              study_session: loadedStudySessions,
              goal: loadedGoals,
              habit: loadedHabits,
              journal_entry: loadedJournal,
              calendar_event: loadedCalEvents,
              learning_resource: loadedResources,
              daily_note: loadedDailyNotes,
              time_block: loadedTimeBlocks,
              notification_state: loadedNotif ? [loadedNotif] : [],
              private_settings: loadedSettings ? [loadedSettings] : [],
            }

            for (const type of Object.keys(localByType) as EntityType[]) {
              const cloudItems = cloudEntities[type]
              if (cloudItems !== undefined) {
                applyEntityToState(type, cloudItems)
                await localDb.encrypted_records
                  .where('[workspaceId+entityType]')
                  .equals([workspaceId, type])
                  .delete()
                if (cloudItems.length > 0) {
                  await repository.bulkPut(
                    workspaceId,
                    type,
                    cloudItems as { id: string }[],
                  )
                }
              } else if (localByType[type].length > 0) {
                await pushEntityToCloud(cloudUid, type, localByType[type])
              }
            }

            if (!cancelled) {
              setCloudSyncStatus('synced')
              setCloudSyncError(null)
            }
          } catch (err) {
            if (!cancelled) {
              setCloudSyncStatus('error')
              setCloudSyncError(
                err instanceof Error ? err.message : 'Cloud sync unavailable',
              )
            }
          }
        }

        setHydrated(true)
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : 'Failed to load encrypted workspace data',
          )
        }
      } finally {
        if (!cancelled) setReady(true)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [
    repository,
    workspaceId,
    activeWorkspace?.name,
    activeWorkspace?.email,
    cloudUid,
    applyEntityToState,
    reloadNonce,
  ])

  // Real-time Firestore listener for updates from other devices
  useEffect(() => {
    if (!hydrated || !cloudUid || !repository || !workspaceId) return

    const unsubscribe = subscribeCloudEntities(
      cloudUid,
      (entityType, items) => {
        applyEntityToState(entityType, items)
        void (async () => {
          try {
            await localDb.encrypted_records
              .where('[workspaceId+entityType]')
              .equals([workspaceId, entityType])
              .delete()
            if (items.length > 0) {
              await repository.bulkPut(
                workspaceId,
                entityType,
                items as { id: string }[],
              )
            }
            setCloudSyncStatus('synced')
            setCloudSyncError(null)
          } catch (err) {
            setCloudSyncStatus('error')
            setCloudSyncError(
              err instanceof Error ? err.message : 'Failed to cache cloud update',
            )
          }
        })()
      },
      (err) => {
        setCloudSyncStatus('error')
        setCloudSyncError(err.message)
      },
    )

    return () => {
      unsubscribe?.()
    }
  }, [hydrated, cloudUid, repository, workspaceId, applyEntityToState])

  // Persist dirty entity types to EncryptedRepository + create debounced automatic snapshot
  useEffect(() => {
    if (!hydrated || !repository || !workspaceId || !activeWorkspace || !activeKey) return
    if (dirtyTypesRef.current.size === 0) return

    if (persistTimer.current) window.clearTimeout(persistTimer.current)
    persistTimer.current = window.setTimeout(() => {
      const typesToSync = Array.from(dirtyTypesRef.current)
      dirtyTypesRef.current.clear()

      void (async () => {
        try {
          const rowsByType: Record<EntityType, { id: string }[]> = {
            task: tasks,
            project: projects,
            inbox,
            note: notes,
            client: clients,
            course: courses,
            skill: skills,
            study_session: studySessions,
            goal: goals,
            habit: habits,
            journal_entry: journalEntries,
            calendar_event: calendarEvents,
            learning_resource: learningResources,
            daily_note: Object.entries(dailyNotes)
              .filter(([, content]) => content.length > 0)
              .map(([date, content]) => ({ id: date, date, content })),
            time_block: Object.entries(timeBlocks).flatMap(([date, list]) =>
              list.map((blk) => ({ ...blk, date })),
            ),
            notification_state: [{ id: 'default', ...notificationState }],
            private_settings: [{ id: 'default', ...privateSettings }],
          }

          for (const type of typesToSync) {
            const rows = rowsByType[type]
            await repository.replaceByType(workspaceId, type, rows)

            if (cloudUid) {
              try {
                await pushEntityToCloud(cloudUid, type, rows)
                setCloudSyncStatus('synced')
                setCloudSyncError(null)
              } catch (syncErr) {
                setCloudSyncStatus('error')
                setCloudSyncError(
                  syncErr instanceof Error ? syncErr.message : 'Cloud sync failed',
                )
              }
            }
          }

          const { snapshot } = await createLocalSnapshot({
            workspace: activeWorkspace,
            key: activeKey,
            repository,
            localDb,
            auto: true,
          })
          setLastBackupAt(snapshot.createdAt)
          setLastBackupError(null)
        } catch (err) {
          setLastBackupError(
            err instanceof Error ? err.message : 'Automatic encrypted backup failed',
          )
        }
      })()
    }, 500)

    return () => {
      if (persistTimer.current) window.clearTimeout(persistTimer.current)
    }
  }, [
    hydrated,
    repository,
    workspaceId,
    cloudUid,
    activeWorkspace,
    activeKey,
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
    calendarEvents,
    learningResources,
    dailyNotes,
    timeBlocks,
    notificationState,
    privateSettings,
  ])

  const triggerManualSnapshot = useCallback(async () => {
    if (!repository || !activeWorkspace || !activeKey) return
    const { snapshot } = await createLocalSnapshot({
      workspace: activeWorkspace,
      key: activeKey,
      repository,
      localDb,
      auto: false,
    })
    setLastBackupAt(snapshot.createdAt)
    setLastBackupError(null)
  }, [repository, activeWorkspace, activeKey])

  const replaceWorkspace = useCallback(
    (snapshot: WorkspaceSnapshot) => {
      setTasks(snapshot.tasks ?? [])
      setProjects(snapshot.projects ?? [])
      setInbox(snapshot.inbox ?? [])
      setNotes(snapshot.notes ?? [])
      setClients(snapshot.clients ?? [])
      setCourses(snapshot.courses ?? [])
      setSkills(snapshot.skills ?? [])
      setStudySessions(snapshot.studySessions ?? [])
      setGoals(snapshot.goals ?? [])
      setHabits(snapshot.habits ?? [])
      setJournalEntries(snapshot.journalEntries ?? [])
      markDirty(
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
      )
    },
    [markDirty],
  )

  const addTask = useCallback(
    (draft: TaskDraft) => {
      const task: Task = {
        id: createId('task'),
        title: draft.title.trim(),
        description: draft.description.trim(),
        priority: draft.priority,
        status: draft.status,
        category: draft.category,
        projectId: draft.projectId,
        clientId: draft.clientId ?? null,
        dueDate: draft.dueDate,
        startDate: draft.startDate,
        myDay: draft.myDay ?? false,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      }
      setTasks((prev) => [task, ...prev])
      markDirty('task')
      return task
    },
    [markDirty],
  )

  const updateTask = useCallback(
    (id: string, patch: Partial<Task>) => {
      setTasks((prev) =>
        prev.map((task) =>
          task.id === id ? { ...task, ...patch, updatedAt: nowIso() } : task,
        ),
      )
      markDirty('task')
    },
    [markDirty],
  )

  const deleteTask = useCallback(
    (id: string) => {
      setTasks((prev) => prev.filter((task) => task.id !== id))
      markDirty('task')
    },
    [markDirty],
  )

  const toggleTaskComplete = useCallback(
    (id: string) => {
      setTasks((prev) =>
        prev.map((task) => {
          if (task.id !== id) return task
          const nextStatus: TaskStatus =
            task.status === 'completed' ? 'todo' : 'completed'
          return { ...task, status: nextStatus, updatedAt: nowIso() }
        }),
      )
      markDirty('task')
    },
    [markDirty],
  )

  const bulkUpdateTasks = useCallback(
    (ids: string[], patch: Partial<Task>) => {
      const set = new Set(ids)
      const now = nowIso()
      setTasks((prev) =>
        prev.map((task) => (set.has(task.id) ? { ...task, ...patch, updatedAt: now } : task)),
      )
      markDirty('task')
    },
    [markDirty],
  )

  const bulkDeleteTasks = useCallback(
    (ids: string[]) => {
      const set = new Set(ids)
      setTasks((prev) => prev.filter((task) => !set.has(task.id)))
      markDirty('task')
    },
    [markDirty],
  )

  const addProject = useCallback(
    (draft: ProjectDraft) => {
      const project: Project = {
        id: createId('proj'),
        name: draft.name.trim(),
        description: draft.description.trim(),
        category: draft.category,
        status: draft.status,
        priority: draft.priority,
        progress: draft.progress,
        startDate: draft.startDate,
        deadline: draft.deadline,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      }
      setProjects((prev) => [project, ...prev])
      markDirty('project')
      return project
    },
    [markDirty],
  )

  const updateProject = useCallback(
    (id: string, patch: Partial<Project>) => {
      setProjects((prev) =>
        prev.map((project) =>
          project.id === id ? { ...project, ...patch, updatedAt: nowIso() } : project,
        ),
      )
      markDirty('project')
    },
    [markDirty],
  )

  const deleteProject = useCallback(
    (id: string) => {
      setProjects((prev) => prev.filter((project) => project.id !== id))
      setTasks((prev) =>
        prev.map((task) =>
          task.projectId === id
            ? { ...task, projectId: null, updatedAt: nowIso() }
            : task,
        ),
      )
      markDirty('project', 'task')
    },
    [markDirty],
  )

  const captureInbox = useCallback(
    (content: string, itemType: InboxItemType = 'thought') => {
      const item: InboxItem = {
        id: createId('inbox'),
        content: content.trim(),
        createdAt: nowIso(),
        itemType,
        priority: null,
        category: null,
        projectId: null,
        dueDate: null,
        archived: false,
      }
      setInbox((prev) => [item, ...prev])
      markDirty('inbox')
      return item
    },
    [markDirty],
  )

  const updateInboxItem = useCallback(
    (id: string, patch: Partial<InboxItem>) => {
      setInbox((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)))
      markDirty('inbox')
    },
    [markDirty],
  )

  const convertInboxToTask = useCallback(
    (
      id: string,
      options?: {
        priority?: Priority
        category?: TaskCategory
        projectId?: string | null
        clientId?: string | null
        dueDate?: string | null
      },
    ) => {
      const item = inbox.find((entry) => entry.id === id)
      if (!item) return null

      const task = addTask({
        title: item.content,
        description: 'Converted from Inbox',
        priority: options?.priority ?? item.priority ?? 'medium',
        status: 'todo',
        category: options?.category ?? item.category ?? 'Personal',
        projectId: options?.projectId ?? item.projectId,
        clientId: options?.clientId ?? null,
        dueDate: options?.dueDate ?? item.dueDate ?? null,
        startDate: null,
        myDay: true,
      })

      setInbox((prev) => prev.filter((entry) => entry.id !== id))
      markDirty('inbox', 'task')
      return task
    },
    [addTask, inbox, markDirty],
  )

  const archiveInboxItem = useCallback(
    (id: string) => {
      setInbox((prev) =>
        prev.map((item) => (item.id === id ? { ...item, archived: true } : item)),
      )
      markDirty('inbox')
    },
    [markDirty],
  )

  const unarchiveInboxItem = useCallback(
    (id: string) => {
      setInbox((prev) =>
        prev.map((item) => (item.id === id ? { ...item, archived: false } : item)),
      )
      markDirty('inbox')
    },
    [markDirty],
  )

  const deleteInboxItem = useCallback(
    (id: string) => {
      setInbox((prev) => prev.filter((item) => item.id !== id))
      markDirty('inbox')
    },
    [markDirty],
  )

  const bulkArchiveInbox = useCallback(
    (ids: string[]) => {
      const set = new Set(ids)
      setInbox((prev) =>
        prev.map((item) => (set.has(item.id) ? { ...item, archived: true } : item)),
      )
      markDirty('inbox')
    },
    [markDirty],
  )

  const bulkDeleteInbox = useCallback(
    (ids: string[]) => {
      const set = new Set(ids)
      setInbox((prev) => prev.filter((item) => !set.has(item.id)))
      markDirty('inbox')
    },
    [markDirty],
  )

  const addNote = useCallback(
    (draft: NoteDraft) => {
      const note: Note = {
        id: createId('note'),
        title: draft.title.trim() || 'Untitled note',
        content: draft.content,
        category: draft.category,
        tags: draft.tags.map((tag) => tag.trim()).filter(Boolean),
        pinned: draft.pinned,
        projectId: draft.projectId ?? null,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      }
      setNotes((prev) => [note, ...prev])
      markDirty('note')
      return note
    },
    [markDirty],
  )

  const convertInboxToNote = useCallback(
    (id: string) => {
      const item = inbox.find((entry) => entry.id === id)
      if (!item) return null

      const title = item.content.split('\n')[0]?.slice(0, 60) || 'Inbox note'
      const note = addNote({
        title,
        content: item.content,
        category: item.itemType === 'idea' ? 'Ideas' : 'Work',
        tags: ['inbox'],
        pinned: false,
      })

      setInbox((prev) => prev.filter((entry) => entry.id !== id))
      markDirty('inbox', 'note')
      return note
    },
    [addNote, inbox, markDirty],
  )

  const updateNote = useCallback(
    (id: string, patch: Partial<Note>) => {
      setNotes((prev) =>
        prev.map((note) =>
          note.id === id ? { ...note, ...patch, updatedAt: nowIso() } : note,
        ),
      )
      markDirty('note')
    },
    [markDirty],
  )

  const deleteNote = useCallback(
    (id: string) => {
      setNotes((prev) => prev.filter((note) => note.id !== id))
      markDirty('note')
    },
    [markDirty],
  )

  const toggleNotePin = useCallback(
    (id: string) => {
      setNotes((prev) =>
        prev.map((note) =>
          note.id === id
            ? { ...note, pinned: !note.pinned, updatedAt: nowIso() }
            : note,
        ),
      )
      markDirty('note')
    },
    [markDirty],
  )

  const addClient = useCallback(
    (draft: ClientDraft) => {
      const client: Client = {
        id: createId('client'),
        name: draft.name.trim(),
        businessName: draft.businessName.trim(),
        email: draft.email.trim(),
        phone: draft.phone.trim(),
        website: draft.website.trim(),
        status: draft.status,
        leadSource: draft.leadSource.trim(),
        followUpDate: draft.followUpDate,
        notes: draft.notes.trim(),
        projectIds: draft.projectIds,
        contactHistory: draft.contactHistory ?? [],
        createdAt: nowIso(),
        updatedAt: nowIso(),
      }
      setClients((prev) => [client, ...prev])
      markDirty('client')
      return client
    },
    [markDirty],
  )

  const updateClient = useCallback(
    (id: string, patch: Partial<Client>) => {
      setClients((prev) =>
        prev.map((client) =>
          client.id === id ? { ...client, ...patch, updatedAt: nowIso() } : client,
        ),
      )
      markDirty('client')
    },
    [markDirty],
  )

  const deleteClient = useCallback(
    (id: string) => {
      setClients((prev) => prev.filter((client) => client.id !== id))
      setTasks((prev) =>
        prev.map((task) =>
          task.clientId === id
            ? { ...task, clientId: null, updatedAt: nowIso() }
            : task,
        ),
      )
      markDirty('client', 'task')
    },
    [markDirty],
  )

  const addCourse = useCallback(
    (draft: CourseDraft) => {
      const course: Course = {
        id: createId('course'),
        ...draft,
        title: draft.title.trim(),
        notes: draft.notes.trim(),
        createdAt: nowIso(),
        updatedAt: nowIso(),
      }
      setCourses((prev) => [course, ...prev])
      markDirty('course')
      return course
    },
    [markDirty],
  )

  const updateCourse = useCallback(
    (id: string, patch: Partial<Course>) => {
      setCourses((prev) =>
        prev.map((course) =>
          course.id === id ? { ...course, ...patch, updatedAt: nowIso() } : course,
        ),
      )
      markDirty('course')
    },
    [markDirty],
  )

  const deleteCourse = useCallback(
    (id: string) => {
      setCourses((prev) => prev.filter((course) => course.id !== id))
      markDirty('course')
    },
    [markDirty],
  )

  const addStudySession = useCallback(
    (session: Omit<StudySession, 'id'>) => {
      const next: StudySession = { ...session, id: createId('study') }
      setStudySessions((prev) => [next, ...prev])
      markDirty('study_session')
      return next
    },
    [markDirty],
  )

  const addGoal = useCallback(
    (draft: GoalDraft) => {
      const goal: Goal = {
        id: createId('goal'),
        ...draft,
        title: draft.title.trim(),
        description: draft.description.trim(),
        createdAt: nowIso(),
        updatedAt: nowIso(),
      }
      setGoals((prev) => [goal, ...prev])
      markDirty('goal')
      return goal
    },
    [markDirty],
  )

  const updateGoal = useCallback(
    (id: string, patch: Partial<Goal>) => {
      setGoals((prev) =>
        prev.map((goal) =>
          goal.id === id ? { ...goal, ...patch, updatedAt: nowIso() } : goal,
        ),
      )
      markDirty('goal')
    },
    [markDirty],
  )

  const deleteGoal = useCallback(
    (id: string) => {
      setGoals((prev) => prev.filter((goal) => goal.id !== id))
      markDirty('goal')
    },
    [markDirty],
  )

  const addHabit = useCallback(
    (draft: HabitDraft) => {
      const habit: Habit = {
        id: createId('habit'),
        title: draft.title.trim(),
        frequency: draft.frequency,
        streak: 0,
        completedDates: [],
        createdAt: nowIso(),
        updatedAt: nowIso(),
      }
      setHabits((prev) => [habit, ...prev])
      markDirty('habit')
      return habit
    },
    [markDirty],
  )

  const updateHabit = useCallback(
    (id: string, patch: Partial<Habit>) => {
      setHabits((prev) =>
        prev.map((habit) =>
          habit.id === id ? { ...habit, ...patch, updatedAt: nowIso() } : habit,
        ),
      )
      markDirty('habit')
    },
    [markDirty],
  )

  const deleteHabit = useCallback(
    (id: string) => {
      setHabits((prev) => prev.filter((habit) => habit.id !== id))
      markDirty('habit')
    },
    [markDirty],
  )

  const toggleHabitDate = useCallback(
    (id: string, date = todayISO()) => {
      setHabits((prev) =>
        prev.map((habit) => {
          if (habit.id !== id) return habit
          const exists = habit.completedDates.includes(date)
          const completedDates = exists
            ? habit.completedDates.filter((item) => item !== date)
            : [...habit.completedDates, date].sort()
          const streak = exists ? Math.max(0, habit.streak - 1) : habit.streak + 1
          return { ...habit, completedDates, streak, updatedAt: nowIso() }
        }),
      )
      markDirty('habit')
    },
    [markDirty],
  )

  const addJournalEntry = useCallback(
    (draft: JournalDraft) => {
      const entry: JournalEntry = {
        id: createId('journal'),
        ...draft,
        workDescription: draft.workDescription.trim(),
        achievements: draft.achievements.trim(),
        challenges: draft.challenges.trim(),
        notes: draft.notes.trim(),
        createdAt: nowIso(),
        updatedAt: nowIso(),
      }
      setJournalEntries((prev) => [entry, ...prev])
      markDirty('journal_entry')
      return entry
    },
    [markDirty],
  )

  const updateJournalEntry = useCallback(
    (id: string, patch: Partial<JournalEntry>) => {
      setJournalEntries((prev) =>
        prev.map((entry) =>
          entry.id === id ? { ...entry, ...patch, updatedAt: nowIso() } : entry,
        ),
      )
      markDirty('journal_entry')
    },
    [markDirty],
  )

  const deleteJournalEntry = useCallback(
    (id: string) => {
      setJournalEntries((prev) => prev.filter((entry) => entry.id !== id))
      markDirty('journal_entry')
    },
    [markDirty],
  )

  const addCalendarEvent = useCallback(
    (draft: Omit<CalendarEvent, 'id'>) => {
      const next: CalendarEvent = { ...draft, id: createId('cal') }
      setCalendarEvents((prev) => [next, ...prev])
      markDirty('calendar_event')
      return next
    },
    [markDirty],
  )

  const updateCalendarEvent = useCallback(
    (id: string, patch: Partial<CalendarEvent>) => {
      setCalendarEvents((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      )
      markDirty('calendar_event')
    },
    [markDirty],
  )

  const deleteCalendarEvent = useCallback(
    (id: string) => {
      setCalendarEvents((prev) => prev.filter((item) => item.id !== id))
      markDirty('calendar_event')
    },
    [markDirty],
  )

  const addLearningResource = useCallback(
    (draft: Omit<LearningResource, 'id' | 'createdAt'>) => {
      const next: LearningResource = {
        ...draft,
        id: createId('res'),
        createdAt: nowIso(),
      }
      setLearningResources((prev) => [next, ...prev])
      markDirty('learning_resource')
      return next
    },
    [markDirty],
  )

  const updateLearningResource = useCallback(
    (id: string, patch: Partial<LearningResource>) => {
      setLearningResources((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      )
      markDirty('learning_resource')
    },
    [markDirty],
  )

  const deleteLearningResource = useCallback(
    (id: string) => {
      setLearningResources((prev) => prev.filter((item) => item.id !== id))
      markDirty('learning_resource')
    },
    [markDirty],
  )

  const setDailyNote = useCallback(
    (date: string, content: string) => {
      setDailyNotes((prev) => ({ ...prev, [date]: content }))
      markDirty('daily_note')
    },
    [markDirty],
  )

  const addTimeBlock = useCallback(
    (date: string, block: Omit<TimeBlock, 'id'>) => {
      const next: TimeBlock = { ...block, id: createId('blk') }
      setTimeBlocks((prev) => ({
        ...prev,
        [date]: [...(prev[date] ?? []), next].sort((a, b) => a.start.localeCompare(b.start)),
      }))
      markDirty('time_block')
      return next
    },
    [markDirty],
  )

  const removeTimeBlock = useCallback(
    (date: string, blockId: string) => {
      setTimeBlocks((prev) => ({
        ...prev,
        [date]: (prev[date] ?? []).filter((b) => b.id !== blockId),
      }))
      markDirty('time_block')
    },
    [markDirty],
  )

  const markNotificationRead = useCallback(
    (id: string) => {
      setNotificationState((prev) =>
        prev.readIds.includes(id) ? prev : { ...prev, readIds: [...prev.readIds, id] },
      )
      markDirty('notification_state')
    },
    [markDirty],
  )

  const markAllNotificationsRead = useCallback(
    (ids: string[]) => {
      setNotificationState((prev) => ({
        ...prev,
        readIds: Array.from(new Set([...prev.readIds, ...ids])),
      }))
      markDirty('notification_state')
    },
    [markDirty],
  )

  const dismissNotification = useCallback(
    (id: string) => {
      setNotificationState((prev) => ({
        ...prev,
        dismissedIds: prev.dismissedIds.includes(id)
          ? prev.dismissedIds
          : [...prev.dismissedIds, id],
      }))
      markDirty('notification_state')
    },
    [markDirty],
  )

  const updatePrivateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      setPrivateSettings((prev) => {
        const next = { ...prev, ...patch }
        saveSettings(next)
        return next
      })
      markDirty('private_settings')
    },
    [markDirty],
  )

  const value = useMemo(
    () => ({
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
      calendarEvents,
      learningResources,
      dailyNotes,
      timeBlocks,
      notificationState,
      privateSettings,
      lastBackupAt,
      lastBackupError,
      addTask,
      updateTask,
      deleteTask,
      toggleTaskComplete,
      bulkUpdateTasks,
      bulkDeleteTasks,
      addProject,
      updateProject,
      deleteProject,
      captureInbox,
      updateInboxItem,
      convertInboxToTask,
      convertInboxToNote,
      archiveInboxItem,
      unarchiveInboxItem,
      deleteInboxItem,
      bulkArchiveInbox,
      bulkDeleteInbox,
      addNote,
      updateNote,
      deleteNote,
      toggleNotePin,
      addClient,
      updateClient,
      deleteClient,
      addCourse,
      updateCourse,
      deleteCourse,
      addStudySession,
      addGoal,
      updateGoal,
      deleteGoal,
      addHabit,
      updateHabit,
      deleteHabit,
      toggleHabitDate,
      addJournalEntry,
      updateJournalEntry,
      deleteJournalEntry,
      addCalendarEvent,
      updateCalendarEvent,
      deleteCalendarEvent,
      addLearningResource,
      updateLearningResource,
      deleteLearningResource,
      setDailyNote,
      addTimeBlock,
      removeTimeBlock,
      markNotificationRead,
      markAllNotificationsRead,
      dismissNotification,
      updatePrivateSettings,
      ready,
      corruptedRecordCount,
      loadError,
      cloudSyncStatus,
      cloudSyncError,
      replaceWorkspace,
      repository,
      triggerManualSnapshot,
      reloadFromStorage,
    }),
    [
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
      calendarEvents,
      learningResources,
      dailyNotes,
      timeBlocks,
      notificationState,
      privateSettings,
      lastBackupAt,
      lastBackupError,
      addTask,
      updateTask,
      deleteTask,
      toggleTaskComplete,
      bulkUpdateTasks,
      bulkDeleteTasks,
      addProject,
      updateProject,
      deleteProject,
      captureInbox,
      updateInboxItem,
      convertInboxToTask,
      convertInboxToNote,
      archiveInboxItem,
      unarchiveInboxItem,
      deleteInboxItem,
      bulkArchiveInbox,
      bulkDeleteInbox,
      addNote,
      updateNote,
      deleteNote,
      toggleNotePin,
      addClient,
      updateClient,
      deleteClient,
      addCourse,
      updateCourse,
      deleteCourse,
      addStudySession,
      addGoal,
      updateGoal,
      deleteGoal,
      addHabit,
      updateHabit,
      deleteHabit,
      toggleHabitDate,
      addJournalEntry,
      updateJournalEntry,
      deleteJournalEntry,
      addCalendarEvent,
      updateCalendarEvent,
      deleteCalendarEvent,
      addLearningResource,
      updateLearningResource,
      deleteLearningResource,
      setDailyNote,
      addTimeBlock,
      removeTimeBlock,
      markNotificationRead,
      markAllNotificationsRead,
      dismissNotification,
      updatePrivateSettings,
      ready,
      corruptedRecordCount,
      loadError,
      cloudSyncStatus,
      cloudSyncError,
      replaceWorkspace,
      repository,
      triggerManualSnapshot,
      reloadFromStorage,
    ],
  )

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext)
  if (!context) {
    throw new Error('useWorkspace must be used within WorkspaceProvider')
  }
  return context
}
