import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../AuthContext';
import WishCard from '../components/WishCard';
import useFlagWish from '../hooks/useFlagWish';
import InfoToggle from '../components/InfoToggle';
import AttributeInput from '../components/AttributeInput';
import SendWishmailModal from '../components/SendWishmailModal';
import { useEventProfile } from '../EventProfileContext';
import { useWebSocket } from '../hooks/useWebSocket';
import { useExcludedWishes } from '../hooks/useExcludedWishes';
import BottomSheet from '../components/common/BottomSheet';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { useIsMobile } from '../hooks/useMediaQuery';

interface Wish {
  id: string;
  content: string;
  creator_attributes?: Record<string, string[]>;
  image_url?: string;
  image_id?: string;
}

interface UserProfile {
  attributes?: Record<string, string[]>;
  identity_attributes?: Record<string, string[]>;
  [key: string]: unknown;
}

interface SearchParamInput {
  query: string;
  user: UserProfile | null;
  useProfileAttributes: boolean;
  manualAttributes: Record<string, string>;
  excludedIds: string[];
  semantic?: boolean;
}

function applyCompatibilityParams(
  params: URLSearchParams,
  user: UserProfile | null,
  useProfileAttributes: boolean,
  manualAttributes: Record<string, string>
) {
  if (user) {
    if (!useProfileAttributes) {
      params.set('ignore_attributes', '1');
    }
    return;
  }

  const manualValues = Object.fromEntries(
    Object.entries(manualAttributes).filter(([_, val]) => val.trim().length > 0)
  );

  if (Object.keys(manualValues).length > 0) {
    params.set('attributes', JSON.stringify(manualValues));
  } else {
    params.set('ignore_attributes', '1');
  }
}

function buildSearchParams({
  query,
  user,
  useProfileAttributes,
  manualAttributes,
  excludedIds,
  semantic = false,
}: Readonly<SearchParamInput>): URLSearchParams {
  const params = new URLSearchParams();
  const qTrim = query.trim();
  if (qTrim) {
    params.set('q', qTrim);
    if (semantic) {
      params.set('mode', 'semantic');
    }
  }

  applyCompatibilityParams(params, user, useProfileAttributes, manualAttributes);

  if (!user && excludedIds.length > 0) {
    params.set('exclude', excludedIds.join(','));
  }

  return params;
}

