import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../app/App';
import { addDays, toIsoDate } from '../../lib/dates';
import { item, nutrients, profile } from '../../lib/test-helpers';
import { emptyDay } from '../../lib/validate';
import { LocalRepository, memoryStorage } from '../../store/localRepository';

let repo: LocalRepository;
const today = toIsoDate(new Date());
beforeEach(() => {
  repo = new LocalRepository(memoryStorage());
});

async function renderWithProfile() {
  await repo.saveProfile(profile({ activity: 'light' }));
  render(<App repository={repo} />);
  await screen.findByRole('heading', { name: 'הארוחות של היום' });
}

const mealCard = (name: string) => screen.getByRole('region', { name });

describe('manual entry and my foods', () => {
  it('adds a food by hand, keeps it in "my foods", and suggests it next time', async () => {
    await renderWithProfile();
    await userEvent.type(screen.getByRole('textbox', { name: /בחופשיות/ }), 'עוגת שמרים של סבתא');
    await userEvent.click(screen.getByRole('button', { name: /הזנה ידנית/ }));
    expect(screen.getByLabelText('שם המזון')).toHaveValue('עוגת שמרים של סבתא');

    await userEvent.click(screen.getByRole('button', { name: 'הוספה ליומן' }));
    expect(screen.getByText('נא לכתוב כמה קלוריות')).toBeInTheDocument();
    expect(screen.getByLabelText('קלוריות ליחידה')).toHaveFocus();

    await userEvent.type(screen.getByLabelText('קלוריות ליחידה'), '280');
    await userEvent.type(screen.getByLabelText('יחידה (לא חובה)'), 'פרוסה');
    await userEvent.selectOptions(screen.getByLabelText('סוג'), 'treat');
    await userEvent.click(screen.getByText('ערכים נוספים (לא חובה)'));
    await userEvent.type(screen.getByLabelText('סוכרים (גרם)'), '18');
    await userEvent.click(screen.getByRole('button', { name: 'הוספה ליומן' }));

    expect(screen.getByTestId('eaten')).toHaveTextContent('280');
    expect(screen.getByText(/נשמר גם ב״המזונות שלי״/)).toBeInTheDocument();
    const meta = await repo.loadMeta();
    expect(meta.myFoods).toHaveLength(1);
    expect(meta.myFoods[0]).toMatchObject({ name: 'עוגת שמרים של סבתא', unit: 'פרוסה' });
    expect(meta.myFoods[0]!.perUnit.sugar).toBe(18);
    expect((await repo.loadDay(today)).items[0]).toMatchObject({
      quality: 'treat',
      source: 'manual',
    });

    // Next time, typing with a typo suggests it, marked as personal.
    await userEvent.type(screen.getByRole('textbox', { name: /בחופשיות/ }), '2 עוגת שמרים');
    await userEvent.click(
      await screen.findByRole('button', { name: /^שלי ·\s*עוגת שמרים של סבתא/ }),
    );
    expect(screen.getByLabelText('כמה יחידות?')).toHaveValue(2);
    await userEvent.click(screen.getByRole('button', { name: 'הוספה' }));
    expect(screen.getByTestId('eaten')).toHaveTextContent('840');
  });

  it('can skip saving to my foods', async () => {
    await renderWithProfile();
    await userEvent.click(screen.getByRole('button', { name: /הזנה ידנית/ }));
    await userEvent.type(screen.getByLabelText('שם המזון'), 'מרק של אמא');
    await userEvent.type(screen.getByLabelText('קלוריות ליחידה'), '150');
    await userEvent.click(screen.getByLabelText(/לשמור ב״המזונות שלי״/));
    await userEvent.click(screen.getByRole('button', { name: 'הוספה ליומן' }));
    expect(screen.getByTestId('eaten')).toHaveTextContent('150');
    expect((await repo.loadMeta()).myFoods).toEqual([]);
    expect(screen.queryByText(/^המזונות שלי/)).toBeNull();
  });

  it('adds from and removes from the my-foods list', async () => {
    await repo.saveMeta({
      loggedDays: [],
      weights: {},
      badges: [],
      myFoods: [
        {
          id: 'm1',
          name: 'שייק ירוק',
          perUnit: nutrients({ kcal: 190 }),
          unit: 'כוס',
          quality: 'good',
          produce: true,
          createdAt: 1,
        },
      ],
    });
    await renderWithProfile();
    await userEvent.click(screen.getByText('המזונות שלי (1)'));
    await userEvent.click(screen.getByRole('button', { name: 'הוספת שייק ירוק' }));
    expect(screen.getByTestId('eaten')).toHaveTextContent('190');
    await userEvent.click(screen.getByRole('button', { name: 'הסרת שייק ירוק מהמזונות שלי' }));
    expect(screen.queryByText(/^המזונות שלי/)).toBeNull();
    // The logged item stays.
    expect(screen.getByTestId('eaten')).toHaveTextContent('190');
  });
});

