import type { LocalRepository } from './localRepository';
import type { Repository } from './repository';

/**
 * Moves a journal kept on this device into the signed-in account, the first time someone signs
 * in. Never overwrites: if the account already has a profile, nothing is copied.
 * Returns how many days were moved (or null if nothing was moved).
 */
export async function importLocalData(local: LocalRepository, cloud: Repository) {
  if (!local.hasData()) return null;
  if (await cloud.loadProfile()) return null;
  const [profile, meta, days] = await Promise.all([
    local.loadProfile(),
    local.loadMeta(),
    local.loadDays(local.dayDates()),
  ]);
  const writes: Promise<void>[] = [];
  if (profile) writes.push(cloud.saveProfile(profile));
  writes.push(cloud.saveMeta(meta));
  for (const day of days.values()) writes.push(cloud.saveDay(day));
  // Stored on the device by Firestore at once; don't wait for the server.
  void Promise.allSettled(writes);
  local.clear();
  return days.size;
}
