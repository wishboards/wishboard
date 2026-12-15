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

  it('validates invalid JSON and handles 401 and error responses for save and clear', async () => {
    const setMessage = vi.fn();
    const setError = vi.fn();
    const onSessionExpired = vi.fn();

    render(
      <ProfileOverridesSection
        authHeader={{ Authorization: 'Bearer admin-tok' }}
        setMessage={setMessage}
        setError={setError}
        onSessionExpired={onSessionExpired}
      />
    );

    fireEvent.change(screen.getByLabelText('Override Section'), {
      target: { value: 'categories' },
    });
    fireEvent.change(screen.getByLabelText('Override JSON'), {
      target: { value: '{bad-json' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Override' }));
    expect(setError).toHaveBeenCalledWith('Invalid JSON for profile override.');

    fireEvent.change(screen.getByLabelText('Override JSON'), {
      target: { value: '["a"]' },
    });

    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    // 401 on save
    fetchSpy.mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({}) } as any);
    fireEvent.click(screen.getByRole('button', { name: 'Save Override' }));
    await waitFor(() => expect(onSessionExpired).toHaveBeenCalledTimes(1));

    // 400 error message on save
    fetchSpy.mockResolvedValueOnce({
      ok: false,
      status: 400,
      json: async () => ({ error: 'Bad override' }),
    } as any);
    fireEvent.click(screen.getByRole('button', { name: 'Save Override' }));
    await waitFor(() => expect(setError).toHaveBeenCalledWith('Bad override'));

    // 401 on clear
    fetchSpy.mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({}) } as any);
    fireEvent.click(screen.getByRole('button', { name: 'Clear All Overrides' }));
    await waitFor(() => expect(onSessionExpired).toHaveBeenCalledTimes(2));

    // 500 fallback error on clear
    fetchSpy.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => ({}),
    } as any);
    fireEvent.click(screen.getByRole('button', { name: 'Clear All Overrides' }));
    await waitFor(() =>
      expect(setError).toHaveBeenCalledWith('Failed to clear profile overrides.')
    );
  });
});
