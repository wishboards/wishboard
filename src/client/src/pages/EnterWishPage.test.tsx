import { delay } from '../utils/testUtils';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, render, screen, waitFor, act } from '@testing-library/react';
import EnterWishPage from './EnterWishPage';

import * as AuthContext from '../AuthContext';

vi.mock('../AuthContext', () => ({
  useAuth: vi.fn(() => ({ token: null })),
  useOptionalAuth: vi.fn(() => null),
}));

vi.mock('../components/WishScanner', () => ({
  default: ({ onCapture, onCancel }: { onCapture: any; onCancel: any }) => (
    <div data-testid="mock-wish-scanner">
      <button
        data-testid="mock-capture"
        onClick={() => onCapture('Camera OCR text', new Blob(['cam'], { type: 'image/jpeg' }))}
      >
        Capture
      </button>
      <button data-testid="mock-cancel" onClick={onCancel}>
        Cancel
      </button>
    </div>
  ),
}));

let mockEngineReject = false;

vi.mock('../cardProcessor', () => ({
  processCardImage: vi.fn(async () => {
    if (mockEngineReject) {
      throw new Error('OCR Engine Failed');
    }
    return {
      blob: new Blob(['mock data'], { type: 'image/jpeg' }),
      text: 'Mocked OCR Text from Card',
    };
  }),
}));

