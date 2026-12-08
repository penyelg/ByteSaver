import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, CalendarDays, Check, ChevronRight, ClipboardList, LogOut, Mail, MapPin, Pencil, Phone, UserRound, X } from 'lucide-react';
import { MobileBrand } from '../../../components/mobile/MobileNavigation';
import InstallAppButton from '../../../components/mobile/InstallAppButton';
import PushNotificationSettings from '../../../components/mobile/PushNotificationSettings';
import ThemeSwitch from '../../../components/theme/ThemeSwitch';
import { supabase } from '../../../lib/supabase';
import { saveDisplayName } from '../services/displayNameService';
import { normalizeDisplayName } from '../utils/displayName';
import '../../listings/styles/SellListingPage.css';
import '../styles/AccountPage.css';

export default function AccountPage({ session, profile, onBack, onAdmin, onProfileChange }) {
  const [error, setError] = useState('');
  const [signingOut, setSigningOut] = useState(false);
  const [failedAvatar, setFailedAvatar] = useState(null);
  const [editingName, setEditingName] = useState(false);
  const [displayName, setDisplayName] = useState(profile?.display_name || '');
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState('');
  const { avatar_url, picture } = session.user.user_metadata || {};
  const avatarUrl = avatar_url || picture;

  async function signOut() {
    setSigningOut(true);
    setError('');
    const { error } = await supabase.auth.signOut();
    if (error) {
      setError('Unable to sign out. Try again.');
      setSigningOut(false);
    }
  }

  async function saveName(event) {
    event.preventDefault();
    setNameError('');
    let normalized;
    try { normalized = normalizeDisplayName(displayName); }
    catch (failure) { setNameError(failure.message); return; }
    setSavingName(true);
    try {
      const savedName = await saveDisplayName(session.user.id, normalized);
      setDisplayName(savedName);
      onProfileChange?.({ ...profile, display_name: savedName });
      setEditingName(false);
    } catch (failure) {
      setNameError(failure.message || 'Unable to save your display name. Please try again.');
    } finally {
      setSavingName(false);
    }
  }

  return (
    <main className="sell-page member-account">
      <MobileBrand />
      <button className="back-button account-back-button" type="button" onClick={onBack}><ArrowLeft aria-hidden="true" /> Back to marketplace</button>
      <section className="sell-page-panel">
        <div className="sell-page-heading member-account-heading">
          <span className="member-account-avatar" aria-hidden="true">
            {avatarUrl && avatarUrl !== failedAvatar ? (
              <img src={avatarUrl} alt="" referrerPolicy="no-referrer" onError={() => setFailedAvatar(avatarUrl)} />
            ) : <UserRound />}
          </span>
          <div className="member-account-heading-copy">
            {editingName ? (
              <form className="account-inline-edit" onSubmit={saveName}>
                <label className="sr-only" htmlFor="account-inline-name">Public display name</label>
                <input id="account-inline-name" autoFocus autoComplete="nickname" minLength={2} maxLength={40} required value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder="Your display name" />
                <div className="account-inline-edit-actions">
                  <button type="submit" aria-label="Save display name" title="Save" disabled={savingName}><Check aria-hidden="true" /></button>
                  <button type="button" aria-label="Cancel editing display name" title="Cancel" disabled={savingName} onClick={() => { setEditingName(false); setDisplayName(profile?.display_name || ''); setNameError(''); }}><X aria-hidden="true" /></button>
                </div>
              </form>
            ) : (
              <div className="member-account-name-line">
                <p className="shop-account-name">{displayName || profile?.full_name || session.user.email || 'ByteSaver member'}</p>
                <button className="account-inline-edit-trigger" type="button" aria-label="Edit display name" title="Edit display name" onClick={() => { setDisplayName(profile?.display_name || profile?.full_name || session.user.email?.split('@')[0] || ''); setNameError(''); setEditingName(true); }}><Pencil aria-hidden="true" /></button>
              </div>
            )}
            {nameError && <p className="account-inline-error" role="alert">{nameError}</p>}
            <span className="shop-verified"><BadgeCheck aria-hidden="true" /> Verified identity</span>
          </div>
        </div>
        <details className="shop-personal-info">
          <summary><UserRound aria-hidden="true" /> Personal information <ChevronRight aria-hidden="true" /></summary>
          <dl><div><dt><Mail aria-hidden="true" /> Email</dt><dd>{session.user.email || 'Not provided'}</dd></div><div><dt><Phone aria-hidden="true" /> Phone</dt><dd>{profile?.phone || 'Not provided'}</dd></div><div><dt><MapPin aria-hidden="true" /> Address</dt><dd>{profile?.address || 'Not provided'}</dd></div></dl>
        </details>
        <div className="member-account-controls">
          <section className="member-account-group" aria-labelledby="account-marketplace-heading">
            <h2 id="account-marketplace-heading">Marketplace</h2>
            <div className="member-account-links">
              <Link to="/listings/manage"><ClipboardList aria-hidden="true" /> Manage Listings <ChevronRight aria-hidden="true" /></Link>
              <Link to="/reservations"><CalendarDays aria-hidden="true" /> My Reservations <ChevronRight aria-hidden="true" /></Link>
            </div>
          </section>
          <section className="member-account-group" aria-labelledby="account-preferences-heading">
            <h2 id="account-preferences-heading">Preferences</h2>
            <div className="member-account-links">
              <ThemeSwitch variant="setting" className="account-theme-setting" />
              <PushNotificationSettings userId={session.user.id} />
              <InstallAppButton />
            </div>
          </section>
          {onAdmin && <section className="member-account-group member-account-group--account" aria-labelledby="account-actions-heading">
            <h2 id="account-actions-heading">Account</h2>
            <div className="member-account-links">
              <button type="button" onClick={onAdmin}>Admin dashboard <ChevronRight aria-hidden="true" /></button>
            </div>
          </section>}
        </div>
        <button className="account-sign-out" type="button" disabled={signingOut} onClick={signOut}><LogOut aria-hidden="true" /> {signingOut ? 'Signing out…' : 'Sign out'}</button>
        {error && <p role="alert">{error}</p>}
      </section>
    </main>
  );
}
