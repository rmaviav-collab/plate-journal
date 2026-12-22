import { describe, expect, it } from 'vitest';
import { errorKind } from './ai';

const url =
  'https://firebasevertexai.googleapis.com/v1beta/projects/plate-journal/models/m:generateContent';

describe('errorKind', () => {
  it('does not read "generateContent" in the URL as a rate limit', () => {
    const e = new Error(
      `AI: Error fetching from ${url}: [401 ] Firebase App Check token is invalid.`,
    );
    expect(errorKind(e, true)).toBe('failed');
    expect(
      errorKind(new Error(`AI: Error fetching from ${url}: [403 ] PERMISSION_DENIED`), true),
    ).toBe('failed');
  });

  it('recognises a busy service', () => {
    expect(
      errorKind(
        new Error(
          `AI: Error fetching from ${url}: [429 Too Many Requests] Gemini Developer API is overloaded.`,
        ),
        true,
      ),
    ).toBe('busy');
    expect(
      errorKind(new Error(`AI: Error fetching from ${url}: [503 ] The model is overloaded`), true),
    ).toBe('busy');
    expect(errorKind(new Error('RESOURCE_EXHAUSTED: quota exceeded'), true)).toBe('busy');
  });

  it('recognises offline and blocked answers', () => {
    expect(errorKind(new Error('anything'), false)).toBe('offline');
    expect(errorKind(new TypeError('Failed to fetch'), true)).toBe('offline');
    expect(errorKind(new Error('Response was blocked due to SAFETY'), true)).toBe('blocked');
  });
});
