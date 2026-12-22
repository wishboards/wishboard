import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../AuthContext';
import { useEventProfile } from '../EventProfileContext';
import { QRCodeSVG } from 'qrcode.react';
import InfoToggle from '../components/InfoToggle';
import AttributeInput from '../components/AttributeInput';
import {
  parseAttributesString,
  fetchConflicts,
  getConflictWarning,
  Conflict,
} from '../utils/conflicts';
import WishPreview from '../components/WishPreview';
import {
  CardPaperColor,
  CardPinColor,
  DEFAULT_PAPER_COLOR,
  DEFAULT_PIN_COLOR,
  PAPER_COLORS,
  PIN_COLORS,
} from '../components/WishCard';
import { getStoredPreferences } from '../hooks/useTheme';
import WishFormFields from '../components/WishFormFields';
import PassphraseInput from '../components/PassphraseInput';
import BottomSheet from '../components/common/BottomSheet';
import { useIsMobile } from '../hooks/useMediaQuery';
import { useWishSuggestionsRealtime } from '../hooks/useWishSuggestionsRealtime';
import AiSuggestionBadge from '../components/AiSuggestionBadge';
import AiSuggestionModal, { type AiSuggestionWishContext } from '../components/AiSuggestionModal';
const WishScanner = React.lazy(() => import('../components/WishScanner'));
// cardProcessor pulls in the ~15.6 MB @techstark/opencv-js blob. Import it
// dynamically at the point of use (card upload / scan) so it is not fetched
// on page load — mirrors the React.lazy(WishScanner) above. See issue #140.

type TempImageElement = HTMLImageElement & { _tempUrl?: string };

function loadImage(file: File): Promise<TempImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img: TempImageElement = new Image();
    img.src = url;
    img.onload = () => {
      img._tempUrl = url;
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image file.'));
    };
  });
}

interface MobileAttributeTriggerProps {
  readonly title: string;
  readonly icon: string;
  readonly count: number;
  readonly countLabel?: string;
  readonly onClick: () => void;
  readonly style?: React.CSSProperties;
}

function MobileAttributeTrigger({
  title,
  icon,
  count,
  countLabel,
  onClick,
  style,
}: MobileAttributeTriggerProps) {
  const label = countLabel ?? `${count} selected`;
  return (
    <div className="mobile-attribute-controls mobile-only" style={style}>
      <button
        type="button"
        className="mobile-attribute-pill"
        onClick={onClick}
        aria-haspopup="dialog"
        aria-label={`${title}, ${label}`}
      >
        <div className="pill-left">
          <span className="pill-icon" aria-hidden="true">
            {icon}
          </span>
          <span className="pill-title">{title}</span>
        </div>
        <div className="pill-right">
          <span className={`pill-count-badge ${count > 0 ? 'has-active' : ''}`}>{label}</span>
          <span className="pill-chevron" aria-hidden="true">
            ›
          </span>
        </div>
      </button>
    </div>
  );
}

interface MobileAttributeSheetBodyProps {
  readonly description: string;
  readonly categories: Array<{ id: string; label: string; suggestions?: string[] }>;
  readonly prefix: string;
  readonly labelPrefix: string;
  readonly attributes: Record<string, string>;
  readonly onChange: (updater: (prev: Record<string, string>) => Record<string, string>) => void;
  readonly conflicts: Conflict[];
  readonly onDone: () => void;
}

function MobileAttributeSheetBody({
  description,
  categories,
  prefix,
  labelPrefix,
  attributes,
  onChange,
  conflicts,
  onDone,
}: MobileAttributeSheetBodyProps) {
  return (
    <div className="sheet-attribute-content">
      <p className="sheet-description">{description}</p>
      {categories.map((cat) => {
        const suggs = cat.suggestions || [];
        return (
          <div key={cat.id} className="sheet-attribute-field">
            <label htmlFor={`${prefix}-${cat.id}`}>
              {labelPrefix} {cat.label}s
            </label>
            <AttributeInput
              id={`${prefix}-${cat.id}`}
              category={cat.id}
              value={attributes[cat.id] || ''}
              onChange={(val) => onChange((prev) => ({ ...prev, [cat.id]: val }))}
              placeholder={suggs.length > 0 ? `e.g. ${suggs.slice(0, 2).join(', ')}` : ''}
              suggestions={suggs}
              warning={getConflictWarning(conflicts, cat.id)}
            />
          </div>
        );
      })}
      <button type="button" className="primary-button sheet-done-button" onClick={onDone}>
        Done
      </button>
    </div>
  );
}

