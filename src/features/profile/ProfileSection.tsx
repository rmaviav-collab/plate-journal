import { useSession } from '../../app/session';
import { g } from '../../lib/text';
import { useJournal } from '../../state/useJournal';
import { ProfileForm } from './ProfileForm';

/** Personal details and the calorie target. First thing on screen until filled in. */
export function ProfileSection({ welcome = false }: { welcome?: boolean }) {
  const session = useSession();
  const { profile } = useJournal();
  return (
    <section className="band alt" id="profile" aria-labelledby="profile-title">
      <div className="wrap">
        <h2 id="profile-title">
          {welcome ? 'ברוכים הבאים ליומן הצלחת' : 'הפרטים שלי ויעד הקלוריות'}
        </h2>
        {welcome && (
          <p>כמה פרטים קצרים, ונחשב יעד קלוריות יומי מתון ובטוח. אפשר לשנות אותם בכל רגע.</p>
        )}
        {session?.kind === 'account' && (
          <p className="note" data-testid="account-line">
            {g(profile?.sex, { f: 'מחוברת', m: 'מחובר', n: 'מחובר/ת' })} בתור{' '}
            <bdi>{session.label}</bdi>. היומן נשמר בחשבון.
          </p>
        )}
        {session?.kind === 'guest' && (
          <p className="note" data-testid="account-line">
            היומן נשמר במכשיר הזה בלבד. אפשר להתחבר מהכפתור שלמעלה, והיומן יעבור לחשבון.
          </p>
        )}
        <ProfileForm />
      </div>
    </section>
  );
}
