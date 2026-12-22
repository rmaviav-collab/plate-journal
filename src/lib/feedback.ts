import { itemTotal } from './nutrients';
import type { LoggedItem } from './types';

export type ToastKind = 'good' | 'tip' | 'ok';
export interface Toast {
  kind: ToastKind;
  title: string;
  body: string;
}

export const PRAISE = [
  'כל הכבוד! בחירה מזינה',
  'יופי של בחירה',
  'הגוף שלך מודה לך',
  'ככה בונים הרגל',
  'מעולה, עוד צעד קדימה',
];

export const TREAT_TIP =
  'אין מזון אסור. פינוק מדי פעם זה בסדר; כדאי לשלב אותו לצד ירקות או חלבון, כדי שהשובע יחזיק יותר זמן.';
export const SWEET_DRINK_TIP =
  'משקה מתוק אפשר להחליף במים עם לימון ונענע או בסודה. זה חוסך הרבה קלוריות בלי שמרגישים.';

/**
 * The short message after logging. Nutritious → praise; a treat → a warm, non-judgemental tip
 * (the AI's tip when there is one); otherwise a plain "logged".
 */
export function feedbackFor(
  logged: readonly Pick<LoggedItem, 'quality' | 'perUnit' | 'quantity'>[],
  aiTip = '',
  random: () => number = Math.random,
): Toast {
  const treats = logged.filter((i) => i.quality === 'treat');
  const good = logged.filter((i) => i.quality === 'good');
  if (treats.length) {
    const sweet = treats.some((i) => itemTotal(i).sugar > 20);
    return {
      kind: 'tip',
      title: 'נרשם. טיפ קטן:',
      body: aiTip || (sweet ? SWEET_DRINK_TIP : TREAT_TIP),
    };
  }
  if (good.length) {
    const title = PRAISE[Math.floor(random() * PRAISE.length)] ?? PRAISE[0]!;
    return {
      kind: 'good',
      title,
      body: aiTip || (good.length > 1 ? `${good.length} פריטים מזינים בארוחה הזו.` : ''),
    };
  }
  return { kind: 'ok', title: 'נרשם', body: aiTip || 'רישום קבוע הוא כבר חצי מהדרך.' };
}
