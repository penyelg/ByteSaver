import React from 'react';
import { ArrowUpRight, Info, ShoppingBag, Trash2 } from 'lucide-react';
import ShopDialog from '../../../components/mobile/ShopDialog';
import '../styles/CartDrawer.css';

export default function CartDrawer({ cartItems, onRemoveFromCart, onViewListing, onClose }) {
  return (
    <ShopDialog title="Your cart" className="shop-cart" onClose={onClose}>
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
              return <article className="cart-item" key={item.id} role="listitem">
                <div className="cart-item-image">{cartListing.image_url ? <img src={cartListing.image_url} alt="" /> : <span>{(cartListing.category || 'HW').slice(0, 2)}</span>}</div>
                <div className="cart-item-copy">
                  <span className="cart-item-category">{cartListing.category || 'Hardware'}</span>
                  <strong title={cartTitle}>{cartTitle}</strong>
                  <b>{cartListing.price == null ? 'Price on request' : `₱${Number(cartListing.price).toLocaleString('en-PH')}`}</b>
                  {cartListing.id && <button type="button" className="shop-view-item" onClick={() => { onClose(); onViewListing?.(cartListing); }}>View listing <ArrowUpRight aria-hidden="true" /></button>}
                </div>
                <button className="cart-remove" type="button" aria-label={`Remove ${cartTitle} from cart`} onClick={() => onRemoveFromCart?.(item)}><Trash2 aria-hidden="true" /></button>
              </article>;
            })}
          </div>
          <p className="cart-drawer-note"><Info aria-hidden="true" /> Open a listing to confirm availability and reserve it with the seller.</p>
        </>
      )}
      <div className="cart-footer">
        <button className="shop-primary" type="button" onClick={onClose}>Continue browsing</button>
      </div>
    </ShopDialog>
  );
}
