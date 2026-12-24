import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../app/App';
import type { Session } from '../../app/session';
import { parseAiAnswer } from '../../lib/aiAnswer';
import type { AiResult, AiService } from '../../lib/aiService';
import { toIsoDate } from '../../lib/dates';
import { profile } from '../../lib/test-helpers';
import { LocalRepository, memoryStorage } from '../../store/localRepository';

const answer = parseAiAnswer({
  items: [
    {
      name: 'שקשוקה',
      kcal: 320,
      protein: 18,
      carbs: 14,
      fat: 22,
      quality: 'good',
      produce: true,
      assumption: '2 ביצים ברוטב עגבניות',
    },
    { name: 'פיתה', kcal: 275, carbs: 55, quality: 'ok', produce: false, assumption: 'פיתה רגילה' },
    {
      name: 'שמן זית',
      kcal: 120,
      fat: 14,
      quality: 'good',
      produce: false,
      assumption: 'כף אחת לטיגון',
    },
  ],
  tip: 'ארוחה צבעונית ומשביעה!',
});

let repo: LocalRepository;
let ai: AiService & { analyze: ReturnType<typeof vi.fn> };

function fakeAi(result: AiResult, remaining = 20): typeof ai {
  return { analyze: vi.fn(async () => result), remainingToday: vi.fn(async () => remaining) };
}

async function renderWithAi(service: AiService | undefined) {
  await repo.saveProfile(profile());
  const session: Session = {
    kind: 'account',
    label: 'dana@example.com',
    signOut: () => {},
    provider: 'google',
    deleteAccount: async () => {},
    ...(service ? { ai: service } : {}),
  };
  render(<App repository={repo} session={session} />);
  await screen.findByRole('heading', { name: 'הארוחות של היום' });
}
const box = () => screen.getByRole('textbox', { name: /בחופשיות/ });

beforeEach(() => {
  repo = new LocalRepository(memoryStorage());
});

