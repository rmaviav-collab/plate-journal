import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UPDATE_EVENT } from '../app/pwa';
import { ConnectionBanner } from './ConnectionBanner';

function setOnline(value: boolean) {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(value);
  act(() => void window.dispatchEvent(new Event(value ? 'online' : 'offline')));
}
afterEach(() => vi.restoreAllMocks());

describe('ConnectionBanner', () => {
  it('says logging still works while offline, and hides when back online', () => {
    render(<ConnectionBanner />);
    expect(screen.queryByText(/אין חיבור/)).toBeNull();
    setOnline(false);
    expect(screen.getByRole('status')).toHaveTextContent('אפשר להמשיך לרשום מהמאגר');
    setOnline(true);
    expect(screen.queryByText(/אין חיבור/)).toBeNull();
  });

  it('offers a new version and applies it only when asked', async () => {
    const apply = vi.fn();
    render(<ConnectionBanner />);
    act(() => void window.dispatchEvent(new CustomEvent(UPDATE_EVENT, { detail: { apply } })));
    expect(screen.getByText('יש גרסה חדשה של יומן הצלחת.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'אחר כך' }));
    expect(apply).not.toHaveBeenCalled();
    expect(screen.queryByText(/גרסה חדשה/)).toBeNull();

    act(() => void window.dispatchEvent(new CustomEvent(UPDATE_EVENT, { detail: { apply } })));
    await userEvent.click(screen.getByRole('button', { name: 'עדכון עכשיו' }));
    expect(apply).toHaveBeenCalledOnce();
  });
});
