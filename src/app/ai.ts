/**
 * Meal analysis with Gemini through Firebase AI Logic. Part of the signed-in (cloud) bundle.
 * Sends only the meal text and/or a shrunken photo: no name, email, weight or age.
 * Photos are never stored.
 */
import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  Schema,
  type GenerativeModel,
  type Part,
} from 'firebase/ai';
import { doc, getDoc, runTransaction } from 'firebase/firestore';
import { firebase } from '../firebase/app';
import { AI_NUTRIENT_FIELDS, parseAiAnswer } from '../lib/aiAnswer';
import {
  AI_DAILY_LIMIT,
  utcDate,
  type AiErrorKind,
  type AiInput,
  type AiResult,
  type AiService,
} from '../lib/aiService';

export const AI_MODEL = 'gemini-3.5-flash-lite';

const n = (description: string) => Schema.number({ description });
const ITEM = Schema.object({
  properties: {
    name: Schema.string({ description: 'שם הפריט בעברית, קצר' }),
    kcal: n('קלוריות לכל המנה שתוארה'),
    protein: n('חלבון, גרם'),
    carbs: n('פחמימות, גרם'),
    fat: n('שומן, גרם'),
    sugar: n('סוכרים, גרם'),
    fiber: n('סיבים תזונתיים, גרם'),
    sodium: n('נתרן, מ"ג'),
    calcium: n('סידן, מ"ג'),
    iron: n('ברזל, מ"ג'),
    potassium: n('אשלגן, מ"ג'),
    [AI_NUTRIENT_FIELDS.vitaminC]: n('ויטמין C, מ"ג'),
    b12: n('ויטמין B12, מיקרוגרם'),
    quality: Schema.enumString({ enum: ['good', 'ok', 'treat'] }),
    produce: Schema.boolean({ description: 'האם זו מנה של ירק או פרי' }),
    assumption: Schema.string({ description: 'מה הונח לגבי הכמות וההכנה, בעברית' }),
  },
});
const ANSWER = Schema.object({
  properties: {
    items: Schema.array({ items: ITEM }),
    tip: Schema.string({ description: 'משפט עידוד או טיפ קצר ועדין בעברית' }),
  },
});

const INSTRUCTIONS = `אתה עוזר תזונה ביומן אוכל בעברית. מפרקים ארוחה לפריטים ומעריכים ערכים תזונתיים.
כללים:
- כל מאכל, משקה, רוטב, ממרח ושמן הוא פריט נפרד (למשל: סלט, שמן זית לסלט, טחינה, פיתה, קפה).
- הערכים הם לכל הכמות שתוארה, לא ל־100 גרם.
- כמות שכתובה בטקסט קובעת, גם אם בתמונה נראית כמות אחרת.
- כשאין כמות, מניחים מנה ישראלית מקובלת וכותבים את ההנחה בשדה assumption.
- quality: good למזון מזין ולא מעובד, treat לממתקים, מאפים מתוקים, משקאות ממותקים, אלכוהול וחטיפים; אחרת ok.
- produce: true רק למנה של ירקות או פירות (לא מיץ).
- אם אין אוכל בטקסט או בתמונה, מחזירים רשימה ריקה.
- אין לשפוט ואין "מאכל אסור". הטיפ קצר, חיובי ומעשי.
- הטיפ בלשון ניטרלית: בלי פנייה בזכר או בנקבה (למשל "ארוחה משביעה", לא "תהיי שבעה").`;

let model: GenerativeModel | null = null;
function gemini(): GenerativeModel {
  model ??= getGenerativeModel(getAI(firebase().app, { backend: new GoogleAIBackend() }), {
    model: AI_MODEL,
    systemInstruction: INSTRUCTIONS,
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: ANSWER,
      temperature: 0.2,
    },
  });
  return model;
}

/** Shrinks a photo to at most 1024 px (JPEG) before sending it; nothing is stored. */
async function shrink(image: Blob): Promise<{ data: string; mimeType: string }> {
  const bitmap = await createImageBitmap(image);
  const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
  return { data: dataUrl.slice(dataUrl.indexOf(',') + 1), mimeType: 'image/jpeg' };
}

/**
 * Sorts an SDK error into what we tell the user. Matches whole words only: the request URL in the
 * message contains "generateContent", so a loose /rate/ would read every error as "busy".
 */
export function errorKind(e: unknown, online = navigator.onLine): AiErrorKind {
  const msg = String((e as { message?: unknown })?.message ?? e);
  if (!online || /\bnetwork error\b|fetch failed|Failed to fetch/i.test(msg)) return 'offline';
  if (/\[(429|503)\b|\bRESOURCE_EXHAUSTED\b|\boverloaded\b|\bquota\b|\brate limit/i.test(msg))
    return 'busy';
  if (/\bSAFETY\b|\bPROHIBITED_CONTENT\b|\bblockReason\b|response was blocked/i.test(msg))
    return 'blocked';
  return 'failed';
}

export function aiServiceFor(uid: string): AiService {
  const usageRef = () => doc(firebase().db, 'users', uid, 'usage', utcDate());

  async function used(): Promise<number> {
    try {
      const snap = await getDoc(usageRef());
      return Number(snap.data()?.count ?? 0);
    } catch {
      return 0;
    }
  }

  /**
   * Counts one analysis; the security rules refuse more than the daily limit.
   * Returns what is left, 'limit' when used up, or an error kind when it couldn't be counted
   * (the answer is still shown then: the rules keep the real limit).
   */
  async function take(): Promise<number | 'limit' | AiErrorKind> {
    try {
      return await runTransaction(firebase().db, async (tx) => {
        const snap = await tx.get(usageRef());
        const count = Number(snap.data()?.count ?? 0);
        if (count >= AI_DAILY_LIMIT) return 'limit' as const;
        tx.set(usageRef(), { count: count + 1 });
        return AI_DAILY_LIMIT - count - 1;
      });
    } catch {
      return navigator.onLine ? 'failed' : 'offline';
    }
  }

  return {
    async remainingToday() {
      return Math.max(0, AI_DAILY_LIMIT - (await used()));
    },
    async analyze({ text, image }: AiInput): Promise<AiResult> {
      if (!navigator.onLine) return { ok: false, error: 'offline' };
      const left = AI_DAILY_LIMIT - (await used());
      if (left <= 0) return { ok: false, error: 'dailyLimit', remaining: 0 };
      try {
        const parts: Part[] = [];
        if (image) parts.push({ type: 'inlineData', inlineData: await shrink(image) });
        parts.push({
          type: 'text',
          text: text.trim() ? `מה נאכל: ${text.trim()}` : 'מה נאכל: ראו תמונה.',
        });
        const res = await gemini().generateContent(parts);
        // Only an analysis that came back counts toward the daily limit.
        const counted = await take();
        if (counted === 'limit') return { ok: false, error: 'dailyLimit', remaining: 0 };
        const remaining = typeof counted === 'number' ? counted : left - 1;
        const answer = parseAiAnswer(res.response.text());
        if (!answer.items.length) return { ok: false, error: 'unreadable', remaining };
        return { ok: true, remaining, ...answer };
      } catch (e) {
        return { ok: false, error: errorKind(e), remaining: left };
      }
    },
  };
}
