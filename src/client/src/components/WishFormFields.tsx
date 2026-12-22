import React from 'react';
import InfoToggle from './InfoToggle';
import ContactEditor from './ContactEditor';

interface Contact {
  type: string;
  value: string;
}

interface WishFormFieldsProps {
  content: string;
  setContent: (content: string) => void;
  contacts: Contact[];
  setContacts: (contacts: Contact[]) => void;
  wishmailEnabled: boolean;
  setWishmailEnabled: (enabled: boolean) => void;
  isOverflowing?: boolean;
}

const MAX_WISH_LENGTH = 500;
const NEAR_LIMIT_THRESHOLD = 450;

export default function WishFormFields({
  content,
  setContent,
  contacts,
  setContacts,
  wishmailEnabled,
  setWishmailEnabled,
  isOverflowing,
}: Readonly<WishFormFieldsProps>) {
  const charCount = content.length;
  const isAtLimit = charCount >= MAX_WISH_LENGTH;
  const isNearLimit = charCount >= NEAR_LIMIT_THRESHOLD;
  const counterColor = isAtLimit
    ? 'var(--wb-danger, #b91717)'
    : isNearLimit
      ? 'var(--wb-text-warning, #d97706)'
      : 'var(--wb-text-muted, #94a3b8)';

  return (
    <>
      <label>
        What is your wish?{' '}
        <textarea
          rows={6}
          maxLength={MAX_WISH_LENGTH}
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder="Type your wish here"
          className={isOverflowing ? 'overflowing-textarea' : ''}
        />
      </label>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
          marginTop: '-4px',
          marginBottom: '8px',
          fontSize: '0.85rem',
        }}
      >
        <span
          data-testid="wish-char-counter"
          aria-live={isNearLimit ? 'polite' : 'off'}
          style={{
            color: counterColor,
            fontWeight: isNearLimit ? 600 : 400,
          }}
        >
          {charCount}/{MAX_WISH_LENGTH} characters
          {isAtLimit ? ' (maximum reached)' : ''}
        </span>

        {isOverflowing && (
          <div className="label-with-info" style={{ margin: 0 }}>
            <strong style={{ color: 'var(--wb-danger, #b91717)', fontSize: '0.9rem', margin: 0 }}>
              Text Overflowing
            </strong>
            <InfoToggle>
              Your wish is getting quite long! The text won't fit beautifully on the physical
              display board at this size. Consider making it more concise.
            </InfoToggle>
          </div>
        )}
      </div>

      <fieldset
        style={{
          border: '1px solid var(--wb-border-subtle, rgba(255, 255, 255, 0.12))',
          borderRadius: '12px',
          padding: '16px',
          background: 'var(--wb-bg-surface, rgba(30, 41, 59, 0.78))',
          color: 'var(--wb-text-primary, #f8fafc)',
          marginTop: '4px',
        }}
      >
        <legend
          style={{
            fontWeight: 600,
            padding: '0 8px',
            color: 'var(--wb-text-primary, #f8fafc)',
          }}
        >
          Contacts & Wishmail
        </legend>
        <div style={{ display: 'grid', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input
              id="wishmail-enabled"
              type="checkbox"
              checked={wishmailEnabled}
              onChange={(e) => setWishmailEnabled(e.target.checked)}
            />
            <label
              htmlFor="wishmail-enabled"
              style={{
                fontWeight: 'normal',
                cursor: 'pointer',
                color: 'var(--wb-text-primary, #f8fafc)',
                margin: 0,
                display: 'inline',
              }}
            >
              Enable Wishmail (allow others to message you about this wish)
            </label>
          </div>

          <div>
            <p
              style={{
                margin: '8px 0 4px',
                fontWeight: 600,
                fontSize: '0.9rem',
                color: 'var(--wb-text-primary, #f8fafc)',
              }}
            >
              Contact Methods
            </p>
            <p
              data-testid="public-contacts-notice"
              style={{
                margin: '0 0 8px',
                fontSize: '0.84rem',
                color: 'var(--wb-text-muted, #94a3b8)',
              }}
            >
              Any contact methods you add here appear publicly on your wish card, in search, and on
              the big screen. Use Wishmail above if you prefer private messages.
            </p>
            <ContactEditor contacts={contacts} setContacts={setContacts} />
          </div>
        </div>
      </fieldset>
    </>
  );
}
