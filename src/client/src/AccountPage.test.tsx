import '@testing-library/jest-dom/vitest';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { extractUrl } from '../../../tests/testUtils';
import { describe, beforeEach, afterEach, it, expect, vi } from 'vitest';

const useAuthMock = vi.fn();
const useExcludedWishesMock = vi.fn();

vi.mock('./AuthContext', () => ({
  useAuth: () => useAuthMock(),
}));

vi.mock('./hooks/useExcludedWishes', () => ({
  useExcludedWishes: () => useExcludedWishesMock(),
}));

import AccountPage, { useUsernameExistence } from './AccountPage';

describe('AccountPage', () => {
  beforeEach(() => {
    useAuthMock.mockReset();
    useExcludedWishesMock.mockReset();
    useExcludedWishesMock.mockReturnValue({
      excludedIds: [],
      excludeWish: vi.fn(),
      unexcludeWish: vi.fn(),
      loading: false,
    });
    vi.stubGlobal(
      'fetch',
      vi.fn((input) => {
        const url = extractUrl(input as RequestInfo | URL);
        if (url.includes('/api/users/exists')) {
          return Promise.resolve({ ok: true, json: () => Promise.resolve({ exists: false }) });
        }
        return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
      })
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders saved user identity attributes on the profile page', async () => {
    const refreshUser = vi.fn();
    useAuthMock.mockReturnValue({
      user: {
        id: 'user-test',
        username: 'tester',
        role: 'user',
        attributes: {
          gender: ['woman'],
          orientation: ['queer'],
          role: ['speaker'],
        },
      },
      token: 'fake-token',
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser,
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve([]) }))
    );

    render(<AccountPage />);

    expect(screen.getByText('Welcome back, tester')).toBeInTheDocument();
    expect(screen.getByText('Genders:')).toBeInTheDocument();
    expect(screen.getAllByText('woman')[0]).toBeInTheDocument();
    expect(screen.getByText('Orientations:')).toBeInTheDocument();
    expect(screen.getAllByText('queer')[0]).toBeInTheDocument();
    expect(screen.getByText('Roles:')).toBeInTheDocument();
    expect(screen.getAllByText('speaker')[0]).toBeInTheDocument();

    await screen.findByText('No wishes yet. Submit a new wish from the Enter a Wish page.');
  });

  it('submits register when in register mode with blank passphrase', async () => {
    const register = vi.fn().mockResolvedValue({ success: true, secret: 'auto-generated-secret' });
    useAuthMock.mockReturnValue({
      user: null,
      token: null,
      login: vi.fn(),
      register,
      logout: vi.fn(),
      refreshUser: vi.fn(),
    });

    render(<AccountPage />);

    const registerSubmitButton = screen.getByRole('button', { name: 'Register' });
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'newuser' } });
    fireEvent.click(registerSubmitButton);

    expect(register).toHaveBeenCalledWith('newuser', undefined, {});
    await screen.findByText(/Account created. Remember your passphrase:/);
  });

  it('shows a generated passphrase tip in register mode', async () => {
    useAuthMock.mockReturnValue({
      user: null,
      token: null,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser: vi.fn(),
    });

    render(<AccountPage />);
    expect(await screen.findByText(/Tip: Use a memorable passphrase like/)).toBeInTheDocument();
  });

  it('auto-switches to login once the username already exists', async () => {
    const login = vi
      .fn()
      .mockResolvedValue({ success: false, error: 'Invalid username or passphrase.' });
    const fetchMock = vi.fn((input) => {
      const url = extractUrl(input as RequestInfo | URL);
      if (url.includes('/api/users/exists')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ exists: true }) });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
    });
    vi.stubGlobal('fetch', fetchMock);

    useAuthMock.mockReturnValue({
      user: null,
      token: null,
      login,
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser: vi.fn(),
    });

    render(<AccountPage />);

    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'existinguser' } });

    await waitFor(
      () => {
        const submitButtons = screen.getAllByRole('button');
        const submitButton = submitButtons.find(
          (button) => button.getAttribute('type') === 'submit'
        );
        expect(submitButton).toBeDefined();
        expect(submitButton).toHaveTextContent('Login');
      },
      { timeout: 3000 }
    );
  });

  it('submits login when in login mode with provided passphrase', async () => {
    const login = vi
      .fn()
      .mockResolvedValue({ success: false, error: 'Invalid username or passphrase.' });
    const fetchMock = vi.fn((input) => {
      const url = extractUrl(input as RequestInfo | URL);
      if (url.includes('/api/users/exists')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ exists: true }) });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
    });
    vi.stubGlobal('fetch', fetchMock);

    useAuthMock.mockReturnValue({
      user: null,
      token: null,
      login,
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser: vi.fn(),
    });

    render(<AccountPage />);

    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'existinguser' } });

    const loginSubmitButton = await screen.findByRole('button', { name: 'Login' });

    fireEvent.change(screen.getByLabelText('Passphrase'), { target: { value: 'newpass' } });
    fireEvent.click(loginSubmitButton);

    expect(login).toHaveBeenCalledWith('existinguser', 'newpass');
    await screen.findByText('Invalid username or passphrase.');
  });

  it('resets to register mode when username is typed and then cleared', () => {
    useAuthMock.mockReturnValue({
      user: null,
      token: null,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser: vi.fn(),
    });

    render(<AccountPage />);
    const usernameInput = screen.getByLabelText('Username');
    fireEvent.change(usernameInput, { target: { value: 'alice' } });
    fireEvent.change(usernameInput, { target: { value: '' } });
    const submitButtons = screen
      .getAllByRole('button')
      .filter((button) => button.getAttribute('type') === 'submit');
    expect(submitButtons[0]).toHaveTextContent('Register');
  });

  it('lets logged-in users edit and save profile attributes', async () => {
    const refreshUser = vi.fn();
    const fetchMock = vi.fn((input, init) => {
      const url = extractUrl(input as RequestInfo | URL);
      if (url === '/api/users/me' && init?.method === 'PUT') {
        return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              attributes: {
                gender: ['woman'],
                orientation: ['queer'],
                role: ['speaker'],
              },
            }),
        });
      }
      if (url.includes('/api/users/me/wishes')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
      }
      if (url.includes('/api/users/exists')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ exists: false }) });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
    });
    vi.stubGlobal('fetch', fetchMock);

    useAuthMock.mockReturnValue({
      user: {
        id: 'user-test',
        username: 'tester',
        role: 'user',
        attributes: {
          gender: ['woman'],
          orientation: ['queer'],
          role: ['speaker'],
        },
      },
      token: 'fake-token',
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser,
    });

    render(<AccountPage />);

    fireEvent.click(screen.getByRole('tab', { name: 'Identity & Match' }));

    fireEvent.change(screen.getByLabelText('Genders'), { target: { value: 'woman' } });
    fireEvent.change(screen.getByLabelText('Orientations'), { target: { value: 'queer' } });
    fireEvent.change(screen.getByLabelText('Roles'), { target: { value: 'speaker' } });

    fireEvent.click(screen.getByRole('button', { name: 'Save attributes' }));

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/users/me',
        expect.objectContaining({ method: 'PUT' })
      )
    );
    expect(refreshUser).toHaveBeenCalled();
  });

  it('renders Edit Wish link and allows user to delete a wish', async () => {
    const fetchMock = vi.fn((input, _init) => {
      const url = extractUrl(input as RequestInfo | URL);
      if (url.includes('/api/users/me/wishes')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve([{ id: 'wish-1', content: 'test wish', flagged: 0 }]),
        });
      }
      if (url.includes('/api/wishes/wish-1/manage')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
    });
    vi.stubGlobal('fetch', fetchMock);

    useAuthMock.mockReturnValue({
      user: {
        id: 'user-test',
        username: 'tester',
      },
      token: 'fake-token',
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser: vi.fn(),
    });

    render(<AccountPage />);

    expect(await screen.findByText('test wish')).toBeInTheDocument();

    // Check Edit button
    const editButton = screen.getByRole('button', { name: 'Edit Wish' });
    fireEvent.click(editButton);
    expect(globalThis.location.hash).toBe('#manage-wish?id=wish-1');

    const deleteButton = screen.getByRole('button', { name: 'Delete Wish' });
    fireEvent.click(deleteButton);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/wishes/wish-1/manage',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ action: 'delete' }),
        })
      );
    });
  });

  it('shows error if registration fields are missing', async () => {
    useAuthMock.mockReturnValue({
      user: null,
      token: null,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser: vi.fn(),
    });
    render(<AccountPage />);
    const submit = screen
      .getAllByRole('button')
      .find((button) => button.getAttribute('type') === 'submit');
    fireEvent.click(submit!);
    expect(await screen.findByText('Username is required to register.')).toBeInTheDocument();
  });

  it('shows error if login fields are missing', async () => {
    const fetchMock = vi.fn((input) => {
      const url = extractUrl(input as RequestInfo | URL);
      if (url.includes('/api/users/exists')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ exists: true }) });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
    });
    vi.stubGlobal('fetch', fetchMock);

    useAuthMock.mockReturnValue({
      user: null,
      token: null,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser: vi.fn(),
    });
    render(<AccountPage />);
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'existinguser' } });
    const loginSubmitButton = await screen.findByRole('button', { name: 'Login' });
    fireEvent.click(loginSubmitButton);
    expect(
      await screen.findByText('Username and passphrase are required to log in.')
    ).toBeInTheDocument();
  });

  it('shows error if deleting a wish fails', async () => {
    const fetchMock = vi.fn((input, _init) => {
      const url = extractUrl(input as RequestInfo | URL);
      if (url.includes('/api/users/me/wishes')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve([{ id: 'wish-3', content: 'test', flagged: 0 }]),
        });
      }
      if (url.includes('/api/wishes/wish-3/manage')) {
        return Promise.resolve({
          ok: false,
          json: () => Promise.resolve({ error: 'Delete failed' }),
        });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
    });
    vi.stubGlobal('fetch', fetchMock);

    useAuthMock.mockReturnValue({
      user: {
        id: 'user-test',
        username: 'tester',
      },
      token: 'fake-token',
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser: vi.fn(),
    });

    render(<AccountPage />);
    const deleteButton = await screen.findByRole('button', { name: 'Delete Wish' });
    fireEvent.click(deleteButton);
    expect(await screen.findByText('Delete failed')).toBeInTheDocument();
  });

  it('allows user to type into identity fields during registration', async () => {
    const register = vi.fn().mockResolvedValue({ success: true, secret: 'secret' });
    useAuthMock.mockReturnValue({
      user: null,
      token: null,
      login: vi.fn(),
      register,
      logout: vi.fn(),
      refreshUser: vi.fn(),
    });
    render(<AccountPage />);

    // In register mode by default
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'testuser' } });
    fireEvent.change(screen.getByLabelText(/Identity Genders/i), { target: { value: 'man' } });
    fireEvent.change(screen.getByLabelText(/Identity Orientations/i), { target: { value: 'gay' } });
    fireEvent.change(screen.getByLabelText(/Identity Roles/i), { target: { value: 'top' } });

    const submit = screen
      .getAllByRole('button')
      .find((button) => button.getAttribute('type') === 'submit');
    fireEvent.click(submit!);

    expect(register).toHaveBeenCalledWith('testuser', undefined, {
      gender: 'man',
      orientation: 'gay',
      role: 'top',
    });
    await screen.findByText(/Account created. Remember your passphrase: secret/);
  });

  it('allows user to delete their account and handles cancellation', async () => {
    const logout = vi.fn();
    const fetchMock = vi.fn((input, init) => {
      const url = extractUrl(input as RequestInfo | URL);
      if (url.includes('/api/users/me/delete-preview')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ wishesCount: 2, wishmailsCount: 1 }),
        });
      }
      if (url.includes('/api/users/me/delete') && init?.method === 'POST') {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
      }
      if (url.includes('/api/users/me/wishes')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
    });
    vi.stubGlobal('fetch', fetchMock);

    useAuthMock.mockReturnValue({
      user: {
        id: 'user-test',
        username: 'tester',
      },
      token: 'fake-token',
      login: vi.fn(),
      register: vi.fn(),
      logout,
      refreshUser: vi.fn(),
    });

    render(<AccountPage />);

    fireEvent.click(screen.getByRole('tab', { name: 'Appearance & Security' }));

    // Click delete account
    const deleteBtn = screen.getByRole('button', { name: 'Delete Account' });
    fireEvent.click(deleteBtn);

    // Modal appears
    await waitFor(() =>
      expect(screen.getByText(/This action is permanent and cannot be undone/)).toBeInTheDocument()
    );

    // Cancel modal
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() =>
      expect(
        screen.queryByText(/This action is permanent and cannot be undone/)
      ).not.toBeInTheDocument()
    );

    // Click delete account again
    fireEvent.click(deleteBtn);
    await waitFor(() =>
      expect(screen.getByText(/This action is permanent and cannot be undone/)).toBeInTheDocument()
    );

    // Confirm deletion
    fireEvent.click(screen.getByRole('button', { name: 'Yes, Delete Account' }));
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/users/me/delete'),
        expect.objectContaining({ method: 'POST' })
      )
    );
    expect(logout).toHaveBeenCalled();
  });

  it('shows error if account delete preview fails', async () => {
    const fetchMock = vi.fn((input) => {
      const url = extractUrl(input as RequestInfo | URL);
      if (url.includes('/api/users/me/delete-preview')) {
        return Promise.resolve({ ok: false, json: () => Promise.resolve({ error: 'failed' }) });
      }
      if (url.includes('/api/users/me/wishes')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
    });
    vi.stubGlobal('fetch', fetchMock);

    useAuthMock.mockReturnValue({
      user: {
        id: 'user-test',
        username: 'tester',
      },
      token: 'fake-token',
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser: vi.fn(),
    });

    render(<AccountPage />);

    fireEvent.click(screen.getByRole('tab', { name: 'Appearance & Security' }));

    fireEvent.click(screen.getByRole('button', { name: 'Delete Account' }));
    await waitFor(() =>
      expect(screen.getByText('Unable to fetch delete preview.')).toBeInTheDocument()
    );
  });

  it('handles network errors gracefully when checking username existence', async () => {
    const fetchMock = vi.fn((input) => {
      const url = extractUrl(input as RequestInfo | URL);
      if (url.includes('/api/users/exists')) {
        return Promise.reject(new Error('Network error'));
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
    });
    vi.stubGlobal('fetch', fetchMock);

    useAuthMock.mockReturnValue({
      user: null,
      token: null,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser: vi.fn(),
    });

    render(<AccountPage />);

    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'erroruser' } });

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });

    await waitFor(() => {
      const submitButtons = screen.getAllByRole('button');
      const submitButton = submitButtons.find((button) => button.getAttribute('type') === 'submit');
      expect(submitButton).toBeDefined();
      expect(submitButton).toHaveTextContent('Register');
    });
  });

  it('allows user to claim a wish and handles errors', async () => {
    const fetchMock = vi.fn((input) => {
      const url = extractUrl(input as RequestInfo | URL);
      if (url.includes('/api/wishes/invalid-wish/claim')) {
        return Promise.resolve({
          ok: false,
          json: () => Promise.resolve({ error: 'Invalid passphrase' }),
        });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
    });
    vi.stubGlobal('fetch', fetchMock);

    useAuthMock.mockReturnValue({
      user: {
        id: 'u1',
        username: 'user1',
        role: 'user',
      },
      token: 'fake-token',
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser: vi.fn(),
    });

    render(<AccountPage />);

    const claimIdInput = screen.getByLabelText(/Wish ID/i);
    const claimSecretInput = screen.getByLabelText(/^Passphrase$/i);

    // Test missing fields
    fireEvent.click(screen.getByRole('button', { name: 'Claim Wish' }));
    expect(
      await screen.findByText('Wish ID and Passphrase are required to claim a wish.')
    ).toBeInTheDocument();

    // Test error
    fireEvent.change(claimIdInput, { target: { value: 'invalid-wish' } });
    fireEvent.change(claimSecretInput, { target: { value: 'wrong' } });
    fireEvent.click(screen.getByRole('button', { name: 'Claim Wish' }));
    expect(await screen.findByText('Invalid passphrase')).toBeInTheDocument();
  });

  it('allows user to claim a wish and handles success', async () => {
    const fetchMock = vi.fn((input) => {
      const url = extractUrl(input as RequestInfo | URL);
      if (url.includes('/api/wishes/valid-wish/claim')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
    });
    vi.stubGlobal('fetch', fetchMock);

    useAuthMock.mockReturnValue({
      user: {
        id: 'u1',
        username: 'user1',
        role: 'user',
      },
      token: 'fake-token',
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser: vi.fn(),
    });

    render(<AccountPage />);

    const claimIdInput = screen.getByLabelText(/Wish ID/i);
    const claimSecretInput = screen.getByLabelText(/^Passphrase$/i);

    fireEvent.change(claimIdInput, { target: { value: 'valid-wish' } });
    fireEvent.change(claimSecretInput, { target: { value: 'correct' } });
    fireEvent.click(screen.getByRole('button', { name: 'Claim Wish' }));

    expect(await screen.findByText('Wish claimed successfully!')).toBeInTheDocument();
  });

  it('allows logged in user to un-hide a wish and fetches updated list', async () => {
    const unexcludeWishSpy = vi.fn();
    useExcludedWishesMock.mockReturnValue({
      excludedIds: ['wish-id-123'],
      excludeWish: vi.fn(),
      unexcludeWish: unexcludeWishSpy,
      loading: false,
    });

    useAuthMock.mockReturnValue({
      user: {
        id: 'u1',
        username: 'user1',
        role: 'user',
      },
      token: 'fake-token',
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser: vi.fn(),
    });

    const fetchMock = vi.fn((input) => {
      const url = extractUrl(input as RequestInfo | URL);
      if (url.includes('/api/wishes/exclusions') && !url.includes('/list')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve([{ id: 'wish-id-123', content: 'hidden wish' }]),
        });
      }
      if (url.includes('/api/users/me/wishes')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
      }
      if (url.includes('/api/wishes/wish-id-123/exclude')) {
        return Promise.resolve({ ok: true });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<AccountPage />);

    // Click the in-card 👁 unhide button (ExcludeToggleButton)
    const unhideBtn = await screen.findByRole('button', { name: 'Unhide wish' });
    fireEvent.click(unhideBtn);

    // Verify it sent a DELETE request to /api/wishes/wish-id-123/exclude
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/wishes/wish-id-123/exclude',
        expect.objectContaining({
          method: 'DELETE',
        })
      );
    });

    expect(await screen.findByText('Wish is now visible again.')).toBeInTheDocument();
  });

  it('allows guest to un-hide a wish using hook', async () => {
    const unexcludeWishSpy = vi.fn().mockResolvedValue(undefined);
    useExcludedWishesMock.mockReturnValue({
      excludedIds: ['wish-id-123'],
      excludeWish: vi.fn(),
      unexcludeWish: unexcludeWishSpy,
      loading: false,
    });

    useAuthMock.mockReturnValue({
      user: null,
      token: null,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser: vi.fn(),
    });

    const fetchMock = vi.fn((input) => {
      const url = extractUrl(input as RequestInfo | URL);
      if (url.includes('/api/users/exists')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ exists: false }) });
      }
      if (url.includes('/api/wishes')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve([{ id: 'wish-id-123', content: 'local wish' }]),
        });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<AccountPage />);

    // In guest view, click the in-card 👁 unhide button
    const unhideBtn = await screen.findByRole('button', { name: 'Unhide wish' });
    fireEvent.click(unhideBtn);

    expect(unexcludeWishSpy).toHaveBeenCalledWith('wish-id-123');
    expect(await screen.findByText('Wish is now visible again.')).toBeInTheDocument();
  });

  it('allows user to toggle profile status (deactivate/reactivate)', async () => {
    const refreshUserSpy = vi.fn();
    useAuthMock.mockReturnValue({
      user: {
        id: 'u1',
        username: 'user1',
        role: 'user',
        is_active: true,
      },
      token: 'fake-token',
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser: refreshUserSpy,
    });

    const fetchMock = vi.fn((input) => {
      const url = extractUrl(input as RequestInfo | URL);
      if (url.includes('/api/users/me/deactivate')) {
        return Promise.resolve({ ok: true });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<AccountPage />);

    fireEvent.click(screen.getByRole('tab', { name: 'Appearance & Security' }));

    const toggleBtn = screen.getByRole('button', { name: 'Deactivate Profile' });
    fireEvent.click(toggleBtn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/users/me/deactivate',
        expect.objectContaining({
          method: 'POST',
        })
      );
    });
    expect(refreshUserSpy).toHaveBeenCalled();
    expect(await screen.findByText('Profile deactivated successfully.')).toBeInTheDocument();
  });

  it('allows user to manage contact methods', async () => {
    useAuthMock.mockReturnValue({
      user: {
        id: 'u1',
        username: 'user1',
        role: 'user',
        contacts: [{ type: 'FetLife', value: 'myhandle' }],
      },
      token: 'fake-token',
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser: vi.fn(),
    });

    render(<AccountPage />);
    await waitFor(() => expect(screen.queryByText(/Loading/i)).not.toBeInTheDocument());

    fireEvent.click(screen.getByRole('tab', { name: 'Identity & Match' }));

    // Change contact value
    const input = screen.getByPlaceholderText('Username, number, etc.');
    fireEvent.change(input, { target: { value: 'newhandle' } });
    expect(input).toHaveValue('newhandle');

    // Change contact type
    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: 'Email' } });
    expect(select).toHaveValue('Email');

    // Add contact method
    const addBtn = screen.getByRole('button', { name: '+ Add Contact Method' });
    fireEvent.click(addBtn);
    const inputs = screen.getAllByPlaceholderText('Username, number, etc.');
    expect(inputs).toHaveLength(2);

    // Delete contact method
    const deleteBtns = screen.getAllByRole('button', { name: /Remove contact method/i });
    fireEvent.click(deleteBtns[0]);
    const remainingInputs = screen.getAllByPlaceholderText('Username, number, etc.');
    expect(remainingInputs).toHaveLength(1);
  });

  it('uses only active event profile contact methods and omits FetLife under professional profile (#712)', async () => {
    const origConfig = (globalThis as Record<string, unknown>).__WISHBOARD_CONFIG__;
    (globalThis as Record<string, unknown>).__WISHBOARD_CONFIG__ = {
      profile: 'professional',
      contact_methods: ['LinkedIn', 'Email', 'Phone'],
      categories: [],
    };
    useAuthMock.mockReturnValue({
      user: {
        id: 'u1',
        username: 'profuser',
        role: 'user',
        contacts: [{ type: 'LinkedIn', value: 'in/profuser' }],
      },
      token: 'fake-token',
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser: vi.fn(),
    });

    try {
      render(<AccountPage />);
      await waitFor(() => expect(screen.queryByText(/Loading/i)).not.toBeInTheDocument());
      fireEvent.click(screen.getByRole('tab', { name: 'Identity & Match' }));

      const select = screen.getByRole('combobox');
      expect(select).toBeInTheDocument();
      expect(screen.queryByRole('option', { name: 'FetLife' })).not.toBeInTheDocument();
    } finally {
      (globalThis as Record<string, unknown>).__WISHBOARD_CONFIG__ = origConfig;
    }
  });

  it('allows toggling default wishmail checkbox', async () => {
    useAuthMock.mockReturnValue({
      user: {
        id: 'u1',
        username: 'user1',
        role: 'user',
        wishmail_enabled: false,
      },
      token: 'fake-token',
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser: vi.fn(),
    });

    render(<AccountPage />);
    await waitFor(() => expect(screen.queryByText(/Loading/i)).not.toBeInTheDocument());

    fireEvent.click(screen.getByRole('tab', { name: 'Identity & Match' }));

    const checkbox = screen.getByLabelText('Enable Wishmail by default');
    expect(checkbox).not.toBeChecked();

    fireEvent.click(checkbox);
    expect(checkbox).toBeChecked();
  });

  it('validates blank fields, handles errors, and succeeds when claiming an anonymous wish', async () => {
    useAuthMock.mockReturnValue({
      user: { id: 'u1', username: 'user1', role: 'user' },
      token: 'fake-token',
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser: vi.fn(),
    });

    render(<AccountPage />);

    // 1. Submit blank claim form -> validation error
    const claimButton = screen.getByRole('button', { name: 'Claim Wish' });
    fireEvent.click(claimButton);
    expect(
      screen.getByText('Wish ID and Passphrase are required to claim a wish.')
    ).toBeInTheDocument();

    // 2. Submit with ID and passphrase where API fails -> error message
    const wishIdInput = screen.getByPlaceholderText('e.g. abc123xy');
    const passphraseInput = screen.getByPlaceholderText('e.g. CorrectHorseBatteryStaple');

    fireEvent.change(wishIdInput, { target: { value: 'claim-123' } });
    fireEvent.change(passphraseInput, { target: { value: 'wrong-secret' } });

    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
        const url = extractUrl(input);
        if (url.includes('/claim')) {
          return {
            ok: false,
            json: async () => ({ error: 'Invalid passphrase for this wish.' }),
          };
        }
        return { ok: true, json: async () => [] };
      })
    );

    fireEvent.click(claimButton);
    await waitFor(() => {
      expect(screen.getByText('Invalid passphrase for this wish.')).toBeInTheDocument();
    });

    // 3. Submit with valid credentials -> success message
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
        const url = extractUrl(input);
        if (url.includes('/claim')) {
          return {
            ok: true,
            json: async () => ({ success: true }),
          };
        }
        return { ok: true, json: async () => [] };
      })
    );

    fireEvent.click(claimButton);
    await waitFor(() => {
      expect(screen.getByText('Wish claimed successfully!')).toBeInTheDocument();
    });
  });

  it('handles login and registration validation errors and success messages', async () => {
    const login = vi.fn();
    const register = vi.fn();
    const fetchMock = vi.fn((input) => {
      const url = extractUrl(input as RequestInfo | URL);
      if (url.includes('/api/users/exists')) {
        const urlObj = new URL(url, 'http://localhost');
        const usernameParam = urlObj.searchParams.get('username');
        if (usernameParam === 'validuser') {
          return Promise.resolve({ ok: true, json: () => Promise.resolve({ exists: true }) });
        }
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ exists: false }) });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
    });
    vi.stubGlobal('fetch', fetchMock);

    useAuthMock.mockReturnValue({
      user: null,
      token: null,
      login,
      register,
      logout: vi.fn(),
      refreshUser: vi.fn(),
    });

    render(<AccountPage />);

    // 1. Submit register with blank username -> error
    const registerSubmitButton = screen.getByRole('button', { name: 'Register' });
    fireEvent.click(registerSubmitButton);
    expect(screen.getByText('Username is required to register.')).toBeInTheDocument();

    // 2. Submit register failing API -> error message
    register.mockResolvedValueOnce({ success: false, error: 'Username already taken.' });
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'takenuser' } });
    fireEvent.click(registerSubmitButton);

    await waitFor(() => {
      expect(screen.getByText('Username already taken.')).toBeInTheDocument();
    });

    // 3. Dynamic transition to login mode when typing existing username
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'validuser' } });
    const loginSubmitButton = await screen.findByRole('button', { name: 'Login' });

    // 4. Submit login with missing passphrase
    fireEvent.click(loginSubmitButton);
    expect(screen.getByText('Username and passphrase are required to log in.')).toBeInTheDocument();

    // 5. Submit login with valid fields -> success
    login.mockResolvedValueOnce({ success: true });
    fireEvent.change(screen.getByLabelText('Passphrase'), { target: { value: 'validpass' } });
    fireEvent.click(loginSubmitButton);

    await waitFor(() => {
      expect(screen.getByText('Logged in successfully.')).toBeInTheDocument();
    });
  });

  it('handles save profile success and error responses', async () => {
    const refreshUser = vi.fn().mockResolvedValue(undefined);
    useAuthMock.mockReturnValue({
      user: { id: 'u1', username: 'user1', role: 'user', attributes: {} },
      token: 'fake-token',
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser,
    });

    render(<AccountPage />);

    fireEvent.click(screen.getByRole('tab', { name: 'Identity & Match' }));

    const saveButton = screen.getByRole('button', { name: 'Save attributes' });

    // 1. API error handling
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
        const url = extractUrl(input);
        if (url.includes('/api/users/me')) {
          return {
            ok: false,
            json: async () => ({ error: 'Failed to update profile attributes.' }),
          };
        }
        return { ok: true, json: async () => [] };
      })
    );

    fireEvent.click(saveButton);
    await waitFor(() => {
      expect(screen.getByText('Failed to update profile attributes.')).toBeInTheDocument();
    });

    // 2. Success handling
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
        const url = extractUrl(input);
        if (url.includes('/api/users/me')) {
          return {
            ok: true,
            json: async () => ({ success: true }),
          };
        }
        return { ok: true, json: async () => [] };
      })
    );

    fireEvent.click(saveButton);
    await waitFor(() => {
      expect(screen.getByText('Profile updated successfully.')).toBeInTheDocument();
      expect(refreshUser).toHaveBeenCalled();
    });
  });

  it('allows deactivating and reactivating user profile status', async () => {
    const refreshUser = vi.fn().mockResolvedValue(undefined);
    useAuthMock.mockReturnValue({
      user: { id: 'u1', username: 'user1', role: 'user', is_active: true },
      token: 'fake-token',
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser,
    });

    // 1. Deactivate profile success
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
        const url = extractUrl(input);
        if (url.includes('/deactivate')) {
          return { ok: true, json: async () => ({ success: true }) };
        }
        return { ok: true, json: async () => [] };
      })
    );

    const { rerender } = render(<AccountPage />);

    fireEvent.click(screen.getByRole('tab', { name: 'Appearance & Security' }));

    const deactivateBtn = screen.getByRole('button', { name: 'Deactivate Profile' });
    fireEvent.click(deactivateBtn);

    await waitFor(() => {
      expect(screen.getByText('Profile deactivated successfully.')).toBeInTheDocument();
      expect(refreshUser).toHaveBeenCalled();
    });

    // 2. Reactivate profile for inactive user
    useAuthMock.mockReturnValue({
      user: { id: 'u1', username: 'user1', role: 'user', is_active: false },
      token: 'fake-token',
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser,
    });

    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
        const url = extractUrl(input);
        if (url.includes('/reactivate')) {
          return { ok: true, json: async () => ({ success: true }) };
        }
        return { ok: true, json: async () => [] };
      })
    );

    rerender(<AccountPage />);

    fireEvent.click(screen.getByRole('tab', { name: 'Appearance & Security' }));

    expect(screen.getByText('Inactive')).toBeInTheDocument();
    const reactivateBtn = screen.getByRole('button', { name: 'Reactivate Profile' });
    fireEvent.click(reactivateBtn);

    await waitFor(() => {
      expect(screen.getByText('Profile reactivated successfully.')).toBeInTheDocument();
    });
  });

  it('handles account deletion flow and error scenarios', async () => {
    const logout = vi.fn();
    useAuthMock.mockReturnValue({
      user: { id: 'u1', username: 'user1', role: 'user', is_active: true },
      token: 'fake-token',
      login: vi.fn(),
      register: vi.fn(),
      logout,
      refreshUser: vi.fn(),
    });

    // 1. Delete preview API failure
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
        const url = extractUrl(input);
        if (url.includes('/delete-preview')) {
          return { ok: false, json: async () => ({ error: 'Preview failed' }) };
        }
        return { ok: true, json: async () => [] };
      })
    );

    render(<AccountPage />);
    fireEvent.click(screen.getByRole('tab', { name: 'Appearance & Security' }));
    const deleteAccountBtn = screen.getByRole('button', { name: 'Delete Account' });
    fireEvent.click(deleteAccountBtn);

    await waitFor(() => {
      expect(screen.getByText('Unable to fetch delete preview.')).toBeInTheDocument();
    });

    // 2. Delete preview success -> open modal -> confirm delete -> failure
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
        const url = extractUrl(input);
        if (url.includes('/delete-preview')) {
          return { ok: true, json: async () => ({ wishesCount: 2, wishmailsCount: 1 }) };
        }
        if (url.includes('/delete')) {
          return { ok: false, json: async () => ({ error: 'Delete failed' }) };
        }
        return { ok: true, json: async () => [] };
      })
    );

    fireEvent.click(deleteAccountBtn);

    const confirmModalBtn = await screen.findByRole('button', { name: 'Yes, Delete Account' });
    fireEvent.click(confirmModalBtn);

    await waitFor(() => {
      expect(screen.getByText('Unable to delete account.')).toBeInTheDocument();
    });

    // 3. Confirm delete success -> calls logout
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
        const url = extractUrl(input);
        if (url.includes('/delete-preview')) {
          return { ok: true, json: async () => ({ wishesCount: 2, wishmailsCount: 1 }) };
        }
        if (url.includes('/delete')) {
          return { ok: true, json: async () => ({ success: true }) };
        }
        return { ok: true, json: async () => [] };
      })
    );

    fireEvent.click(deleteAccountBtn);
    const confirmBtnSuccess = await screen.findByRole('button', { name: 'Yes, Delete Account' });
    fireEvent.click(confirmBtnSuccess);

    await waitFor(() => {
      expect(logout).toHaveBeenCalled();
    });
  });

  it('handles user wish deletion and unhide wish operations', async () => {
    const unexcludeWish = vi.fn().mockResolvedValue(undefined);
    useExcludedWishesMock.mockReturnValue({
      excludedIds: ['wish-hidden-1'],
      excludeWish: vi.fn(),
      unexcludeWish,
      loading: false,
    });

    useAuthMock.mockReturnValue({
      user: { id: 'u1', username: 'user1', role: 'user' },
      token: 'fake-token',
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser: vi.fn(),
    });

    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
        const url = extractUrl(input);
        if (url.includes('/me/wishes')) {
          return {
            ok: true,
            json: async () => [
              {
                id: 'wish-1',
                content: 'Test Wish 1',
                flagged: 0,
                contacts: [],
                wishmail_enabled: true,
                is_active: true,
              },
            ],
          };
        }
        if (url.includes('/exclusions')) {
          return {
            ok: true,
            json: async () => [
              {
                id: 'wish-hidden-1',
                content: 'Hidden Wish 1',
                flagged: 0,
                contacts: [],
                wishmail_enabled: false,
                is_active: true,
              },
            ],
          };
        }
        if (url.includes('/manage')) {
          return { ok: true, json: async () => ({ success: true }) };
        }
        if (url.includes('/exclude')) {
          return { ok: true, json: async () => ({ success: true }) };
        }
        return { ok: true, json: async () => [] };
      })
    );

    render(<AccountPage />);

    expect(await screen.findByText('Test Wish 1')).toBeInTheDocument();
    expect(await screen.findByText('Hidden Wish 1')).toBeInTheDocument();

    // Delete wish success
    const deleteWishBtn = screen.getByRole('button', { name: 'Delete Wish' });
    fireEvent.click(deleteWishBtn);

    await waitFor(() => {
      expect(screen.getByText('Wish deleted successfully.')).toBeInTheDocument();
    });

    // Unhide wish success
    const unhideBtn = screen.getByRole('button', { name: 'Unhide wish' });
    fireEvent.click(unhideBtn);

    await waitFor(() => {
      expect(screen.getByText('Wish is now visible again.')).toBeInTheDocument();
    });
  });

  it('renders easy mobile login QR code and link when authenticated with token', async () => {
    useAuthMock.mockReturnValue({
      user: { id: 'u1', username: 'user1', role: 'user' },
      token: 'mobile-auth-token-123',
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser: vi.fn(),
    });

    render(<AccountPage />);

    fireEvent.click(screen.getByRole('tab', { name: 'Appearance & Security' }));

    expect(await screen.findByText('Easy Mobile Login')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Bookmark this auto-login link' })).toHaveAttribute(
      'href',
      '#account?token=mobile-auth-token-123'
    );
  });

  it('renders theme options and allows selecting a theme preset', async () => {
    const refreshUser = vi.fn();
    useAuthMock.mockReturnValue({
      user: {
        id: 'u1',
        username: 'theme_user',
        role: 'user',
        ui_preferences: { themeMode: 'host-default' },
      },
      token: 'token-theme-user',
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser,
    });

    render(<AccountPage />);

    fireEvent.click(screen.getByRole('tab', { name: 'Appearance & Security' }));

    expect(screen.getByText('Appearance & Theme')).toBeInTheDocument();
    const daylightBtn = screen.getByRole('button', { name: /Daylight/i });
    expect(daylightBtn).toBeInTheDocument();

    fireEvent.click(daylightBtn);

    await waitFor(() => {
      expect(document.documentElement.getAttribute('data-theme')).toBe('daylight');
    });
  });

  it('supports WAI-ARIA tab navigation, keyboard controls, and draft state preservation', async () => {
    useAuthMock.mockReturnValue({
      user: {
        id: 'user-tabs',
        username: 'tabs_user',
        role: 'user',
        attributes: {},
      },
      token: 'fake-token',
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser: vi.fn(),
    });

    render(<AccountPage />);
    await waitFor(() => expect(screen.queryByText(/Loading/i)).not.toBeInTheDocument());

    const tabWishes = screen.getByRole('tab', { name: 'My Wishes' });
    const tabIdentity = screen.getByRole('tab', { name: 'Identity & Match' });
    const tabAppearance = screen.getByRole('tab', { name: 'Appearance & Security' });

    // Initial state: My Wishes selected
    expect(tabWishes).toHaveAttribute('aria-selected', 'true');
    expect(tabIdentity).toHaveAttribute('aria-selected', 'false');
    expect(tabAppearance).toHaveAttribute('aria-selected', 'false');

    // Switch to Identity tab via click
    fireEvent.click(tabIdentity);
    expect(tabIdentity).toHaveAttribute('aria-selected', 'true');
    expect(tabWishes).toHaveAttribute('aria-selected', 'false');

    // Enter draft data into Identity attributes
    const genderInput = screen.getByLabelText('Genders');
    fireEvent.change(genderInput, { target: { value: 'nonbinary, queer' } });
    expect(genderInput).toHaveValue('nonbinary, queer');

    // Keyboard navigation: ArrowRight to Appearance
    const tablist = screen.getByRole('tablist');
    fireEvent.keyDown(tablist, { key: 'ArrowRight' });
    expect(tabAppearance).toHaveAttribute('aria-selected', 'true');

    // ArrowRight wraps to My Wishes
    fireEvent.keyDown(tablist, { key: 'ArrowRight' });
    expect(tabWishes).toHaveAttribute('aria-selected', 'true');

    // ArrowLeft wraps back to Appearance
    fireEvent.keyDown(tablist, { key: 'ArrowLeft' });
    expect(tabAppearance).toHaveAttribute('aria-selected', 'true');

    // Home key jumps to first tab (My Wishes)
    fireEvent.keyDown(tablist, { key: 'Home' });
    expect(tabWishes).toHaveAttribute('aria-selected', 'true');

    // End key jumps to last tab (Appearance)
    fireEvent.keyDown(tablist, { key: 'End' });
    expect(tabAppearance).toHaveAttribute('aria-selected', 'true');

    // Return to Identity tab to verify draft state preservation
    fireEvent.click(tabIdentity);
    expect(screen.getByLabelText('Genders')).toHaveValue('nonbinary, queer');
  });

  it('initializes active tab from URL hash parameter', async () => {
    globalThis.location.hash = '#account?tab=identity';
    useAuthMock.mockReturnValue({
      user: {
        id: 'u-hash',
        username: 'hash_user',
        role: 'user',
        attributes: {},
      },
      token: 'fake-token',
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser: vi.fn(),
    });

    render(<AccountPage />);
    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalled());

    expect(screen.getByRole('tab', { name: 'Identity & Match' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(screen.getByRole('tab', { name: 'My Wishes' })).toHaveAttribute(
      'aria-selected',
      'false'
    );
    globalThis.location.hash = '';
  });

  describe('Milestone 1: Account Login/Registration Debounce & Auth UX', () => {
    it('debounces fetch by 250ms and cancels prior pending timer on rapid keystrokes', async () => {
      vi.useFakeTimers();
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ exists: true }),
      });
      vi.stubGlobal('fetch', fetchMock);

      const { result, rerender } = renderHook(
        ({ name }: { name: string }) => useUsernameExistence(name),
        {
          initialProps: { name: 'a' },
        }
      );

      // Advance 100ms (< 250ms debounce)
      act(() => {
        vi.advanceTimersByTime(100);
      });
      expect(fetchMock).not.toHaveBeenCalled();

      // Rapid keystroke 1: 'al'
      rerender({ name: 'al' });
      act(() => {
        vi.advanceTimersByTime(100);
      });
      expect(fetchMock).not.toHaveBeenCalled();

      // Rapid keystroke 2: 'alice'
      rerender({ name: 'alice' });
      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(fetchMock).not.toHaveBeenCalled();

      // Advance remaining 50ms (total 250ms since 'alice')
      await act(async () => {
        vi.advanceTimersByTime(50);
      });

      expect(fetchMock).toHaveBeenCalledTimes(1);
      const calledUrl = extractUrl(fetchMock.mock.calls[0][0]);
      expect(calledUrl).toBe('/api/users/exists?username=alice');

      await act(async () => {
        await Promise.resolve();
      });
      expect(result.current.existingUsername).toBe(true);

      vi.useRealTimers();
    });

    it('does not trigger fetch and resets existingUsername to false when username is empty or whitespace', () => {
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ exists: false }),
      });
      vi.stubGlobal('fetch', fetchMock);

      const { result, rerender } = renderHook(
        ({ name }: { name: string }) => useUsernameExistence(name),
        {
          initialProps: { name: '' },
        }
      );

      expect(result.current.existingUsername).toBe(false);
      expect(fetchMock).not.toHaveBeenCalled();

      rerender({ name: '   ' });
      expect(result.current.existingUsername).toBe(false);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('resets existingUsername to false when username is cleared', async () => {
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ exists: true }),
      });
      vi.stubGlobal('fetch', fetchMock);

      const { result, rerender } = renderHook(
        ({ name }: { name: string }) => useUsernameExistence(name),
        {
          initialProps: { name: 'alice' },
        }
      );

      await waitFor(() => {
        expect(result.current.existingUsername).toBe(true);
      });

      rerender({ name: '' });
      await waitFor(() => {
        expect(result.current.existingUsername).toBe(false);
      });
    });

    it('handles network failure in useUsernameExistence by setting existingUsername to false', async () => {
      const fetchMock = vi.fn().mockRejectedValue(new Error('Network offline'));
      vi.stubGlobal('fetch', fetchMock);

      const { result } = renderHook(() => useUsernameExistence('offlineuser'));

      await waitFor(() => {
        expect(fetchMock).toHaveBeenCalled();
      });
      expect(result.current.existingUsername).toBe(false);
    });

    it('renders unauthenticated auth view without duplicate [ Login ] [ Register ] tabs', () => {
      useAuthMock.mockReturnValue({
        user: null,
        token: null,
        login: vi.fn(),
        register: vi.fn(),
        logout: vi.fn(),
        refreshUser: vi.fn(),
      });

      const { container } = render(<AccountPage />);

      expect(container.querySelector('.tab-buttons')).toBeNull();
      expect(screen.queryByRole('button', { name: 'Login' })).toBeNull();
      const submitButtons = screen
        .getAllByRole('button')
        .filter((btn) => btn.getAttribute('type') === 'submit');
      expect(submitButtons).toHaveLength(1);
      expect(submitButtons[0]).toHaveTextContent('Register');
      expect(screen.getByText('Identity Attributes')).toBeInTheDocument();
      expect(screen.getByText(/Tip: Use a memorable passphrase like/)).toBeInTheDocument();
    });

    it('dynamically switches to login mode and hides registration fields when existing username is entered', async () => {
      const fetchMock = vi.fn((input) => {
        const url = extractUrl(input as RequestInfo | URL);
        if (url.includes('/api/users/exists')) {
          return Promise.resolve({ ok: true, json: () => Promise.resolve({ exists: true }) });
        }
        return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
      });
      vi.stubGlobal('fetch', fetchMock);

      useAuthMock.mockReturnValue({
        user: null,
        token: null,
        login: vi.fn(),
        register: vi.fn(),
        logout: vi.fn(),
        refreshUser: vi.fn(),
      });

      render(<AccountPage />);

      // Initially in register mode
      expect(screen.getByRole('button', { name: 'Register' })).toBeInTheDocument();
      expect(screen.getByText('Identity Attributes')).toBeInTheDocument();
      expect(screen.getByText(/Tip: Use a memorable passphrase like/)).toBeInTheDocument();

      // Type existing username
      fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'existinguser' } });

      // Transitions to login mode
      const loginButton = await screen.findByRole('button', { name: 'Login' });
      expect(loginButton).toBeInTheDocument();
      expect(screen.queryByText('Identity Attributes')).toBeNull();
      expect(screen.queryByText(/Tip: Use a memorable passphrase like/)).toBeNull();
      expect(screen.getByPlaceholderText('Enter your passphrase')).toBeInTheDocument();
    });

    it('switches back to register mode when username is cleared or replaced with a non-existent name', async () => {
      const fetchMock = vi.fn((input) => {
        const url = extractUrl(input as RequestInfo | URL);
        if (url.includes('/api/users/exists')) {
          const urlObj = new URL(url, 'http://localhost');
          const name = urlObj.searchParams.get('username');
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve({ exists: name === 'alice' }),
          });
        }
        return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
      });
      vi.stubGlobal('fetch', fetchMock);

      useAuthMock.mockReturnValue({
        user: null,
        token: null,
        login: vi.fn(),
        register: vi.fn(),
        logout: vi.fn(),
        refreshUser: vi.fn(),
      });

      render(<AccountPage />);

      const usernameInput = screen.getByLabelText('Username');
      fireEvent.change(usernameInput, { target: { value: 'alice' } });

      // Becomes login
      await screen.findByRole('button', { name: 'Login' });
      expect(screen.queryByText('Identity Attributes')).toBeNull();

      // Clear username -> immediately resets to register
      fireEvent.change(usernameInput, { target: { value: '' } });
      expect(screen.getByRole('button', { name: 'Register' })).toBeInTheDocument();
      expect(screen.getByText('Identity Attributes')).toBeInTheDocument();

      // Type non-existent username -> remains register
      fireEvent.change(usernameInput, { target: { value: 'bob' } });
      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Register' })).toBeInTheDocument();
      });
      expect(screen.getByText('Identity Attributes')).toBeInTheDocument();
    });

    it('does not trigger fetch for whitespace-only username and stays in register mode', async () => {
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ exists: false }),
      });
      vi.stubGlobal('fetch', fetchMock);

      useAuthMock.mockReturnValue({
        user: null,
        token: null,
        login: vi.fn(),
        register: vi.fn(),
        logout: vi.fn(),
        refreshUser: vi.fn(),
      });

      render(<AccountPage />);

      const usernameInput = screen.getByLabelText('Username');
      fireEvent.change(usernameInput, { target: { value: '   ' } });

      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 350));
      });
      const existsCalls = fetchMock.mock.calls.filter(([input]) =>
        extractUrl(input as RequestInfo | URL).includes('/api/users/exists')
      );
      expect(existsCalls).toHaveLength(0);
      expect(screen.getByRole('button', { name: 'Register' })).toBeInTheDocument();
    });

    it('safely defaults to register mode when /api/users/exists encounters a network failure', async () => {
      const fetchMock = vi.fn((input) => {
        const url = extractUrl(input as RequestInfo | URL);
        if (url.includes('/api/users/exists')) {
          return Promise.reject(new Error('Connection failed'));
        }
        return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
      });
      vi.stubGlobal('fetch', fetchMock);

      useAuthMock.mockReturnValue({
        user: null,
        token: null,
        login: vi.fn(),
        register: vi.fn(),
        logout: vi.fn(),
        refreshUser: vi.fn(),
      });

      render(<AccountPage />);

      fireEvent.change(screen.getByLabelText('Username'), {
        target: { value: 'offlineattendee' },
      });

      await waitFor(() => {
        expect(fetchMock).toHaveBeenCalled();
      });

      expect(screen.getByRole('button', { name: 'Register' })).toBeInTheDocument();
      expect(screen.getByText('Identity Attributes')).toBeInTheDocument();
    });

    it('submits login with trimmed username and passphrase when in login mode', async () => {
      const login = vi.fn().mockResolvedValue({ success: true });
      const fetchMock = vi.fn((input) => {
        const url = extractUrl(input as RequestInfo | URL);
        if (url.includes('/api/users/exists')) {
          return Promise.resolve({ ok: true, json: () => Promise.resolve({ exists: true }) });
        }
        return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
      });
      vi.stubGlobal('fetch', fetchMock);

      useAuthMock.mockReturnValue({
        user: null,
        token: null,
        login,
        register: vi.fn(),
        logout: vi.fn(),
        refreshUser: vi.fn(),
      });

      render(<AccountPage />);

      fireEvent.change(screen.getByLabelText('Username'), { target: { value: '  alice  ' } });
      const loginButton = await screen.findByRole('button', { name: 'Login' });

      fireEvent.change(screen.getByLabelText('Passphrase'), {
        target: { value: '  secretpass  ' },
      });
      fireEvent.click(loginButton);

      expect(login).toHaveBeenCalledWith('alice', 'secretpass');
      await screen.findByText('Logged in successfully.');
    });

    it('submits registration with trimmed username, optional passphrase, and identity attributes', async () => {
      const register = vi.fn().mockResolvedValue({ success: true, secret: 'secret-code-123' });
      useAuthMock.mockReturnValue({
        user: null,
        token: null,
        login: vi.fn(),
        register,
        logout: vi.fn(),
        refreshUser: vi.fn(),
      });

      render(<AccountPage />);

      fireEvent.change(screen.getByLabelText('Username'), { target: { value: '  bob  ' } });
      fireEvent.change(screen.getByLabelText('Passphrase'), {
        target: { value: '  my-passphrase  ' },
      });

      const registerButton = screen.getByRole('button', { name: 'Register' });
      fireEvent.click(registerButton);

      expect(register).toHaveBeenCalledWith('bob', 'my-passphrase', {});
      await screen.findByText(/Account created. Remember your passphrase: secret-code-123/);
    });

    it('displays error messages when missing required credentials for registration or login', async () => {
      const fetchMock = vi.fn((input) => {
        const url = extractUrl(input as RequestInfo | URL);
        if (url.includes('/api/users/exists')) {
          return Promise.resolve({ ok: true, json: () => Promise.resolve({ exists: true }) });
        }
        return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
      });
      vi.stubGlobal('fetch', fetchMock);

      useAuthMock.mockReturnValue({
        user: null,
        token: null,
        login: vi.fn(),
        register: vi.fn(),
        logout: vi.fn(),
        refreshUser: vi.fn(),
      });

      render(<AccountPage />);

      // Register with empty username
      fireEvent.click(screen.getByRole('button', { name: 'Register' }));
      expect(screen.getByText('Username is required to register.')).toBeInTheDocument();

      // Switch to login
      fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'existinguser' } });
      const loginButton = await screen.findByRole('button', { name: 'Login' });

      // Login with empty passphrase
      fireEvent.click(loginButton);
      expect(
        screen.getByText('Username and passphrase are required to log in.')
      ).toBeInTheDocument();
    });
  });

  describe('Security & Passphrase Card', () => {
    it('handles passphrase change validation, errors, and success', async () => {
      const fetchMock = vi.fn((input, init) => {
        const url = extractUrl(input as RequestInfo | URL);
        if (url.includes('/api/users/me/passphrase')) {
          const body = JSON.parse(init?.body as string);
          if (body.current_passphrase === 'wrong') {
            return Promise.resolve({
              ok: false,
              status: 401,
              json: () => Promise.resolve({ error: 'Invalid current passphrase.' }),
            });
          }
          return Promise.resolve({
            ok: true,
            status: 200,
            json: () =>
              Promise.resolve({ success: true, message: 'Passphrase changed successfully.' }),
          });
        }
        return Promise.resolve({ ok: true, json: () => Promise.resolve([]) });
      });
      vi.stubGlobal('fetch', fetchMock);

      useAuthMock.mockReturnValue({
        user: {
          id: 'test-user-id',
          username: 'testuser',
          role: 'user',
          is_active: true,
          contacts: [],
          wishmail_enabled: false,
          attributes: {},
        },
        token: 'sample-token',
        login: vi.fn(),
        register: vi.fn(),
        logout: vi.fn(),
        refreshUser: vi.fn(),
      });

      render(<AccountPage />);

      // Switch to Appearance & Security tab
      fireEvent.click(screen.getByRole('tab', { name: /Appearance & Security/i }));

      expect(screen.getByRole('heading', { name: 'Security & Passphrase' })).toBeInTheDocument();

      const currentInput = screen.getByLabelText(/Current Passphrase/i);
      const newInput = screen.getByLabelText(/New Passphrase/i);
      const updateButton = screen.getByRole('button', { name: 'Update Passphrase' });
      const generateButton = screen.getByRole('button', { name: /Generate Passphrase/i });

      // Generate passphrase populates the new passphrase field
      fireEvent.click(generateButton);
      expect((newInput as HTMLInputElement).value.length).toBeGreaterThan(0);

      // Attempt submission with invalid current passphrase
      fireEvent.change(currentInput, { target: { value: 'wrong' } });
      fireEvent.click(updateButton);

      expect(await screen.findByText('Invalid current passphrase.')).toBeInTheDocument();

      // Submit with valid credentials
      fireEvent.change(currentInput, { target: { value: 'correct-current' } });
      fireEvent.change(newInput, { target: { value: 'shiny-new-secret' } });
      fireEvent.click(updateButton);

      expect(await screen.findByText('Passphrase updated successfully.')).toBeInTheDocument();
      expect((currentInput as HTMLInputElement).value).toBe('');
      expect((newInput as HTMLInputElement).value).toBe('');
    });

    it('subscribes to user:suggestions when authenticated, reloads wishes on wish:ai_suggestions_ready, and unsubscribes on unmount', async () => {
      const { io } = await import('socket.io-client');
      const socket = (
        io as unknown as () => {
          on: ReturnType<typeof vi.fn>;
          off: ReturnType<typeof vi.fn>;
          emit: ReturnType<typeof vi.fn>;
        }
      )();
      vi.mocked(socket.on).mockClear();
      vi.mocked(socket.off).mockClear();
      vi.mocked(socket.emit).mockClear();

      let wishesCallCount = 0;
      vi.stubGlobal(
        'fetch',
        vi.fn((input: RequestInfo | URL) => {
          const url = extractUrl(input);
          if (url.includes('/api/users/me/wishes')) {
            wishesCallCount += 1;
            return Promise.resolve(
              new Response(
                JSON.stringify(
                  wishesCallCount === 1
                    ? [{ id: 'w-acct-1', content: 'Pending wish', pending_suggestions_count: 0 }]
                    : [
                        {
                          id: 'w-acct-1',
                          content: 'Pending wish',
                          pending_suggestions_count: 1,
                          has_ai_suggestions: true,
                        },
                      ]
                ),
                { status: 200, headers: { 'Content-Type': 'application/json' } }
              )
            );
          }
          return Promise.resolve(
            new Response(JSON.stringify([]), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            })
          );
        })
      );

      // Without token, does not subscribe
      useAuthMock.mockReturnValue({
        user: {
          id: 'u-ws',
          username: 'wsuser',
          contacts: [],
          wishmail_enabled: false,
          attributes: {},
        },
        token: null,
        login: vi.fn(),
        register: vi.fn(),
        logout: vi.fn(),
        refreshUser: vi.fn(),
      });
      const { rerender, unmount } = render(<AccountPage />);
      expect(socket.emit).not.toHaveBeenCalledWith('subscribe', expect.anything());

      // With token, subscribes to user:suggestions
      useAuthMock.mockReturnValue({
        user: {
          id: 'u-ws',
          username: 'wsuser',
          contacts: [],
          wishmail_enabled: false,
          attributes: {},
        },
        token: 'ws-acct-token',
        login: vi.fn(),
        register: vi.fn(),
        logout: vi.fn(),
        refreshUser: vi.fn(),
      });
      rerender(<AccountPage />);

      await waitFor(() => {
        expect(socket.emit).toHaveBeenCalledWith('subscribe', {
          channel: 'user:suggestions',
          token: 'ws-acct-token',
        });
      });

      const readyHandler = socket.on.mock.calls.find(
        ([evt]: [string]) => evt === 'wish:ai_suggestions_ready'
      )?.[1];
      expect(readyHandler).toBeTypeOf('function');

      const callsBeforeEvent = wishesCallCount;
      await act(async () => {
        readyHandler({ wish_id: 'w-acct-1', suggestion_id: 's-1' });
      });

      expect(wishesCallCount).toBeGreaterThan(callsBeforeEvent);
      expect(
        await screen.findByRole('button', { name: /View 1 AI suggestion/i })
      ).toBeInTheDocument();

      unmount();
      expect(socket.off).toHaveBeenCalledWith('wish:ai_suggestions_ready', readyHandler);
      expect(socket.emit).toHaveBeenCalledWith('unsubscribe', {
        channel: 'user:suggestions',
      });
    });
  });
});
