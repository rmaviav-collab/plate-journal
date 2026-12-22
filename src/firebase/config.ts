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

/**
 * reCAPTCHA site key for App Check (public, like the config above). App Check proves that
 * requests come from this app. Empty = App Check off.
 *
 * Off on purpose: reCAPTCHA Classic is being retired and its replacement needs a billing account,
 * and this project stays on the free plan. The AI is still limited to signed-in users, 20
 * analyses a day each, and Gemini's free quota (which stops, never bills).
 */
export const appCheckSiteKey = '';

/** Set VITE_USE_EMULATORS=1 to talk to the local Firebase emulators instead of the real project. */
export const useEmulators = import.meta.env.VITE_USE_EMULATORS === '1';