describe('editing logged items', () => {
  it('changes quantity and moves an item to another meal', async () => {
    await repo.saveDay({
      ...emptyDay(today),
      items: [
        item({
          id: 'i1',
          name: 'יוגורט',
          meal: 'breakfast',
          perUnit: nutrients({ kcal: 100 }),
          unitLabel: 'גביע',
        }),
      ],
    });
    await renderWithProfile();
    await userEvent.click(within(mealCard('בוקר')).getByRole('button', { name: 'עריכת יוגורט' }));
    const qty = screen.getByLabelText('כמות (גביע)');
    await userEvent.clear(qty);
    await userEvent.type(qty, '0');
    await userEvent.click(screen.getByRole('button', { name: 'שמירה' }));
    expect(screen.getByText('כמות בין 0.25 ל־50')).toBeInTheDocument();

    await userEvent.clear(qty);
    await userEvent.type(qty, '1.5');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'ארוחה' }), 'morningSnack');
    await userEvent.click(screen.getByRole('button', { name: 'שמירה' }));

    expect(within(mealCard('בוקר')).getByText('עוד לא נרשם כלום')).toBeInTheDocument();
    expect(within(mealCard('ארוחת עשר')).getByText('1.5 × יוגורט')).toBeInTheDocument();
    expect(screen.getByTestId('eaten')).toHaveTextContent('150');
    expect((await repo.loadDay(today)).items[0]).toMatchObject({
      quantity: 1.5,
      meal: 'morningSnack',
    });
  });
});

describe('copying a meal from yesterday', () => {
  it("offers yesterday's meal when today's is empty, and copies it", async () => {
    await repo.saveDay({
      ...emptyDay(addDays(today, -1)),
      items: [
        item({
          id: 'y1',
          name: 'שיבולת שועל',
          meal: 'breakfast',
          perUnit: nutrients({ kcal: 150 }),
        }),
        item({ id: 'y2', name: 'בננה', meal: 'breakfast', perUnit: nutrients({ kcal: 105 }) }),
        item({ id: 'y3', name: 'סלט', meal: 'lunch', perUnit: nutrients({ kcal: 80 }) }),
      ],
    });
    await renderWithProfile();
    expect(within(mealCard('ערב')).queryByRole('button', { name: /העתקת/ })).toBeNull();
    await userEvent.click(
      within(mealCard('בוקר')).getByRole('button', {
        name: 'העתקת בוקר מאתמול (2 פריטים, 255 קל׳)',
      }),
    );
    expect(screen.getByText('בוקר הועתקה מאתמול')).toBeInTheDocument();
    expect(screen.getByTestId('eaten')).toHaveTextContent('255');
    expect(within(mealCard('בוקר')).queryByRole('button', { name: /העתקת/ })).toBeNull();
    // Yesterday is untouched.
    expect((await repo.loadDay(addDays(today, -1))).items).toHaveLength(3);
    const copied = (await repo.loadDay(today)).items;
    expect(copied.map((i) => i.id)).not.toContain('y1');
  });
});
