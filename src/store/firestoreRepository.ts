import {
  collection,
  deleteDoc,
  doc,
  documentId,
  getDoc,
  getDocs,
  query,
  setDoc,
  where,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import type { DayLog, Meta, Profile } from '../lib/types';
import { emptyDay, emptyMeta, parseDay, parseMeta, parseProfile } from '../lib/validate';
import type { Repository } from './repository';

/**
 * The journal in Cloud Firestore:
 *   users/{uid}/settings/profile, users/{uid}/settings/meta, users/{uid}/days/{yyyy-mm-dd}
 *
 * A save is stored on the device at once and sent to the server in the background, also later
 * when the connection returns. Its promise settles only when the server answers, so the journal
 * never awaits it: it only listens for a refusal.
 */
export class FirestoreRepository implements Repository {
  private readonly db: Firestore;
  private readonly uid: string;

  constructor(db: Firestore, uid: string) {
    this.db = db;
    this.uid = uid;
  }

  private ref(path: string) {
    return doc(this.db, 'users', this.uid, ...path.split('/'));
  }

  private save(path: string, data: object): Promise<void> {
    return setDoc(this.ref(path), data);
  }

  private async read(path: string): Promise<unknown> {
    try {
      const snap = await getDoc(this.ref(path));
      return snap.exists() ? snap.data() : null;
    } catch {
      // Offline and not on this device yet.
      return null;
    }
  }

  async loadProfile(): Promise<Profile | null> {
    return parseProfile(await this.read('settings/profile'));
  }
  saveProfile(profile: Profile): Promise<void> {
    return this.save('settings/profile', profile);
  }
  async loadMeta(): Promise<Meta> {
    const raw = await this.read('settings/meta');
    return raw ? parseMeta(raw) : emptyMeta();
  }
  saveMeta(meta: Meta): Promise<void> {
    return this.save('settings/meta', meta);
  }
  async loadDay(date: string): Promise<DayLog> {
    return parseDay(await this.read(`days/${date}`), date);
  }
  /** One query for a range of days (ids sort like dates). */
  async loadDays(dates: readonly string[]): Promise<Map<string, DayLog>> {
    const out = new Map<string, DayLog>();
    if (!dates.length) return out;
    const sorted = [...dates].sort();
    try {
      const snap = await getDocs(
        query(
          collection(this.db, 'users', this.uid, 'days'),
          where(documentId(), '>=', sorted[0]!),
          where(documentId(), '<=', sorted[sorted.length - 1]!),
        ),
      );
      const wanted = new Set(dates);
      for (const d of snap.docs) if (wanted.has(d.id)) out.set(d.id, parseDay(d.data(), d.id));
    } catch {
      // Offline with nothing cached: start empty.
    }
    for (const d of dates) if (!out.has(d)) out.set(d, emptyDay(d));
    return out;
  }
  saveDay(day: DayLog): Promise<void> {
    return this.save(`days/${day.date}`, day);
  }

  async loadAllDays(): Promise<DayLog[]> {
    const snap = await getDocs(collection(this.db, 'users', this.uid, 'days'));
    return snap.docs.map((d) => parseDay(d.data(), d.id));
  }

  /** Deletes every document under users/{uid}. Needs a connection; waits for the server. */
  async deleteAll(): Promise<void> {
    const refs = [];
    for (const sub of ['days', 'usage']) {
      const snap = await getDocs(collection(this.db, 'users', this.uid, sub));
      refs.push(...snap.docs.map((d) => d.ref));
    }
    // A batch holds up to 500 writes.
    for (let i = 0; i < refs.length; i += 450) {
      const batch = writeBatch(this.db);
      for (const ref of refs.slice(i, i + 450)) batch.delete(ref);
      await batch.commit();
    }
    await Promise.all([
      deleteDoc(this.ref('settings/profile')),
      deleteDoc(this.ref('settings/meta')),
    ]);
  }
}
