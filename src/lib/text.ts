import type { Sex } from './types';

/**
 * Gendered Hebrew. The app addresses people by the sex in their profile;
 * before a profile exists (`undefined`) it uses the neutral form.
 */
export interface Forms {
  f: string;
  m: string;
  /** Neutral wording; falls back to "f/m" slash form when omitted. */
  n?: string;
}

export function g(sex: Sex | undefined, forms: Forms): string {
  if (sex === 'female') return forms.f;
  if (sex === 'male') return forms.m;
  return forms.n ?? `${forms.m}/${forms.f.slice(-1)}`;
}

export function formatNumber(n: number, digits = 0): string {
  return (Number.isFinite(n) ? n : 0).toLocaleString('he-IL', { maximumFractionDigits: digits });
}
