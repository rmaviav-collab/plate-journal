import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App shell', () => {
  it('shows the app title and the health disclaimer', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'יומן הצלחת' })).toBeInTheDocument();
    expect(screen.getByText(/אינו מחליף ייעוץ רפואי/)).toBeInTheDocument();
  });

  it('cycles the theme with the toggle button', async () => {
    render(<App />);
    const btn = screen.getByRole('button', { name: /מצב תצוגה/ });
    await userEvent.click(btn);
    expect(document.documentElement.dataset.theme).toBe('light');
    await userEvent.click(btn);
    expect(document.documentElement.dataset.theme).toBe('dark');
    await userEvent.click(btn);
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });
});
