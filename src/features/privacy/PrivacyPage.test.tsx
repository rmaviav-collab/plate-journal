import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Root } from '../../app/Root';

afterEach(() => history.replaceState(null, '', '/'));

describe('privacy page', () => {
  it('opens at /privacy and says plainly what is sent to the AI', async () => {
    localStorage.setItem('pj:mode', 'guest');
    history.replaceState(null, '', '/privacy');
    render(<Root />);
    expect(screen.getByRole('heading', { name: 'פרטיות ושימוש בנתונים' })).toBeInTheDocument();
    expect(screen.getByText(/לא נשלחים שם, מייל, משקל, גיל/)).toBeInTheDocument();
    expect(screen.getByText(/Google רשאית להשתמש בתוכן שנשלח/)).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'חזרה ליומן' })[0]).toHaveAttribute('href', '/');
  });

  it('is linked from every page footer', async () => {
    localStorage.setItem('pj:mode', 'guest');
    render(<Root />);
    expect(await screen.findByRole('link', { name: 'פרטיות ושימוש בנתונים' })).toHaveAttribute(
      'href',
      '/privacy',
    );
  });
});
