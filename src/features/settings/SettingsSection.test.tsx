import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../app/App';
import type { Session } from '../../app/session';
import { toIsoDate } from '../../lib/dates';
import { item, nutrients, profile } from '../../lib/test-helpers';
import { emptyDay } from '../../lib/validate';
import { LocalRepository, memoryStorage } from '../../store/localRepository';

let repo: LocalRepository;
let blobs: Blob[];

beforeEach(async () => {
  repo = new LocalRepository(memoryStorage());
  await repo.saveProfile(profile());
  await repo.saveDay({
    ...emptyDay(toIsoDate(new Date())),
    items: [item({ name: 'בננה', perUnit: nutrients({ kcal: 105 }) })],
  });
  blobs = [];
  URL.createObjectURL = vi.fn((b: Blob) => {
    blobs.push(b);
    return 'blob:x';
  });
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

async function renderWith(session: Session) {
  render(<App repository={repo} session={session} />);
  await screen.findByRole('heading', { name: 'הגדרות ונתונים' });
  return screen.getByRole('region', { name: 'הגדרות ונתונים' });
}

const guest = () => ({
  kind: 'guest' as const,
  signIn: vi.fn<() => void>(),
  deleteData: vi.fn<() => void>(),
});

describe('export', () => {
  it('downloads the whole journal as JSON', async () => {
    const s = await renderWith(guest());
    await userEvent.click(within(s).getByRole('button', { name: /JSON/ }));
    const data = JSON.parse(await blobs[0]!.text());
    expect(data).toMatchObject({ app: 'plate-journal', profile: profile() });
    expect(data.days[0].items[0].name).toBe('בננה');
    expect(within(s).getByText('הקובץ ירד למכשיר.')).toBeInTheDocument();
  });

  it('downloads a CSV for spreadsheets', async () => {
    const s = await renderWith(guest());
    await userEvent.click(within(s).getByRole('button', { name: /CSV/ }));
    const csv = await blobs[0]!.text();
    expect(csv).toContain('בננה');
    expect(csv.split('\r\n')[0]).toContain('קלוריות');
  });
});

describe('deleting', () => {
  it('guest: deletes device data only after typing the confirmation word', async () => {
    const session = guest();
    const s = await renderWith(session);
    await userEvent.click(within(s).getByRole('button', { name: 'מחיקת הנתונים…' }));
    const go = within(s).getByRole('button', { name: 'למחוק לתמיד' });
    expect(go).toBeDisabled();
    await userEvent.type(within(s).getByLabelText(/לאישור, כתבו/), 'מחיקה');
    await userEvent.click(go);
    expect(session.deleteData).toHaveBeenCalled();
  });

  it('cancel closes the confirmation', async () => {
    const s = await renderWith(guest());
    await userEvent.click(within(s).getByRole('button', { name: 'מחיקת הנתונים…' }));
    await userEvent.click(within(s).getByRole('button', { name: 'ביטול' }));
    expect(within(s).queryByRole('group', { name: 'אישור מחיקה' })).toBeNull();
  });

  it('email account: asks for the password and explains a wrong one', async () => {
    const deleteAccount = vi.fn(async () => {
      throw { code: 'auth/invalid-credential' };
    });
    const s = await renderWith({
      kind: 'account',
      label: 'dana@example.com',
      signOut: vi.fn(),
      provider: 'password',
      deleteAccount,
    });
    await userEvent.click(within(s).getByRole('button', { name: 'מחיקת החשבון…' }));
    await userEvent.type(within(s).getByLabelText(/לאישור, כתבו/), 'מחיקה');
    expect(within(s).getByRole('button', { name: 'למחוק לתמיד' })).toBeDisabled();
    await userEvent.type(within(s).getByLabelText('הסיסמה של החשבון'), 'wrong');
    await userEvent.click(within(s).getByRole('button', { name: 'למחוק לתמיד' }));
    expect(deleteAccount).toHaveBeenCalledWith('wrong');
    expect(await within(s).findByRole('alert')).toHaveTextContent('המייל או הסיסמה לא נכונים.');
  });

  it('Google account: confirms with Google, no password field', async () => {
    const deleteAccount = vi.fn(async () => {});
    const s = await renderWith({
      kind: 'account',
      label: 'dana@example.com',
      signOut: vi.fn(),
      provider: 'google',
      deleteAccount,
    });
    await userEvent.click(within(s).getByRole('button', { name: 'מחיקת החשבון…' }));
    expect(within(s).queryByLabelText('הסיסמה של החשבון')).toBeNull();
    expect(within(s).getByText(/ייפתח חלון של Google/)).toBeInTheDocument();
    await userEvent.type(within(s).getByLabelText(/לאישור, כתבו/), 'מחיקה');
    await userEvent.click(within(s).getByRole('button', { name: 'למחוק לתמיד' }));
    expect(deleteAccount).toHaveBeenCalledWith(undefined);
  });
});
