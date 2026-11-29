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
import { loadWorkspaceSnapshot, persistWorkspaceSnapshot } from '@/lib/db'
import { createId, todayISO } from '@/lib/workspace-utils'
import type {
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
  Note,
  NoteDraft,
  Priority,
  Project,
  ProjectDraft,
  Skill,
  StudySession,
  Task,
  TaskCategory,
  TaskDraft,
  TaskStatus,
  WorkspaceSnapshot,
} from '@/types'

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
  ready: boolean
  replaceWorkspace: (snapshot: WorkspaceSnapshot) => void
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)

function nowIso() {
  return new Date().toISOString()
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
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
  const [ready, setReady] = useState(true)
  const [hydrated, setHydrated] = useState(false)
  const persistTimer = useRef<number | null>(null)

  useEffect(() => {
    let cancelled = false

    void (async () => {
      try {
        const snapshot = await loadWorkspaceSnapshot()
        if (cancelled) return
        setTasks(snapshot.tasks)
        setProjects(snapshot.projects)
        setInbox(snapshot.inbox)
        setNotes(snapshot.notes)
        setClients(snapshot.clients)
        setCourses(snapshot.courses)
        setSkills(snapshot.skills)
        setStudySessions(snapshot.studySessions)
        setGoals(snapshot.goals)
        setHabits(snapshot.habits)
        setJournalEntries(snapshot.journalEntries)
        setHydrated(true)
      } catch {
        // Keep in-memory demo seed if IndexedDB is unavailable without overwriting stored DB.
      } finally {
        if (!cancelled) {
          setReady(true)
        }
      }
    })()

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!hydrated) return
    if (persistTimer.current) window.clearTimeout(persistTimer.current)
    persistTimer.current = window.setTimeout(() => {
      void persistWorkspaceSnapshot({
        version: 1,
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
      }).catch(() => {
        // Persistence is best-effort in restricted environments.
      })
    }, 500)
    return () => {
      if (persistTimer.current) window.clearTimeout(persistTimer.current)
    }
  }, [
    hydrated,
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
  ])

  const replaceWorkspace = useCallback((snapshot: WorkspaceSnapshot) => {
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
  }, [])

  const addTask = useCallback((draft: TaskDraft) => {
    const task: Task = {
      id: createId('task'),
      title: draft.title.trim(),
      description: draft.description.trim(),
      priority: draft.priority,
      status: draft.status,
      category: draft.category,
      projectId: draft.projectId,
      dueDate: draft.dueDate,
      startDate: draft.startDate,
      myDay: draft.myDay ?? false,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    }
    setTasks((prev) => [task, ...prev])
    return task
  }, [])

  const updateTask = useCallback((id: string, patch: Partial<Task>) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, ...patch, updatedAt: nowIso() } : task,
      ),
    )
  }, [])

  const deleteTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((task) => task.id !== id))
  }, [])

  const toggleTaskComplete = useCallback((id: string) => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== id) return task
        const nextStatus: TaskStatus =
          task.status === 'completed' ? 'todo' : 'completed'
        return { ...task, status: nextStatus, updatedAt: nowIso() }
      }),
    )
  }, [])

  const bulkUpdateTasks = useCallback((ids: string[], patch: Partial<Task>) => {
    const set = new Set(ids)
    const now = nowIso()
    setTasks((prev) =>
      prev.map((task) => (set.has(task.id) ? { ...task, ...patch, updatedAt: now } : task)),
    )
  }, [])

  const bulkDeleteTasks = useCallback((ids: string[]) => {
    const set = new Set(ids)
    setTasks((prev) => prev.filter((task) => !set.has(task.id)))
  }, [])

  const addProject = useCallback((draft: ProjectDraft) => {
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
    return project
  }, [])

  const updateProject = useCallback((id: string, patch: Partial<Project>) => {
    setProjects((prev) =>
      prev.map((project) =>
        project.id === id ? { ...project, ...patch, updatedAt: nowIso() } : project,
      ),
    )
  }, [])

  const deleteProject = useCallback((id: string) => {
    setProjects((prev) => prev.filter((project) => project.id !== id))
    setTasks((prev) =>
      prev.map((task) =>
        task.projectId === id
          ? { ...task, projectId: null, updatedAt: nowIso() }
          : task,
      ),
    )
  }, [])

  const captureInbox = useCallback((content: string, itemType: InboxItemType = 'thought') => {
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
    return item
  }, [])

  const updateInboxItem = useCallback((id: string, patch: Partial<InboxItem>) => {
    setInbox((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)))
  }, [])

  const convertInboxToTask = useCallback(
    (
      id: string,
      options?: {
        priority?: Priority
        category?: TaskCategory
        projectId?: string | null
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
        dueDate: options?.dueDate ?? item.dueDate ?? null,
        startDate: null,
        myDay: true,
      })

      setInbox((prev) => prev.filter((entry) => entry.id !== id))
      return task
    },
    [addTask, inbox],
  )

  const archiveInboxItem = useCallback((id: string) => {
    setInbox((prev) =>
      prev.map((item) => (item.id === id ? { ...item, archived: true } : item)),
    )
  }, [])

  const unarchiveInboxItem = useCallback((id: string) => {
    setInbox((prev) =>
      prev.map((item) => (item.id === id ? { ...item, archived: false } : item)),
    )
  }, [])

  const deleteInboxItem = useCallback((id: string) => {
    setInbox((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const bulkArchiveInbox = useCallback((ids: string[]) => {
    const set = new Set(ids)
    setInbox((prev) =>
      prev.map((item) => (set.has(item.id) ? { ...item, archived: true } : item)),
    )
  }, [])

  const bulkDeleteInbox = useCallback((ids: string[]) => {
    const set = new Set(ids)
    setInbox((prev) => prev.filter((item) => !set.has(item.id)))
  }, [])

  const addNote = useCallback((draft: NoteDraft) => {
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
    return note
  }, [])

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
      return note
    },
    [addNote, inbox],
  )

  const updateNote = useCallback((id: string, patch: Partial<Note>) => {
    setNotes((prev) =>
      prev.map((note) =>
        note.id === id ? { ...note, ...patch, updatedAt: nowIso() } : note,
      ),
    )
  }, [])

  const deleteNote = useCallback((id: string) => {
    setNotes((prev) => prev.filter((note) => note.id !== id))
  }, [])

  const toggleNotePin = useCallback((id: string) => {
    setNotes((prev) =>
      prev.map((note) =>
        note.id === id
          ? { ...note, pinned: !note.pinned, updatedAt: nowIso() }
          : note,
      ),
    )
  }, [])

  const addClient = useCallback((draft: ClientDraft) => {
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
    return client
  }, [])

  const updateClient = useCallback((id: string, patch: Partial<Client>) => {
    setClients((prev) =>
      prev.map((client) =>
        client.id === id ? { ...client, ...patch, updatedAt: nowIso() } : client,
      ),
    )
  }, [])

  const deleteClient = useCallback((id: string) => {
    setClients((prev) => prev.filter((client) => client.id !== id))
  }, [])

  const addCourse = useCallback((draft: CourseDraft) => {
    const course: Course = {
      id: createId('course'),
      ...draft,
      title: draft.title.trim(),
      notes: draft.notes.trim(),
      createdAt: nowIso(),
      updatedAt: nowIso(),
    }
    setCourses((prev) => [course, ...prev])
    return course
  }, [])

  const updateCourse = useCallback((id: string, patch: Partial<Course>) => {
    setCourses((prev) =>
      prev.map((course) =>
        course.id === id ? { ...course, ...patch, updatedAt: nowIso() } : course,
      ),
    )
  }, [])

  const deleteCourse = useCallback((id: string) => {
    setCourses((prev) => prev.filter((course) => course.id !== id))
  }, [])

  const addStudySession = useCallback((session: Omit<StudySession, 'id'>) => {
    const next: StudySession = { ...session, id: createId('study') }
    setStudySessions((prev) => [next, ...prev])
    return next
  }, [])

  const addGoal = useCallback((draft: GoalDraft) => {
    const goal: Goal = {
      id: createId('goal'),
      ...draft,
      title: draft.title.trim(),
      description: draft.description.trim(),
      createdAt: nowIso(),
      updatedAt: nowIso(),
    }
    setGoals((prev) => [goal, ...prev])
    return goal
  }, [])

  const updateGoal = useCallback((id: string, patch: Partial<Goal>) => {
    setGoals((prev) =>
      prev.map((goal) =>
        goal.id === id ? { ...goal, ...patch, updatedAt: nowIso() } : goal,
      ),
    )
  }, [])

  const deleteGoal = useCallback((id: string) => {
    setGoals((prev) => prev.filter((goal) => goal.id !== id))
  }, [])

  const addHabit = useCallback((draft: HabitDraft) => {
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
    return habit
  }, [])

  const updateHabit = useCallback((id: string, patch: Partial<Habit>) => {
    setHabits((prev) =>
      prev.map((habit) =>
        habit.id === id ? { ...habit, ...patch, updatedAt: nowIso() } : habit,
      ),
    )
  }, [])

  const deleteHabit = useCallback((id: string) => {
    setHabits((prev) => prev.filter((habit) => habit.id !== id))
  }, [])

  const toggleHabitDate = useCallback((id: string, date = todayISO()) => {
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
  }, [])

  const addJournalEntry = useCallback((draft: JournalDraft) => {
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
    return entry
  }, [])

  const updateJournalEntry = useCallback((id: string, patch: Partial<JournalEntry>) => {
    setJournalEntries((prev) =>
      prev.map((entry) =>
        entry.id === id ? { ...entry, ...patch, updatedAt: nowIso() } : entry,
      ),
    )
  }, [])

  const deleteJournalEntry = useCallback((id: string) => {
    setJournalEntries((prev) => prev.filter((entry) => entry.id !== id))
  }, [])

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
      ready,
      replaceWorkspace,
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
      ready,
      replaceWorkspace,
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
