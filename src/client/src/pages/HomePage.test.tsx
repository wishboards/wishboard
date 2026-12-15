import { describe, expect, it, vi, afterEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import HomePage from './HomePage';

describe('HomePage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders the main navigation and invokes onNavigate when buttons are clicked', () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => [] }));
    const onNavigate = vi.fn();
    render(<HomePage onNavigate={onNavigate} />);

    fireEvent.click(screen.getByRole('button', { name: /Enter a Wish/i }));
    expect(onNavigate).toHaveBeenCalledWith('enter');

    fireEvent.click(screen.getByRole('button', { name: /Search Wishes/i }));
    expect(onNavigate).toHaveBeenCalledWith('search');

    fireEvent.click(screen.getByRole('button', { name: /Big Screen Display/i }));
    expect(onNavigate).toHaveBeenCalledWith('display');

    fireEvent.click(screen.getByRole('button', { name: /My Account/i }));
    expect(onNavigate).toHaveBeenCalledWith('account');

    fireEvent.click(screen.getByRole('button', { name: /About Wishboard/i }));
    expect(onNavigate).toHaveBeenCalledWith('about');
  });

  it('displays active wish count and recent wishes preview strip (#713)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        headers: new Headers({ 'X-Total-Count': '42' }),
        json: async () => [
          { id: 'w1', content: 'Looking for D&D group' },
          { id: 'w2', content: 'Trading board games' },
        ],
      })
    );

    render(<HomePage onNavigate={vi.fn()} />);

    await waitFor(() =>
      expect(screen.getByTestId('home-wish-count')).toHaveTextContent(
        '42 active wishes on the board'
      )
    );
    expect(screen.getByText('Looking for D&D group')).toBeInTheDocument();
    expect(screen.getByText('Trading board games')).toBeInTheDocument();
  });
});
