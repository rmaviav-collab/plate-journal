/** Local-time dates as yyyy-mm-dd strings (the day the person experiences, not UTC). */

export function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function fromIsoDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

export function addDays(iso: string, n: number): string {
  const d = fromIsoDate(iso);
  d.setDate(d.getDate() + n);
  return toIsoDate(d);
}

/** The last `count` days ending with `endIso`, oldest first. */
export function lastDays(endIso: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => addDays(endIso, i - count + 1));
}

/** Sunday that starts the (Israeli) week containing `iso`. */
export function weekStart(iso: string): string {
  return addDays(iso, -fromIsoDate(iso).getDay());
}

export function isValidIsoDate(s: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && toIsoDate(fromIsoDate(s)) === s;
}
