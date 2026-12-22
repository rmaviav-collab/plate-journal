import { useEffect, useId, useRef, useState } from 'react';
import { useSession } from '../../app/session';
import type { AiAnswer } from '../../lib/aiAnswer';
import { AI_ERROR_MESSAGE, type AiErrorKind } from '../../lib/aiService';
import type { MealId } from '../../lib/types';
import { useJournal } from '../../state/useJournal';
import { AiReview } from './AiReview';

const MAX_IMAGE_MB = 15;

interface Props {
  text: string;
  meal: MealId;
  /** Called after the items were saved, so the text box can be cleared. */
  onLogged(): void;
}

/** "Analyze with AI" for signed-in users: text and/or a photo, then a review before saving. */
export function AiAnalyze({ text, meal, onLogged }: Props) {
  const session = useSession();
  const ai = session?.kind === 'account' ? session.ai : undefined;
  const { addItems } = useJournal();
  const id = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AiErrorKind | 'tooBig' | null>(null);
  const [answer, setAnswer] = useState<(AiAnswer & { tip: string }) | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    if (!ai) return;
    let alive = true;
    void ai.remainingToday().then((n) => alive && setRemaining(n));
    return () => {
      alive = false;
    };
  }, [ai]);

  // Free the photo's memory when it is replaced or the panel closes.
  const previewUrl = useRef('');
  const showPreview = (file: File | null) => {
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    previewUrl.current = file ? URL.createObjectURL(file) : '';
    setPreview(previewUrl.current);
  };
  useEffect(() => () => showPreview(null), []);

  if (!ai) return null;

  function pick(file: File | undefined) {
    setError(null);
    if (!file) return;
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      setError('tooBig');
      return;
    }
    setImage(file);
    showPreview(file);
  }

  function clearImage() {
    setImage(null);
    showPreview(null);
    if (fileInput.current) fileInput.current.value = '';
  }

  async function analyze() {
    if (!ai || (!text.trim() && !image)) return;
    setBusy(true);
    setError(null);
    setAnswer(null);
    const res = await ai.analyze({ text, ...(image ? { image } : {}) });
    setBusy(false);
    if (res.remaining !== undefined) setRemaining(res.remaining);
    if (res.ok) setAnswer(res);
    else setError(res.error);
  }

  const canAnalyze = (text.trim().length > 0 || !!image) && !busy && remaining !== 0;

  return (
    <div className="ai-box">
      <div className="ai-box__row">
        <button
          type="button"
          className="primary"
          onClick={() => void analyze()}
          disabled={!canAnalyze}
        >
          {busy ? 'מנתח…' : 'ניתוח AI'}
        </button>
        <label className="ai-box__photo">
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            className="visually-hidden"
            onChange={(e) => pick(e.target.files?.[0])}
          />
          <span aria-hidden="true">📷</span> {image ? 'החלפת תמונה' : 'הוספת תמונה'}
        </label>
        {remaining !== null && (
          <span className="note" data-testid="ai-remaining">
            נשארו {remaining} ניתוחים היום
          </span>
        )}
      </div>
      {preview && (
        <div className="ai-box__preview">
          <img src={preview} alt="התמונה שנבחרה לניתוח" />
          <button type="button" onClick={clearImage}>
            הסרת התמונה
          </button>
        </div>
      )}
      <p className="note" id={`${id}-privacy`}>
        לניתוח נשלחים רק הטקסט והתמונה, בלי שם, מייל או משקל. התמונה לא נשמרת. כדאי לא לצלם אנשים או
        מסמכים.
      </p>
      <div role="alert" className="ai-box__error">
        {error === 'tooBig' && `התמונה גדולה מדי (עד ${MAX_IMAGE_MB} MB).`}
        {error && error !== 'tooBig' && AI_ERROR_MESSAGE[error]}
      </div>
      {busy && (
        <p role="status" className="ai-box__busy">
          מנתח את הארוחה…
        </p>
      )}
      {answer && (
        <AiReview
          answer={answer}
          meal={meal}
          onCancel={() => setAnswer(null)}
          onSave={(items) => {
            addItems(items, answer.tip);
            setAnswer(null);
            clearImage();
            onLogged();
          }}
        />
      )}
    </div>
  );
}
