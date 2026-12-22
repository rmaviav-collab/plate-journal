/** Clear Hebrew messages for Firebase Auth error codes. */
const MESSAGES: Record<string, string> = {
  'auth/invalid-email': 'כתובת המייל לא תקינה.',
  'auth/missing-email': 'נא לכתוב כתובת מייל.',
  'auth/missing-password': 'נא לכתוב סיסמה.',
  'auth/invalid-credential': 'המייל או הסיסמה לא נכונים.',
  'auth/wrong-password': 'המייל או הסיסמה לא נכונים.',
  'auth/user-not-found': 'המייל או הסיסמה לא נכונים.',
  'auth/email-already-in-use': 'כבר יש חשבון עם המייל הזה. אפשר להתחבר אליו.',
  'auth/weak-password': 'הסיסמה חלשה מדי. נא לבחור לפחות 8 תווים.',
  'auth/too-many-requests': 'יותר מדי ניסיונות. כדאי לחכות כמה דקות ולנסות שוב.',
  'auth/network-request-failed': 'אין חיבור לאינטרנט. ההתחברות דורשת חיבור.',
  'auth/popup-closed-by-user': 'חלון ההתחברות נסגר לפני הסיום.',
  'auth/cancelled-popup-request': 'חלון ההתחברות נסגר לפני הסיום.',
  'auth/user-disabled': 'החשבון הזה הושבת.',
  'auth/operation-not-allowed': 'שיטת ההתחברות הזו לא מופעלת כרגע.',
};

export function authErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  return MESSAGES[code] ?? 'משהו השתבש בהתחברות. אפשר לנסות שוב.';
}