function countSelectedAttributes(attrs: Record<string, string>): number {
  return Object.values(attrs).reduce(
    (acc, val) => acc + (val ? val.split(',').filter((s) => s.trim().length > 0).length : 0),
    0
  );
}

function resolvePaperColor(raw: unknown, fallback: CardPaperColor): CardPaperColor {
  return typeof raw === 'string' && (PAPER_COLORS as readonly string[]).includes(raw)
    ? (raw as CardPaperColor)
    : fallback;
}

function resolvePinColor(raw: unknown, fallback: CardPinColor): CardPinColor {
  return typeof raw === 'string' && (PIN_COLORS as readonly string[]).includes(raw)
    ? (raw as CardPinColor)
    : fallback;
}

function buildWishRequestInit({
  token,
  imageBlob,
  content,
  passphrase,
  creatorAttributes,
  desiredAttributes,
  contacts,
  wishmailEnabled,
  paperColor,
  pinColor,
}: {
  token: string | null;
  imageBlob: Blob | null;
  content: string;
  passphrase: string;
  creatorAttributes: Record<string, string>;
  desiredAttributes: Record<string, string>;
  contacts: { type: string; value: string }[];
  wishmailEnabled: boolean;
  paperColor: CardPaperColor;
  pinColor: CardPinColor;
}): { headers: Record<string, string>; body: BodyInit } {
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (imageBlob) {
    const formData = new FormData();
    formData.append('content', content);
    if (passphrase) formData.append('passphrase', passphrase);
    formData.append('creator_attributes', JSON.stringify(creatorAttributes));
    formData.append('desired_attributes', JSON.stringify(desiredAttributes));
    formData.append('contacts', JSON.stringify(contacts));
    formData.append('wishmail_enabled', wishmailEnabled ? 'true' : '');
    formData.append('card_style', JSON.stringify({ paperColor, pinColor }));
    formData.append('image', imageBlob, 'wish.jpg');
    return { headers, body: formData };
  }

  headers['Content-Type'] = 'application/json';
  return {
    headers,
    body: JSON.stringify({
      content,
      passphrase: passphrase || undefined,
      creator_attributes: creatorAttributes,
      desired_attributes: desiredAttributes,
      contacts,
      wishmail_enabled: wishmailEnabled,
      card_style: { paperColor, pinColor },
    }),
  };
}

