import React, { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';
import ConfirmDialog from '../components/common/ConfirmDialog';

interface Wishmail {
  id: string;
  wish_id?: string;
  content: string;
  return_contacts: { type: string; value: string }[];
  sender_id: string | null;
  read: boolean;
  created_at: string;
}

interface AggregateWishGroup {
  wish_id: string;
  wish_content: string;
  wish_created_at: string;
  unread_count: number;
  messages: Wishmail[];
}

function parseInitialWishmailParams(): {
  initialError: string | null;
  wishId: string | null;
  secret: string | null;
  isAggregate: boolean;
} {
  const hashIndex = globalThis.location.hash.indexOf('?');
  if (hashIndex === -1) {
    return { initialError: null, wishId: null, secret: null, isAggregate: true };
  }

  const params = new URLSearchParams(globalThis.location.hash.substring(hashIndex));
  const wId = params.get('id');
  const wSecret = params.get('secret');

  if (!wId) {
    return { initialError: null, wishId: null, secret: null, isAggregate: true };
  }

  if (!/^[a-zA-Z0-9-]+$/.test(wId)) {
    return {
      initialError: 'Invalid wish ID format.',
      wishId: null,
      secret: null,
      isAggregate: false,
    };
  }

  if (wSecret && !/^[a-zA-Z0-9_-]+$/.test(wSecret)) {
    return {
      initialError: 'Invalid secret format.',
      wishId: null,
      secret: null,
      isAggregate: false,
    };
  }

  return { initialError: null, wishId: wId, secret: wSecret, isAggregate: false };
}

function notifyWishmailUpdated() {
  globalThis.dispatchEvent(new CustomEvent('wishboard:wishmail-updated'));
}

export default function WishmailDashboard() {
  const { token } = useAuth();
  const [initialParams] = useState(parseInitialWishmailParams);
  const [mails, setMails] = useState<Wishmail[]>([]);
  const [groups, setGroups] = useState<AggregateWishGroup[]>([]);
  const [loadingAggregate, setLoadingAggregate] = useState(false);
  const [error, setError] = useState<string | null>(initialParams.initialError);
  const [wishId] = useState<string | null>(initialParams.wishId);
  const [secret] = useState<string | null>(initialParams.secret);
  const [pendingDelete, setPendingDelete] = useState<{
    mailId: string;
    wishId: string | null;
  } | null>(null);
  const isAggregate = initialParams.isAggregate;

  useEffect(() => {
    if (initialParams.initialError) return;

    if (isAggregate) {
      if (!token) {
        return;
      }
      const controller = new AbortController();
      fetch('/api/users/me/wishmail', {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      })
        .then((res) => {
          if (res.ok) return res.json();
          throw new Error('Unable to load your Wishmail inbox.');
        })
        .then((data: { wishes?: AggregateWishGroup[] }) => {
          setGroups(Array.isArray(data?.wishes) ? data.wishes : []);
          setLoadingAggregate(false);
        })
        .catch((err) => {
          if (err.name !== 'AbortError') {
            setError(err.message);
            setLoadingAggregate(false);
          }
        });

      return () => controller.abort();
    }

    if (!wishId) return;

    const controller = new AbortController();
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (secret) headers['x-wish-secret'] = secret;

    fetch(`/api/wishes/${encodeURIComponent(wishId)}/mail`, {
      headers,
      signal: controller.signal,
    })
      .then((res) => {
        if (res.ok) return res.json();
        throw new Error('Not authorized to view wishmail for this wish, or wish not found.');
      })
      .then((data) => setMails(data))
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setError(err.message);
        }
      });

    return () => controller.abort();
  }, [token, wishId, secret, isAggregate, initialParams.initialError]);

  const markRead = async (mailId: string, targetWishId = wishId) => {
    if (!targetWishId || !/^[a-zA-Z0-9-]+$/.test(targetWishId) || !/^[a-zA-Z0-9-]+$/.test(mailId))
      return;

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(
      `/api/wishes/${encodeURIComponent(targetWishId)}/mail/${encodeURIComponent(mailId)}/read`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({ secret: secret || undefined }),
      }
    );

    if (response.ok) {
      if (isAggregate) {
        setGroups((prev) =>
          prev.map((g) => {
            if (g.wish_id !== targetWishId) return g;
            const nextMsgs = g.messages.map((m) => (m.id === mailId ? { ...m, read: true } : m));
            return {
              ...g,
              messages: nextMsgs,
              unread_count: nextMsgs.filter((m) => !m.read).length,
            };
          })
        );
      } else {
        setMails((prev) => prev.map((m) => (m.id === mailId ? { ...m, read: true } : m)));
      }
      notifyWishmailUpdated();
    }
  };

  const deleteMail = (mailId: string, targetWishId = wishId) => {
    if (!targetWishId || !/^[a-zA-Z0-9-]+$/.test(targetWishId) || !/^[a-zA-Z0-9-]+$/.test(mailId))
      return;
    setPendingDelete({ mailId, wishId: targetWishId });
  };

  const confirmDeleteMail = async () => {
    if (!pendingDelete) return;
    const { mailId, wishId: targetWishId } = pendingDelete;
    setPendingDelete(null);
    if (!targetWishId) return;

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (secret) headers['x-wish-secret'] = secret;

    const response = await fetch(
      `/api/wishes/${encodeURIComponent(targetWishId)}/mail/${encodeURIComponent(mailId)}`,
      {
        method: 'DELETE',
        headers,
      }
    );

    if (response.ok) {
      if (isAggregate) {
        setGroups((prev) =>
          prev
            .map((g) => {
              if (g.wish_id !== targetWishId) return g;
              const nextMsgs = g.messages.filter((m) => m.id !== mailId);
              return {
                ...g,
                messages: nextMsgs,
                unread_count: nextMsgs.filter((m) => !m.read).length,
              };
            })
            .filter((g) => g.messages.length > 0)
        );
      } else {
        setMails((prev) => prev.filter((m) => m.id !== mailId));
      }
      notifyWishmailUpdated();
    } else {
      setError('Failed to delete message.');
    }
  };

  if (error) {
    return (
      <section>
        <h1>Wishmail Dashboard</h1>
        <div className="message error">{error}</div>
        <a
          href="#home"
          className="secondary-button"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '10px 16px',
            borderRadius: '99px',
            marginTop: '16px',
            textDecoration: 'none',
            fontWeight: 600,
          }}
        >
          Return Home
        </a>
      </section>
    );
  }

  const renderMailCard = (mail: Wishmail, targetWishId: string | null) => (
    <div
      key={mail.id}
      style={{
        padding: '20px',
        borderRadius: '16px',
        border: `1px solid ${mail.read ? 'var(--wb-border-subtle, #e2e8f0)' : 'var(--wb-accent-primary, #bfdbfe)'}`,
        background: mail.read
          ? 'var(--wb-bg-surface, #f8fafc)'
          : 'var(--wb-bg-surface-elevated, #eff6ff)',
        boxShadow: mail.read ? 'none' : '0 4px 12px rgba(37, 99, 235, 0.08)',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '16px',
        }}
      >
        <span
          style={{ fontSize: '0.85rem', color: 'var(--wb-text-muted, #64748b)', fontWeight: 500 }}
        >
          {new Date(mail.created_at).toLocaleString(undefined, {
            dateStyle: 'medium',
            timeStyle: 'short',
          })}
        </span>
        <div style={{ display: 'flex', gap: '8px' }}>
          {!mail.read && (
            <button
              type="button"
              onClick={() => markRead(mail.id, targetWishId)}
              style={{
                padding: '6px 12px',
                fontSize: '0.85rem',
                minHeight: 'auto',
                borderRadius: '99px',
              }}
            >
              Mark as Read
            </button>
          )}
          <button
            type="button"
            onClick={() => deleteMail(mail.id, targetWishId)}
            className="secondary-button"
            style={{
              padding: '6px 12px',
              fontSize: '0.85rem',
              minHeight: 'auto',
              borderRadius: '99px',
              background: 'var(--wb-danger-bg, #fee2e2)',
              color: 'var(--wb-danger, #b91c1c)',
              border: '1px solid var(--wb-danger, #fecaca)',
            }}
          >
            Delete
          </button>
        </div>
      </div>
      <p
        style={{
          whiteSpace: 'pre-wrap',
          margin: '0 0 20px 0',
          fontSize: '1.05rem',
          color: 'var(--wb-text-primary, #1e293b)',
          lineHeight: 1.6,
        }}
      >
        {mail.content}
      </p>

      {mail.return_contacts && mail.return_contacts.length > 0 && (
        <div
          style={{
            background: 'var(--wb-bg-card, white)',
            padding: '16px',
            borderRadius: '12px',
            border: '1px solid var(--wb-border-subtle, #e2e8f0)',
          }}
        >
          <span
            style={{
              fontSize: '0.85rem',
              fontWeight: 600,
              color: 'var(--wb-text-muted, #64748b)',
              display: 'block',
              marginBottom: '12px',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
            }}
          >
            Return Contacts
          </span>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {mail.return_contacts.map((c) => {
              const lowerType = c.type.toLowerCase();
              const href =
                lowerType === 'email'
                  ? `mailto:${c.value}`
                  : lowerType === 'phone'
                    ? `tel:${c.value}`
                    : null;
              return (
                <span
                  key={`${c.type}-${c.value}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: 'var(--wb-bg-surface, #f8fafc)',
                    padding: '6px 12px',
                    borderRadius: '6px',
                    border: '1px solid var(--wb-border-subtle, #cbd5e1)',
                    fontSize: '0.95rem',
                    color: 'var(--wb-text-primary, #334155)',
                  }}
                >
                  <span>
                    <strong>{c.type}:</strong>{' '}
                    {href ? (
                      <a href={href} style={{ color: 'var(--wb-accent-primary, #2563eb)' }}>
                        {c.value}
                      </a>
                    ) : (
                      c.value
                    )}
                  </span>
                  <button
                    type="button"
                    className="secondary-button"
                    aria-label={`Copy ${c.type} contact`}
                    style={{ padding: '2px 8px', fontSize: '0.78rem', minHeight: 'auto' }}
                    onClick={() => void globalThis.navigator?.clipboard?.writeText(c.value)}
                  >
                    Copy
                  </button>
                </span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );

  if (isAggregate) {
    return (
      <section>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '16px',
            marginBottom: '24px',
          }}
        >
          <div>
            <h1 style={{ margin: 0 }}>Wishmail Inbox</h1>
            <p style={{ marginTop: '8px', color: 'var(--wb-text-muted, #556275)' }}>
              All messages sent to your wishes in one place.
            </p>
          </div>
          <a
            href="#account"
            className="compact-btn"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              textDecoration: 'none',
            }}
          >
            My Account
          </a>
        </div>

        {!token ? (
          <div className="note-box">
            <p style={{ marginTop: 0 }}>
              Sign in to view your Wishmail inbox across all your wishes. If you posted anonymously,
              open your wish&apos;s saved manage link to check its messages.
            </p>
            <a
              href="#account"
              className="primary-button"
              style={{ display: 'inline-block', textDecoration: 'none' }}
            >
              Log in / Register
            </a>
          </div>
        ) : loadingAggregate ? (
          <p>Loading your Wishmail...</p>
        ) : groups.length === 0 ? (
          <div className="note-box">
            No messages yet! When someone sends a wishmail from one of your wishes, it will appear
            here.
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '24px' }}>
            {groups.map((group) => (
              <div key={group.wish_id} style={{ display: 'grid', gap: '12px' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '8px',
                    paddingBottom: '6px',
                    borderBottom: '1px solid var(--wb-border-subtle, #e2e8f0)',
                  }}
                >
                  <div>
                    <strong style={{ fontSize: '1rem' }}>
                      {group.wish_content.length > 80
                        ? `${group.wish_content.slice(0, 80)}…`
                        : group.wish_content}
                    </strong>
                    {group.unread_count > 0 && (
                      <span
                        style={{
                          marginLeft: '8px',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          color: 'var(--wb-accent-primary, #2563eb)',
                        }}
                      >
                        ({group.unread_count} unread)
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <a
                      href={`#manage-wish?id=${encodeURIComponent(group.wish_id)}`}
                      className="compact-btn"
                      style={{ textDecoration: 'none' }}
                    >
                      Manage Wish
                    </a>
                  </div>
                </div>
                <div style={{ display: 'grid', gap: '12px' }}>
                  {group.messages.map((mail) => renderMailCard(mail, group.wish_id))}
                </div>
              </div>
            ))}
          </div>
        )}
        <ConfirmDialog
          isOpen={pendingDelete !== null}
          title="Delete Message"
          message="Are you sure you want to delete this message?"
          confirmLabel="Delete"
          danger={true}
          onConfirm={confirmDeleteMail}
          onCancel={() => setPendingDelete(null)}
        />
      </section>
    );
  }

  return (
    <section>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '24px',
        }}
      >
        <div>
          <h1 style={{ margin: 0 }}>Wishmail</h1>
          <p style={{ marginTop: '8px', color: 'var(--wb-text-muted, #556275)' }}>
            Messages sent to your wish by other attendees.
          </p>
        </div>
        <a
          href={
            '#manage-wish?id=' + wishId + (secret ? '&secret=' + encodeURIComponent(secret) : '')
          }
          className="compact-btn"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            background: 'var(--wb-bg-surface, #f1f5f9)',
            color: 'var(--wb-text-primary, #334155)',
            border: '1px solid var(--wb-border-subtle, #cbd5e1)',
            textDecoration: 'none',
          }}
        >
          Back to Wish
        </a>
      </div>

      <div style={{ display: 'grid', gap: '16px' }}>
        {mails.length === 0 ? (
          <div className="note-box">
            No messages yet! When someone sends a wishmail from your wish card, it will appear here.
          </div>
        ) : (
          mails.map((mail) => renderMailCard(mail, wishId))
        )}
      </div>

      <ConfirmDialog
        isOpen={pendingDelete !== null}
        title="Delete Message"
        message="Are you sure you want to delete this message?"
        confirmLabel="Delete"
        danger={true}
        onConfirm={confirmDeleteMail}
        onCancel={() => setPendingDelete(null)}
      />
    </section>
  );
}
