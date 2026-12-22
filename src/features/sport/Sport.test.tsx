import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../app/App';
import { addDays, toIsoDate, weekStart } from '../../lib/dates';
import { item, nutrients, profile, workout } from '../../lib/test-helpers';
import type { Profile } from '../../lib/types';
import { emptyDay } from '../../lib/validate';
import { LocalRepository, memoryStorage } from '../../store/localRepository';

let repo: LocalRepository;
const today = toIsoDate(new Date());
beforeEach(() => {
  repo = new LocalRepository(memoryStorage());
});

async function renderWith(p: Partial<Profile> = {}) {
  await repo.saveProfile(profile(p)); // 70 kg
  render(<App repository={repo} />);
  await screen.findByRole('heading', { name: 'תנועה' });
}
const sport = () => screen.getByRole('region', { name: 'תנועה' });

describe('sport', () => {
  it('logs a workout as a bonus: the eating target stays the same', async () => {
    await renderWith({ activity: 'light' });
    const targetBefore = screen.getByTestId('profile-target').textContent;
    await userEvent.click(within(sport()).getByRole('button', { name: 'ריצה' }));
    await userEvent.click(within(sport()).getByRole('button', { name: '30 דק׳' }));
    expect(within(sport()).getByText('כ־280 קלוריות')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'הוספת פעילות' }));

    expect(screen.getByText('כל הכבוד! 30 דקות ריצה')).toBeInTheDocument();
    expect(screen.getByText(/השבוע: 30 מתוך 150 דקות/)).toBeInTheDocument();
    expect(screen.getByTestId('sport-bonus')).toHaveTextContent('+280');
    expect(screen.getByTestId('week-minutes')).toHaveTextContent('30');
    expect(screen.getByTestId('profile-target').textContent).toBe(targetBefore);
    expect(screen.getByText(/נשארו 1,460/)).toBeInTheDocument();
    // Surprise badge for the first workout.
    expect(screen.getByText('הפתעה! קיבלת תג: אימון ראשון')).toBeInTheDocument();
    expect((await repo.loadDay(today)).workouts[0]).toMatchObject({ type: 'running', minutes: 30 });

    await userEvent.click(screen.getByRole('button', { name: 'מחיקת ריצה 30 דקות' }));
    expect(screen.getByTestId('sport-bonus')).toHaveTextContent('+0');
    expect((await repo.loadDay(today)).workouts).toEqual([]);
  });

  it('rejects an impossible number of minutes', async () => {
    await renderWith();
    const input = screen.getByLabelText('כמה דקות?');
    await userEvent.clear(input);
    await userEvent.type(input, '2');
    await userEvent.click(screen.getByRole('button', { name: 'הוספת פעילות' }));
    expect(screen.getByText('מספר דקות שלם בין 5 ל־300')).toBeInTheDocument();
    expect(input).toHaveFocus();
  });

  it('counts the week and mentions it in the day summary', async () => {
    const start = weekStart(today);
    if (start !== today)
      await repo.saveDay({ ...emptyDay(start), workouts: [workout({ id: 'w0', minutes: 120 })] });
    await repo.saveDay({
      ...emptyDay(today),
      items: [item({ meal: 'dinner', perUnit: nutrients({ kcal: 500 }) })],
      workouts: [workout({ id: 'w1', minutes: start === today ? 150 : 30 })],
    });
    await renderWith();
    expect(screen.getByTestId('week-minutes')).toHaveTextContent('150');
    expect(screen.getByText('הגעת להמלצה של 150 דקות בשבוע. מצוין!')).toBeInTheDocument();
    expect(screen.getByText('הגעת ליעד של 150 דקות תנועה השבוע!')).toBeInTheDocument();
  });
});

describe('activity level suggestion', () => {
  async function threeActiveWeeks() {
    const thisWeek = weekStart(today);
    for (let w = 1; w <= 3; w++)
      for (const d of [0, 2, 4]) {
        const date = addDays(thisWeek, -7 * w + d);
        await repo.saveDay({
          ...emptyDay(date),
          workouts: [workout({ id: `${w}${d}`, minutes: 50 })],
        });
      }
  }

  it('suggests a higher level after three active weeks, and updates the target', async () => {
    await threeActiveWeeks();
    await renderWith({ activity: 'light' });
    const note = screen.getByRole('note', { name: 'הצעה לעדכון רמת הפעילות' });
    const before = screen.getByTestId('profile-target').textContent;
    await userEvent.click(within(note).getByRole('button', { name: /^עדכון ל״בינונית״/ }));
    expect(screen.queryByRole('note', { name: 'הצעה לעדכון רמת הפעילות' })).toBeNull();
    expect((await repo.loadProfile())?.activity).toBe('moderate');
    expect(screen.getByTestId('profile-target').textContent).not.toBe(before);
  });

  it('"not now" hides it for this week, also after reload', async () => {
    await threeActiveWeeks();
    await renderWith({ activity: 'light' });
    await userEvent.click(screen.getByRole('button', { name: 'לא עכשיו' }));
    expect(screen.queryByRole('note', { name: 'הצעה לעדכון רמת הפעילות' })).toBeNull();
    expect((await repo.loadMeta()).suggestionDismissedWeek).toBe(weekStart(today));
    expect((await repo.loadProfile())?.activity).toBe('light');
  });

  it('says nothing when the chosen level already fits', async () => {
    await threeActiveWeeks();
    await renderWith({ activity: 'moderate' });
    expect(screen.queryByRole('note', { name: 'הצעה לעדכון רמת הפעילות' })).toBeNull();
  });
});
