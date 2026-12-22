import type { DayLog, Meta, Profile } from '../lib/types';

/**
 * Where the journal is stored. The screens only talk to this interface, so the browser
 * storage used now can be swapped for Firestore without touching them.
 */
export interface Repository {
  loadProfile(): Promise<Profile | null>;
  saveProfile(profile: Profile): Promise<void>;
  loadMeta(): Promise<Meta>;
  saveMeta(meta: Meta): Promise<void>;
  loadDay(date: string): Promise<DayLog>;
  /** Several days at once, for the week chart and exercise history. */
  loadDays(dates: readonly string[]): Promise<Map<string, DayLog>>;
  saveDay(day: DayLog): Promise<void>;
  /** Every stored day (for export). */
  loadAllDays(): Promise<DayLog[]>;
  /** Removes the whole journal. */
  deleteAll(): Promise<void>;
}
