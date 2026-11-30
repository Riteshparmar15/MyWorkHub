import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore'
import { getFirebaseDb } from '@/lib/firebase'
import type { EntityType } from '@/lib/storage/types'

export const SYNC_CLIENT_ID =
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `client_${Math.random().toString(36).slice(2)}`

type CloudEntityDoc = {
  entityType: EntityType
  items: unknown[]
  updatedAt: string
  updatedBy: string
}

function sanitizeForFirestore<T>(data: T): T {
  // Firestore rejects `undefined` property values; JSON round-trip strips them cleanly.
  return JSON.parse(JSON.stringify(data)) as T
}

export async function pushEntityToCloud(
  uid: string,
  entityType: EntityType,
  items: unknown[],
): Promise<void> {
  const db = getFirebaseDb()
  if (!db || !uid) return

  const ref = doc(db, 'users', uid, 'entities', entityType)
  const payload: CloudEntityDoc = {
    entityType,
    items: sanitizeForFirestore(items),
    updatedAt: new Date().toISOString(),
    updatedBy: SYNC_CLIENT_ID,
  }
  await setDoc(ref, payload)
}

export async function fetchAllCloudEntities(
  uid: string,
): Promise<Partial<Record<EntityType, unknown[]>>> {
  const db = getFirebaseDb()
  if (!db || !uid) return {}

  const snapshot = await getDocs(collection(db, 'users', uid, 'entities'))
  const result: Partial<Record<EntityType, unknown[]>> = {}

  snapshot.forEach((docSnap) => {
    const data = docSnap.data() as Partial<CloudEntityDoc>
    const entityType = (data.entityType ?? docSnap.id) as EntityType
    if (Array.isArray(data.items)) {
      result[entityType] = data.items
    }
  })

  return result
}

export function subscribeCloudEntities(
  uid: string,
  onRemoteUpdate: (entityType: EntityType, items: unknown[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe | null {
  const db = getFirebaseDb()
  if (!db || !uid) return null

  return onSnapshot(
    collection(db, 'users', uid, 'entities'),
    (snapshot) => {
      if (snapshot.metadata.hasPendingWrites) return

      for (const change of snapshot.docChanges()) {
        if (change.type !== 'added' && change.type !== 'modified') continue
        const data = change.doc.data() as Partial<CloudEntityDoc>
        if (data.updatedBy === SYNC_CLIENT_ID) continue
        const entityType = (data.entityType ?? change.doc.id) as EntityType
        if (Array.isArray(data.items)) {
          onRemoteUpdate(entityType, data.items)
        }
      }
    },
    (err) => {
      onError?.(err)
    },
  )
}
