import { describe, expect, it } from 'vitest';
import { authErrorMessage } from './authErrors';

describe('auth error messages', () => {
  it('explains known errors without revealing which part was wrong', () => {
    expect(authErrorMessage({ code: 'auth/invalid-credential' })).toBe(
      'המייל או הסיסמה לא נכונים.',
    );
    expect(authErrorMessage({ code: 'auth/user-not-found' })).toBe('המייל או הסיסמה לא נכונים.');
    expect(authErrorMessage({ code: 'auth/network-request-failed' })).toMatch(/אין חיבור/);
  });
  it('has a calm fallback', () => {
    expect(authErrorMessage(new Error('boom'))).toBe('משהו השתבש בהתחברות. אפשר לנסות שוב.');
    expect(authErrorMessage(null)).toMatch(/משהו השתבש/);
  });
});
