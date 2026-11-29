import { localDb, type MyWorkHubLocalDB } from '@/lib/storage/local-db'

export class PreferencesStore {
  private readonly db: MyWorkHubLocalDB

  constructor(db: MyWorkHubLocalDB = localDb) {
    this.db = db
  }

  async get(key: string): Promise<string | null> {
    const row = await this.db.app_preferences.get(key)
    return row?.value ?? null
  }

  async set(key: string, value: string): Promise<void> {
    await this.db.app_preferences.put({ key, value })
  }

  async remove(key: string): Promise<void> {
    await this.db.app_preferences.delete(key)
  }
}

export const preferencesStore = new PreferencesStore()
