import React, { useState } from 'react';
import { MobileBrand } from '../../../components/mobile/MobileNavigation';
import { supabase } from '../../../lib/supabase';
import { getProfile } from '../services/profileService';
import { saveDisplayName } from '../services/displayNameService';
import { normalizeDisplayName } from '../utils/displayName';
import '../styles/account.css';
import '../styles/ProfileSetupPage.css';

export default function DisplayNameSetupPage({ session, profile, onComplete }) {
  const [displayName, setDisplayName] = useState(profile?.display_name || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    let name;
    try { name = normalizeDisplayName(displayName); }
    catch (failure) { setError(failure.message); return; }

    setSaving(true);
    try {
      const savedName = await saveDisplayName(session.user.id, name);
      let updatedProfile = null;
      try {
        const refreshed = await getProfile(session.user.id);
        if (!refreshed.error) updatedProfile = refreshed.data;
      } catch { /* The name is saved; keep the existing approved profile if refresh is unavailable. */ }
      onComplete({ ...(updatedProfile || profile), display_name: savedName });
    } catch (failure) {
      setError(failure.message || 'Unable to save your display name. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="profile-setup-shell display-name-setup-page">
      <section className="profile-setup-panel">
        <MobileBrand />
        <h1>Choose your display name</h1>
        <p className="profile-setup-intro">This is the name other ByteSaver members will see on your listings and reservations.</p>
        {error && <div className="profile-setup-error" role="alert">{error}</div>}
        <form className="profile-setup-form" onSubmit={handleSubmit}>
          <label className="display-name-label">
            Display name
            <input
              autoComplete="nickname"
              autoFocus
              maxLength={40}
              minLength={2}
              required
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              placeholder="How should we identify you?"
            />
            <small>Choose 2 to 40 characters. You can change this later in My Account.</small>
          </label>
          <button className="profile-setup-submit" type="submit" disabled={saving}>
            {saving ? 'SAVING…' : 'CONTINUE TO BYTESAVER'} <span aria-hidden="true">→</span>
          </button>
        </form>
        <button className="profile-setup-signout" type="button" disabled={saving} onClick={() => supabase.auth.signOut()}>Sign out</button>
      </section>
    </main>
  );
}
