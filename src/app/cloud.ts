/**
 * Everything that needs Firebase, loaded only when an account is used (guests never download it).
 */
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut as fbSignOut,
  type User,
} from 'firebase/auth';
import { clearIndexedDbPersistence, terminate } from 'firebase/firestore';
import { firebase } from '../firebase/app';
import { FirestoreRepository } from '../store/firestoreRepository';

export interface AccountUser {
  uid: string;
  email: string | null;
  name: string | null;
}

const toUser = (u: User): AccountUser => ({ uid: u.uid, email: u.email, name: u.displayName });

export function watchAuth(cb: (user: AccountUser | null) => void): () => void {
  return onAuthStateChanged(firebase().auth, (u) => cb(u ? toUser(u) : null));
}

export async function signInWithGoogle(): Promise<void> {
  const { auth } = firebase();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    await signInWithPopup(auth, provider);
  } catch (e) {
    // Some phones block pop-ups: go to Google and come back instead.
    if ((e as { code?: string }).code === 'auth/popup-blocked')
      await signInWithRedirect(auth, provider);
    else throw e;
  }
}

export async function signInWithEmail(email: string, password: string): Promise<void> {
  await signInWithEmailAndPassword(firebase().auth, email, password);
}

export async function signUpWithEmail(email: string, password: string): Promise<void> {
  await createUserWithEmailAndPassword(firebase().auth, email, password);
}

export async function resetPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(firebase().auth, email);
}

/** Signs out and removes this account's copy from the device, then starts fresh. */
export async function signOut(): Promise<void> {
  const { auth, db } = firebase();
  // Stop Firestore and delete its copy on this device first (never wait more than 3 s).
  const cleanup = terminate(db).then(() => clearIndexedDbPersistence(db));
  await Promise.race([cleanup.catch(() => {}), new Promise((r) => setTimeout(r, 3000))]);
  await fbSignOut(auth);
  location.reload();
}

export function repositoryFor(uid: string): FirestoreRepository {
  return new FirestoreRepository(firebase().db, uid);
}

export { aiServiceFor } from './ai';
