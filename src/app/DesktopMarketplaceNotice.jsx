import React, { useState } from 'react';
import { LogOut, Smartphone, UserRound } from 'lucide-react';
import BrandLogo from '../components/theme/BrandLogo';
import './desktopMarketplaceNotice.css';

export default function DesktopMarketplaceNotice({ onSignOut }) {
  const [error, setError] = useState('');

  async function signOut() {
    setError('');
    try {
      const result = await onSignOut();
      if (result?.error) setError('Unable to sign out right now. Please try again.');
    } catch {
      setError('Unable to sign out right now. Please try again.');
    }
  }

  return (
    <main className="desktop-marketplace-notice" id="main-content">
      <header className="desktop-marketplace-header">
        <BrandLogo />
        <span><i aria-hidden="true" />Desktop view</span>
      </header>
      <div className="desktop-marketplace-layout">
        <section className="desktop-marketplace-message" aria-labelledby="desktop-marketplace-title">
          <p className="desktop-marketplace-eyebrow"><Smartphone size={15} aria-hidden="true" /> THE BYTE SAVER MARKETPLACE</p>
          <h1 id="desktop-marketplace-title">Take the marketplace <em>with you.</em></h1>
          <p className="desktop-marketplace-copy">The marketplace is designed for mobile, where you can browse listings, buy, and sell.</p>
        </section>
        <aside className="desktop-marketplace-guide" aria-label="Mobile access">
          <div className="desktop-marketplace-apology">
            <span className="desktop-marketplace-avatar"><UserRound size={22} strokeWidth={1.8} aria-hidden="true" /></span>
            <div><strong>Sorry!</strong><span>The marketplace is mobile-only.</span></div>
          </div>
          <p>On your phone, open this website and sign in. In Chrome, choose <strong>Install app</strong>. On iPhone, tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>.</p>
          <button type="button" onClick={signOut}><LogOut size={15} aria-hidden="true" />Sign out</button>
          {error && <p className="desktop-marketplace-error" role="alert">{error}</p>}
        </aside>
      </div>
    </main>
  );
}
