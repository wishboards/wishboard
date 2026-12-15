import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import WishmailDashboard from './WishmailDashboard';
import React from 'react';
import * as AuthContext from '../AuthContext';

vi.mock('../AuthContext', () => ({
  useAuth: vi.fn(),
}));

const mockFetch = vi.fn();

describe('WishmailDashboard', () => {
  beforeEach(() => {
    vi.mocked(AuthContext.useAuth).mockReturnValue({ token: 'mock-token' } as any);
    globalThis.fetch = mockFetch;
    mockFetch.mockReset();
    globalThis.window.location.hash = '#wishmail?id=w1&secret=sec123';
  });

  it('fetches and displays wishmails successfully', async () => {
    const mockMails = [
      {
        id: 'm1',
        content: 'Message 1',
        return_contacts: [{ type: 'Phone', value: '123' }],
        read: false,
        created_at: '2026-01-01T00:00:00Z',
      },
      {
        id: 'm2',
        content: 'Message 2',
        return_contacts: [],
        read: true,
        created_at: '2026-01-02T00:00:00Z',
      },
    ];
    mockFetch.mockResolvedValueOnce({ ok: true, json: async () => mockMails });

    render(<WishmailDashboard />);

    await waitFor(() => {
      expect(screen.getByText('Message 1')).toBeInTheDocument();
      expect(screen.getByText('Message 2')).toBeInTheDocument();
    });

    expect(screen.getByText('Return Contacts')).toBeInTheDocument();
    expect(screen.getByText('123')).toBeInTheDocument();
  });

  it('displays error if fetch fails', async () => {
    mockFetch.mockResolvedValueOnce({ ok: false });

    render(<WishmailDashboard />);

    await waitFor(() => {
      expect(
        screen.getByText('Not authorized to view wishmail for this wish, or wish not found.')
      ).toBeInTheDocument();
    });
  });

  it('renders aggregate inbox when no wish ID is provided and user is logged in (#701, #698)', async () => {
    globalThis.window.location.hash = '#wishmail-dashboard';
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        unreadCount: 1,
        wishes: [
          {
            wish_id: 'w1',
            wish_content: 'Looking for board game partners',
            wish_created_at: '2026-01-01T00:00:00Z',
            unread_count: 1,
            messages: [
              {
                id: 'm1',
                wish_id: 'w1',
                content: 'Count me in!',
                return_contacts: [],
                sender_id: null,
                read: false,
                created_at: '2026-01-01T01:00:00Z',
              },
            ],
          },
        ],
      }),
    });

    render(<WishmailDashboard />);

    expect(screen.queryByText('No wish ID provided.')).not.toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('Looking for board game partners')).toBeInTheDocument();
      expect(screen.getByText('Count me in!')).toBeInTheDocument();
    });
  });

  it('prompts to sign in on aggregate inbox when no wish ID and no token', () => {
    vi.mocked(AuthContext.useAuth).mockReturnValue({ token: null } as any);
    globalThis.window.location.hash = '#wishmail-dashboard';
    render(<WishmailDashboard />);
    expect(screen.queryByText('No wish ID provided.')).not.toBeInTheDocument();
    expect(screen.getByText(/Sign in to view your Wishmail inbox/i)).toBeInTheDocument();
  });

  it('displays error if wish ID format is invalid', () => {
    globalThis.window.location.hash = '#wishmail?id=invalid!id&secret=sec123';
    render(<WishmailDashboard />);
    expect(screen.getByText('Invalid wish ID format.')).toBeInTheDocument();
  });

  it('displays error if secret format is invalid', () => {
    globalThis.window.location.hash = '#wishmail?id=w1&secret=invalid!secret';
    render(<WishmailDashboard />);
    expect(screen.getByText('Invalid secret format.')).toBeInTheDocument();
  });

  it('marks wishmail as read', async () => {
    const mockMails = [
      {
        id: 'm1',
        content: 'Message 1',
        return_contacts: [],
        read: false,
        created_at: '2026-01-01T00:00:00Z',
      },
    ];
    mockFetch.mockResolvedValueOnce({ ok: true, json: async () => mockMails });

    render(<WishmailDashboard />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Mark as Read' })).toBeInTheDocument();
    });

    mockFetch.mockResolvedValueOnce({ ok: true });

    fireEvent.click(screen.getByRole('button', { name: 'Mark as Read' }));

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith('/api/wishes/w1/mail/m1/read', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer mock-token',
        },
        body: JSON.stringify({ secret: 'sec123' }),
      });
      expect(screen.queryByRole('button', { name: 'Mark as Read' })).not.toBeInTheDocument();
    });
  });

  it('supports mark-read, delete, and return-contact copy in aggregate inbox', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(globalThis.navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    globalThis.window.location.hash = '#wishmail-dashboard';
    const longContent = 'A'.repeat(90);

    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        unreadCount: 1,
        wishes: [
          {
            wish_id: 'w1',
            wish_content: longContent,
            wish_created_at: '2026-01-01T00:00:00Z',
            unread_count: 1,
            messages: [
              {
                id: 'm1',
                wish_id: 'w1',
                content: 'Aggregate msg',
                return_contacts: [
                  { type: 'Email', value: 'a@example.com' },
                  { type: 'Phone', value: '555-0100' },
                ],
                sender_id: null,
                read: false,
                created_at: '2026-01-01T01:00:00Z',
              },
            ],
          },
        ],
      }),
    });

    render(<WishmailDashboard />);

    await waitFor(() => expect(screen.getByText('Aggregate msg')).toBeInTheDocument());
    expect(screen.getByText(`${'A'.repeat(80)}…`)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'a@example.com' })).toHaveAttribute(
      'href',
      'mailto:a@example.com'
    );
    expect(screen.getByRole('link', { name: '555-0100' })).toHaveAttribute('href', 'tel:555-0100');

    fireEvent.click(screen.getByRole('button', { name: 'Copy Email contact' }));
    expect(writeText).toHaveBeenCalledWith('a@example.com');

    mockFetch.mockResolvedValueOnce({ ok: true });
    fireEvent.click(screen.getByRole('button', { name: 'Mark as Read' }));
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Mark as Read' })).not.toBeInTheDocument()
    );

    mockFetch.mockResolvedValueOnce({ ok: true });
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    fireEvent.click(screen.getByRole('dialog').querySelector('button:last-child')!);
    await waitFor(() => expect(screen.queryByText('Aggregate msg')).not.toBeInTheDocument());
  });

  it('shows error when aggregate inbox fetch fails', async () => {
    globalThis.window.location.hash = '#wishmail-dashboard';
    mockFetch.mockResolvedValueOnce({ ok: false });

    render(<WishmailDashboard />);
    await waitFor(() =>
      expect(screen.getByText('Unable to load your Wishmail inbox.')).toBeInTheDocument()
    );
  });
});
