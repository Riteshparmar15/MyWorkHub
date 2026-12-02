import { initializeApp, getApps, type FirebaseApp } from 'firebase/app'
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  type Auth,
} from 'firebase/auth'
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
}

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId,
)

let app: FirebaseApp | null = null
let authInstance: Auth | null = null
let dbInstance: Firestore | null = null

function ensureFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseConfigured) return null
  if (!app) {
    app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig)
  }
  return app
}

export function getFirebaseAuth(): Auth | null {
  const firebaseApp = ensureFirebaseApp()
  if (!firebaseApp) return null

  if (!authInstance) {
    authInstance = getAuth(firebaseApp)
    void setPersistence(authInstance, browserLocalPersistence).catch(() => {
      // Ignore persistence errors in restricted environments (e.g. private browsing)
    })
  }

  return authInstance
}

export function getFirebaseDb(): Firestore | null {
  const firebaseApp = ensureFirebaseApp()
  if (!firebaseApp) return null

  if (!dbInstance) {
    try {
      dbInstance = initializeFirestore(firebaseApp, {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      })
    } catch {
      dbInstance = getFirestore(firebaseApp)
    }
  }

  return dbInstance
}

export function createGoogleProvider(): GoogleAuthProvider {
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  return provider
}

export function formatGoogleAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Google sign-in was cancelled.'
  }
  if (code === 'auth/unauthorized-domain') {
    const host = typeof window !== 'undefined' ? window.location.hostname : ''
    return host === '127.0.0.1'
      ? '127.0.0.1 is not authorized in Firebase Console. Use http://localhost:5173 or continue in Temporary Guest Mode.'
      : `Domain "${host || 'current domain'}" is not authorized in Firebase Console (Authentication → Settings → Authorized domains).`
  }
  if (err instanceof Error && err.message) {
    return err.message
  }
  return 'Could not sign in with Google. Please try again.'
}