describe('EnterWishPage', () => {
  let originalImage: any;
  let originalMatchMedia: any;

  beforeEach(() => {
    mockEngineReject = false;
    originalMatchMedia = (globalThis as any).matchMedia;

    originalImage = globalThis.Image;
    globalThis.Image = class {
      onload: any = null;
      onerror: any = null;
      _src: string = '';
      set src(s: string) {
        this._src = s;
        setTimeout(() => {
          if (this.onload) this.onload({} as any);
        }, 0);
      }
      get src() {
        return this._src;
      }
    } as any;

    vi.mocked(AuthContext.useAuth).mockReturnValue({ token: null });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ id: 'wish-1', secret: 'secret-code' }),
      })
    );
  });

  afterEach(() => {
    if (typeof document !== 'undefined') {
      document.body.innerHTML = '';
    }
    globalThis.Image = originalImage;
    if (originalMatchMedia !== undefined) {
      Object.defineProperty(globalThis, 'matchMedia', {
        writable: true,
        configurable: true,
        value: originalMatchMedia,
      });
      if (globalThis.window !== undefined) {
        Object.defineProperty(globalThis.window, 'matchMedia', {
          writable: true,
          configurable: true,
          value: originalMatchMedia,
        });
      }
    } else {
      try {
        delete (globalThis as any).matchMedia;
      } catch {
        (globalThis as any).matchMedia = undefined;
      }
    }
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('submits a wish and shows the success message', async () => {
    render(<EnterWishPage />);

    fireEvent.change(screen.getByPlaceholderText(/Type your wish here/i), {
      target: { value: 'I want a test.' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Leave blank for automatic code phrase/i), {
      target: { value: 'super-secret' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Submit Wish/i }));

    await waitFor(() => expect(screen.getByText(/Wish saved! ID:/i)).toBeInTheDocument());
    expect(globalThis.fetch).toHaveBeenCalledWith(
      '/api/wishes',
      expect.objectContaining({ method: 'POST' })
    );

    // Flush any pending WishCard layout effects to prevent act() warnings
    await act(async () => {
      await delay(0);
    });
  });

  it('shows error if API request fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({ error: 'Server error' }),
      })
    );

    render(<EnterWishPage />);
    fireEvent.change(screen.getByPlaceholderText(/Type your wish here/i), {
      target: { value: 'test wish' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Submit Wish/i }));

    expect(await screen.findByText(/Server error/i)).toBeInTheDocument();

    // Flush any pending WishCard layout effects to prevent act() warnings
    await act(async () => {
      await delay(0);
    });
  });

  it('shows a friendly message and keeps the form when the server returns a non-JSON error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => {
          throw new SyntaxError('Unexpected token < in JSON');
        },
      })
    );

    render(<EnterWishPage />);
    fireEvent.change(screen.getByPlaceholderText(/Type your wish here/i), {
      target: { value: 'keep me' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Submit Wish/i }));

    expect(await screen.findByText(/try again/i)).toBeInTheDocument();
    // The form is preserved so the user can retry by hand.
    expect((screen.getByPlaceholderText(/Type your wish here/i) as HTMLTextAreaElement).value).toBe(
      'keep me'
    );

    await act(async () => {
      await delay(0);
    });
  });

  it('shows a friendly message and keeps the form on a network failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    render(<EnterWishPage />);
    fireEvent.change(screen.getByPlaceholderText(/Type your wish here/i), {
      target: { value: 'keep me too' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Submit Wish/i }));

    expect(await screen.findByText(/could not reach the server/i)).toBeInTheDocument();
    expect((screen.getByPlaceholderText(/Type your wish here/i) as HTMLTextAreaElement).value).toBe(
      'keep me too'
    );

    await act(async () => {
      await delay(0);
    });
  });

  it('toggles Advanced Match Criteria', async () => {
    render(<EnterWishPage />);

    // Initially hidden
    expect(screen.queryByText(/Desired genders/i)).not.toBeInTheDocument();

    // Click toggle
    const toggle = screen.getByText(/Advanced Match Criteria/i);
    fireEvent.click(toggle);

    // Now visible
    expect(screen.getByText(/Only show to genders/i)).toBeInTheDocument();
  });

  it('allows uploading a handwritten wish image', async () => {
    URL.createObjectURL = vi.fn().mockReturnValue('blob:mocked-url');
    URL.revokeObjectURL = vi.fn();
    render(<EnterWishPage />);

    const fileInput = screen.getByLabelText(/Upload Image/i);
    const mockFile = new File(['mock content'], 'wish.jpg', { type: 'image/jpeg' });

    fireEvent.change(fileInput, { target: { files: [mockFile] } });

    await waitFor(() => {
      expect(screen.getByText(/Handwritten wish attached/i)).toBeInTheDocument();
    });

    // Verify remove functionality
    const removeBtn = screen.getByRole('button', { name: /Remove Image/i });
    fireEvent.click(removeBtn);

    await waitFor(() => {
      expect(screen.queryByText(/Handwritten wish attached/i)).not.toBeInTheDocument();
    });
  });

  it('rejects non-image file uploads', async () => {
    URL.createObjectURL = vi.fn().mockReturnValue('blob:mocked-url');
    render(<EnterWishPage />);

    const fileInput = screen.getByLabelText(/Upload Image/i);
    const mockFile = new File(['mock content'], 'test.txt', { type: 'text/plain' });

    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [mockFile] } });
    });

    expect(screen.queryByText(/Handwritten wish attached/i)).not.toBeInTheDocument();
  });
  it('handles logged-in user UI appropriately', async () => {
    vi.mocked(AuthContext.useAuth).mockReturnValue({ token: 'mock-token' });
    render(<EnterWishPage />);
    expect(
      screen.getByText(/Your account identity attributes are applied automatically to this wish./i)
    ).toBeInTheDocument();
  });

  it('allows capturing an image with camera', async () => {
    render(<EnterWishPage />);

    // Desktop view shows the Capture with Camera button
    const captureBtn = screen.getByRole('button', { name: /Capture with Camera/i });
    fireEvent.click(captureBtn);

    // Scanner should be rendered
    expect(await screen.findByTestId('mock-wish-scanner')).toBeInTheDocument();
  });

  it('allows capturing an image with camera, triggering capture and cancel callbacks', async () => {
    render(<EnterWishPage />);

    // Open scanner
    const captureBtn = screen.getByRole('button', { name: /Capture with Camera/i });
    fireEvent.click(captureBtn);

    // Trigger capture callback
    const triggerCaptureBtn = await screen.findByTestId('mock-capture');
    fireEvent.click(triggerCaptureBtn);

    // Scanner should be closed and content updated
    await waitFor(() => {
      expect(screen.queryByTestId('mock-wish-scanner')).not.toBeInTheDocument();
      expect(screen.getByText(/Handwritten wish attached/i)).toBeInTheDocument();
    });

    // Verify remove works
    const removeBtn = screen.getByRole('button', { name: /Remove Image/i });
    fireEvent.click(removeBtn);

    // Open scanner again and cancel
    const freshCaptureBtn = screen.getByRole('button', { name: /Capture with Camera/i });
    fireEvent.click(freshCaptureBtn);
    const triggerCancelBtn = await screen.findByTestId('mock-cancel');
    fireEvent.click(triggerCancelBtn);

    await waitFor(() => {
      expect(screen.queryByTestId('mock-wish-scanner')).not.toBeInTheDocument();
    });
  });

  it('allows uploading a handwritten wish image and submitting it', async () => {
    URL.createObjectURL = vi.fn().mockReturnValue('blob:mocked-url');
    render(<EnterWishPage />);

    const fileInput = screen.getByLabelText(/Upload Image/i);
    const mockFile = new File(['mock content'], 'wish.jpg', { type: 'image/jpeg' });

    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [mockFile] } });
    });

    await waitFor(() => {
      expect(screen.getByText(/Handwritten wish attached/i)).toBeInTheDocument();
    });

    // Submit form with image
    fireEvent.click(screen.getByRole('button', { name: /Submit Wish/i }));

    await waitFor(() => expect(screen.getByText(/Wish saved! ID:/i)).toBeInTheDocument());
    expect(globalThis.fetch).toHaveBeenCalledWith(
      '/api/wishes',
      expect.objectContaining({
        method: 'POST',
        body: expect.any(FormData),
      })
    );

    // Flush any pending layout effects
    await act(async () => {
      await delay(0);
    });
  });

  it('handles image processing errors gracefully', async () => {
    mockEngineReject = true;
    URL.createObjectURL = vi.fn().mockReturnValue('blob:mocked-url');

    render(<EnterWishPage />);

    const fileInput = screen.getByLabelText(/Upload Image/i);
    const mockFile = new File(['mock content'], 'wish.jpg', { type: 'image/jpeg' });

    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [mockFile] } });
    });

    // Error message should be visible
    await waitFor(() => {
      expect(screen.getByText(/OCR Engine Failed/i)).toBeInTheDocument();
    });
  });

  it('updates contacts and wishmailEnabled when user logs in dynamically', () => {
    let authUser: any = null;
    vi.mocked(AuthContext.useAuth).mockImplementation(
      () =>
        ({
          token: authUser ? 'tok' : null,
          user: authUser,
        }) as any
    );

    const { rerender } = render(<EnterWishPage />);
    expect(screen.queryByDisplayValue('bob@example.com')).not.toBeInTheDocument();

    authUser = {
      id: 'u2',
      username: 'bob',
      role: 'user',
      attributes: {},
      contacts: [{ type: 'Email', value: 'bob@example.com' }],
      wishmail_enabled: true,
      is_active: true,
    };
    rerender(<EnterWishPage />);
    expect(screen.getByDisplayValue('bob@example.com')).toBeInTheDocument();
  });

  it('pre-selects card style from logged-in user ui_preferences', () => {
    vi.mocked(AuthContext.useAuth).mockReturnValue({
      token: 'valid-token',
      user: {
        id: 'u-pref',
        username: 'styled_user',
        role: 'user',
        attributes: {},
        contacts: [],
        wishmail_enabled: false,
        is_active: true,
        ui_preferences: {
          defaultCardColor: 'canary',
          defaultPinColor: 'emerald',
        },
      },
    } as any);

    render(<EnterWishPage />);

    const article = screen.getByRole('article');
    expect(article).toHaveAttribute('data-card-paper', 'canary');
    expect(article).toHaveAttribute('data-card-pin', 'emerald');
  });

  it('pre-selects card style from localStorage preferences for guests', () => {
    globalThis.localStorage.setItem(
      'wishboard_ui_preferences',
      JSON.stringify({
        defaultCardColor: 'rose',
        defaultPinColor: 'sapphire',
      })
    );

    render(<EnterWishPage />);

    const article = screen.getByRole('article');
    expect(article).toHaveAttribute('data-card-paper', 'rose');
    expect(article).toHaveAttribute('data-card-pin', 'sapphire');

    globalThis.localStorage.removeItem('wishboard_ui_preferences');
  });

  it('submits card_style object in JSON payload when submitting a typed wish', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: 'wish-style-json', secret: 'test-secret' }),
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<EnterWishPage />);

    // Select 'sky' paper swatch
    const skySwatch = screen.getByRole('radio', { name: 'Select sky paper' });
    fireEvent.click(skySwatch);

    // Click pushpin to cycle from ruby to amber
    const pinBtn = screen.getByRole('button', { name: /Pushpin: ruby/i });
    fireEvent.click(pinBtn);

    // Enter wish text
    const textarea = screen.getByPlaceholderText(/Type your wish here/i);
    fireEvent.change(textarea, { target: { value: 'My styled text wish' } });

    // Submit form
    const submitBtn = screen.getByRole('button', { name: /Submit Wish/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });

    const callArgs = fetchMock.mock.calls[0];
    expect(callArgs[0]).toBe('/api/wishes');
    const sentBody = JSON.parse(callArgs[1].body);
    expect(sentBody.content).toBe('My styled text wish');
    expect(sentBody.card_style).toEqual({ paperColor: 'sky', pinColor: 'amber' });
  });

  it('submits stringified card_style in FormData payload when an image is attached', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: 'wish-style-formdata', secret: 'test-secret' }),
    });
    vi.stubGlobal('fetch', fetchMock);

    URL.createObjectURL = vi.fn().mockReturnValue('blob:mock-url');
    render(<EnterWishPage />);

    // Select 'sage' paper swatch
    const sageSwatch = screen.getByRole('radio', { name: 'Select sage paper' });
    fireEvent.click(sageSwatch);

    // Attach mock image file
    const fileInput = screen.getByLabelText(/Upload Image/i);
    const mockFile = new File(['mock content'], 'wish.jpg', { type: 'image/jpeg' });
    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [mockFile] } });
    });

    await waitFor(() => {
      expect(screen.getByText(/Handwritten wish attached/i)).toBeInTheDocument();
    });

    // Submit form
    const submitBtn = screen.getByRole('button', { name: /Submit Wish/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });

    const callArgs = fetchMock.mock.calls[0];
    expect(callArgs[0]).toBe('/api/wishes');
    const formData = callArgs[1].body as FormData;
    expect(formData.get('card_style')).toBe(
      JSON.stringify({ paperColor: 'sage', pinColor: 'ruby' })
    );
  });

  it('opens mobile bottom sheet drawers for creator and desired attributes on mobile viewports', async () => {
    Object.defineProperty(globalThis, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query === '(max-width: 767px)',
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });

    render(<EnterWishPage />);

    // Check creator attributes trigger pill
    const creatorPill = screen.getByRole('button', { name: /About you \(optional\), 0 selected/i });
    expect(creatorPill).toBeInTheDocument();

    // Open creator attributes bottom sheet
    fireEvent.click(creatorPill);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Creator Attributes (0)')).toBeInTheDocument();

    // Select an attribute inside sheet
    const genderInput = screen.getByLabelText(/Creator Genders/i);
    fireEvent.change(genderInput, { target: { value: 'woman' } });

    // Close sheet via Done button
    const doneButtons = screen.getAllByRole('button', { name: 'Done' });
    fireEvent.click(doneButtons[0]);

    // Pill now reflects 1 selected
    expect(
      screen.getByRole('button', { name: /About you \(optional\), 1 selected/i })
    ).toBeInTheDocument();

    // Check desired attributes trigger pill
    const desiredPill = screen.getByRole('button', { name: /Who should see this\? \(optional\)/i });
    expect(desiredPill).toBeInTheDocument();

    // Open desired attributes bottom sheet
    fireEvent.click(desiredPill);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Desired Attributes (0)')).toBeInTheDocument();

    // Set desired attribute
    const desiredGenderInput = screen.getByLabelText(/Strictly required Genders/i);
    fireEvent.change(desiredGenderInput, { target: { value: 'man, nonbinary' } });

    // Close sheet
    const doneButton2 = screen.getByRole('button', { name: 'Done' });
    fireEvent.click(doneButton2);

    expect(
      screen.getByRole('button', { name: /Who should see this\? \(optional\), 2 required/i })
    ).toBeInTheDocument();
  });

  it('submits guest wish with wishmail enabled and contacts payload using semantic token layout', async () => {
    render(<EnterWishPage />);

    // Verify Contacts & Wishmail fieldset adopts semantic design tokens
    const contactsLegend = screen.getByText('Contacts & Wishmail');
    const contactsFieldset = contactsLegend.closest('fieldset');
    expect(contactsFieldset).not.toBeNull();
    expect(contactsFieldset?.style.background).toContain('var(--wb-bg-surface');
    expect(contactsFieldset?.style.border).toContain('var(--wb-border-subtle');

    // Verify upload card container adopts semantic design tokens
    const uploadText = screen.getByText('Have a physical 3x5 wish card?');
    const uploadCard = uploadText.closest('div[style*="margin: 16px 0"]') as HTMLElement;
    expect(uploadCard).not.toBeNull();
    expect(uploadCard?.style.background).toContain('var(--wb-bg-surface');
    expect(uploadCard?.style.border).toContain('var(--wb-border-subtle');

    // Fill wish content
    fireEvent.change(screen.getByPlaceholderText(/Type your wish here/i), {
      target: { value: 'Guest wish with wishmail and contacts' },
    });

    // Check accessible Wishmail checkbox
    const wishmailCheckbox = screen.getByRole('checkbox', {
      name: /Enable Wishmail \(allow others to message you about this wish\)/i,
    });
    expect(wishmailCheckbox).not.toBeChecked();
    fireEvent.click(wishmailCheckbox);
    expect(wishmailCheckbox).toBeChecked();

    // Add a contact method and fill it
    fireEvent.click(screen.getByRole('button', { name: '+ Add Contact Method' }));
    const typeSelect = screen.getByRole('combobox', { name: 'Contact 1 type' });
    fireEvent.change(typeSelect, { target: { value: 'Email' } });
    const valueInput = screen.getByRole('textbox', { name: 'Contact 1 value' });
    fireEvent.change(valueInput, { target: { value: 'guest_attendee@example.com' } });

    // Submit wish
    fireEvent.click(screen.getByRole('button', { name: /Submit Wish/i }));

    await waitFor(() => expect(screen.getByText(/Wish saved! ID:/i)).toBeInTheDocument());

    expect(globalThis.fetch).toHaveBeenCalledWith(
      '/api/wishes',
      expect.objectContaining({
        method: 'POST',
      })
    );

    const callArgs = vi.mocked(globalThis.fetch).mock.calls[0];
    const sentPayload = JSON.parse(callArgs[1]?.body as string);
    expect(sentPayload.content).toBe('Guest wish with wishmail and contacts');
    expect(sentPayload.wishmail_enabled).toBe(true);
    expect(sentPayload.contacts).toEqual([{ type: 'Email', value: 'guest_attendee@example.com' }]);

    await act(async () => {
      await delay(0);
    });
  });

  it('renders advanced match criteria fieldset on desktop with semantic tokens', () => {
    Object.defineProperty(globalThis, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });

    render(<EnterWishPage />);

    // Open desktop advanced match criteria
    const showAdvancedBtn = screen.getByRole('button', {
      name: /Show Advanced Match Criteria/i,
    });
    fireEvent.click(showAdvancedBtn);

    const advancedLegend = screen.getByText(/Who should see this\? \(Advanced Match Criteria\)/i);
    const advancedFieldset = advancedLegend.closest('fieldset');
    expect(advancedFieldset).not.toBeNull();
    expect(advancedFieldset?.style.background).toContain('var(--wb-bg-surface');
    expect(advancedFieldset?.style.border).toContain('var(--wb-border-subtle');
  });

  it('subscribes to wish:suggestions:<id> after wish creation and dynamically reveals AI suggestions badge and modal when ready', async () => {
    const { io } = await import('socket.io-client');
    const socket = (
      io as unknown as () => {
        on: ReturnType<typeof vi.fn>;
        off: ReturnType<typeof vi.fn>;
        emit: ReturnType<typeof vi.fn>;
      }
    )();

    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((async (input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url.includes('/suggestions')) {
          return new Response(
            JSON.stringify([
              {
                id: 'sugg-created',
                wish_id: 'wish-rt-1',
                suggested_creator_attributes: { role: ['Switch'] },
                suggested_desired_attributes: {},
                status: 'pending',
                created_at: new Date().toISOString(),
              },
            ]),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return {
          ok: true,
          json: async () => ({ id: 'wish-rt-1', secret: 'rt-secret' }),
        } as Response;
      }) as typeof globalThis.fetch)
    );

    render(<EnterWishPage />);

    fireEvent.change(screen.getByPlaceholderText(/Type your wish here/i), {
      target: { value: 'Hey all, 30yo switch looking for tabletop games!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Submit Wish/i }));

    await waitFor(() => {
      expect(screen.getByText(/Wish saved! ID: wish-rt-1/i)).toBeInTheDocument();
    });

    expect(socket.emit).toHaveBeenCalledWith('subscribe', {
      channel: 'wish:suggestions:wish-rt-1',
      token: undefined,
      secret: 'rt-secret',
    });

    const readyHandler = socket.on.mock.calls.find(
      ([evt]: [string]) => evt === 'wish:ai_suggestions_ready'
    )?.[1];
    expect(readyHandler).toBeTypeOf('function');

    act(() => {
      readyHandler({ wish_id: 'wish-rt-1', suggestion_id: 'sugg-created' });
    });

    const aiBadge = await screen.findByRole('button', { name: /View 1 AI suggestion/i });
    expect(aiBadge).toBeInTheDocument();

    fireEvent.click(aiBadge);
    await waitFor(() => {
      expect(screen.getByText(/Review AI Suggestions/i)).toBeInTheDocument();
    });
  });

  it('shows lose-it warning, copy buttons, and Save QR Card on anonymous success (#706)', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(globalThis.navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 'anon-1', secret: 'alpha-bravo-charlie' }),
      })
    );

    render(<EnterWishPage />);
    fireEvent.change(screen.getByPlaceholderText('Type your wish here'), {
      target: { value: 'Anonymous wish' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Submit Wish/i }));

    await waitFor(() =>
      expect(screen.getByTestId('anonymous-lose-it-warning')).toBeInTheDocument()
    );
    expect(screen.getByText(/There is no email or password reset/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Copy ID' }));
    expect(writeText).toHaveBeenCalledWith('anon-1');

    fireEvent.click(screen.getByRole('button', { name: 'Copy Passphrase' }));
    expect(writeText).toHaveBeenCalledWith('alpha-bravo-charlie');

    fireEvent.click(screen.getByRole('button', { name: 'Copy Manage Link' }));
    expect(writeText).toHaveBeenCalledWith(
      expect.stringContaining('#manage-wish?id=anon-1&secret=alpha-bravo-charlie')
    );

    // Cover Save QR Card download (handleDownloadQr)
    URL.createObjectURL = vi.fn().mockReturnValue('blob:qr-url');
    URL.revokeObjectURL = vi.fn();
    fireEvent.click(screen.getByRole('button', { name: 'Save QR Card' }));
    expect(URL.createObjectURL).toHaveBeenCalled();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:qr-url');
  });
});
