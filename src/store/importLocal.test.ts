import { describe, expect, it } from 'vitest';
import { item, profile } from '../lib/test-helpers';
import { emptyDay, emptyMeta } from '../lib/validate';
import { importLocalData } from './importLocal';
import { LocalRepository, memoryStorage } from './localRepository';

function setup() {
  const deviceStorage = memoryStorage();
  deviceStorage.setItem('pj:theme', '"dark"');
  return {
    device: new LocalRepository(deviceStorage),
    deviceStorage,
    cloud: new LocalRepository(memoryStorage()),
  };
}

describe('moving a device journal into the account', () => {
  it('copies profile, meta and every day, then clears the device (keeping the theme)', async () => {
    const { device, deviceStorage, cloud } = setup();
    await device.saveProfile(profile());
    await device.saveMeta({ ...emptyMeta(), badges: ['firstLog'] });
    await device.saveDay({ ...emptyDay('2026-12-20'), items: [item()] });
    await device.saveDay({ ...emptyDay('2026-12-21'), waterLiters: 1 });

    expect(await importLocalData(device, cloud)).toBe(2);
    expect(await cloud.loadProfile()).toEqual(profile());
    expect((await cloud.loadMeta()).badges).toEqual(['firstLog']);
    expect((await cloud.loadDay('2026-12-20')).items).toHaveLength(1);
    expect(device.hasData()).toBe(false);
    expect(deviceStorage.getItem('pj:theme')).toBe('"dark"');
  });

  it('never overwrites an account that already has a profile', async () => {
    const { device, cloud } = setup();
    await device.saveProfile(profile({ weightKg: 90 }));
    await cloud.saveProfile(profile({ weightKg: 60 }));
    expect(await importLocalData(device, cloud)).toBeNull();
    expect((await cloud.loadProfile())?.weightKg).toBe(60);
    expect(device.hasData()).toBe(true);
  });

  it('does nothing when the device has no journal', async () => {
    const { device, cloud } = setup();
    expect(await importLocalData(device, cloud)).toBeNull();
  });
});
