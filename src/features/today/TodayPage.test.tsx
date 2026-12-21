import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../app/App';
import { PRAISE } from '../../lib/feedback';
import { profile } from '../../lib/test-helpers';
import { LocalRepository, memoryStorage } from '../../store/localRepository';

let repo: LocalRepository;
beforeEach(() => {
  repo = new LocalRepository(memoryStorage());
});

async function renderWithProfile() {
  await repo.saveProfile(profile({ activity: 'light' })); // target 1,460
  render(<App repository={repo} />);
  await screen.findByText(/נשארו 1,460/);
}

/** Types into the meal box and waits for suggestions from the (lazily loaded) database. */
async function type(text: string) {
  const box = screen.getByRole('textbox');
  await userEvent.clear(box);
  await userEvent.type(box, text);
  return box;
}

async function pick(name: RegExp) {
  await userEvent.click(await screen.findByRole('button', { name }));
  await userEvent.click(screen.getByRole('button', { name: 'הוספה' }));
}

describe('today screen', () => {
  it('asks for personal details before there is a target', async () => {
    render(<App repository={repo} />);
    expect(await screen.findByText(/כדי לקבל יעד קלוריות יומי/)).toBeInTheDocument();
  });

  it('logs a food from a suggestion with the quantity from the text, keeping the rest', async () => {
    await renderWithProfile();
    const box = await type('2 פרוסות לחם מלא עם קפה הפוך');
    await userEvent.click(await screen.findByRole('button', { name: /^לחם מלא/ }));
    expect(screen.getByLabelText('כמה יחידות?')).toHaveValue(2);
    await userEvent.click(screen.getByRole('button', { name: 'הוספה' }));

    expect(box).toHaveValue('קפה הפוך');
    expect(screen.getByTestId('eaten')).toHaveTextContent('150');
    expect(screen.getByText('2 × לחם מלא')).toBeInTheDocument();
    // Saved, and the streak started.
    expect((await repo.loadDay(new Date().toLocaleDateString('en-CA'))).items).toHaveLength(1);
    expect(screen.getByTestId('streak')).toHaveTextContent('1');
  });

  it('praises a nutritious choice and gives a warm tip for a treat', async () => {
    await renderWithProfile();
    await type('תפוח');
    await pick(/^תפוח ·/);
    expect(screen.getByText((text) => PRAISE.includes(text))).toBeInTheDocument();

    await type('במבה');
    await pick(/^במבה/);
    expect(screen.getByText('נרשם. טיפ קטן:')).toBeInTheDocument();
    expect(screen.getByText(/אין מזון אסור/)).toBeInTheDocument();
  });

  it('logs into the selected meal and deletes an item', async () => {
    await renderWithProfile();
    await userEvent.click(screen.getByRole('button', { name: 'ארוחת עשר' }));
    await type('בננה');
    await pick(/^בננה/);
    const snack = screen.getByRole('region', { name: 'ארוחת עשר' });
    expect(within(snack).getByText('בננה')).toBeInTheDocument();
    await userEvent.click(within(snack).getByRole('button', { name: 'מחיקת בננה' }));
    expect(within(snack).getByText('עוד לא נרשם כלום')).toBeInTheDocument();
  });

  it('shows the day summary only after dinner, with at most 3 ideas', async () => {
    await renderWithProfile();
    expect(screen.getByText(/יופיעו כאן אחרי שתרשמי ארוחת ערב/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'ערב' }));
    await type('שקשוקה');
    await pick(/^שקשוקה/);
    const summary = await screen.findByRole('region', { name: /סיכום היום/ });
    expect(within(summary).getByText('רעיונות למחר')).toBeInTheDocument();
    // Under 60% of the target: the gentle tip comes first.
    const ideas = within(summary).getAllByRole('listitem');
    expect(ideas.some((li) => /הרבה פחות מהיעד/.test(li.textContent ?? ''))).toBe(true);
    expect(within(summary).queryByText(/\d+\s*\/\s*100/)).toBeNull();
  });

  it('turns the goal bar saffron near the target and red with a calm message above it', async () => {
    await renderWithProfile();
    await type('פיצה');
    await userEvent.click(await screen.findByRole('button', { name: /^פיצה/ }));
    const qty = screen.getByLabelText('כמה יחידות?');
    await userEvent.clear(qty);
    await userEvent.type(qty, '5');
    await userEvent.click(screen.getByRole('button', { name: 'הוספה' }));
    expect(screen.getByRole('region', { name: 'יעד היום' })).toHaveClass('goalbar--near');
    await type('תפוח');
    await pick(/^תפוח ·/);
    expect(screen.getByRole('region', { name: 'יעד היום' })).toHaveClass('goalbar--over');
    expect(screen.getByTestId('goal-message')).toHaveTextContent('זה בסדר');
  });

  it('fills the water bottle in half liters', async () => {
    await renderWithProfile();
    const add = screen.getByRole('button', { name: /הוספת חצי ליטר/ });
    for (let i = 0; i < 4; i++) await userEvent.click(add);
    expect(screen.getByTestId('water')).toHaveTextContent('2');
    expect(screen.getByText('2 ליטר! הגוף שלך מודה לך')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'ביטול חצי ליטר' }));
    expect(screen.getByTestId('water')).toHaveTextContent('1.5');
  });

  it('moves between days but not into the future', async () => {
    await renderWithProfile();
    expect(screen.getByRole('button', { name: 'יום הבא' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'יום קודם' }));
    expect(screen.getByText('אתמול')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'להיום' }));
    await waitFor(() => expect(screen.getByText('היום')).toBeInTheDocument());
  });
});
