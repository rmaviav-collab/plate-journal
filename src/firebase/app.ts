import { initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import {
  connectFirestoreEmulator,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';
import { firebaseConfig, useEmulators } from './config';

export interface FirebaseServices {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
}

let services: FirebaseServices | null = null;

/** Created on first use, so the guest (device-only) mode never loads Firebase at all. */
export function firebase(): FirebaseServices {
  if (services) return services;
  // The emulators only accept "demo-" project ids, which can never reach a real project.
  const app = initializeApp(
    useEmulators ? { ...firebaseConfig, projectId: 'demo-plate-journal' } : firebaseConfig,
  );
  const auth = getAuth(app);
  const db = initializeFirestore(app, {
    // Keeps a copy on the device: the journal opens and saves offline, and syncs later.
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    ignoreUndefinedProperties: true,
  });
  if (useEmulators) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }
  auth.languageCode = 'he';
  services = { app, auth, db };
  return services;
}