describe('AI analysis', () => {
  it('is not offered without an AI service (guest mode)', async () => {
    await renderWithAi(undefined);
    expect(screen.queryByRole('button', { name: 'ניתוח AI' })).toBeNull();
  });

  it('shows what it found with assumptions, lets you fix it, and saves only after review', async () => {
    ai = fakeAi({ ok: true, remaining: 19, ...answer });
    await renderWithAi(ai);
    expect(await screen.findByTestId('ai-remaining')).toHaveTextContent('נשארו 20 ניתוחים היום');
    await userEvent.type(box(), 'שקשוקה עם פיתה');
    await userEvent.click(screen.getByRole('button', { name: 'ניתוח AI' }));

    expect(ai.analyze).toHaveBeenCalledWith({ text: 'שקשוקה עם פיתה' });
    const review = screen.getByRole('region', { name: /מה זיהיתי/ });
    expect(within(review).getByText('הנחה: 2 ביצים ברוטב עגבניות')).toBeInTheDocument();
    expect(within(review).getByTestId('ai-total')).toHaveTextContent('715');
    // Nothing is saved yet.
    expect(screen.getByTestId('eaten')).toHaveTextContent('0');

    await userEvent.click(within(review).getByLabelText('לכלול את פיתה'));
    await userEvent.selectOptions(within(review).getByLabelText('כמות של שקשוקה'), '0.5');
    const name = within(review).getAllByLabelText('שם הפריט')[2]!;
    await userEvent.clear(name);
    await userEvent.type(name, 'שמן קנולה');
    expect(within(review).getByTestId('ai-total')).toHaveTextContent('280');
    await userEvent.click(within(review).getByRole('button', { name: 'שמירה ביומן (2)' }));

    expect(screen.getByTestId('eaten')).toHaveTextContent('280');
    expect(screen.getByText('ארוחה צבעונית ומשביעה!')).toBeInTheDocument();
    expect(screen.getByTestId('ai-remaining')).toHaveTextContent('נשארו 19');
    expect(box()).toHaveValue('');
    const saved = (await repo.loadDay(toIsoDate(new Date()))).items;
    expect(saved.map((i) => [i.name, i.quantity, i.source])).toEqual([
      ['שקשוקה', 0.5, 'ai'],
      ['שמן קנולה', 1, 'ai'],
    ]);
    expect(saved[0]!.assumption).toBe('2 ביצים ברוטב עגבניות');
  });

  it('cancel saves nothing', async () => {
    ai = fakeAi({ ok: true, remaining: 19, ...answer });
    await renderWithAi(ai);
    await userEvent.type(box(), 'שקשוקה');
    await userEvent.click(screen.getByRole('button', { name: 'ניתוח AI' }));
    await userEvent.click(
      within(screen.getByRole('region', { name: /מה זיהיתי/ })).getByRole('button', {
        name: 'ביטול',
      }),
    );
    expect(screen.queryByRole('region', { name: /מה זיהיתי/ })).toBeNull();
    expect(screen.getByTestId('eaten')).toHaveTextContent('0');
    expect(box()).toHaveValue('שקשוקה');
  });

  it('says when part of the answer was unclear', async () => {
    ai = fakeAi({ ok: true, remaining: 19, ...answer, partial: true });
    await renderWithAi(ai);
    await userEvent.type(box(), 'ארוחה');
    await userEvent.click(screen.getByRole('button', { name: 'ניתוח AI' }));
    expect(screen.getByText(/חלק מהתשובה לא היה ברור/)).toBeInTheDocument();
  });

  it.each([
    ['dailyLimit', /הגעת למגבלה של 20 ניתוחים ליום/],
    ['offline', /אין חיבור לאינטרנט/],
    ['busy', /עמוס כרגע/],
    ['unreadable', /לא הצלחתי לזהות אוכל/],
    ['failed', /הניתוח לא הצליח/],
  ] as const)('explains a %s error and the database still works', async (error, message) => {
    ai = fakeAi({ ok: false, error, remaining: error === 'dailyLimit' ? 0 : 5 });
    await renderWithAi(ai);
    await userEvent.type(box(), 'תפוח');
    await userEvent.click(screen.getByRole('button', { name: 'ניתוח AI' }));
    expect(screen.getByRole('alert')).toHaveTextContent(message);
    // Fallback: the suggestions from the database are right there.
    await userEvent.click(await screen.findByRole('button', { name: /^תפוח ·/ }));
    await userEvent.click(screen.getByRole('button', { name: 'הוספה' }));
    expect(screen.getByTestId('eaten')).toHaveTextContent('94');
  });

  it('is disabled with no analyses left today', async () => {
    ai = fakeAi({ ok: false, error: 'dailyLimit' }, 0);
    await renderWithAi(ai);
    await userEvent.type(box(), 'תפוח');
    expect(await screen.findByTestId('ai-remaining')).toHaveTextContent('נשארו 0');
    expect(screen.getByRole('button', { name: 'ניתוח AI' })).toBeDisabled();
  });

  it('sends a chosen photo, which can also be analyzed without text', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:photo');
    URL.revokeObjectURL = vi.fn();
    ai = fakeAi({ ok: true, remaining: 19, ...answer });
    await renderWithAi(ai);
    const photo = new File(['x'], 'plate.jpg', { type: 'image/jpeg' });
    await userEvent.upload(screen.getByLabelText(/הוספת תמונה/), photo);
    expect(screen.getByRole('img', { name: 'התמונה שנבחרה לניתוח' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'ניתוח AI' }));
    expect(ai.analyze).toHaveBeenCalledWith({ text: '', image: photo });
    await userEvent.click(screen.getByRole('button', { name: 'הסרת התמונה' }));
    expect(screen.queryByRole('img', { name: 'התמונה שנבחרה לניתוח' })).toBeNull();
  });
});

describe('AI review accessibility', () => {
  it('has no axe violations (structure, names, roles)', async () => {
    const axe = (await import('axe-core')).default;
    ai = fakeAi({ ok: true, remaining: 19, ...answer, partial: true });
    await renderWithAi(ai);
    await userEvent.type(box(), 'שקשוקה');
    await userEvent.click(screen.getByRole('button', { name: 'ניתוח AI' }));
    const review = screen.getByRole('region', { name: /מה זיהיתי/ });
    // jsdom can't compute colours; contrast is checked in the browser tests.
    const results = await axe.run(review, { rules: { 'color-contrast': { enabled: false } } });
    expect(
      results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`),
    ).toEqual([]);
  });
});
