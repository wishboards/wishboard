import React, { useState } from 'react';
import { apiClient } from '../../api/client';

interface ProfileOverridesSectionProps {
  authHeader: Record<string, string>;
  setMessage: (msg: string | null) => void;
  setError: (err: string | null) => void;
  onSessionExpired?: () => void;
}

export default function ProfileOverridesSection({
  authHeader,
  setMessage,
  setError,
  onSessionExpired,
}: Readonly<ProfileOverridesSectionProps>) {
  const [section, setSection] = useState<'categories' | 'suggestions' | 'stickers'>('suggestions');
  const [jsonInput, setJsonInput] = useState('{}');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonInput);
    } catch {
      setError('Invalid JSON for profile override.');
      return;
    }

    setSaving(true);
    try {
      const { response, error: apiErr } = await apiClient.PUT('/api/admin/profile-overrides', {
        headers: authHeader,
        body: { [section]: parsed },
      });

      if (response.status === 401) {
        onSessionExpired?.();
        return;
      }
      if (!response.ok) {
        const errObj = apiErr as unknown as { error?: string } | undefined;
        setError(errObj?.error || 'Failed to save profile override.');
        return;
      }
      setMessage(`Saved "${section}" profile override.`);
    } finally {
      setSaving(false);
    }
  };

  const handleClearAll = async () => {
    setError(null);
    setMessage(null);
    setSaving(true);
    try {
      const { response, error: apiErr } = await apiClient.DELETE('/api/admin/profile-overrides', {
        headers: authHeader,
      });

      if (response.status === 401) {
        onSessionExpired?.();
        return;
      }
      if (!response.ok) {
        const errObj = apiErr as unknown as { error?: string } | undefined;
        setError(errObj?.error || 'Failed to clear profile overrides.');
        return;
      }
      setMessage('Cleared all DB profile overrides.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      aria-label="Profile Overrides Management"
      style={{
        marginTop: '32px',
        paddingTop: '24px',
        borderTop: '1px solid var(--wb-border-subtle, #334155)',
      }}
    >
      <h2 style={{ marginTop: 0 }}>Profile Overrides (DB-over-YAML)</h2>
      <p style={{ color: 'var(--wb-text-muted, #94a3b8)', fontSize: '0.92rem' }}>
        Apply or clear runtime overrides for categories, suggestions, or stickers without editing
        YAML files on disk.
      </p>

      <form onSubmit={handleSave} style={{ display: 'grid', gap: '12px', maxWidth: '640px' }}>
        <label>
          Override Section
          <select
            value={section}
            onChange={(e) =>
              setSection(e.target.value as 'categories' | 'suggestions' | 'stickers')
            }
          >
            <option value="suggestions">suggestions</option>
            <option value="categories">categories</option>
            <option value="stickers">stickers</option>
          </select>
        </label>

        <label>
          Override JSON
          <textarea
            rows={5}
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            style={{ fontFamily: 'monospace' }}
          />
        </label>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save Override'}
          </button>
          <button
            type="button"
            className="secondary-button"
            disabled={saving}
            onClick={handleClearAll}
          >
            Clear All Overrides
          </button>
        </div>
      </form>
    </section>
  );
}
