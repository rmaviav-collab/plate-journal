import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-plate-journal',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});
afterAll(() => env.cleanup());
beforeEach(() => env.clearFirestore());

const profile = {
  sex: 'female',
  age: 34,
  heightCm: 165,
  weightKg: 72,
  activity: 'light',
  goal: 'lose',
};
const meta = { loggedDays: ['2026-12-22'], weights: { '2026-12-22': 72 }, badges: [], myFoods: [] };
const day = (date: string) => ({ date, items: [], waterLiters: 1.5, workouts: [] });

const alice = () => env.authenticatedContext('alice').firestore();
const bob = () => env.authenticatedContext('bob').firestore();
const guest = () => env.unauthenticatedContext().firestore();

describe('own data only', () => {
  it('lets a person write and read their own profile, meta and days', async () => {
    const db = alice();
    await assertSucceeds(setDoc(doc(db, 'users/alice/settings/profile'), profile));
    await assertSucceeds(setDoc(doc(db, 'users/alice/settings/meta'), meta));
    await assertSucceeds(setDoc(doc(db, 'users/alice/days/2026-12-22'), day('2026-12-22')));
    await assertSucceeds(getDoc(doc(db, 'users/alice/settings/profile')));
    await assertSucceeds(getDoc(doc(db, 'users/alice/days/2026-12-22')));
    await assertSucceeds(deleteDoc(doc(db, 'users/alice/days/2026-12-22')));
  });

  it("blocks reading or writing someone else's data", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users/alice/settings/profile'), profile);
    });
    await assertFails(getDoc(doc(bob(), 'users/alice/settings/profile')));
    await assertFails(setDoc(doc(bob(), 'users/alice/settings/profile'), profile));
    await assertFails(setDoc(doc(bob(), 'users/alice/days/2026-12-22'), day('2026-12-22')));
    await assertFails(deleteDoc(doc(bob(), 'users/alice/settings/profile')));
  });

  it('blocks people who are not signed in', async () => {
    await assertFails(getDoc(doc(guest(), 'users/alice/settings/profile')));
    await assertFails(setDoc(doc(guest(), 'users/alice/settings/profile'), profile));
  });

  it('keeps everything outside users/{uid} closed', async () => {
    await assertFails(setDoc(doc(alice(), 'public/notes'), { a: 1 }));
    await assertFails(getDoc(doc(alice(), 'users/alice')));
    await assertFails(setDoc(doc(alice(), 'users/alice/other/x'), { a: 1 }));
    await assertFails(setDoc(doc(alice(), 'users/alice/settings/extra'), { a: 1 }));
  });
});

describe('data shape', () => {
  it('rejects a profile with impossible or extra values', async () => {
    const db = alice();
    const ref = doc(db, 'users/alice/settings/profile');
    await assertFails(setDoc(ref, { ...profile, age: 12 }));
    await assertFails(setDoc(ref, { ...profile, weightKg: 900 }));
    await assertFails(setDoc(ref, { ...profile, sex: 'x' }));
    await assertFails(setDoc(ref, { ...profile, isAdmin: true }));
  });

  it('rejects a day whose date does not match its id, or with bad values', async () => {
    const db = alice();
    await assertFails(setDoc(doc(db, 'users/alice/days/2026-12-22'), day('2026-12-21')));
    await assertFails(setDoc(doc(db, 'users/alice/days/today'), day('today')));
    await assertFails(
      setDoc(doc(db, 'users/alice/days/2026-12-22'), { ...day('2026-12-22'), waterLiters: 40 }),
    );
    await assertFails(
      setDoc(doc(db, 'users/alice/days/2026-12-22'), { ...day('2026-12-22'), photo: 'data:...' }),
    );
    const tooMany = Array.from({ length: 201 }, (_, i) => ({ id: String(i) }));
    await assertFails(
      setDoc(doc(db, 'users/alice/days/2026-12-22'), { ...day('2026-12-22'), items: tooMany }),
    );
  });

  it('rejects meta with unknown fields', async () => {
    await assertFails(setDoc(doc(alice(), 'users/alice/settings/meta'), { ...meta, plan: 'pro' }));
  });
});

describe('daily AI limit', () => {
  const today = new Date().toISOString().slice(0, 10);
  const usage = (date = today) => doc(alice(), `users/alice/usage/${date}`);

  it('counts up by one, only for today', async () => {
    await assertSucceeds(setDoc(usage(), { count: 1 }));
    await assertSucceeds(updateDoc(usage(), { count: 2 }));
    await assertFails(updateDoc(usage(), { count: 5 }));
    await assertFails(updateDoc(usage(), { count: 1 }));
    await assertFails(setDoc(usage('2020-01-01'), { count: 1 }));
    await assertFails(setDoc(doc(bob(), `users/alice/usage/${today}`), { count: 1 }));
  });

  it('stops at 20; only the owner can delete the count', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), `users/alice/usage/${today}`), { count: 20 });
      await setDoc(doc(ctx.firestore(), 'users/alice/usage/2020-01-01'), { count: 20 });
    });
    await assertFails(updateDoc(usage(), { count: 21 }));
    await assertFails(setDoc(usage(), { count: 1 }));
    await assertFails(deleteDoc(doc(bob(), `users/alice/usage/${today}`)));
    await assertSucceeds(deleteDoc(usage('2020-01-01')));
    await assertSucceeds(deleteDoc(usage()));
  });
});
