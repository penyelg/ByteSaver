import React, { useEffect, useRef, useState } from 'react';
import { Eye, Info, ShoppingBag, Trash2 } from 'lucide-react';
import ShopDialog from '../../../components/mobile/ShopDialog';
import { reservationRequest } from '../../reservations/reservationService';
import '../styles/CartDrawer.css';

export default function CartDrawer({ cartItems, onRemoveFromCart, onViewListing, onClose }) {
  const [feedback, setFeedback] = useState(null);
  const [removingId, setRemovingId] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [availability, setAvailability] = useState({});
  const cancelDeleteRef = useRef(null);

  useEffect(() => {
    let active = true;
    const listings = cartItems.map((item) => item.listing).filter((listing) => listing?.id);
    Promise.all(listings.map(async (listing) => {
      try {
        const quote = await reservationRequest('quote', { id: listing.id });
        return [listing.id, quote.status];
      } catch {
        return [listing.id, null];
      }
    })).then((results) => {
      if (active) setAvailability(Object.fromEntries(results));
    });
    return () => { active = false; };
  }, [cartItems]);

  useEffect(() => {
    if (pendingDelete) cancelDeleteRef.current?.focus();
  }, [pendingDelete]);

  function closeCart() {
    if (pendingDelete) setPendingDelete(null);
    else onClose();
  }

  async function removeItem(item, title) {
    setRemovingId(item.id);
    setFeedback(null);
    try {
      const error = await onRemoveFromCart?.(item);
      if (error) throw new Error(error.message || 'Could not remove this listing. Please try again.');
      setFeedback({ type: 'success', message: `${title} was removed from your cart.` });
    } catch (error) {
      setFeedback({ type: 'error', message: error.message || 'Could not remove this listing. Please try again.' });
    } finally {
      setRemovingId(null);
    }
  }

  async function confirmRemove() {
    if (!pendingDelete) return;
    const { item, title } = pendingDelete;
    setPendingDelete(null);
    await removeItem(item, title);
  }

  return (
    <ShopDialog title="Your cart" className="shop-cart" onClose={closeCart}>
      {feedback && <p className={`cart-feedback cart-feedback--${feedback.type}`} role={feedback.type === 'error' ? 'alert' : 'status'}>{feedback.message}</p>}
      {cartItems.length === 0 ? (
        <div className="cart-empty">
          <span className="cart-empty-icon"><ShoppingBag aria-hidden="true" /></span>
          <p>Your cart is empty</p>
          <small>Save hardware listings here while you browse.</small>
        </div>
      ) : (
        <>
          <div className="cart-overview">
            <p>Saved hardware you can revisit anytime.</p>
            <span className="cart-count"><strong>{cartItems.length}</strong> {cartItems.length === 1 ? 'item' : 'items'}</span>
          </div>
          <div className="cart-items" role="list" aria-label="Saved listings">
            {cartItems.map((item) => {
              const cartListing = item.listing || {};
              const cartTitle = `${cartListing.brand || ''} ${cartListing.model || ''}`.trim() || 'Untitled listing';
              const listingStatus = availability[cartListing.id];
              const isUnavailable = ['reserved', 'sold'].includes(listingStatus);
              const statusLabel = { available: 'Available', pending: 'Pending', reserved: 'Reserved', sold: 'Sold' }[listingStatus];
              return <article className="cart-item" key={item.id} role="listitem">
                <div className="cart-item-image">{cartListing.image_url ? <img src={cartListing.image_url} alt="" /> : <span>{(cartListing.category || 'HW').slice(0, 2)}</span>}{statusLabel && <span className="cart-item-availability" data-status={listingStatus}>{statusLabel}</span>}</div>
                <div className="cart-item-copy">
                  <span className="cart-item-category">{cartListing.category || 'Hardware'}</span>
                  <strong title={cartTitle}>{cartTitle}</strong>
                  <b>{cartListing.price == null ? 'Price on request' : `₱${Number(cartListing.price).toLocaleString('en-PH')}`}</b>
                </div>
                <div className="cart-item-actions">
                  {cartListing.id && <button type="button" className="shop-view-item" aria-label={`View ${cartTitle} listing${isUnavailable ? ` — ${statusLabel}, unavailable` : ''}`} title={isUnavailable ? `This item is ${listingStatus} and can’t be viewed.` : undefined} disabled={isUnavailable} onClick={() => { onClose(); onViewListing?.(cartListing); }}><Eye aria-hidden="true" />View</button>}
                  <button className="cart-remove" type="button" aria-label={`Delete ${cartTitle} from cart`} disabled={removingId === item.id} onClick={() => setPendingDelete({ item, title: cartTitle })}><Trash2 aria-hidden="true" /><span>Delete</span></button>
                </div>
              </article>;
            })}
          </div>
          <p className="cart-drawer-note"><Info aria-hidden="true" /> Open a listing to confirm availability and reserve it with the seller.</p>
        </>
      )}
      <div className="cart-footer">
        <button className="shop-primary" type="button" onClick={onClose}>Continue browsing</button>
      </div>
      {pendingDelete && (
        <div className="cart-delete-overlay" onClick={(event) => { if (event.target === event.currentTarget) setPendingDelete(null); }}>
          <section className="cart-delete-confirmation" role="alertdialog" aria-modal="true" aria-labelledby="cart-delete-title" aria-describedby="cart-delete-description">
            <span className="cart-delete-confirmation-icon"><Trash2 aria-hidden="true" /></span>
            <h3 id="cart-delete-title">Remove this item?</h3>
            <p id="cart-delete-description"><strong>{pendingDelete.title}</strong> will be removed from your cart.</p>
            <div className="cart-delete-confirmation-actions">
              <button ref={cancelDeleteRef} type="button" className="cart-delete-cancel" onClick={() => setPendingDelete(null)}>Keep item</button>
              <button type="button" className="cart-delete-confirm" disabled={removingId === pendingDelete.item.id} onClick={confirmRemove}>{removingId === pendingDelete.item.id ? 'Deleting…' : 'Remove item'}</button>
            </div>
          </section>
        </div>
      )}
    </ShopDialog>
  );
}
