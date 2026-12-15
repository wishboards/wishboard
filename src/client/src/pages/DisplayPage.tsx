import { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import WishCard from '../components/WishCard';
import useFlagWish from '../hooks/useFlagWish';
import ConfirmDialog from '../components/common/ConfirmDialog';
import SendWishmailModal from '../components/SendWishmailModal';
import { useWebSocket } from '../hooks/useWebSocket';
import { useEventProfile } from '../EventProfileContext';
import WiFiQrCode from '../components/WiFiQrCode';

interface Wish {
  id: string;
  content: string;
  creator_attributes?: Record<string, string[]>;
  image_url?: string;
  image_id?: string;
}

interface DisplayPageProps {
  onEnterKiosk?: () => void;
  isKiosk?: boolean;
  title?: string;
}

export default function DisplayPage({ onEnterKiosk, isKiosk, title }: DisplayPageProps = {}) {
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [pinnedWishes, setPinnedWishes] = useState<{ wish: Wish; pinnedAt: number }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [capacity, setCapacity] = useState<number>(12);
  const [mailWishId, setMailWishId] = useState<string | null>(null);
  const [showSidebar, setShowSidebar] = useState<boolean>(true);
  const [isNarrowScreen, setIsNarrowScreen] = useState<boolean>(() => {
    return typeof globalThis.innerWidth === 'number' ? globalThis.innerWidth < 1024 : false;
  });
  const gridRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof globalThis.setInterval> | null>(null);
  const { socket } = useWebSocket();

  useEffect(() => {
    const handleResize = () => {
      setIsNarrowScreen(typeof globalThis.innerWidth === 'number' && globalThis.innerWidth < 1024);
    };
    globalThis.addEventListener('resize', handleResize);
    return () => globalThis.removeEventListener('resize', handleResize);
  }, []);

  const loadWishes = useCallback(async () => {
    setError(null);
    try {
      const currentLimit = isKiosk ? capacity : 12;
      const response = await fetch(`/api/wishes/random?limit=${currentLimit}`);
      if (!response.ok) {
        throw new Error('Unable to load wishes.');
      }
      const data = await response.json();
      setWishes(data);
    } catch (err) {
      setError((err as Error).message);
    }
  }, [capacity, isKiosk]);

  const resetTimer = useCallback(() => {
    if (timerRef.current) globalThis.clearInterval(timerRef.current);
    timerRef.current = globalThis.setInterval(loadWishes, 12000);
  }, [loadWishes]);

  useEffect(() => {
    void loadWishes();
    resetTimer();
    return () => {
      if (timerRef.current) globalThis.clearInterval(timerRef.current);
    };
  }, [loadWishes, resetTimer]);

  const handleNewWish = useCallback(
    (newWish: Wish) => {
      setPinnedWishes((prev) => {
        const filtered = prev.filter((p) => p.wish.id !== newWish.id);
        return [{ wish: newWish, pinnedAt: Date.now() }, ...filtered];
      });
      // Give people time to read the newly arrived wish
      resetTimer();
    },
    [resetTimer]
  );

  const handleDeletedWish = useCallback((deletedWishId: string) => {
    setWishes((prev) => prev.filter((w) => w.id !== deletedWishId));
    setPinnedWishes((prev) => prev.filter((p) => p.wish.id !== deletedWishId));
  }, []);

  useEffect(() => {
    if (!socket) return;
    socket.emit('subscribe', { channel: 'wish:*' });
    socket.on('wish:created', handleNewWish);
    socket.on('wish:deleted', handleDeletedWish);
    return () => {
      socket.emit('unsubscribe', { channel: 'wish:*' });
      socket.off('wish:created', handleNewWish);
      socket.off('wish:deleted', handleDeletedWish);
    };
  }, [socket, handleNewWish, handleDeletedWish]);

  useEffect(() => {
    if (!isKiosk) return;

    const calculateCapacity = () => {
      if (!gridRef.current) return;
      const width = gridRef.current.clientWidth;
      const height = gridRef.current.clientHeight;

      // Determine card min-width and gap based on screen size (matches styles.css media queries)
      const isLargeScreen = globalThis.innerWidth >= 1600;
      const gap = isLargeScreen ? 40 : 24;
      const cardWidth = isLargeScreen ? 500 : 240;

      const cols = Math.max(1, Math.floor((width + gap) / (cardWidth + gap)));

      // Account for 1fr flex-stretching on CSS Grid: calculate actual width and height dynamically
      const actualCardWidth = (width - (cols - 1) * gap) / cols;
      const actualCardHeight = actualCardWidth * (3 / 5);

      // Subtract a little buffer from height to ensure we don't clip the bottom row
      const rows = Math.max(1, Math.floor((height + gap - 10) / (actualCardHeight + gap)));

      setCapacity(cols * rows);
    };

    const observer = new ResizeObserver(calculateCapacity);
    if (gridRef.current) observer.observe(gridRef.current);

    calculateCapacity();
    return () => observer.disconnect();
  }, [isKiosk, wishes]);

  const {
    pendingFlagId,
    flagReason,
    setFlagReason,
    requestFlag: handleFlag,
    confirmFlag,
    cancelFlag,
  } = useFlagWish(
    (id) => setWishes((prev) => prev.filter((wish) => wish.id !== id)),
    (msg) => setError(msg)
  );

  const displayWishes = useMemo(() => {
    const currentLimit = isKiosk ? capacity : 12;
    const now = Date.now();
    const PIN_DURATION = 120000; // 2 minutes
    const activePins = pinnedWishes
      .filter((p) => now - p.pinnedAt < PIN_DURATION)
      .map((p) => p.wish);

    const randomWishes = wishes.filter((w) => !activePins.some((p) => p.id === w.id));

    return [...activePins, ...randomWishes].slice(0, currentLimit);
  }, [wishes, pinnedWishes, capacity, isKiosk]);

  const profile = useEventProfile();
  const boardTitle = useMemo(() => {
    if (title) return title;
    if (profile?.title) return profile.title;
    if (profile?.profile) {
      const capitalized = profile.profile.charAt(0).toUpperCase() + profile.profile.slice(1);
      return `${capitalized} Wishboard`;
    }
    return 'Wishboard';
  }, [title, profile?.title, profile?.profile]);

  return (
    <section className={`display-section ${isKiosk ? 'kiosk-display-mode' : ''}`}>
      {isKiosk ? (
        <div className={`kiosk-split-layout ${showSidebar ? '' : 'no-sidebar'}`}>
          <div className="kiosk-main-panel">
            <header className="kiosk-header-banner">
              <div className="kiosk-title-group">
                <h1 className="kiosk-board-title">{boardTitle}</h1>
                <span className="kiosk-board-subtitle">Live Community Board</span>
              </div>
              <div className="kiosk-header-actions">
                <button
                  type="button"
                  className="kiosk-sidebar-toggle-btn"
                  onClick={() => setShowSidebar((prev) => !prev)}
                  title={showSidebar ? 'Hide Sidebar' : 'Show Sidebar'}
                  aria-label={showSidebar ? 'Hide Sidebar' : 'Show Sidebar'}
                >
                  {showSidebar ? '◧ Hide Sidebar' : '◨ Show Sidebar'}
                </button>
                <div className="kiosk-live-badge">
                  <span className="live-dot" aria-hidden="true" />
                  <span>Live • Auto-rotating</span>
                </div>
              </div>
            </header>

            {error && <div className="message error">{error}</div>}

            <div className="display-grid" ref={gridRef}>
              {displayWishes.map((wish) => (
                <WishCard
                  key={wish.id}
                  wish={wish}
                  cardClass="display-card"
                  showFlag={false}
                  onFlag={handleFlag}
                  onSendMail={setMailWishId}
                />
              ))}
            </div>
          </div>

          {showSidebar && (
            <aside className="kiosk-sidebar-container">
              <WiFiQrCode variant="sidebar" />
            </aside>
          )}
        </div>
      ) : (
        <>
          <div className="display-header-bar">
            <h1>Big Screen Display</h1>
            {onEnterKiosk && !isNarrowScreen && (
              <button type="button" className="kiosk-btn secondary-button" onClick={onEnterKiosk}>
                Enter Kiosk Mode
              </button>
            )}
          </div>
          <p>This screen refreshes automatically with rotated wishes.</p>
          {error && <div className="message error">{error}</div>}
          <div className="display-grid" ref={gridRef}>
            {displayWishes.map((wish) => (
              <WishCard
                key={wish.id}
                wish={wish}
                cardClass="display-card"
                showFlag={true}
                onFlag={handleFlag}
                onSendMail={setMailWishId}
              />
            ))}
          </div>
        </>
      )}

      {mailWishId && <SendWishmailModal wishId={mailWishId} onClose={() => setMailWishId(null)} />}

      <ConfirmDialog
        isOpen={pendingFlagId !== null}
        title="Flag Wish"
        message="Flagging hides this wish from your view and sends it to an event organiser for review."
        confirmLabel="Flag Wish"
        danger={true}
        optionalInputLabel="Reason (optional)"
        optionalInputPlaceholder="e.g. spam, harassment, off-topic"
        inputValue={flagReason}
        onInputChange={setFlagReason}
        onConfirm={confirmFlag}
        onCancel={cancelFlag}
      />
    </section>
  );
}
