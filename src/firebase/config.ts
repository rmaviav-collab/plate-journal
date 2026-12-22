/**
 * Public web app settings from the Firebase Console. These are not secrets: every browser that
 * opens the app receives them. Data is protected by Firestore Security Rules (firestore.rules)
 * and, later, App Check.
 */
export const firebaseConfig = {
  apiKey: 'AIzaSyC2TZ1lPMojJHtdfmzNk3omhWEOquVC02s',
  authDomain: 'plate-journal.firebaseapp.com',
  projectId: 'plate-journal',
  storageBucket: 'plate-journal.firebasestorage.app',
  messagingSenderId: '565750697861',
  appId: '1:565750697861:web:41e0b955af987628083eec',
};

/** Set VITE_USE_EMULATORS=1 to talk to the local Firebase emulators instead of the real project. */
export const useEmulators = import.meta.env.VITE_USE_EMULATORS === '1';
