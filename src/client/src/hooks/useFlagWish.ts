import { useCallback, useState } from 'react';

export default function useFlagWish(
  onSuccess: (id: string) => void,
  onError?: (msg: string) => void
) {
  const [pendingFlagId, setPendingFlagId] = useState<string | null>(null);
  const [flagReason, setFlagReason] = useState('');
  const [flagNotice, setFlagNotice] = useState<string | null>(null);

  const requestFlag = useCallback((id: string) => {
    setFlagReason('');
    setPendingFlagId(id);
  }, []);

  const cancelFlag = useCallback(() => {
    setPendingFlagId(null);
    setFlagReason('');
  }, []);

  const confirmFlag = useCallback(async () => {
    const id = pendingFlagId;
    if (!id) return;
    const reason = flagReason.trim();
    setPendingFlagId(null);
    setFlagReason('');

    try {
      const response = await fetch(`/api/wishes/${encodeURIComponent(id)}/flag`, {
        method: 'POST',
        ...(reason
          ? {
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ reason }),
            }
          : {}),
      });
      if (!response.ok) {
        throw new Error('Failed to flag the wish.');
      }
      onSuccess(id);
      setFlagNotice('Wish flagged for organiser review and hidden from your view.');
    } catch (err) {
      onError?.((err as Error).message);
    }
  }, [pendingFlagId, flagReason, onSuccess, onError]);

  return {
    pendingFlagId,
    flagReason,
    setFlagReason,
    flagNotice,
    clearFlagNotice: useCallback(() => setFlagNotice(null), []),
    requestFlag,
    confirmFlag,
    cancelFlag,
  };
}
