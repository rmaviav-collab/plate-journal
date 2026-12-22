import { ProfileForm } from './ProfileForm';

/** Personal details and the calorie target. First thing on screen until filled in. */
export function ProfileSection({ welcome = false }: { welcome?: boolean }) {
  return (
    <section className="band alt" id="profile" aria-labelledby="profile-title">
      <div className="wrap">
        <h2 id="profile-title">
          {welcome ? 'ברוכים הבאים ליומן הצלחת' : 'הפרטים שלי ויעד הקלוריות'}
        </h2>
        {welcome && (
          <p>כמה פרטים קצרים, ונחשב יעד קלוריות יומי מתון ובטוח.אפשר לשנות אותם בכל רגע.</p>
        )}
        <ProfileForm />
      </div>
    </section>
  );
}