export default function EnterWishPage() {
  const { token, user } = useAuth();
  const [content, setContent] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const { categories = [], ai } = useEventProfile();
  const [creatorAttributes, setCreatorAttributes] = useState<Record<string, string>>({});
  const [desiredAttributes, setDesiredAttributes] = useState<Record<string, string>>({});
  const isMobile = useIsMobile();
  const [activeSheet, setActiveSheet] = useState<'creator' | 'desired' | null>(null);

  const creatorCount = useMemo(
    () => countSelectedAttributes(creatorAttributes),
    [creatorAttributes]
  );

  const desiredCount = useMemo(
    () => countSelectedAttributes(desiredAttributes),
    [desiredAttributes]
  );

  const currentUserId = user?.id ?? user?.username ?? null;
  const [prevUserId, setPrevUserId] = useState(currentUserId);
  const [contacts, setContacts] = useState<{ type: string; value: string }[]>(
    () => user?.contacts || []
  );
  const [wishmailEnabled, setWishmailEnabled] = useState(() => user?.wishmail_enabled || false);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [copiedField, setCopiedField] = useState<'id' | 'secret' | 'link' | null>(null);
  const qrContainerRef = React.useRef<HTMLDivElement | null>(null);
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [showScanner, setShowScanner] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState('');

  const getPreferredColors = React.useCallback(() => {
    const prefs = user?.ui_preferences || getStoredPreferences();
    return {
      paper: resolvePaperColor(prefs?.defaultCardColor, DEFAULT_PAPER_COLOR),
      pin: resolvePinColor(prefs?.defaultPinColor, DEFAULT_PIN_COLOR),
    };
  }, [user?.ui_preferences]);

  const [paperColor, setPaperColor] = useState<CardPaperColor>(() => getPreferredColors().paper);
  const [pinColor, setPinColor] = useState<CardPinColor>(() => getPreferredColors().pin);

  if (currentUserId !== prevUserId) {
    setPrevUserId(currentUserId);
    if (user) {
      setContacts(user.contacts || []);
      setWishmailEnabled(user.wishmail_enabled || false);
      setPaperColor((prev) => resolvePaperColor(user.ui_preferences?.defaultCardColor, prev));
      setPinColor((prev) => resolvePinColor(user.ui_preferences?.defaultPinColor, prev));
    }
  }

  const [result, setResult] = useState<{
    id: string;
    secret?: string;
    wish?: AiSuggestionWishContext;
  } | null>(null);
  const [pendingSuggestionsCount, setPendingSuggestionsCount] = useState(0);
  const [checkingAiSuggestions, setCheckingAiSuggestions] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [creatorConflicts, setCreatorConflicts] = useState<
    Array<{ message: string; target_attribute: string }>
  >([]);
  const [desiredConflicts, setDesiredConflicts] = useState<
    Array<{ message: string; target_attribute: string }>
  >([]);

  const handleCheckingDone = React.useCallback(() => setCheckingAiSuggestions(false), []);

  useWishSuggestionsRealtime({
    wishId: result?.id,
    secret: result?.secret,
    token,
    aiEnabled: Boolean(ai?.enabled),
    onPendingCountChange: setPendingSuggestionsCount,
    onCheckingDone: handleCheckingDone,
  });

  // Debounced conflict checks for creator attributes
  useEffect(() => {
    if (user) return;
    const timer = globalThis.setTimeout(async () => {
      const parsed: Record<string, string[]> = {};
      categories.forEach(
        (cat) => (parsed[cat.id] = parseAttributesString(creatorAttributes[cat.id] || ''))
      );
      const conflicts = await fetchConflicts(parsed);
      setCreatorConflicts(conflicts);
    }, 300);
    return () => clearTimeout(timer);
  }, [creatorAttributes, user, categories]);

  // Debounced conflict checks for desired attributes
  useEffect(() => {
    const timer = globalThis.setTimeout(async () => {
      const parsed: Record<string, string[]> = {};
      categories.forEach(
        (cat) => (parsed[cat.id] = parseAttributesString(desiredAttributes[cat.id] || ''))
      );
      const conflicts = await fetchConflicts(parsed);
      setDesiredConflicts(conflicts);
    }, 300);
    return () => clearTimeout(timer);
  }, [desiredAttributes, categories]);

  const hasConflicts = creatorConflicts.length > 0 || desiredConflicts.length > 0;

  const submitWish = async (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setResult(null);
    setPendingSuggestionsCount(0);
    setCheckingAiSuggestions(false);
    setShowAiModal(false);

    const { headers, body } = buildWishRequestInit({
      token,
      imageBlob,
      content,
      passphrase,
      creatorAttributes,
      desiredAttributes,
      contacts,
      wishmailEnabled,
      paperColor,
      pinColor,
    });

    let response: Response;
    try {
      response = await fetch('/api/wishes', {
        method: 'POST',
        headers,
        body,
      });
    } catch {
      // Network/connection failure — the form is untouched so they can retry.
      setError('Could not reach the server. Your wish is still here — please try again.');
      return;
    }

    let data: { id?: string; secret?: string; error?: string } = {};
    try {
      data = await response.json();
    } catch {
      // Non-JSON error body (e.g. a raw 5xx); fall through to the generic
      // message below. The form is preserved, so the user can retry by hand.
    }

    if (!response.ok) {
      setError(data.error || 'Could not submit your wish. Please try again in a moment.');
      return;
    }

    const createdId = data.id ?? '';
    const savedCreatorAttrs: Record<string, string[]> = {};
    const savedDesiredAttrs: Record<string, string[]> = {};
    categories.forEach((cat) => {
      if (creatorAttributes[cat.id]) {
        savedCreatorAttrs[cat.id] = parseAttributesString(creatorAttributes[cat.id]);
      }
      if (desiredAttributes[cat.id]) {
        savedDesiredAttrs[cat.id] = parseAttributesString(desiredAttributes[cat.id]);
      }
    });

    setResult({
      id: createdId,
      secret: data.secret,
      wish: {
        id: createdId,
        content,
        creator_attributes: user?.attributes || savedCreatorAttrs,
        desired_attributes: savedDesiredAttrs,
        contacts: contacts.filter((c) => c.value.trim()),
        wishmail_enabled: wishmailEnabled,
        card_style: { paperColor, pinColor },
      },
    });
    setCheckingAiSuggestions(Boolean(ai?.enabled));
    setContent('');
    setPassphrase('');
    setCreatorAttributes({});
    setDesiredAttributes({});
    setContacts([]);
    setWishmailEnabled(false);
    setIsOverflowing(false);
    setImageBlob(null);
    const defaults = getPreferredColors();
    setPaperColor(defaults.paper);
    setPinColor(defaults.pin);
  };

  const parsedCreatorAttributes: Record<string, string[]> = {};
  categories.forEach((cat) => {
    if (creatorAttributes[cat.id]) {
      parsedCreatorAttributes[cat.id] = creatorAttributes[cat.id]
        .split(',')
        .map((s: string) => s.trim());
    }
  });

  const previewImageUrl = useMemo(() => {
    return imageBlob ? URL.createObjectURL(imageBlob) : undefined;
  }, [imageBlob]);

  useEffect(() => {
    return () => {
      if (previewImageUrl) {
        URL.revokeObjectURL(previewImageUrl);
      }
    };
  }, [previewImageUrl]);

  const handleCopy = async (text: string, field: 'id' | 'secret' | 'link') => {
    try {
      await globalThis.navigator?.clipboard?.writeText(text);
      setCopiedField(field);
      globalThis.setTimeout(() => setCopiedField((prev) => (prev === field ? null : prev)), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleDownloadQr = () => {
    const svg = qrContainerRef.current?.querySelector('svg');
    if (!svg || !result) return;
    const serialized = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `wish-${result.id}-recovery.svg`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const previewWish = {
    id: 'preview',
    content: content || 'Your wish text will appear here',
    creator_attributes: user ? user.attributes : parsedCreatorAttributes,
    contacts: contacts.filter((c) => c.value.trim()),
    wishmail_enabled: wishmailEnabled,
    image_url: previewImageUrl,
    card_style: { paperColor, pinColor },
  };

  const renderUploadSection = () => {
    if (isProcessing) {
      return (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '12px',
          }}
        >
          <div
            className="spinner"
            style={{
              borderTopColor: 'var(--wb-success, #10b981)',
              borderColor: 'var(--wb-success-bg, rgba(16, 185, 129, 0.2))',
              marginBottom: '12px',
            }}
          ></div>
          <p style={{ margin: 0, color: 'var(--wb-success, #10b981)', fontWeight: 'bold' }}>
            {processingStatus}
          </p>
        </div>
      );
    }

    if (imageBlob) {
      return (
        <div>
          <p style={{ color: 'var(--wb-success, #10b981)', fontWeight: 'bold' }}>
            ✓ Handwritten wish attached
          </p>
          <button type="button" className="secondary-button" onClick={() => setImageBlob(null)}>
            Remove Image
          </button>
        </div>
      );
    }

    return (
      <div>
        <p style={{ margin: '0 0 12px 0', color: 'var(--wb-text-primary, #f8fafc)' }}>
          Have a physical 3x5 wish card?
        </p>
        <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button type="button" onClick={() => setShowScanner(true)}>
            Capture with Camera
          </button>
          <label
            className="secondary-button"
            style={{
              cursor: 'pointer',
              display: 'inline-block',
              margin: 0,
              padding: '12px 24px',
              borderRadius: '24px',
              fontWeight: 'bold',
            }}
          >
            Upload Image{' '}
            <input
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file?.type.startsWith('image/')) return;

                setIsProcessing(true);
                setProcessingStatus('Processing card image...');
                setError(null);

                let img: TempImageElement | null = null;
                try {
                  img = await loadImage(file);
                  const { processCardImage } = await import('../cardProcessor');
                  const { blob, text } = await processCardImage(img);
                  if (text) setContent(text);
                  setImageBlob(blob);
                } catch (err: unknown) {
                  console.error(err);
                  const msg =
                    err instanceof Error ? err.message : 'Error processing uploaded image.';
                  setError(msg);
                  setImageBlob(null);
                } finally {
                  if (img?._tempUrl) {
                    URL.revokeObjectURL(img._tempUrl);
                  }
                  setIsProcessing(false);
                }
              }}
            />
          </label>
        </div>
      </div>
    );
  };

  return (
    <section>
      <h1>Enter a Wish</h1>

      <div className="wish-editor-layout">
        <form className="form-card" onSubmit={submitWish}>
          <WishFormFields
            content={content}
            setContent={setContent}
            contacts={contacts}
            setContacts={setContacts}
            wishmailEnabled={wishmailEnabled}
            setWishmailEnabled={setWishmailEnabled}
            isOverflowing={isOverflowing}
          />

          {hasConflicts && (
            <div className="message error" style={{ marginBottom: '12px' }}>
              Please resolve the attribute conflicts highlighted below before submitting.
            </div>
          )}

          <button type="submit" disabled={hasConflicts} style={{ marginBottom: '16px' }}>
            Submit Wish
          </button>

          <fieldset
            style={{
              border: '1px solid var(--wb-border-subtle, rgba(255, 255, 255, 0.12))',
              borderRadius: '12px',
              padding: '16px',
              marginBottom: '16px',
            }}
          >
            <legend style={{ fontWeight: 600, padding: '0 8px' }}>
              Optional Details (Photo, Passphrase &amp; Matching)
            </legend>

            <div
              style={{
                margin: '16px 0',
                padding: '16px',
                background: 'var(--wb-bg-surface, rgba(30, 41, 59, 0.78))',
                borderRadius: '8px',
                border: '1px solid var(--wb-border-subtle, rgba(255, 255, 255, 0.12))',
                color: 'var(--wb-text-primary, #f8fafc)',
                textAlign: 'center',
              }}
            >
              {renderUploadSection()}
            </div>

            {token ? (
              <div className="note-box">
                <div className="label-with-info">
                  <p style={{ margin: 0 }}>
                    Your account identity attributes are applied automatically to this wish.
                  </p>
                  <InfoToggle>
                    Any genders, orientations, or roles you set on your Account page are implicitly
                    used to match you with compatible fulfillers.
                  </InfoToggle>
                </div>
              </div>
            ) : (
              <>
                <div style={{ display: 'grid', gap: '8px' }}>
                  <div className="label-with-info">
                    <label htmlFor="passphrase">Optional passphrase</label>
                    <InfoToggle>
                      This allows you to edit or delete your wish later. Leave it blank and we'll
                      automatically generate a secure, memorable code phrase for you!
                    </InfoToggle>
                  </div>
                  <PassphraseInput
                    id="passphrase"
                    value={passphrase}
                    onChange={setPassphrase}
                    placeholder="Leave blank for automatic code phrase"
                  />
                </div>
                {isMobile ? (
                  <MobileAttributeTrigger
                    title="About you (optional)"
                    icon="👤"
                    count={creatorCount}
                    countLabel={
                      creatorConflicts.length > 0
                        ? `${creatorConflicts.length} conflict(s)`
                        : undefined
                    }
                    onClick={() => setActiveSheet('creator')}
                  />
                ) : (
                  <div className="desktop-attribute-controls desktop-only">
                    {categories.map((cat) => {
                      const suggs = cat.suggestions || [];
                      return (
                        <label key={cat.id}>
                          About you: {cat.label}s (optional)
                          <AttributeInput
                            category={cat.id}
                            value={creatorAttributes[cat.id] || ''}
                            onChange={(val) =>
                              setCreatorAttributes((prev) => ({ ...prev, [cat.id]: val }))
                            }
                            placeholder={
                              suggs.length > 0 ? `e.g. ${suggs.slice(0, 2).join(', ')}` : ''
                            }
                            suggestions={suggs}
                            warning={getConflictWarning(creatorConflicts, cat.id)}
                          />
                        </label>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {isMobile ? (
              <MobileAttributeTrigger
                title="Who should see this? (optional)"
                icon="🎯"
                count={desiredCount}
                countLabel={
                  desiredConflicts.length > 0
                    ? `${desiredConflicts.length} conflict(s)`
                    : desiredCount > 0
                      ? `${desiredCount} required`
                      : 'Any'
                }
                style={{ margin: '16px 0' }}
                onClick={() => setActiveSheet('desired')}
              />
            ) : (
              <>
                <div
                  className="advanced-criteria-toggle desktop-only"
                  style={{ margin: '24px 0 16px 0' }}
                >
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => setShowAdvanced(!showAdvanced)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span>{showAdvanced ? 'Hide' : 'Show'} Advanced Match Criteria</span>
                    <span>{showAdvanced ? '▲' : '▼'}</span>
                  </button>
                  {!showAdvanced && (
                    <p
                      style={{
                        fontSize: '0.85rem',
                        color: 'var(--wb-text-muted, #64748b)',
                        marginTop: '8px',
                        textAlign: 'center',
                      }}
                    >
                      By default, we smartly guess who you want to match with based on your own
                      identity. Open this to set strict requirements for who can view this wish.
                    </p>
                  )}
                </div>

                {showAdvanced && (
                  <fieldset
                    className="desktop-only"
                    style={{
                      border: '1px solid var(--wb-border-subtle, rgba(255, 255, 255, 0.12))',
                      borderRadius: '12px',
                      padding: '16px',
                      background: 'var(--wb-bg-surface, rgba(30, 41, 59, 0.78))',
                      color: 'var(--wb-text-primary, #f8fafc)',
                      marginBottom: '16px',
                    }}
                  >
                    <legend
                      style={{
                        fontWeight: 600,
                        padding: '0 8px',
                        color: 'var(--wb-text-primary, #f8fafc)',
                      }}
                    >
                      Who should see this? (Advanced Match Criteria)
                    </legend>
                    <div style={{ display: 'grid', gap: '12px' }}>
                      {categories.map((cat, idx) => {
                        const suggs = cat.suggestions || [];
                        return (
                          <div
                            key={cat.id}
                            style={{
                              display: 'grid',
                              gap: '8px',
                              marginTop: idx > 0 ? '12px' : '0',
                            }}
                          >
                            <div className="label-with-info">
                              <label htmlFor={`desired-${cat.id}`}>Only show to {cat.label}s</label>
                              <InfoToggle>
                                Only users with these {cat.label}s will be able to see this wish.
                              </InfoToggle>
                            </div>
                            <AttributeInput
                              id={`desired-${cat.id}`}
                              category={cat.id}
                              value={desiredAttributes[cat.id] || ''}
                              onChange={(val) =>
                                setDesiredAttributes((prev) => ({ ...prev, [cat.id]: val }))
                              }
                              placeholder={
                                suggs.length > 0 ? `e.g. ${suggs.slice(0, 2).join(', ')}` : ''
                              }
                              suggestions={suggs}
                              warning={getConflictWarning(desiredConflicts, cat.id)}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </fieldset>
                )}
              </>
            )}
          </fieldset>
        </form>

        <WishPreview
          wish={previewWish}
          onOverflowChange={setIsOverflowing}
          onPaperColorChange={setPaperColor}
          onPinColorChange={setPinColor}
        />
      </div>

      {result && (
        <div className="message success" style={{ textAlign: 'center', marginTop: '24px' }}>
          <p>
            <strong>Wish saved! ID: {result.id}</strong>
          </p>
          {pendingSuggestionsCount > 0 && (
            <div style={{ margin: '12px 0' }}>
              <AiSuggestionBadge
                count={pendingSuggestionsCount}
                onClick={() => setShowAiModal(true)}
              />
            </div>
          )}
          {checkingAiSuggestions && pendingSuggestionsCount === 0 && (
            <p style={{ fontSize: '0.88em', margin: '8px 0' }}>
              ✨ Checking for AI tag &amp; card suggestions...
            </p>
          )}
          {result.secret && (
            <>
              <div
                role="alert"
                data-testid="anonymous-lose-it-warning"
                style={{
                  margin: '12px auto',
                  padding: '12px 16px',
                  maxWidth: '520px',
                  borderRadius: '8px',
                  border: '1px solid var(--wb-accent-primary, #f59e0b)',
                  background: 'var(--wb-accent-subtle, rgba(245, 158, 11, 0.14))',
                  textAlign: 'left',
                  fontSize: '0.92rem',
                }}
              >
                <strong>Save your Wish ID and passphrase now.</strong> There is no email or password
                reset — if you lose them, you cannot edit or delete this wish.
              </div>
              <p>
                Your passphrase is: <strong>{result.secret}</strong>
              </p>
              <div
                style={{
                  display: 'flex',
                  gap: '8px',
                  justifyContent: 'center',
                  flexWrap: 'wrap',
                  margin: '12px 0',
                }}
              >
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => handleCopy(result.id, 'id')}
                >
                  {copiedField === 'id' ? 'Copied ID!' : 'Copy ID'}
                </button>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => handleCopy(result.secret!, 'secret')}
                >
                  {copiedField === 'secret' ? 'Copied Passphrase!' : 'Copy Passphrase'}
                </button>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() =>
                    handleCopy(
                      `${globalThis.location.origin}${globalThis.location.pathname}#manage-wish?id=${result.id}&secret=${encodeURIComponent(result.secret!)}`,
                      'link'
                    )
                  }
                >
                  {copiedField === 'link' ? 'Copied Link!' : 'Copy Manage Link'}
                </button>
                <button type="button" className="secondary-button" onClick={handleDownloadQr}>
                  Save QR Card
                </button>
              </div>
              <div ref={qrContainerRef} style={{ margin: '16px 0' }}>
                <QRCodeSVG
                  value={`${globalThis.location.origin}${globalThis.location.pathname}#manage-wish?id=${result.id}&secret=${encodeURIComponent(result.secret)}`}
                  size={150}
                  bgColor="#ffffff"
                  fgColor="#0f172a"
                />
              </div>
              <p>
                <a
                  href={`#manage-wish?id=${result.id}&secret=${encodeURIComponent(result.secret)}`}
                >
                  Click here or bookmark this link to manage your wish later
                </a>
              </p>
              <p style={{ fontSize: '0.9em', color: 'var(--wb-text-secondary, #475569)' }}>
                Or scan the QR code with your phone to save it!
              </p>
            </>
          )}
        </div>
      )}
      {showAiModal && result && (
        <AiSuggestionModal
          wishId={result.id}
          wish={result.wish}
          secret={result.secret}
          token={token}
          onClose={() => setShowAiModal(false)}
          onApplied={() => setPendingSuggestionsCount(0)}
        />
      )}
      {error && <div className="message error">{error}</div>}

      {showScanner && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            background: 'rgba(0,0,0,0.9)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <React.Suspense fallback={<div style={{ color: 'white' }}>Loading scanner...</div>}>
            <WishScanner
              attributes={previewWish.creator_attributes}
              onCapture={(ocrContent, blob) => {
                if (ocrContent) setContent(ocrContent);
                setImageBlob(blob);
                setShowScanner(false);
              }}
              onCancel={() => setShowScanner(false)}
            />
          </React.Suspense>
        </div>
      )}

      <BottomSheet
        isOpen={activeSheet === 'creator'}
        onClose={() => setActiveSheet(null)}
        title={`Creator Attributes (${creatorCount})`}
      >
        <MobileAttributeSheetBody
          description="Select your identity attributes. These are used to match you with compatible fulfillers."
          categories={categories}
          prefix="mobile-creator"
          labelPrefix="Creator"
          attributes={creatorAttributes}
          onChange={setCreatorAttributes}
          conflicts={creatorConflicts}
          onDone={() => setActiveSheet(null)}
        />
      </BottomSheet>

      <BottomSheet
        isOpen={activeSheet === 'desired'}
        onClose={() => setActiveSheet(null)}
        title={`Desired Attributes (${desiredCount})`}
      >
        <MobileAttributeSheetBody
          description="Strict requirements for who can view this wish."
          categories={categories}
          prefix="mobile-desired"
          labelPrefix="Strictly required"
          attributes={desiredAttributes}
          onChange={setDesiredAttributes}
          conflicts={desiredConflicts}
          onDone={() => setActiveSheet(null)}
        />
      </BottomSheet>
    </section>
  );
}
