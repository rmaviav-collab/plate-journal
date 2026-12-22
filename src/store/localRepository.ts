import { parseDay, parseMeta, parseProfile } from '../lib/validate';
import type { DayLog, Meta, Profile } from '../lib/types';
import type { Repository } from './repository';

type KV = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>;

const PREFIX = 'pj:';
/** Device settings that stay when the journal is moved or cleared. */
const KEEP = new Set(['pj:theme', 'pj:mode']);

/** Stores everything in this browser (localStorage), under keys starting with "pj:". */
export class LocalRepository implements Repository {
  private readonly storage: KV;
  constructor(storage: KV = localStorage) {
    this.storage = storage;
  }

  private read(key: string): unknown {
    try {
      const raw = this.storage.getItem(`${PREFIX}${key}`);
      return raw === null ? null : JSON.parse(raw);
    } catch {
      return null;
    }
  }

  private write(key: string, value: unknown): void {
    this.storage.setItem(`${PREFIX}${key}`, JSON.stringify(value));
  }

  async loadProfile(): Promise<Profile | null> {
    return parseProfile(this.read('profile'));
  }
  async saveProfile(profile: Profile): Promise<void> {
    this.write('profile', profile);
  }
  async loadMeta(): Promise<Meta> {
    return parseMeta(this.read('meta'));
  }
  async saveMeta(meta: Meta): Promise<void> {
    this.write('meta', meta);
  }
  async loadDay(date: string): Promise<DayLog> {
    return parseDay(this.read(`day:${date}`), date);
  }
  async loadDays(dates: readonly string[]): Promise<Map<string, DayLog>> {
    return new Map(dates.map((d) => [d, parseDay(this.read(`day:${d}`), d)]));
  }
  async saveDay(day: DayLog): Promise<void> {
    this.write(`day:${day.date}`, day);
  }

  async loadAllDays(): Promise<DayLog[]> {
    return [...(await this.loadDays(this.dayDates())).values()];
  }

  async deleteAll(): Promise<void> {
    this.clear();
  }

  private journalKeys(): string[] {
    const keys: string[] = [];
    for (let i = 0; i < this.storage.length; i++) {
      const k = this.storage.key(i);
      if (k?.startsWith(PREFIX) && !KEEP.has(k)) keys.push(k);
    }
    return keys;
  }

  /** Dates that have a stored day. */
  dayDates(): string[] {
    return this.journalKeys()
      .filter((k) => k.startsWith(`${PREFIX}day:`))
      .map((k) => k.slice(`${PREFIX}day:`.length))
      .sort();
  }

  hasData(): boolean {
    return this.journalKeys().length > 0;
  }

  /** Removes the journal from this device (theme and mode stay). */
  clear(): void {
    for (const k of this.journalKeys()) this.storage.removeItem(k);
  }
}

/** In-memory storage for tests. */
export function memoryStorage(): KV & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
    key: (i) => [...data.keys()][i] ?? null,
    get length() {
      return data.size;
    },
  };
}
