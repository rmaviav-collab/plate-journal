import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Root } from './Root';

describe('root', () => {
  it('opens the device-only journal straight away for a guest, with a sign-in button', async () => {
    localStorage.setItem('pj:mode', 'guest');
    render(<Root />);
    expect(
      await screen.findByRole('heading', { name: 'ברוכים הבאים ליומן הצלחת' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'התחברות' })).toBeInTheDocument();
    expect(screen.getByTestId('account-line')).toHaveTextContent('במכשיר הזה בלבד');
  });
});
