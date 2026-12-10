import React from 'react'
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import AuthPage from '../features/auth/pages/AuthPage'
import MarketplacePage from '../features/marketplace/pages/MarketplacePage'
import SellListingPage from '../features/listings/pages/SellListingPage'
import ManageListingsPage from '../features/listings/pages/ManageListingsPage'
import ListingDetailsPage from '../features/marketplace/pages/ListingDetailsPage'
import ProfileSetupPage from '../features/account/pages/ProfileSetupPage'
import VerificationPendingPage from '../features/account/pages/VerificationPendingPage'
import AccountSuspendedPage from '../features/account/pages/AccountSuspendedPage'
import AdminDashboardPage from '../features/admin/pages/AdminDashboardPage'
import { isIdentityApproved } from '../features/account/utils/verification'
import useSession from '../features/auth/hooks/useSession'
import useCart from '../features/cart/hooks/useCart'
import MyReservations from '../features/reservations/MyReservations'
import ReservationPaymentPage from '../features/reservations/ReservationPaymentPage'
import AccountPage from '../features/account/pages/AccountPage'
import DisplayNameSetupPage from '../features/account/pages/DisplayNameSetupPage'
import { usesGoogleSignIn } from '../features/account/utils/displayName'
import MobileNavigation from '../components/mobile/MobileNavigation'
import { supabase } from '../lib/supabase'
import { fetchCachedMarketplaceListing } from '../features/marketplace/services/marketplaceService'
import SessionLoading from '../components/SessionLoading'
import FirstLaunchSplash from '../components/FirstLaunchSplash'
import LoadingIndicator from '../components/LoadingIndicator'
import LegalPage from '../features/legal/pages/LegalPage'
import DesktopMarketplaceNotice from './DesktopMarketplaceNotice'

const FIRST_LAUNCH_SPLASH_KEY = 'bytesaver:first-mobile-launch-splash-shown'

function shouldShowFirstLaunchSplash() {
  if (typeof window === 'undefined' || !window.matchMedia('(max-width: 800px) and (pointer: coarse)').matches) return false
  try { return window.sessionStorage.getItem(FIRST_LAUNCH_SPLASH_KEY) !== 'true' }
  catch { return false }
}

