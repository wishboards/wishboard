import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import ProfileOverridesSection from './ProfileOverridesSection';

describe('ProfileOverridesSection (#726)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('saves valid JSON override via PUT /api/admin/profile-overrides', async () => {
    const setMessage = vi.fn();
    const setError = vi.fn();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, json: async () => ({ success: true }) } as any);

    render(
      <ProfileOverridesSection
        authHeader={{ Authorization: 'Bearer admin-tok' }}
        setMessage={setMessage}
        setError={setError}
      />
    );

    fireEvent.change(screen.getByLabelText('Override JSON'), {
      target: { value: '{"interests":["Shibari"]}' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Override' }));

    await waitFor(() => expect(fetchSpy).toHaveBeenCalled());
    expect(setMessage).toHaveBeenCalledWith('Saved "suggestions" profile override.');
    expect(setError).toHaveBeenCalledWith(null);
  });

  it('clears all overrides via DELETE /api/admin/profile-overrides', async () => {
    const setMessage = vi.fn();
    const setError = vi.fn();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, json: async () => ({ success: true }) } as any);

    render(
      <ProfileOverridesSection
        authHeader={{ Authorization: 'Bearer admin-tok' }}
        setMessage={setMessage}
        setError={setError}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Clear All Overrides' }));

    await waitFor(() => expect(fetchSpy).toHaveBeenCalled());
    expect(setMessage).toHaveBeenCalledWith('Cleared all DB profile overrides.');
  });
});
