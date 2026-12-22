/**
 * Everything that needs Firebase, loaded only when an account is used (guests never download it).
 */
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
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
  /** How they sign in, to confirm it's them before deleting the account. */
  provider: 'google' | 'password';
}

const toUser = (u: User): AccountUser => ({
  uid: u.uid,
  email: u.email,
  name: u.displayName,
  provider: u.providerData.some((p) => p.providerId === 'password') ? 'password' : 'google',
});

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

/** Stops Firestore and deletes its copy on this device (never waits more than 3 s). */
async function clearDeviceCopy(): Promise<void> {
  const { db } = firebase();
  const cleanup = terminate(db).then(() => clearIndexedDbPersistence(db));
  await Promise.race([cleanup.catch(() => {}), new Promise((r) => setTimeout(r, 3000))]);
}

/** Signs out and removes this account's copy from the device, then starts fresh. */
export async function signOut(): Promise<void> {
  await clearDeviceCopy();
  await fbSignOut(firebase().auth);
  location.reload();
}

/**
 * Deletes every document of the account, then the account itself. Asks the person to confirm
 * it's them first (Firebase requires a recent sign-in), so nothing is half-deleted.
 */
export async function deleteAccount(password?: string): Promise<void> {
  const { auth } = firebase();
  const user = auth.currentUser;
  if (!user) throw new Error('not signed in');
  if (toUser(user).provider === 'password')
    await reauthenticateWithCredential(
      user,
      EmailAuthProvider.credential(user.email ?? '', password ?? ''),
    );
  else await reauthenticateWithPopup(user, new GoogleAuthProvider());
  await repositoryFor(user.uid).deleteAll();
  await deleteUser(user);
  await clearDeviceCopy();
  location.assign('/');
}

export function repositoryFor(uid: string): FirestoreRepository {
  return new FirestoreRepository(firebase().db, uid);
}

export { aiServiceFor } from './ai';
