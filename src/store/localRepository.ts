import { parseDay, parseMeta, parseProfile } from '../lib/validate';
import type { DayLog, Meta, Profile } from '../lib/types';
import type { Repository } from './repository';

type KV = Pick<Storage, 'getItem' | 'setItem'>;

/** Stores everything in this browser (localStorage), under keys starting with "pj:". */
export class LocalRepository implements Repository {
  private readonly storage: KV;
  constructor(storage: KV = localStorage) {
    this.storage = storage;
  }

  private read(key: string): unknown {
    try {
      const raw = this.storage.getItem(`pj:${key}`);
      return raw === null ? null : JSON.parse(raw);
    } catch {
      return null;
    }
  }

  private write(key: string, value: unknown): void {
    this.storage.setItem(`pj:${key}`, JSON.stringify(value));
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
}

/** In-memory storage for tests. */
export function memoryStorage(): KV & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
  };
}
