import React, { useLayoutEffect } from 'react';
import { CalendarDays, Search, Tag, UserRound } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import BrandLogo from '../theme/BrandLogo';
import TransactionNotifications from './TransactionNotifications';
import './mobileNavigation.css';

const tabs = [
  { id: 'browse', label: 'Browse', path: '/', icon: Search },
  { id: 'sell', label: 'Sell', path: '/listings/new', icon: Tag },
  { id: 'reservations', label: 'Reservations', path: '/reservations', icon: CalendarDays },
  { id: 'account', label: 'Account', path: '/account', icon: UserRound },
];

export function MobileBrand({ action }) {
  return <div className="mobile-brand-row"><BrandLogo className="mobile-brand" alt="ByteSaver" />{action}</div>;
}

export default function MobileNavigation({ screen, userId, onBrowse, children }) {
  const { pathname } = useLocation();
  const activeTab = pathname === '/listings/new' ? 'sell'
    : pathname === '/reservations' ? 'reservations'
      : pathname === '/account' || pathname === '/listings/manage' ? 'account'
        : screen === 'browse' ? 'browse' : null;
  const showTabs = screen !== 'details' && screen !== 'payment';
  useLayoutEffect(() => {
    if (window.matchMedia('(max-width: 800px)').matches) window.scrollTo(0, 0);
  }, [screen]);

  return <>
    <a className="shop-skip-link" href="#main-content">Skip to main content</a>
    <div id="main-content" tabIndex={-1} className={showTabs ? 'member-shell member-shell--tabs' : 'member-shell'} data-screen={screen}>
      {children}
      <TransactionNotifications userId={userId} />
      {showTabs && (
        <nav className="mobile-tabs" aria-label="Marketplace navigation">
          {tabs.map(({ id, label, path, icon: Icon }) => (
            <Link key={id} to={path} aria-current={activeTab === id ? 'page' : undefined}
              onClick={id === 'browse' ? (event) => { event.preventDefault(); onBrowse(); } : undefined}>
              <span className="mobile-tab-icon"><Icon aria-hidden="true" strokeWidth={1.9} /></span>
              <span className="mobile-tab-label">{label}</span>
            </Link>
          ))}
        </nav>
      )}
    </div>
  </>;
}
