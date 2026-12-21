import { describe, expect, it } from 'vitest';
import { applyTheme, isThemeChoice, loadTheme, nextTheme } from './theme';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (k: string) => data[k] ?? null,
    setItem: (k: string, v: string) => void (data[k] = v),
    removeItem: (k: string) => void delete data[k],
  };
}

describe('theme', () => {
  it('cycles system → light → dark → system', () => {
    expect(nextTheme('system')).toBe('light');
    expect(nextTheme('light')).toBe('dark');
    expect(nextTheme('dark')).toBe('system');
  });

  it('validates stored values', () => {
    expect(isThemeChoice('dark')).toBe(true);
    expect(isThemeChoice('purple')).toBe(false);
    expect(isThemeChoice(null)).toBe(false);
  });

  it('falls back to system for missing or invalid values', () => {
    expect(loadTheme(memoryStorage())).toBe('system');
    expect(loadTheme(memoryStorage({ 'pj:theme': 'neon' }))).toBe('system');
    expect(loadTheme(memoryStorage({ 'pj:theme': 'dark' }))).toBe('dark');
  });

  it('falls back to system when storage throws', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked');
      },
    };
    expect(loadTheme(broken)).toBe('system');
  });

  it('sets and clears data-theme on the root and in storage', () => {
    const root = document.createElement('html');
    const storage = memoryStorage();
    applyTheme('dark', root, storage);
    expect(root.dataset.theme).toBe('dark');
    expect(storage.data['pj:theme']).toBe('dark');
    applyTheme('system', root, storage);
    expect(root.dataset.theme).toBeUndefined();
    expect(storage.data['pj:theme']).toBeUndefined();
  });
});
