import React, { useEffect, useState } from 'react';
import InfoToggle from '../components/InfoToggle';
import WishCard from '../components/WishCard';
import { useEventProfile } from '../EventProfileContext';
import { WISHBOARD_COPY } from '../constants';

interface HomePageProps {
  onNavigate: (page: 'enter' | 'search' | 'display' | 'account' | 'about' | 'admin') => void;
}

type HomeWish = React.ComponentProps<typeof WishCard>['wish'];

export default function HomePage({ onNavigate }: Readonly<HomePageProps>) {
  const { name, tagline } = useEventProfile() as { name?: string; tagline?: string };
  const [recentWishes, setRecentWishes] = useState<HomeWish[]>([]);
  const [totalCount, setTotalCount] = useState<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/wishes?limit=3&ignore_attributes=1', { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) return;
        const headerTotal = res.headers?.get?.('X-Total-Count');
        const data = (await res.json()) as HomeWish[];
        if (Array.isArray(data)) {
          setRecentWishes(data.slice(0, 3));
          const parsed = headerTotal != null ? Number(headerTotal) : data.length;
          setTotalCount(Number.isFinite(parsed) ? parsed : data.length);
        }
      })
      .catch(() => {
        // Ignore network errors on optional home preview
      });
    return () => controller.abort();
  }, []);

  return (
    <section>
      <div className="label-with-info" style={{ marginBottom: '12px' }}>
        <h1 style={{ margin: 0 }}>{name ? `Welcome to ${name}` : 'Welcome to Wishboard'}</h1>
        <InfoToggle>
          <strong>Wishboard</strong> is a disconnected, private bulletin board for conventions. You
          can securely post wishes, search for compatible attendees, or put the device in{' '}
          <strong>Big Screen Display</strong> mode to cycle through wishes like a physical
          corkboard!
        </InfoToggle>
      </div>
      <p style={{ marginTop: 0, color: 'var(--wb-text-muted, #64748b)' }}>
        {tagline || WISHBOARD_COPY.tagline}
      </p>

      {totalCount !== null && (
        <p data-testid="home-wish-count" style={{ fontWeight: 600, marginBottom: '16px' }}>
          {totalCount} active {totalCount === 1 ? 'wish' : 'wishes'} on the board
        </p>
      )}

      <div className="home-actions">
        <button type="button" onClick={() => onNavigate('enter')}>
          Enter a Wish
        </button>
        <button type="button" onClick={() => onNavigate('search')}>
          Search Wishes
        </button>
        <button type="button" onClick={() => onNavigate('display')}>
          Big Screen Display
        </button>

        <button type="button" onClick={() => onNavigate('account')}>
          My Account
        </button>
        <button type="button" onClick={() => onNavigate('about')}>
          About Wishboard
        </button>
      </div>

      {recentWishes.length > 0 && (
        <div style={{ marginTop: '32px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '12px',
            }}
          >
            <h2 style={{ margin: 0, fontSize: '1.2rem' }}>Recent Wishes</h2>
            <button type="button" className="secondary-button" onClick={() => onNavigate('search')}>
              Browse all
            </button>
          </div>
          <div className="wish-grid">
            {recentWishes.map((wish) => (
              <WishCard key={wish.id} wish={wish} showFlag={false} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
