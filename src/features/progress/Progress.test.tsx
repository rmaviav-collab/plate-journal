import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../app/App';
import { profile } from '../../lib/test-helpers';
import { LocalRepository, memoryStorage } from '../../store/localRepository';

let repo: LocalRepository;
beforeEach(() => {
  repo = new LocalRepository(memoryStorage());
});

async function fillProfile(values: { age: string; height: string; weight: string }) {
  await userEvent.clear(screen.getByLabelText('גיל'));
  await userEvent.type(screen.getByLabelText('גיל'), values.age);
  await userEvent.clear(screen.getByLabelText('גובה (ס״מ)'));
  await userEvent.type(screen.getByLabelText('גובה (ס״מ)'), values.height);
  await userEvent.clear(screen.getByLabelText('משקל (ק״ג)'));
  await userEvent.type(screen.getByLabelText('משקל (ק״ג)'), values.weight);
  await userEvent.click(screen.getByRole('button', { name: 'שמירה וחישוב' }));
}

describe('first visit: personal details', () => {
  it('welcomes a new user with the details form and validates it', async () => {
    render(<App repository={repo} />);
    expect(
      await screen.findByRole('heading', { name: 'ברוכים הבאים ליומן הצלחת' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /מה אכלת/ })).toBeNull();

    await fillProfile({ age: '12', height: '165', weight: '70' });
    expect(screen.getByText('גיל צריך להיות בין 18 ל־100')).toBeInTheDocument();
    expect(screen.getByLabelText('גיל')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('גיל')).toHaveFocus();
  });

  it('saves the details, shows the target and opens the day screen', async () => {
    render(<App repository={repo} />);
    await screen.findByRole('heading', { name: 'ברוכים הבאים ליומן הצלחת' });
    await fillProfile({ age: '30', height: '165', weight: '70' }); // sedentary: target 1,430
    expect(await screen.findByRole('heading', { name: /מה אכלת/ })).toBeInTheDocument();
    expect(screen.getByTestId('profile-target')).toHaveTextContent('1,430');
    expect(await repo.loadProfile()).toMatchObject({ age: 30, heightCm: 165, weightKg: 70 });
    // The starting weight is recorded for later progress.
    expect(Object.values((await repo.loadMeta()).weights)).toEqual([70]);
  });

  it('does not suggest weight loss under BMI 18.5', async () => {
    render(<App repository={repo} />);
    await screen.findByRole('heading', { name: 'ברוכים הבאים ליומן הצלחת' });
    await fillProfile({ age: '25', height: '170', weight: '50' });
    expect(await screen.findByText(/ירידה במשקל אינה מומלצת/)).toBeInTheDocument();
  });
});

describe('progress', () => {
  async function renderWithProfile() {
    await repo.saveProfile(profile({ activity: 'light' }));
    render(<App repository={repo} />);
    await screen.findByRole('heading', { name: 'ההתקדמות שלך' });
  }

  it('shows 7 days in the chart', async () => {
    await renderWithProfile();
    const chart = screen.getByRole('heading', { name: 'שבעת הימים האחרונים' }).parentElement!;
    expect(within(chart).getAllByRole('listitem')).toHaveLength(7);
    expect(within(chart).getByText(/הקו הוא היעד \(1,460\)/)).toBeInTheDocument();
  });

  it('changing the weight updates the target and celebrates a drop', async () => {
    await renderWithProfile();
    const before = screen.getByTestId('profile-target').textContent;
    await userEvent.click(screen.getByRole('button', { name: 'שינוי משקל' }));
    const input = screen.getByLabelText('משקל חדש בק״ג');
    await userEvent.clear(input);
    await userEvent.type(input, '68.5');
    await userEvent.click(screen.getByRole('button', { name: 'שמירה' }));
    expect(screen.getByText(/ירידה של 1.5 ק״ג!/)).toBeInTheDocument();
    expect(screen.getByTestId('weight-now')).toHaveTextContent('68.5');
    expect(screen.getByTestId('profile-target').textContent).not.toBe(before);
    expect((await repo.loadProfile())?.weightKg).toBe(68.5);
  });

  it('rejects an impossible weight', async () => {
    await renderWithProfile();
    await userEvent.click(screen.getByRole('button', { name: 'שינוי משקל' }));
    const input = screen.getByLabelText('משקל חדש בק״ג');
    await userEvent.clear(input);
    await userEvent.type(input, '5');
    await userEvent.click(screen.getByRole('button', { name: 'שמירה' }));
    expect(screen.getByText('נא להזין משקל בין 35 ל־250')).toBeInTheDocument();
  });
});

describe('surprise badges', () => {
  it('shows no badges area and no list of possible badges before the first one', async () => {
    await repo.saveProfile(profile());
    render(<App repository={repo} />);
    await screen.findByRole('heading', { name: 'ההתקדמות שלך' });
    expect(screen.queryByRole('heading', { name: 'התגים שלך' })).toBeNull();
    expect(screen.queryByText('שבוע ברצף')).toBeNull();
    expect(screen.queryByText('חודש ברצף')).toBeNull();
  });

  it('awards the first badge as a surprise and shows only earned badges', async () => {
    await repo.saveProfile(profile());
    render(<App repository={repo} />);
    await userEvent.type(await screen.findByRole('textbox', { name: /בחופשיות/ }), 'תפוח');
    await userEvent.click(await screen.findByRole('button', { name: /^תפוח ·/ }));
    await userEvent.click(screen.getByRole('button', { name: 'הוספה' }));

    expect(screen.getByText('הפתעה! קיבלת תג: רישום ראשון')).toBeInTheDocument();
    const area = screen.getByRole('region', { name: 'התגים שלך' });
    expect(within(area).getAllByRole('listitem')).toHaveLength(1);
    expect(within(area).getByText('רישום ראשון')).toBeInTheDocument();
    expect((await repo.loadMeta()).badges).toEqual(['firstLog']);
  });
});
