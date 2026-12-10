import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, ShieldCheck, Users, Package, BarChart3, LogOut, RefreshCw, Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import BrandLogo from '../../../components/theme/BrandLogo';
import AdminProfileAvatar from '../components/AdminProfileAvatar';
import collapsedBrandMark from '../../../assets/bytesaver-admin-mark.png';
import { supabase } from '../../../lib/supabase';
import { getDashboardSummary, getPendingRequests } from '../services/adminService';
import AdminOverview from '../components/AdminOverview';
import IdentityReviewPage from './IdentityReviewPage';
import UserManagementPage from './UserManagementPage';
import ListingModerationPage from './ListingModerationPage';
import EarningsReportPage from './EarningsReportPage';
import '../styles/admin.css';
import '../styles/AdminDashboardPage.css';

export default function AdminDashboardPage({ session }) {
  const navigate = useNavigate();
  const location = useLocation();
  const isReviews = location.pathname === '/admin/verifications';
  const isUsers = location.pathname === '/admin/users';
  const isListings = location.pathname === '/admin/listings';
  const isReports = location.pathname === '/admin/reports';
  const isOverview = !isReviews && !isUsers && !isListings && !isReports;
  const pageTitle = isReviews ? 'Identity verification' : isUsers ? 'User management' : isListings ? 'Listing moderation' : isReports ? 'Earnings report' : 'Dashboard overview';
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const mobileMenuButton = useRef(null);
  const mobileCloseButton = useRef(null);
  const closeMobileMenu = useCallback(() => {
    setMenuOpen(false);
    mobileMenuButton.current?.focus();
  }, []);
  const [summary, setSummary] = useState(null);
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [selectedId, setSelectedId] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState('pending_review');
  const [signingOut, setSigningOut] = useState(false);
  const [confirmingSignOut, setConfirmingSignOut] = useState(false);
  useEffect(() => {
    let active = true;
    setLoading(true); setError('');
    Promise.all([getDashboardSummary(), getPendingRequests()]).then(([counts, queue]) => {
      if (!active) return;
      if (queue.error) throw queue.error;
      setSummary(counts); setPending(queue.data || []); setLoading(false);
    }).catch((failure) => { if (active) { setError(failure.message || 'Unable to load dashboard data. Please refresh.'); setSummary(null); setPending([]); setLoading(false); } });
    return () => { active = false; };
  }, [revision]);
  useEffect(() => {
    if (!menuOpen) return;
    mobileCloseButton.current?.focus();
    const closeOnEscape = (event) => { if (event.key === 'Escape') closeMobileMenu(); };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen, closeMobileMenu]);
  useEffect(() => {
    const mobileLayout = window.matchMedia('(max-width: 650px)');
    const resetMobileMenu = () => setMenuOpen(false);
    mobileLayout.addEventListener('change', resetMobileMenu);
    return () => mobileLayout.removeEventListener('change', resetMobileMenu);
  }, []);
  const refreshSummary = useCallback(() => setRevision((value) => value + 1), []);
  const openReviews = (id = null, status = 'pending_review') => { setSelectedId(id); setSelectedStatus(status); setMenuOpen(false); navigate('/admin/verifications'); };
  const goOverview = () => { setMenuOpen(false); setSelectedId(null); navigate('/admin'); };
  const signOut = async () => {
    setSigningOut(true);
    setError('');
    try { const { error } = await supabase.auth.signOut(); if (error) throw error; }
    catch (failure) { setError(failure.message || 'Unable to sign out. Try again.'); setSigningOut(false); }
  };
  const name = session.user.user_metadata?.display_name || session.user.email?.split('@')[0] || 'Administrator';
  const avatarUrl = session.user.user_metadata?.avatar_url || session.user.user_metadata?.picture || session.user.user_metadata?.image_url;
  return <div className={`admin-workspace${sidebarCollapsed ? ' is-sidebar-collapsed' : ''}`}>
    {menuOpen && <button type="button" className="admin-sidebar-scrim" tabIndex={-1} aria-label="Close navigation" onClick={closeMobileMenu} />}
    <aside id="admin-sidebar" className={`admin-sidebar ${menuOpen ? 'is-open' : ''}`} aria-label="Administrator workspace">
      <button type="button" className="admin-sidebar-toggle admin-mobile-close" ref={mobileCloseButton} aria-label="Close navigation" onClick={closeMobileMenu}><X size={20} aria-hidden="true" /></button>
      <a className="admin-brand" href="/admin" aria-label="ByteSaver admin overview" onClick={(event) => { event.preventDefault(); goOverview(); }}><BrandLogo alt="ByteSaver" /><img className="admin-brand-icon" src={collapsedBrandMark} alt="" /><span>ADMIN WORKSPACE</span></a>
      <nav className="admin-navigation" aria-label="Administration navigation">
        <a href="/admin" title="Overview" aria-label="Overview" data-label="Overview" aria-current={isOverview ? 'page' : undefined} onClick={(event) => { event.preventDefault(); goOverview(); }}><LayoutDashboard size={18} aria-hidden="true" /><span>Overview</span></a>
        <a href="/admin/verifications" title="Identity verification" aria-label="Identity verification" data-label="Identity verification" aria-current={isReviews ? 'page' : undefined} onClick={(event) => { event.preventDefault(); openReviews(); }}><ShieldCheck size={18} aria-hidden="true" /><span>Identity verification</span>{summary?.pending_review > 0 && <b>{summary.pending_review}</b>}</a>
        <a href="/admin/users" title="Users" aria-label="Users" data-label="Users" aria-current={isUsers ? 'page' : undefined} onClick={(event) => { event.preventDefault(); setMenuOpen(false); navigate('/admin/users'); }}><Users size={18} aria-hidden="true" /><span>Users</span></a>
        <a href="/admin/listings" title="Listings" aria-label="Listings" data-label="Listings" aria-current={isListings ? 'page' : undefined} onClick={(event) => { event.preventDefault(); setMenuOpen(false); navigate('/admin/listings'); }}><Package size={18} aria-hidden="true" /><span>Listings</span></a>
        <a href="/admin/reports" title="Reports" aria-label="Reports" data-label="Reports" aria-current={isReports ? 'page' : undefined} onClick={(event) => { event.preventDefault(); setMenuOpen(false); navigate('/admin/reports'); }}><BarChart3 size={18} aria-hidden="true" /><span>Reports</span></a>
      </nav>
      <div className="admin-sidebar-bottom">
        <div className="admin-profile"><AdminProfileAvatar name={name} url={avatarUrl} /><div><strong>{name}</strong><small>Administrator</small></div><button aria-label="Sign out" title="Sign out" disabled={signingOut} onClick={() => { setError(''); setConfirmingSignOut(true); }}><LogOut size={17} aria-hidden="true" /></button></div>
      </div>
    </aside>
    <div className="admin-main"><header className="admin-topbar"><div>
      <button type="button" className="admin-sidebar-toggle admin-mobile-menu" ref={mobileMenuButton} aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-controls="admin-sidebar" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}><Menu size={20} aria-hidden="true" /></button>
      <button type="button" className="admin-sidebar-toggle admin-desktop-menu" aria-label={sidebarCollapsed ? 'Expand navigation' : 'Collapse navigation'} title={sidebarCollapsed ? 'Expand navigation' : 'Collapse navigation'} aria-controls="admin-sidebar" aria-expanded={!sidebarCollapsed} onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}>
        {sidebarCollapsed ? <PanelLeftOpen size={18} aria-hidden="true" /> : <PanelLeftClose size={18} aria-hidden="true" />}
      </button>
      <span>Administration</span><span className="admin-breadcrumb-slash">/</span><strong>{isOverview ? 'Overview' : pageTitle}</strong></div><div className="admin-topbar-actions"><span className="admin-topbar-date">{new Date().toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
      </div></header>
      <main className={`admin-content${isUsers ? ' admin-content-users' : ''}`}><div className="admin-page-heading"><div><h1>{pageTitle}</h1><p>{isReviews ? 'Review pending identity submissions.' : isUsers ? 'Review member accounts and manage marketplace access.' : isListings ? 'Approve, reject, or hide hardware listings.' : isReports ? 'Track confirmed reservation fees and completed transactions.' : 'Review pending identity checks and hardware listings.'}</p></div>{isOverview && <button className="admin-secondary-button" disabled={loading} onClick={refreshSummary}><RefreshCw size={15} className={loading ? 'admin-spinning' : ''} aria-hidden="true" />Refresh</button>}</div>
        {error && (isOverview || isReviews) && <div className="admin-error" role="alert">{error}<button onClick={refreshSummary}>Try again</button></div>}
        {isListings && <ListingModerationPage />}
        {isReports && <EarningsReportPage />}
        {isUsers && <UserManagementPage session={session} onReview={openReviews} />}
        {isReviews && <IdentityReviewPage key={`${selectedId || 'queue'}:${selectedStatus}`} session={session} initialSubmissionId={selectedId} initialStatus={selectedStatus} onDecision={refreshSummary} />}
        {isOverview && (error && !summary ? <div className="admin-empty">Couldn’t load dashboard data. Refresh to try again.</div> : <AdminOverview summary={summary} pending={pending} loading={loading} onReview={openReviews} onUsers={() => navigate('/admin/users')} onListings={() => navigate('/admin/listings')} />)}
        <footer className="admin-footer"><span>ByteSaver · Administration</span><span>Isabel, Leyte</span></footer>
      </main>
    </div>
    {confirmingSignOut && <div className="admin-signout-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget && !signingOut) setConfirmingSignOut(false); }} onKeyDown={(event) => { if (event.key === 'Escape' && !signingOut) setConfirmingSignOut(false); }}>
      <section className="admin-signout-dialog" role="alertdialog" aria-modal="true" aria-labelledby="admin-signout-title" aria-describedby="admin-signout-message">
        <h2 id="admin-signout-title">Sign out?</h2>
        <p id="admin-signout-message">Are you sure you want to sign out of your ByteSaver administrator account?</p>
        {error && <p className="admin-signout-error" role="alert">{error}</p>}
        <div className="admin-signout-actions">
          <button type="button" autoFocus disabled={signingOut} onClick={() => setConfirmingSignOut(false)}>Cancel</button>
          <button className="admin-signout-confirm" type="button" disabled={signingOut} onClick={signOut}>{signingOut ? 'Signing out…' : 'Sign out'}</button>
        </div>
      </section>
    </div>}
  </div>;
}
