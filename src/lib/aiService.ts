import type { AiAnswer } from './aiAnswer';

export const AI_DAILY_LIMIT = 20;

/** Today's date in UTC (the daily AI limit resets at midnight UTC, enforced by the rules). */
export const utcDate = (now = new Date()) => now.toISOString().slice(0, 10);

export type AiErrorKind = 'offline' | 'dailyLimit' | 'busy' | 'unreadable' | 'blocked' | 'failed';

export type AiResult =
  | ({ ok: true; remaining: number } & AiAnswer)
  | { ok: false; error: AiErrorKind; remaining?: number };

export interface AiInput {
  text: string;
  image?: Blob;
}

/** Meal analysis. Only signed-in users get one (see app/ai.ts). */
export interface AiService {
  analyze(input: AiInput): Promise<AiResult>;
  remainingToday(): Promise<number>;
}

export const AI_ERROR_MESSAGE: Record<AiErrorKind, string> = {
  offline: 'אין חיבור לאינטרנט, ולכן הניתוח לא זמין. אפשר לבחור מהמאגר או להזין ידנית.',
  dailyLimit: `הגעת למגבלה של ${AI_DAILY_LIMIT} ניתוחים ליום. מחר אפשר שוב; בינתיים אפשר לבחור מהמאגר.`,
  busy: 'שירות הניתוח עמוס כרגע. כדאי לנסות שוב בעוד דקה, או לבחור מהמאגר.',
  unreadable: 'לא הצלחתי לזהות אוכל. אפשר לנסות תמונה ברורה יותר, לכתוב מה אכלת, או לבחור מהמאגר.',
  blocked: 'הבקשה לא אושרה לניתוח. אפשר לנסח אחרת, או לבחור מהמאגר.',
  failed: 'הניתוח לא הצליח הפעם. אפשר לנסות שוב, או לבחור מהמאגר.',
};
