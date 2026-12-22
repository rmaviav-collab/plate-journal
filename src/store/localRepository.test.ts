import { describe, expect, it } from 'vitest';
import { item, profile } from '../lib/test-helpers';
import { LocalRepository, memoryStorage } from './localRepository';

describe('browser storage', () => {
  it('saves and loads profile, meta and days', async () => {
    const repo = new LocalRepository(memoryStorage());
    expect(await repo.loadProfile()).toBeNull();
    await repo.saveProfile(profile());
    expect(await repo.loadProfile()).toEqual(profile());

    const day = { date: '2026-12-21', items: [item({ id: 'a' })], waterLiters: 1, workouts: [] };
    await repo.saveDay(day);
    expect(await repo.loadDay('2026-12-21')).toEqual(day);
    const days = await repo.loadDays(['2026-12-20', '2026-12-21']);
    expect(days.get('2026-12-20')?.items).toEqual([]);
    expect(days.get('2026-12-21')?.waterLiters).toBe(1);

    await repo.saveMeta({ loggedDays: ['2026-12-21'], weights: {}, badges: [], myFoods: [] });
    expect((await repo.loadMeta()).loggedDays).toEqual(['2026-12-21']);
  });

  it('survives corrupted storage', async () => {
    const storage = memoryStorage();
    storage.setItem('pj:profile', '{not json');
    storage.setItem('pj:day:2026-12-21', '"oops"');
    const repo = new LocalRepository(storage);
    expect(await repo.loadProfile()).toBeNull();
    expect((await repo.loadDay('2026-12-21')).items).toEqual([]);
  });
});
