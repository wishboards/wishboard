import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import SearchPage from './SearchPage';
import { useEventProfile } from '../EventProfileContext';

let mockUser: any = null;

vi.mock('../AuthContext', () => ({
  useAuth: () => ({
    user: mockUser,
    token: mockUser ? 'token' : null,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    refreshUser: vi.fn(),
  }),
}));

describe('SearchPage', () => {
  beforeEach(() => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [
        {
          id: 'wish-1',
          content: 'Hello world',
        },
      ],
    }) as any;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    mockUser = null;
  });

  it('submits search with manual query fields and renders results', async () => {
    render(<SearchPage />);

    fireEvent.change(screen.getByPlaceholderText(/Search existing wishes/i), {
      target: { value: 'hello' },
    });
    fireEvent.change(screen.getByLabelText(/Your Gender\(s\)/i), {
      target: { value: 'woman' },
    });
    fireEvent.change(screen.getByLabelText(/Your Orientation\(s\)/i), {
      target: { value: 'queer' },
    });
    fireEvent.change(screen.getByLabelText(/Your Role\(s\)/i), {
      target: { value: 'top' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Search/i }));

    await waitFor(() => expect(screen.getByText('Hello world')).toBeInTheDocument());
    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('%22gender%22%3A%22woman%22')
    );
    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('%22orientation%22%3A%22queer%22')
    );
    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('%22role%22%3A%22top%22')
    );
  });

  it('handles empty results', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [],
    }) as any;

    render(<SearchPage />);
    fireEvent.change(screen.getByPlaceholderText(/Search existing wishes/i), {
      target: { value: 'unknown' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Search/i }));

    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalled());
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });

  it('handles API errors', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: 'Search failed' }),
    }) as any;

    render(<SearchPage />);
    fireEvent.change(screen.getByPlaceholderText(/Search existing wishes/i), {
      target: { value: 'error' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Search/i }));

    await waitFor(() => expect(screen.getByText(/Unable to perform search./i)).toBeInTheDocument());
  });

  it('does not error when clearing the search input', async () => {
    render(<SearchPage />);
    fireEvent.change(screen.getByPlaceholderText(/Search existing wishes/i), {
      target: { value: '' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Search/i }));
    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalled());
  });

  it('flags a search result wish and removes it from the list when confirmed', async () => {
    globalThis.fetch = vi.fn().mockImplementation((url, init) => {
      if (url.startsWith('/api/wishes?')) {
        return Promise.resolve({
          ok: true,
          json: async () => [
            {
              id: 'wish-1',
              content: 'Search result wish',
            },
          ],
        });
      }
      if (url === '/api/wishes/wish-1/flag' && init?.method === 'POST') {
        return Promise.resolve({ ok: true, json: async () => ({ success: true }) });
      }
      return Promise.reject(new Error('Unknown URL'));
    }) as any;

    render(<SearchPage />);

    // Perform search
    fireEvent.change(screen.getByPlaceholderText(/Search existing wishes/i), {
      target: { value: 'test' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Search/i }));

    // Wait for the wish to be displayed
    await waitFor(() => expect(screen.getByText('Search result wish')).toBeInTheDocument());

    // Click flag button to open ConfirmDialog
    const flagBtn = screen.getByTitle('Flag as inappropriate');
    fireEvent.click(flagBtn);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Flag Wish' }));

    // Verify fetch flag endpoint was called and wish removed
    await waitFor(() =>
      expect(globalThis.fetch).toHaveBeenCalledWith('/api/wishes/wish-1/flag', { method: 'POST' })
    );
    await waitFor(() => expect(screen.queryByText('Search result wish')).not.toBeInTheDocument());
  });

  it('searches using user profile attributes by default when logged in', async () => {
    mockUser = {
      username: 'testuser',
      genders: ['man'],
      orientations: ['straight'],
      roles: ['top'],
    };
    render(<SearchPage />);

    // Should render the filter checkbox
    const checkbox = screen.getByLabelText(/Filter results by my profile attributes/i);
    expect(checkbox).toBeInTheDocument();
    expect(checkbox).toBeChecked();

    fireEvent.click(screen.getByRole('button', { name: /Search/i }));

    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalled());
    // Since profile attributes are enabled, it does NOT set ignore_attributes=1
    expect(globalThis.fetch).toHaveBeenCalledWith(expect.stringContaining('/api/wishes?'));
    expect(globalThis.fetch).not.toHaveBeenCalledWith(
      expect.stringContaining('ignore_attributes=1')
    );
  });

  it('allows disabling profile attribute filtering when logged in', async () => {
    mockUser = {
      username: 'testuser',
      genders: ['man'],
      orientations: ['straight'],
      roles: ['top'],
    };
    render(<SearchPage />);

    const checkbox = screen.getByLabelText(/Filter results by my profile attributes/i);
    fireEvent.click(checkbox); // uncheck it
    expect(checkbox).not.toBeChecked();

    fireEvent.click(screen.getByRole('button', { name: /Search/i }));

    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalled());
    // Since profile attributes are disabled, it sets ignore_attributes=1
    expect(globalThis.fetch).toHaveBeenCalledWith(expect.stringContaining('ignore_attributes=1'));
  });

  it('allows admin users to delete a wish with confirmation', async () => {
    mockUser = { username: 'admin', role: 'admin' };
    globalThis.fetch = vi.fn().mockImplementation((url, init) => {
      if (url.startsWith('/api/wishes?')) {
        return Promise.resolve({
          ok: true,
          json: async () => [{ id: 'wish-admin', content: 'Admin delete test' }],
        });
      }
      if (url === '/api/admin/wishes/wish-admin/remove' && init?.method === 'POST') {
        return Promise.resolve({ ok: true, json: async () => ({ success: true }) });
      }
      return Promise.resolve({ ok: false });
    });

    render(<SearchPage />);
    fireEvent.change(screen.getByPlaceholderText(/Search existing wishes/i), {
      target: { value: 'admin' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Search/i }));

    await waitFor(() => expect(screen.getByText('Admin delete test')).toBeInTheDocument());

    const deleteBtn = screen.getByTitle(/Admin Delete Wish/i);
    fireEvent.click(deleteBtn);
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(screen.queryByText('Admin delete test')).not.toBeInTheDocument());
  });

  it('allows excluding a wish and undoing the exclusion', async () => {
    globalThis.fetch = vi.fn().mockImplementation((url) => {
      if (url.startsWith('/api/wishes?')) {
        return Promise.resolve({
          ok: true,
          json: async () => [{ id: 'wish-exclude', content: 'Excludable Wish' }],
        });
      }
      return Promise.resolve({ ok: false });
    });

    render(<SearchPage />);
    fireEvent.change(screen.getByPlaceholderText(/Search existing wishes/i), {
      target: { value: 'Excludable' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Search/i }));

    await waitFor(() => expect(screen.getByText('Excludable Wish')).toBeInTheDocument());

    // 1. Exclude wish
    const excludeBtn = screen.getByTitle('Hide wish / Not interested');
    fireEvent.click(excludeBtn);

    expect(screen.queryByText('Excludable Wish')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Undo/i })).toBeInTheDocument();

    // 2. Undo exclusion
    const undoBtn = screen.getByRole('button', { name: /Undo/i });
    fireEvent.click(undoBtn);

    await waitFor(() => expect(screen.getByText('Excludable Wish')).toBeInTheDocument());
  });

  it('handles failed undo restoration gracefully', async () => {
    vi.mocked(globalThis.fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => [{ id: 'w10', content: 'Failing Undo Wish' }],
    } as any);

    render(<SearchPage />);
    fireEvent.change(screen.getByPlaceholderText('Search existing wishes'), {
      target: { value: 'Failing' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Search/i }));

    await waitFor(() => expect(screen.getByText('Failing Undo Wish')).toBeInTheDocument());

    const excludeBtn = screen.getByTitle('Hide wish / Not interested');
    fireEvent.click(excludeBtn);

    vi.mocked(globalThis.fetch).mockRejectedValueOnce(new Error('Network error on undo'));

    const undoBtn = screen.getByRole('button', { name: /Undo/i });
    fireEvent.click(undoBtn);

    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /Undo/i })).not.toBeInTheDocument()
    );
  });

  it('updates useProfileAttributes when user logs in dynamically', async () => {
    mockUser = null;
    const { rerender } = render(<SearchPage />);
    expect(
      screen.queryByLabelText(/Filter results by my profile attributes/i)
    ).not.toBeInTheDocument();

    mockUser = { id: 'u1', username: 'carol', role: 'user', attributes: {} };
    rerender(<SearchPage />);
    const checkbox = screen.getByLabelText(
      /Filter results by my profile attributes/i
    ) as HTMLInputElement;
    expect(checkbox).toBeInTheDocument();
    expect(checkbox.checked).toBe(true);
    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalled();
    });
  });

  it('opens mobile filter attributes bottom sheet on mobile viewports for guests', async () => {
    Object.defineProperty(globalThis, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query === '(max-width: 767px)',
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });

    render(<SearchPage />);

    // Filter pill trigger
    const filterPill = screen.getByRole('button', { name: /Filter Attributes, 0 selected/i });
    expect(filterPill).toBeInTheDocument();

    // Open bottom sheet
    fireEvent.click(filterPill);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Filter Attributes (0)')).toBeInTheDocument();

    // Select attribute
    const genderInput = screen.getByLabelText(/Your Gender\(s\)/i);
    fireEvent.change(genderInput, { target: { value: 'enby' } });

    // Click Apply Filters
    const applyBtn = screen.getByRole('button', { name: 'Apply Filters' });
    fireEvent.click(applyBtn);

    // Pill updates to 1 selected
    expect(
      screen.getByRole('button', { name: /Filter Attributes, 1 selected/i })
    ).toBeInTheDocument();
  });

  it('shows Semantic Search toggle and auto-falls back to semantic results on empty keyword search when AI is enabled', async () => {
    const aiProfile = {
      profile: 'lifestyle',
      contact_methods: ['Email'],
      categories: [],
      realtimeProvider: 'apigateway',
      apIp: '',
      isServerless: true,
      ai: { enabled: true, provider: 'cloud', model: 'gemini-flash-latest' },
    };
    const originalImpl = vi.mocked(useEventProfile).getMockImplementation();
    vi.mocked(useEventProfile).mockReturnValue(aiProfile);

    try {
      globalThis.fetch = vi
        .fn()
        .mockResolvedValueOnce({ ok: true, json: async () => [] })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => [{ id: 'sem-1', content: 'Looking for rope play' }],
        }) as any;

      render(<SearchPage />);

      const toggle = screen.getByLabelText(/Semantic Search \(AI\)/i) as HTMLInputElement;
      expect(toggle).toBeInTheDocument();
      expect(toggle.checked).toBe(false);

      fireEvent.change(screen.getByPlaceholderText(/Search existing wishes/i), {
        target: { value: 'shibari' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Search/i }));

      await waitFor(() => expect(screen.getByText('Looking for rope play')).toBeInTheDocument());
      expect(screen.getByText(/No exact keyword matches/i)).toBeInTheDocument();
      expect(globalThis.fetch).toHaveBeenNthCalledWith(1, expect.stringContaining('q=shibari'));
      expect(globalThis.fetch).toHaveBeenNthCalledWith(2, expect.stringContaining('mode=semantic'));

      // Direct semantic toggle sends mode=semantic on first call
      vi.mocked(globalThis.fetch).mockResolvedValueOnce({
        ok: true,
        json: async () => [{ id: 'sem-2', content: 'AI wish' }],
      } as any);
      fireEvent.click(toggle);
      fireEvent.click(screen.getByRole('button', { name: /Search/i }));
      await waitFor(() => expect(screen.getByText('AI wish')).toBeInTheDocument());
      expect(screen.queryByText(/No exact keyword matches/i)).not.toBeInTheDocument();
    } finally {
      if (originalImpl) vi.mocked(useEventProfile).mockImplementation(originalImpl);
    }
  });

  it('stays quiet when both keyword search and AI semantic follow-up return empty results', async () => {
    const aiProfile = {
      profile: 'lifestyle',
      contact_methods: ['Email'],
      categories: [],
      realtimeProvider: 'apigateway',
      apIp: '',
      isServerless: true,
      ai: { enabled: true, provider: 'cloud', model: 'gemini-flash-latest' },
    };
    const originalImpl = vi.mocked(useEventProfile).getMockImplementation();
    vi.mocked(useEventProfile).mockReturnValue(aiProfile);

    try {
      globalThis.fetch = vi
        .fn()
        .mockResolvedValueOnce({ ok: true, json: async () => [] })
        .mockResolvedValueOnce({ ok: true, json: async () => [] }) as any;

      render(<SearchPage />);

      fireEvent.change(screen.getByPlaceholderText(/Search existing wishes/i), {
        target: { value: 'zzzzz' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Search/i }));

      await waitFor(() => expect(globalThis.fetch).toHaveBeenCalledTimes(2));
      expect(screen.queryByText(/No exact keyword matches/i)).not.toBeInTheDocument();
    } finally {
      if (originalImpl) vi.mocked(useEventProfile).mockImplementation(originalImpl);
    }
  });

  it('shows initial browse hint, empty state with clear button, and result counts (#702)', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        headers: new Headers({ 'X-Total-Count': '0', 'X-Has-More': 'false' }),
        json: async () => [],
      })
      .mockResolvedValueOnce({
        ok: true,
        headers: new Headers({ 'X-Total-Count': '1', 'X-Has-More': 'false' }),
        json: async () => [{ id: 'w1', content: 'Found Wish' }],
      }) as any;

    render(<SearchPage />);
    expect(screen.getByTestId('search-initial-hint')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Browse all wishes' })).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/Search existing wishes/i), {
      target: { value: 'nomatch' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Search$/i }));

    await waitFor(() => expect(screen.getByTestId('search-empty-state')).toBeInTheDocument());
    expect(screen.getByText(/No matching wishes found/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Clear search & filters/i }));

    await waitFor(() => expect(screen.getByText('Found Wish')).toBeInTheDocument());
    expect(screen.getByTestId('search-result-count')).toHaveTextContent(
      'Browsing all wishes — 1 wish'
    );
  });

  it('supports Load more pagination beyond 50 wishes (#703)', async () => {
    const firstPage = [{ id: 'w1', content: 'Wish Page 1' }];
    const secondPage = [{ id: 'w2', content: 'Wish Page 2' }];
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        headers: new Headers({ 'X-Total-Count': '2', 'X-Has-More': 'true' }),
        json: async () => firstPage,
      })
      .mockResolvedValueOnce({
        ok: true,
        headers: new Headers({ 'X-Total-Count': '2', 'X-Has-More': 'false' }),
        json: async () => secondPage,
      }) as any;

    render(<SearchPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Browse all wishes' }));

    await waitFor(() => expect(screen.getByText('Wish Page 1')).toBeInTheDocument());
    expect(screen.getByTestId('search-result-count')).toHaveTextContent('Showing 1 of 2 wishes');

    const loadMoreBtn = screen.getByRole('button', { name: 'Load more wishes' });
    fireEvent.click(loadMoreBtn);

    await waitFor(() => expect(screen.getByText('Wish Page 2')).toBeInTheDocument());
    expect(screen.queryByRole('button', { name: 'Load more wishes' })).not.toBeInTheDocument();
  });
});
