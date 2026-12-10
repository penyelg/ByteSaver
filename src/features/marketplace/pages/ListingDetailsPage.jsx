import React from 'react'
import { ArrowLeft, ImageOff } from 'lucide-react'
import ReserveListing from '../../reservations/ReserveListing'
import { supabase } from '../../../lib/supabase'
import { fetchCachedSellerPublicProfile } from '../services/marketplaceService'
import SellerIdentity from '../components/SellerIdentity'
import { MobileBrand } from '../../../components/mobile/MobileNavigation'
import '../styles/ListingDetailsPage.css';

export default function ListingDetailsPage({ listing, onBack, onAddToCart, isOwnListing = false }) {
  const [cartMessage, setCartMessage] = React.useState('')
  const [seller, setSeller] = React.useState(null)
  const [imageFailed, setImageFailed] = React.useState(false)
  const specs = listing.specs && typeof listing.specs === 'object' ? listing.specs : {}
  const imageUrl = listing.image_url || ''
  const price = listing.price === null || listing.price === undefined ? 'PRICE ON REQUEST' : `₱${Number(listing.price).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

  const title = `${listing.brand || ''} ${listing.model || ''}`.trim() || 'Untitled listing'

  React.useEffect(() => {
    if (!supabase || !listing.seller_id) return undefined
    const controller = new AbortController()
    fetchCachedSellerPublicProfile(supabase, listing.seller_id, controller.signal)
      .then(({ data, error }) => { if (!error && !controller.signal.aborted) setSeller(data) })
      .catch(() => {})
    return () => controller.abort()
  }, [listing.seller_id])

  React.useEffect(() => { setImageFailed(false) }, [listing.id, imageUrl])

  const handleAddToCart = async () => {
    const result = await onAddToCart?.(listing)
    if (result?.alreadyInCart) setCartMessage('Already in your cart')
    else if (result?.error) setCartMessage(result.error)
    else setCartMessage('Added to your cart')
  }

  return <main className="details-page product-details-page">
    <MobileBrand action={<button className="mobile-brand-back" type="button" onClick={onBack} aria-label="Back to marketplace" title="Back to marketplace"><ArrowLeft aria-hidden="true" /></button>} />
    <button className="back-button" type="button" onClick={onBack}><ArrowLeft aria-hidden="true" /> Back to marketplace</button>
    <section className="details-layout">
      <div className="details-media-column">
        <div className="details-image">
          {imageUrl && !imageFailed
            ? <><img src={imageUrl} alt={title} onError={() => setImageFailed(true)} /><span className="details-image-label">Seller photo</span></>
            : <div className="details-image-placeholder"><ImageOff aria-hidden="true" /><span>Product photo unavailable</span></div>}
        </div>
      </div>
      <div className="details-copy product-buybox">
        <div className="details-heading-row"><span className="details-category">{listing.category || 'Hardware'}</span><span className="details-condition-badge">{listing.condition || 'Pre-owned'}</span></div>
        <h1>{title}</h1>
        <div className="details-price-row"><strong className="details-price">{price}</strong></div>
        {listing.price !== null && listing.price !== undefined && <p className="shop-help">This is the seller’s full listed price. The 5% reservation fee is deducted from this amount; the remaining 95% is paid directly to the seller.</p>}
        {seller && <div className="product-seller"><SellerIdentity name={seller.name} avatarUrl={seller.avatar_url} /></div>}
        <ReserveListing key={listing.id} listingId={listing.id} listing={listing} isOwnListing={isOwnListing} onAddToCart={handleAddToCart} cartMessage={cartMessage} />
      </div>
      <div className="product-information">
        <section className="details-section product-description"><h2>Description</h2><p>{listing.description || 'No description provided.'}</p></section>
        {Object.keys(specs).length > 0 && <section className="details-section product-specifications"><h2>Specifications</h2><dl>{Object.entries(specs).map(([key, value]) => <div key={key}><dt>{key.replaceAll('_', ' ')}</dt><dd>{value}</dd></div>)}</dl></section>}
      </div>
    </section>
  </main>
}
