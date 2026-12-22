import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SignInScreen, type AuthActions } from './SignInScreen';

function setup(over: Partial<AuthActions> = {}) {
  const actions: AuthActions = {
    signInWithGoogle: vi.fn(async () => {}),
    signInWithEmail: vi.fn(async () => {}),
    signUpWithEmail: vi.fn(async () => {}),
    resetPassword: vi.fn(async () => {}),
    ...over,
  };
  const onGuest = vi.fn();
  render(<SignInScreen actions={actions} onGuest={onGuest} />);
  return { actions, onGuest };
}

describe('sign-in screen', () => {
  it('signs in with Google', async () => {
    const { actions } = setup();
    await userEvent.click(screen.getByRole('button', { name: /המשך עם Google/ }));
    expect(actions.signInWithGoogle).toHaveBeenCalled();
  });

  it('signs in with email, trimming spaces', async () => {
    const { actions } = setup();
    await userEvent.type(screen.getByLabelText('מייל'), ' dana@example.com ');
    await userEvent.type(screen.getByLabelText('סיסמה'), 'secret-pass');
    await userEvent.click(screen.getAllByRole('button', { name: 'התחברות' }).at(-1)!);
    expect(actions.signInWithEmail).toHaveBeenCalledWith('dana@example.com', 'secret-pass');
  });

  it('shows a Hebrew message when sign-in fails', async () => {
    setup({
      signInWithEmail: vi.fn(async () => {
        throw { code: 'auth/invalid-credential' };
      }),
    });
    await userEvent.type(screen.getByLabelText('מייל'), 'dana@example.com');
    await userEvent.type(screen.getByLabelText('סיסמה'), 'nope');
    await userEvent.click(screen.getAllByRole('button', { name: 'התחברות' }).at(-1)!);
    expect(await screen.findByRole('alert')).toHaveTextContent('המייל או הסיסמה לא נכונים.');
  });

  it('asks for at least 8 characters when creating an account', async () => {
    const { actions } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'חשבון חדש' }));
    await userEvent.type(screen.getByLabelText('מייל'), 'dana@example.com');
    await userEvent.type(screen.getByLabelText(/^סיסמה/), 'short');
    await userEvent.click(screen.getByRole('button', { name: 'יצירת חשבון' }));
    expect(screen.getByRole('alert')).toHaveTextContent('8 תווים לפחות');
    expect(actions.signUpWithEmail).not.toHaveBeenCalled();
  });

  it('sends a reset link only when an email is written', async () => {
    const { actions } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'שכחתי סיסמה' }));
    expect(screen.getByRole('alert')).toHaveTextContent('נא לכתוב קודם את כתובת המייל');
    expect(screen.getByLabelText('מייל')).toHaveFocus();
    await userEvent.type(screen.getByLabelText('מייל'), 'dana@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'שכחתי סיסמה' }));
    expect(actions.resetPassword).toHaveBeenCalledWith('dana@example.com');
    expect(await screen.findByText(/נשלח אליו קישור לאיפוס/)).toBeInTheDocument();
  });

  it('can continue without an account', async () => {
    const { onGuest } = setup();
    await userEvent.click(screen.getByRole('button', { name: /להמשיך בלי חשבון/ }));
    expect(onGuest).toHaveBeenCalled();
  });
});
