import type { Priority } from '@/types'

export type AppSettings = {
  profileName: string
  profileEmail: string
  profileRole: string
  defaultTaskPriority: Priority
  notificationsEnabled: boolean
  emailDigest: boolean
  reminderSound: boolean
  compactMode: boolean
  showDemoBadges: boolean
}

export const SETTINGS_KEY = 'myworkhub.settings.v1'

export const defaultSettings: AppSettings = {
  profileName: 'Ritesh Parmar',
  profileEmail: 'ritesh@myworkhub.app',
  profileRole: 'Product Builder',
  defaultTaskPriority: 'medium',
  notificationsEnabled: true,
  emailDigest: false,
  reminderSound: true,
  compactMode: false,
  showDemoBadges: true,
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return defaultSettings
    return { ...defaultSettings, ...JSON.parse(raw) }
  } catch {
    return defaultSettings
  }
}

export function saveSettings(settings: AppSettings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
}