export default function App() {
  const [showFirstLaunchSplash, setShowFirstLaunchSplash] = useState(shouldShowFirstLaunchSplash)
  const [isMobileViewport, setIsMobileViewport] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 800px)').matches)
  const completeFirstLaunchSplash = React.useCallback(() => {
    try { window.sessionStorage.setItem(FIRST_LAUNCH_SPLASH_KEY, 'true') } catch {}
    setShowFirstLaunchSplash(false)
  }, [])
  const [page, setPage] = useState('home')
  const location = useLocation()
  const navigate = useNavigate()
  const openAdmin = () => { setPage('admin'); navigate('/admin') }
  const openMarketplace = () => { setPage('browse'); navigate('/') }
  const openSell = () => navigate('/listings/new')
  const listingId = location.pathname.match(/^\/listing\/([0-9a-f-]+)$/i)?.[1] || null
  const isLegalPage = ['/privacy', '/terms', '/cookies'].includes(location.pathname)
  const [selectedListing, setSelectedListing] = React.useState(null)
  const [listingLoading, setListingLoading] = React.useState(false)
  const [listingError, setListingError] = React.useState('')
  const { cartItems, loadCart, clearCart, addToCart, removeFromCart } = useCart()
  const { session, profile, profileError, completeProfile, refreshProfile } = useSession({ loadCart, clearCart })

  React.useEffect(() => {
    const mobileViewport = window.matchMedia('(max-width: 800px)')
    const updateViewport = () => setIsMobileViewport(mobileViewport.matches)
    updateViewport()
    mobileViewport.addEventListener('change', updateViewport)
    return () => mobileViewport.removeEventListener('change', updateViewport)
  }, [])

  React.useEffect(() => {
    if (!listingId || !supabase || !isMobileViewport) {
      setSelectedListing(null)
      setListingLoading(false)
      return
    }
    let active = true
    const controller = new AbortController()
    setSelectedListing(null)
    setListingLoading(true)
    setListingError('')
    fetchCachedMarketplaceListing(supabase, listingId, controller.signal)
      .then(({ data, error }) => {
        if (!active) return
        if (error) throw error
        if (!data) throw new Error('This listing is unavailable.')
        setSelectedListing(data)
      })
      .catch((error) => {
        if (active && error.name !== 'AbortError') setListingError(error.message || 'Unable to load this listing.')
      })
      .finally(() => { if (active) setListingLoading(false) })
    return () => { active = false; controller.abort() }
  }, [listingId, isMobileViewport])

  const openListing = (listing) => navigate(`/listing/${listing.id}`, {
    state: { from: location.pathname + location.search },
  })

  if (isLegalPage) return <LegalPage policyKey={location.pathname.slice(1)} onClose={() => navigate(location.state?.from || '/')} />
  if (showFirstLaunchSplash) return <FirstLaunchSplash onComplete={completeFirstLaunchSplash} />
  if (session === undefined) return <SessionLoading />
  if (session) {
    if (profile?.access?.status === 'suspended') return <AccountSuspendedPage access={profile.access} onRefresh={refreshProfile} />
    const approved = isIdentityApproved(profile);
    // Reviewers can reach their queue without approving their own identity.
    if (profile?.is_admin && (location.pathname.startsWith('/admin') || page === 'admin' || page === 'home' && location.pathname === '/' || !approved && page !== 'verify')) {
      return <AdminDashboardPage session={session} />
    }
    if (!profileError && approved && usesGoogleSignIn(session.user) && !profile?.display_name?.trim()) {
      return <DisplayNameSetupPage session={session} profile={profile} onComplete={completeProfile} />
    }
    if (location.pathname.startsWith('/admin') && !profileError) {
      return <main className="profile-setup-shell"><section className="profile-setup-panel"><h1>Administrator access required.</h1><p className="profile-setup-intro">Your account can’t open this page.</p><button className="profile-setup-submit" onClick={openMarketplace}>Back to marketplace</button></section></main>
    }
    if (!profileError && profile?.verification?.status === 'pending_review') {
      return <VerificationPendingPage verification={profile.verification} onRefresh={refreshProfile} onReviewIdentities={profile.is_admin ? openAdmin : undefined} />
    }
    if (profileError || !approved) {
      // A confirmed submission advances to pending review; approval unlocks browsing.
      return <ProfileSetupPage
        session={session}
        profile={profile}
        loadError={profileError}
        onReviewIdentities={profile?.is_admin ? openAdmin : undefined}
        onComplete={(updatedProfile) => {
          completeProfile(updatedProfile)
          setPage('browse')
        }}
      />
    }
    const isMarketplaceRoute = location.pathname === '/' || Boolean(listingId)
    if (!isMobileViewport && isMarketplaceRoute) {
      return <DesktopMarketplaceNotice onSignOut={() => supabase.auth.signOut()} />
    }
    const memberView = (screen, content) => (
      <MobileNavigation screen={screen} userId={session?.user?.id} onBrowse={openMarketplace}>{content}</MobileNavigation>
    )

    if (location.pathname === '/reservations') return memberView('reservations', <MyReservations onBack={openMarketplace} />)
    if (location.pathname === '/reservations/payment') {
      const reservationId = new URLSearchParams(location.search).get('reservation') || ''
      return memberView('payment', <ReservationPaymentPage key={reservationId} reservationId={reservationId} onBrowse={openMarketplace} />)
    }
    if (location.pathname === '/account') return memberView('account', <AccountPage session={session} profile={profile} onBack={openMarketplace} onAdmin={profile.is_admin ? openAdmin : undefined} onProfileChange={completeProfile} />)
    if (location.pathname === '/listings/manage') return memberView('manage', <ManageListingsPage key={session.user.id} sellerId={session.user.id} onBack={openMarketplace} onSell={openSell} />)
    if (location.pathname === '/listings/new') return memberView('sell', <SellListingPage session={session} onBack={openMarketplace} />)
    if (listingId) {
      if (listingLoading) return memberView('details', <main className="details-page" aria-busy="true"><div className="details-listing-loading" role="status" aria-live="polite"><LoadingIndicator /><span>Loading listing…</span></div></main>)
      if (!selectedListing) return memberView('details', <main className="details-page"><p role="alert">{listingError || 'This listing is unavailable.'}</p><button className="back-button" type="button" onClick={openMarketplace}>Back to marketplace</button></main>)
      const goBack = () => location.state?.from ? navigate(-1) : openMarketplace()
      return memberView('details', <ListingDetailsPage listing={selectedListing} isOwnListing={selectedListing.seller_id === session.user.id} onBack={goBack} onAddToCart={(listing) => addToCart(session.user.id, listing)} />)
    }
    return memberView('browse', <MarketplacePage session={session} profile={profile} onReviewIdentities={profile.is_admin ? openAdmin : undefined} cartItems={cartItems} onRemoveFromCart={(item) => removeFromCart(session.user.id, item)} onAddToCart={(listing) => addToCart(session.user.id, listing)} onSell={openSell} onViewListing={openListing} />)
  }
  return <AuthPage />
}
