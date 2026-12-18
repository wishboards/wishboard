import React, { useState, useEffect } from 'react';
import { useWebSocket } from '../../hooks/useWebSocket';
import { apiClient } from '../../api/client';
import ConfirmDialog from '../common/ConfirmDialog';

interface FlaggedWish {
  id: string;
  content: string;
  flagged: number;
  user_id: string | null;
}

interface FlaggedWishesSectionProps {
  authHeader: Record<string, string>;
  setMessage: (msg: string | null) => void;
  setError: (err: string | null) => void;
  refreshCounter: number;
}

function useFlaggedWishes(
  authHeader: Record<string, string>,
  setError: (err: string | null) => void,
  refreshCounter: number
) {
  const [flags, setFlags] = useState<Array<FlaggedWish>>([]);

  const loadFlags = React.useCallback(async () => {
    setError(null);
    const { data, response } = await apiClient.GET('/api/admin/flags', { headers: authHeader });
    if (!response.ok || !data) {
      setError('Unable to load flagged wishes.');
      return;
    }
    setFlags(data as FlaggedWish[]);
  }, [authHeader, setError]);

  useEffect(() => {
    void loadFlags();
  }, [refreshCounter, loadFlags]);

  const { socket } = useWebSocket();

  const addFlag = React.useCallback((wish: FlaggedWish) => {
    setFlags((prev) => (prev.some((w) => w.id === wish.id) ? prev : [wish, ...prev]));
  }, []);

  const removeFlag = React.useCallback((wishId: string) => {
    setFlags((prev) => prev.filter((w) => w.id !== wishId));
  }, []);

  useEffect(() => {
    if (!socket) return;

    socket.emit('subscribe', { channel: 'wish:*' });
    socket.on('wish:flagged', addFlag);
    socket.on('wish:deleted', removeFlag);

    return () => {
      socket.emit('unsubscribe', { channel: 'wish:*' });
      socket.off('wish:flagged', addFlag);
      socket.off('wish:deleted', removeFlag);
    };
  }, [socket, addFlag, removeFlag]);

  return { flags, loadFlags };
}

interface FlaggedWishCardProps {
  wish: FlaggedWish;
  clearFlag: (id: string) => void;
  removeWish: (id: string) => void;
}

function FlaggedWishCard({ wish, clearFlag, removeWish }: Readonly<FlaggedWishCardProps>) {
  return (
    <article className="wish-card" key={wish.id}>
      <p>{wish.content}</p>
      <p className="microtext">Submitted by {wish.user_id || 'anonymous'}</p>
      <div className="wish-actions">
        <button type="button" className="secondary-button" onClick={() => clearFlag(wish.id)}>
          Clear Flag
        </button>
        <button type="button" onClick={() => removeWish(wish.id)}>
          Remove
        </button>
      </div>
    </article>
  );
}

export default function FlaggedWishesSection({
  authHeader,
  setMessage,
  setError,
  refreshCounter,
}: Readonly<FlaggedWishesSectionProps>) {
  const { flags, loadFlags } = useFlaggedWishes(authHeader, setError, refreshCounter);
  const [showClearAllConfirm, setShowClearAllConfirm] = useState(false);

  const removeWish = async (id: string) => {
    setMessage(null);
    setError(null);
    const { response } = await apiClient.POST('/api/admin/wishes/{id}/remove', {
      params: { path: { id } },
      headers: authHeader,
    });
    if (!response.ok) {
      setError('Failed to remove wish.');
      return;
    }
    setMessage(`Removed wish ${id}`);
    void loadFlags();
  };

  const clearFlag = async (id: string) => {
    setMessage(null);
    setError(null);
    const { response } = await apiClient.POST('/api/admin/wishes/{id}/clear-flag', {
      params: { path: { id } },
      headers: authHeader,
    });
    if (!response.ok) {
      setError('Failed to clear flag.');
      return;
    }
    setMessage(`Cleared flag for wish ${id}`);
    void loadFlags();
  };

  const confirmClearAllFlags = async () => {
    setShowClearAllConfirm(false);
    setMessage(null);
    setError(null);
    const { response } = await apiClient.POST('/api/admin/wishes/clear-all-flags', {
      headers: authHeader,
    });
    if (!response.ok) {
      setError('Failed to clear all flags.');
      return;
    }
    setMessage('Cleared all flags successfully.');
    void loadFlags();
  };

  return (
    <section>
      <h2>Flagged Wishes</h2>
      <div className="wish-grid">
        {flags.length === 0 ? (
          <p>No flagged wishes at the moment.</p>
        ) : (
          flags.map((wish) => (
            <FlaggedWishCard
              key={wish.id}
              wish={wish}
              clearFlag={clearFlag}
              removeWish={removeWish}
            />
          ))
        )}
      </div>
      {flags.length > 0 && (
        <div className="admin-bulk-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={() => setShowClearAllConfirm(true)}
          >
            Clear All Flags
          </button>
        </div>
      )}
      <ConfirmDialog
        isOpen={showClearAllConfirm}
        title="Clear All Flags"
        message="Are you sure you want to clear flags for all remaining wishes?"
        confirmLabel="Clear All Flags"
        danger={true}
        onConfirm={confirmClearAllFlags}
        onCancel={() => setShowClearAllConfirm(false)}
      />
    </section>
  );
}
