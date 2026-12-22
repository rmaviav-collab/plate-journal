import { useEffect, useMemo, useState } from 'react';
import { SignInScreen } from '../features/auth/SignInScreen';
import { PrivacyPage } from '../features/privacy/PrivacyPage';
import { LocalRepository } from '../store/localRepository';
import type { Repository } from '../store/repository';
import { App, AppFrame } from './App';
import type { AiService } from '../lib/aiService';
import type { AccountUser } from './cloud';

type Cloud = typeof import('./cloud');

const MODE_KEY = 'pj:mode';
const isGuestChosen = () => localStorage.getItem(MODE_KEY) === 'guest';

type State =
  | { kind: 'loading' }
  | { kind: 'guest' }
  | { kind: 'signedOut'; cloud: Cloud }
  | {
      kind: 'account';
      cloud: Cloud;
      user: AccountUser;
      repository: Repository;
      ai: AiService;
    };

let cloudModule: Promise<Cloud> | null = null;
const loadCloud = () => (cloudModule ??= import('./cloud'));

/** Chooses where the journal lives: a signed-in account (Firestore) or this device only. */
export function Root() {
  const [state, setState] = useState<State>(() =>
    isGuestChosen() ? { kind: 'guest' } : { kind: 'loading' },
  );
  const [moved, setMoved] = useState<number | null>(null);
  const guestMode = state.kind === 'guest';

  useEffect(() => {
    if (guestMode) return;
    let stop = () => {};
    let alive = true;
    void loadCloud().then((cloud) => {
      if (!alive) return;
      stop = cloud.watchAuth(async (user) => {
        if (!user) return setState({ kind: 'signedOut', cloud });
        const repository = cloud.repositoryFor(user.uid);
        // First sign-in on a device that already has a journal: move it into the account.
        const { importLocalData } = await import('../store/importLocal');
        const count = await importLocalData(new LocalRepository(), repository);
        if (count !== null) setMoved(count);
        if (alive)
          setState({ kind: 'account', cloud, user, repository, ai: cloud.aiServiceFor(user.uid) });
      });
    });
    return () => {
      alive = false;
      stop();
    };
  }, [guestMode]);

  const local = useMemo(() => new LocalRepository(), []);

  if (location.pathname === '/privacy')
    return (
      <AppFrame>
        <PrivacyPage />
      </AppFrame>
    );

  if (state.kind === 'loading')
    return (
      <AppFrame>
        <p className="band wrap" aria-busy="true">
          טוען…
        </p>
      </AppFrame>
    );

  if (state.kind === 'guest')
    return (
      <App
        repository={local}
        session={{
          kind: 'guest',
          signIn() {
            localStorage.removeItem(MODE_KEY);
            setState({ kind: 'loading' });
          },
          deleteData() {
            local.clear();
            localStorage.removeItem(MODE_KEY);
            location.assign('/');
          },
        }}
      />
    );

  if (state.kind === 'signedOut')
    return (
      <AppFrame>
        <SignInScreen
          actions={state.cloud}
          onGuest={() => {
            localStorage.setItem(MODE_KEY, 'guest');
            setState({ kind: 'guest' });
          }}
        />
      </AppFrame>
    );

  return (
    <App
      key={state.user.uid}
      repository={state.repository}
      notice={
        moved !== null
          ? `היומן מהמכשיר הזה עבר לחשבון (${moved === 1 ? 'יום אחד' : `${moved} ימים`}).`
          : undefined
      }
      session={{
        kind: 'account',
        label: state.user.email ?? state.user.name ?? 'החשבון שלך',
        signOut: () => void state.cloud.signOut(),
        ai: state.ai,
        provider: state.user.provider,
        deleteAccount: state.cloud.deleteAccount,
      }}
    />
  );
}