export default function SearchPage() {
  const { user, token } = useAuth();
  const { excludedIds, excludeWish, unexcludeWish } = useExcludedWishes();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Wish[]>([]);
  const [justExcludedId, setJustExcludedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const currentUserId = user?.id ?? user?.username ?? null;
  const [prevUserId, setPrevUserId] = useState(currentUserId);
  const [useProfileAttributes, setUseProfileAttributes] = useState<boolean>(Boolean(user));
  const [manualAttributes, setManualAttributes] = useState<Record<string, string>>({});
  const isMobile = useIsMobile();
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
  const [useSemanticSearch, setUseSemanticSearch] = useState(false);
  const [semanticFallbackActive, setSemanticFallbackActive] = useState(false);

  const filterCount = React.useMemo(() => {
    return Object.values(manualAttributes).reduce(
      (acc, val) => acc + (val ? val.split(',').filter((s) => s.trim().length > 0).length : 0),
      0
    );
  }, [manualAttributes]);

  if (currentUserId !== prevUserId) {
    setPrevUserId(currentUserId);
    setUseProfileAttributes(Boolean(user));
  }
  const { categories, ai } = useEventProfile();
  const aiEnabled = Boolean(ai?.enabled);
  const [mailWishId, setMailWishId] = useState<string | null>(null);
  const [lastSearchParams, setLastSearchParams] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [totalCount, setTotalCount] = useState<number | null>(null);
  const [isBrowseAll, setIsBrowseAll] = useState(false);
  const [pendingAdminDeleteId, setPendingAdminDeleteId] = useState<string | null>(null);
  const { socket } = useWebSocket();

  const prependIfNotPresent = useCallback((newWish: Wish) => {
    setResults((prev) => (prev.some((w) => w.id === newWish.id) ? prev : [newWish, ...prev]));
  }, []);

  const handleNewWish = useCallback(
    async (newWish: Wish) => {
      if (lastSearchParams === null) return;
      try {
        const response = await fetch(`/api/wishes?${lastSearchParams}`);
        if (!response.ok) return;
        const data = await response.json();
        if (data.some((w: Wish) => w.id === newWish.id)) {
          prependIfNotPresent(newWish);
        }
      } catch (err) {
        console.debug('WebSocket wish:created check failed:', err);
      }
    },
    [lastSearchParams, prependIfNotPresent]
  );

  const handleDeletedWish = useCallback((deletedWishId: string) => {
    setResults((prev) => prev.filter((w) => w.id !== deletedWishId));
  }, []);

  useEffect(() => {
    if (!socket) return;
    socket.emit('subscribe', { channel: 'wish:*' });
    socket.on('wish:created', handleNewWish);
    socket.on('wish:reactivated', handleNewWish);
    socket.on('wish:deleted', handleDeletedWish);
    return () => {
      socket.emit('unsubscribe', { channel: 'wish:*' });
      socket.off('wish:created', handleNewWish);
      socket.off('wish:reactivated', handleNewWish);
      socket.off('wish:deleted', handleDeletedWish);
    };
  }, [socket, handleNewWish, handleDeletedWish]);

  const executeSearch = async (
    nextQuery = query,
    nextManualAttributes = manualAttributes,
    offset = 0
  ) => {
    const isLoadMore = offset > 0;
    if (isLoadMore) {
      setLoadingMore(true);
    } else {
      setLoading(true);
      setError(null);
      setSemanticFallbackActive(false);
    }

    try {
      const requestSemantic = aiEnabled && useSemanticSearch;
      const params = buildSearchParams({
        query: nextQuery,
        user,
        useProfileAttributes,
        manualAttributes: nextManualAttributes,
        excludedIds,
        semantic: requestSemantic,
      });
      if (offset > 0) {
        params.set('offset', String(offset));
      }

      const paramsStr = params.toString();
      if (!isLoadMore) {
        setLastSearchParams(paramsStr);
      }

      const response = await fetch(`/api/wishes?${paramsStr}`);
      const data = await response.json();
      if (!response.ok) {
        setError('Unable to perform search.');
        return;
      }

      const rawTotal = response.headers?.get?.('X-Total-Count');
      const parsedTotal = rawTotal !== null && rawTotal !== undefined ? Number(rawTotal) : null;
      const rawHasMore = response.headers?.get?.('X-Has-More');
      const nextHasMore =
        rawHasMore === 'true' || (rawHasMore == null && Array.isArray(data) && data.length >= 50);

      if (
        !isLoadMore &&
        aiEnabled &&
        !requestSemantic &&
        nextQuery.trim().length > 0 &&
        Array.isArray(data) &&
        data.length === 0
      ) {
        const semanticParams = buildSearchParams({
          query: nextQuery,
          user,
          useProfileAttributes,
          manualAttributes: nextManualAttributes,
          excludedIds,
          semantic: true,
        });
        const semanticParamsStr = semanticParams.toString();
        try {
          const semanticResponse = await fetch(`/api/wishes?${semanticParamsStr}`);
          if (semanticResponse.ok) {
            const semanticData = await semanticResponse.json();
            if (Array.isArray(semanticData) && semanticData.length > 0) {
              setLastSearchParams(semanticParamsStr);
              setSemanticFallbackActive(true);
              setResults(semanticData);
              setTotalCount(semanticData.length);
              setHasMore(false);
              setHasSearched(true);
              setIsBrowseAll(false);
              return;
            }
          }
        } catch {
          // Keep empty standard results if semantic follow-up fails
        }
      }

      const rows: Wish[] = Array.isArray(data) ? data : [];
      if (isLoadMore) {
        setResults((prev) => {
          const seen = new Set(prev.map((w) => w.id));
          return [...prev, ...rows.filter((w) => !seen.has(w.id))];
        });
      } else {
        setResults(rows);
      }
      setTotalCount(Number.isFinite(parsedTotal) ? parsedTotal : null);
      setHasMore(nextHasMore);
      setHasSearched(true);
      const hasManualFilters = Object.values(nextManualAttributes).some((v) => v.trim().length > 0);
      setIsBrowseAll(nextQuery.trim().length === 0 && !hasManualFilters);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const search = async (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    await executeSearch();
  };

  const handleBrowseAll = async () => {
    setQuery('');
    setManualAttributes({});
    await executeSearch('', {});
  };

  const handleClearFilters = async () => {
    setQuery('');
    setManualAttributes({});
    await executeSearch('', {});
  };

  const {
    pendingFlagId,
    flagReason,
    setFlagReason,
    flagNotice,
    clearFlagNotice,
    requestFlag: handleFlag,
    confirmFlag,
    cancelFlag,
  } = useFlagWish(
    (id) => setResults((prev) => prev.filter((wish) => wish.id !== id)),
    (msg) => setError(msg)
  );

  const handleAdminDelete = useCallback(
    (id: string) => {
      if (!token) return;
      setPendingAdminDeleteId(id);
    },
    [token]
  );

  const confirmAdminDelete = async () => {
    const id = pendingAdminDeleteId;
    setPendingAdminDeleteId(null);
    if (!id || !token) return;
    try {
      const response = await fetch(`/api/admin/wishes/${id}/remove`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        setResults((prev) => prev.filter((w) => w.id !== id));
      } else {
        setError('Failed to delete wish.');
      }
    } catch (err) {
      console.error(err);
      setError('Error deleting wish.');
    }
  };

  const handleExclude = useCallback(
    (id: string) => {
      void excludeWish(id);
      setResults((prev) => prev.filter((w) => w.id !== id));
      setJustExcludedId(id);
      setTimeout(() => {
        setJustExcludedId((current) => (current === id ? null : current));
      }, 5000);
    },
    [excludeWish]
  );

  const handleUndoExclude = useCallback(() => {
    if (justExcludedId) {
      void unexcludeWish(justExcludedId);
      if (lastSearchParams !== null) {
        fetch(`/api/wishes?${lastSearchParams}`)
          .then((res) => (res.ok ? res.json() : []))
          .then((data) => setResults(data))
          .catch((err) => console.error('Failed to restore search results after undo:', err));
      }
      setJustExcludedId(null);
    }
  }, [justExcludedId, unexcludeWish, lastSearchParams]);

  return (
    <section>
      <h1 style={{ maxWidth: '800px', margin: '0 auto' }}>Search Wishes</h1>

      <form
        onSubmit={search}
        className="form-card"
        style={{ maxWidth: '800px', margin: '18px auto 24px' }}
      >
        <label>
          Search phrase{' '}
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search existing wishes"
          />
        </label>

        {aiEnabled && (
          <div className="label-with-info" style={{ marginTop: '8px' }}>
            <label
              className="checkbox-label"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                cursor: 'pointer',
                margin: 0,
              }}
            >
              <input
                type="checkbox"
                checked={useSemanticSearch}
                onChange={(e) => setUseSemanticSearch(e.target.checked)}
              />{' '}
              ✨ Semantic Search (AI)
            </label>
            <InfoToggle>
              <p
                style={{
                  margin: 0,
                  fontSize: '0.9rem',
                  color: 'var(--wb-text-secondary, #556275)',
                }}
              >
                Matches wishes by meaning rather than exact keywords using AI embeddings. Even when
                unchecked, empty keyword searches will automatically check for AI semantic matches.
              </p>
            </InfoToggle>
          </div>
        )}

        {user ? (
          <div className="label-with-info" style={{ marginTop: '8px' }}>
            <label
              className="checkbox-label"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                cursor: 'pointer',
                margin: 0,
              }}
            >
              <input
                type="checkbox"
                checked={useProfileAttributes}
                onChange={(e) => setUseProfileAttributes(e.target.checked)}
              />{' '}
              Filter results by my profile attributes
            </label>
            <InfoToggle>
              <p
                style={{
                  margin: 0,
                  fontSize: '0.9rem',
                  color: 'var(--wb-text-secondary, #556275)',
                }}
              >
                When checked, only wishes compatible with your saved gender, orientations, and roles
                will be displayed.
              </p>
            </InfoToggle>
          </div>
        ) : (
          <>
            {isMobile ? (
              <div className="mobile-attribute-controls mobile-only" style={{ marginTop: '16px' }}>
                <button
                  type="button"
                  className="mobile-attribute-pill"
                  onClick={() => setIsFilterSheetOpen(true)}
                  aria-haspopup="dialog"
                  aria-label={`Filter Attributes, ${filterCount} selected`}
                >
                  <div className="pill-left">
                    <span className="pill-icon" aria-hidden="true">
                      🔍
                    </span>
                    <span className="pill-title">Filter by Attributes</span>
                  </div>
                  <div className="pill-right">
                    <span className={`pill-count-badge ${filterCount > 0 ? 'has-active' : ''}`}>
                      {filterCount > 0 ? `${filterCount} selected` : 'All'}
                    </span>
                    <span className="pill-chevron" aria-hidden="true">
                      ›
                    </span>
                  </div>
                </button>
              </div>
            ) : (
              <div
                className="desktop-attribute-controls desktop-only"
                style={{ marginTop: '16px' }}
              >
                <div className="label-with-info" style={{ marginBottom: '8px' }}>
                  <span style={{ fontWeight: 'bold' }}>Your Attributes</span>
                  <InfoToggle>
                    <p
                      style={{
                        margin: 0,
                        fontSize: '0.9rem',
                        color: 'var(--wb-text-secondary, #556275)',
                      }}
                    >
                      Select or type attributes to filter compatible wishes. Commas separate
                      multiple options.
                    </p>
                  </InfoToggle>
                </div>
                {categories.map((cat) => {
                  const suggs = cat.suggestions || [];
                  return (
                    <div key={cat.id} style={{ marginTop: '16px' }}>
                      <label
                        htmlFor={`search-${cat.id}`}
                        style={{ fontWeight: 'bold', display: 'block' }}
                      >
                        Your {cat.label}(s)
                      </label>
                      <AttributeInput
                        id={`search-${cat.id}`}
                        category={cat.id}
                        value={manualAttributes[cat.id] || ''}
                        onChange={(val) =>
                          setManualAttributes((prev) => ({ ...prev, [cat.id]: val }))
                        }
                        placeholder={suggs.length > 0 ? `e.g. ${suggs.slice(0, 2).join(', ')}` : ''}
                        suggestions={suggs}
                      />
                    </div>
                  );
                })}
              </div>
            )}

            <BottomSheet
              isOpen={isFilterSheetOpen}
              onClose={() => setIsFilterSheetOpen(false)}
              title={`Filter Attributes (${filterCount})`}
            >
              <div className="sheet-attribute-content">
                <p className="sheet-description">
                  Select or type attributes to filter compatible wishes.
                </p>
                {categories.map((cat) => {
                  const suggs = cat.suggestions || [];
                  return (
                    <div key={cat.id} className="sheet-attribute-field">
                      <label htmlFor={`mobile-search-${cat.id}`} style={{ fontWeight: 'bold' }}>
                        Your {cat.label}(s)
                      </label>
                      <AttributeInput
                        id={`mobile-search-${cat.id}`}
                        category={cat.id}
                        value={manualAttributes[cat.id] || ''}
                        onChange={(val) =>
                          setManualAttributes((prev) => ({ ...prev, [cat.id]: val }))
                        }
                        placeholder={suggs.length > 0 ? `e.g. ${suggs.slice(0, 2).join(', ')}` : ''}
                        suggestions={suggs}
                      />
                    </div>
                  );
                })}
                <button
                  type="button"
                  className="primary-button sheet-done-button"
                  onClick={() => setIsFilterSheetOpen(false)}
                >
                  Apply Filters
                </button>
              </div>
            </BottomSheet>
          </>
        )}

        {error && <div className="error-message">{error}</div>}

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button type="submit" disabled={loading}>
            {loading ? 'Searching...' : 'Search'}
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={handleBrowseAll}
            disabled={loading}
          >
            Browse all wishes
          </button>
        </div>
      </form>

      {!hasSearched && !loading && (
        <div
          className="note-box"
          data-testid="search-initial-hint"
          style={{ maxWidth: '800px', margin: '0 auto 20px', textAlign: 'center' }}
        >
          Search by keyword or filter, or select <strong>Browse all wishes</strong> to see
          everything on the board.
        </div>
      )}

      {semanticFallbackActive && (
        <output
          className="ai-semantic-fallback-banner"
          style={{
            display: 'block',
            maxWidth: '800px',
            margin: '0 auto 16px',
            padding: '10px 14px',
            borderRadius: '10px',
            border: '1px solid rgba(139, 92, 246, 0.4)',
            backgroundColor: 'rgba(139, 92, 246, 0.12)',
            fontSize: '0.92rem',
          }}
        >
          ✨ No exact keyword matches — showing AI semantic matches for &ldquo;{query.trim()}&rdquo;
        </output>
      )}

      {(() => {
        const visibleResults = results.filter((wish) => !excludedIds.includes(wish.id));
        const countLabel =
          totalCount !== null && totalCount > visibleResults.length
            ? `Showing ${visibleResults.length} of ${totalCount} wishes`
            : `${visibleResults.length} ${visibleResults.length === 1 ? 'wish' : 'wishes'}`;

        return (
          <>
            {hasSearched && !loading && visibleResults.length > 0 && (
              <div
                data-testid="search-result-count"
                style={{
                  maxWidth: '800px',
                  margin: '0 auto 12px',
                  fontSize: '0.92rem',
                  color: 'var(--wb-text-muted, #64748b)',
                  fontWeight: 600,
                }}
              >
                {isBrowseAll ? `Browsing all wishes — ${countLabel}` : countLabel}
              </div>
            )}

            {hasSearched && !loading && visibleResults.length === 0 && (
              <div
                className="note-box"
                data-testid="search-empty-state"
                style={{ maxWidth: '800px', margin: '0 auto 20px', textAlign: 'center' }}
              >
                <p style={{ marginTop: 0 }}>No matching wishes found.</p>
                <div
                  style={{
                    display: 'flex',
                    gap: '10px',
                    justifyContent: 'center',
                    flexWrap: 'wrap',
                  }}
                >
                  <button type="button" className="secondary-button" onClick={handleClearFilters}>
                    Clear search &amp; filters
                  </button>
                  <a href="#enter" className="primary-button" style={{ textDecoration: 'none' }}>
                    Post a wish instead
                  </a>
                </div>
              </div>
            )}

            <div className="wish-grid">
              {visibleResults.map((wish) => (
                <WishCard
                  key={wish.id}
                  wish={wish}
                  onFlag={handleFlag}
                  onSendMail={setMailWishId}
                  onAdminDelete={user?.role === 'admin' ? handleAdminDelete : undefined}
                  onExclude={handleExclude}
                />
              ))}
            </div>

            {hasMore && !loading && (
              <div style={{ display: 'flex', justifyContent: 'center', marginTop: '20px' }}>
                <button
                  type="button"
                  className="secondary-button"
                  disabled={loadingMore}
                  onClick={() => executeSearch(query, manualAttributes, results.length)}
                >
                  {loadingMore ? 'Loading more...' : 'Load more wishes'}
                </button>
              </div>
            )}
          </>
        );
      })()}

      {mailWishId && <SendWishmailModal wishId={mailWishId} onClose={() => setMailWishId(null)} />}

      {justExcludedId && (
        <output className="toast-notification">
          Wish hidden.{' '}
          <button type="button" className="toast-undo-btn" onClick={handleUndoExclude}>
            Undo
          </button>
        </output>
      )}

      {flagNotice && (
        <output className="toast-notification">
          {flagNotice}{' '}
          <button type="button" className="toast-undo-btn" onClick={clearFlagNotice}>
            Dismiss
          </button>
        </output>
      )}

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

      <ConfirmDialog
        isOpen={pendingAdminDeleteId !== null}
        title="Delete Wish (Admin)"
        message="Are you sure you want to delete this wish as an admin?"
        confirmLabel="Delete"
        danger={true}
        onConfirm={confirmAdminDelete}
        onCancel={() => setPendingAdminDeleteId(null)}
      />
    </section>
  );
}
