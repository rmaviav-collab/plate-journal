/** Connects the offline worker; the app shows a banner when a new version is ready. */
export const UPDATE_EVENT = 'pj:update-ready';

export interface UpdateReady {
  /** Switches to the new version (reloads the page). */
  apply(): void;
}

export async function registerPwa(): Promise<void> {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;
  const { registerSW } = await import('virtual:pwa-register');
  const update = registerSW({
    onNeedRefresh() {
      const detail: UpdateReady = { apply: () => void update(true) };
      window.dispatchEvent(new CustomEvent(UPDATE_EVENT, { detail }));
    },
  });
}
