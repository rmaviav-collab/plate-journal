import { produceServings } from './nutrients';
import type { Targets } from './targets';
import { formatNumber } from './text';
import type { LoggedItem, Nutrients } from './types';
import { WATER_GOAL_L } from './water';
import { WEEKLY_MINUTES_GOAL } from './exercise';

export const PRODUCE_GOAL = 5;
export const UNDER_EATING_SHARE = 0.6;
export const MAX_IDEAS = 3;

export interface DaySummary {
  headline: string;
  wentWell: string[];
  /** Up to 3, most important first. */
  ideas: string[];
}

/** The summary appears only once dinner has been logged. */
export function shouldShowSummary(items: readonly Pick<LoggedItem, 'meal'>[]): boolean {
  return items.some((i) => i.meal === 'dinner');
}

interface SummaryInput {
  totals: Nutrients;
  items: readonly Pick<LoggedItem, 'produce' | 'quantity'>[];
  targets: Targets;
  waterLiters: number;
  workoutMinutesToday: number;
  weekMinutes: number;
}

/** "What went well" and "ideas for tomorrow". No score, ever. */
export function daySummary(input: SummaryInput): DaySummary {
  const { totals: t, targets, waterLiters } = input;
  const goals = targets.goals;
  const wentWell: string[] = [];
  // Ideas carry a priority: lower comes first.
  const ideas: { p: number; text: string }[] = [];

  const eatenShare = targets.target > 0 ? t.kcal / targets.target : 0;
  if (eatenShare < UNDER_EATING_SHARE) {
    ideas.push({
      p: 0,
      text: 'נאכל היום הרבה פחות מהיעד. אכילה מעטה מדי מעייפת ודווקא מקשה על הירידה; עדיף לאכול מספיק ממזון מזין.',
    });
  } else if (eatenShare <= 1.05) {
    wentWell.push('נשארת ביעד הקלוריות של היום.');
  } else {
    ideas.push({
      p: 1,
      text: 'היום עבר את היעד, וזה קורה לכולם. יום אחד לא משנה את המגמה; מחר ממשיכים כרגיל.',
    });
  }

  const veg = produceServings(input.items);
  if (veg >= PRODUCE_GOAL) wentWell.push('5 מנות ירקות ופירות. זה בדיוק מה שעוזר לשובע ולבריאות.');
  else
    ideas.push({
      p: 2,
      text: `היום היו ${formatNumber(veg)} מנות ירקות ופירות. מחר אפשר לנסות להוסיף ירק לכל ארוחה ולהגיע ל־5.`,
    });

  if (t.protein >= goals.protein.value * 0.8)
    wentWell.push('צריכת חלבון טובה, שעוזרת לשמור על השרירים בזמן הירידה.');
  else
    ideas.push({ p: 3, text: "כדאי לשלב חלבון בכל ארוחה: קוטג', יוגורט, ביצה, עוף, דג או טופו." });

  if (t.fiber >= goals.fiber.value) wentWell.push('הגעת ליעד הסיבים, מצוין לשובע ולעיכול.');
  else
    ideas.push({
      p: 4,
      text: 'לעוד סיבים: לחם מלא במקום לבן, קטניות, שיבולת שועל או פרי עם הקליפה.',
    });

  if (input.workoutMinutesToday > 0)
    wentWell.push(`${formatNumber(input.workoutMinutesToday)} דקות של תנועה היום. כל דקה נחשבת.`);
  if (input.weekMinutes >= WEEKLY_MINUTES_GOAL) wentWell.push('הגעת ליעד של 150 דקות תנועה השבוע!');

  if (t.sugar <= goals.sugar.value * 1.5) wentWell.push('הסוכרים נשארו בגבול הסביר.');
  else
    ideas.push({
      p: 5,
      text: 'היה היום הרבה סוכר. כשבא משהו מתוק, פרי עם כמה אגוזים מתוק וגם משביע.',
    });

  if (t.sodium > goals.sodium.value)
    ideas.push({
      p: 6,
      text: 'היה היום הרבה נתרן. מעובדים ורטבים מוכנים הם המקור העיקרי; עשבי תיבול ולימון עוזרים.',
    });

  if (waterLiters >= WATER_GOAL_L) wentWell.push('2 ליטר מים!');
  else
    ideas.push({
      p: 7,
      text: `נשתו ${formatNumber(waterLiters, 1)} ליטר. בקבוק ליד המחשב או בתיק עוזר לזכור לשתות.`,
    });

  // "Excellent" only on a day within the target, so the headline never contradicts the ideas.
  const onTarget = eatenShare >= UNDER_EATING_SHARE && eatenShare <= 1.05;
  const headline =
    wentWell.length >= 4 && onTarget
      ? 'יום מצוין!'
      : wentWell.length >= 2
        ? 'יום טוב, כל הכבוד'
        : 'מחר יום חדש';

  return {
    headline,
    wentWell,
    ideas: ideas
      .sort((a, b) => a.p - b.p)
      .slice(0, MAX_IDEAS)
      .map((i) => i.text),
  };
}
