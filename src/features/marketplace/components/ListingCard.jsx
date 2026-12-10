import React, { useState } from 'react';
import { ShoppingCart } from 'lucide-react';
import { firstValue } from '../utils/listingUtils';
import '../styles/marketplace.css';
import '../styles/ListingCard.css';

export default function ListingCard({ listing, onView, onAddToCart, isInCart = false, isOwnListing = false }) {
  const brand = firstValue(listing, ["brand"], "");
  const model = firstValue(listing, ["model"], "");
  const title = firstValue(
    listing,
    ["title", "name", "listing_title"],
    `${brand} ${model}`.trim() || "Untitled listing",
  );
  const category = firstValue(
    listing,
    ["category_name", "category", "category_title"],
    "Hardware",
  );
  const price = firstValue(listing, ["price", "asking_price", "amount"], null);
  const condition = firstValue(
    listing,
    ["condition", "item_condition"],
    "Pre-owned",
  );
  const imageUrl = firstValue(
    listing,
    ["image_url", "image", "thumbnail_url"],
    "",
  );
  
  const specSummary = Object.entries(
    listing.specs && typeof listing.specs === "object" ? listing.specs : {},
  )
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .slice(0, 3)
    .map(([key, value]) => `${key.replaceAll("_", " ")}: ${value}`)
    .join("  ·  ");


  const [imageFailed, setImageFailed] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const [cartStatus, setCartStatus] = useState('');

  const handleAddToCart = async (event) => {
    const sourceButton = event.currentTarget;
    setAddingToCart(true);
    setCartStatus('');
    try {
      const result = await onAddToCart?.(listing, sourceButton);
      if (result?.error) setCartStatus(result.error);
      else if (result?.alreadyInCart || isInCart) setCartStatus('Already in your cart.');
      else setCartStatus('Added to cart.');
    } catch (error) {
      setCartStatus(error?.message || 'Could not add this item. Please try again.');
    } finally {
      setAddingToCart(false);
    }
  };

  return (
    <article className="listing-card">
      <div className="listing-image">
        <span className="listing-condition-badge">{condition}</span>
        {imageUrl && !imageFailed ? (
          <img src={imageUrl} alt="" loading="lazy" decoding="async" onError={() => setImageFailed(true)} />
        ) : (
          <span className="listing-image-fallback">
            {category.slice(0, 3).toUpperCase()}
          </span>
        )}
      </div>
      <div className="listing-meta">
        <span>{category}</span>
        <strong>{title}</strong>
        {specSummary && <p className="listing-specs">{specSummary}</p>}
        <div className="listing-bottom">
          <b>
            {price === null
              ? "PRICE ON REQUEST"
              : `₱${Number(price).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          </b>
          <div className="listing-actions">
            <button
              className={`listing-add-button${isOwnListing ? ' is-own-listing' : ''}`}
              type="button"
              onClick={handleAddToCart}
              disabled={addingToCart || isInCart || isOwnListing}
              aria-label={isOwnListing ? `${title} is your listing` : isInCart ? `${title} is already in your cart` : `Add ${title} to cart`}
              title={isOwnListing ? 'You cannot add your own listing' : isInCart ? 'Already in your cart' : 'Add to cart'}
            >
              <ShoppingCart aria-hidden="true" size={13} />
              <span>{isOwnListing ? 'YOUR ITEM' : isInCart ? 'IN CART' : addingToCart ? 'ADDING' : <><span className="listing-add-long">ADD TO CART</span><span className="listing-add-short">ADD</span></>}</span>
            </button>
            <button className="listing-view-button" type="button" onClick={onView} aria-label={`View ${title}`}>
              <span className="listing-view-long">VIEW ITEM ↗</span>
              <span className="listing-view-short">VIEW ↗</span>
            </button>
          </div>
        </div>
        <span className="listing-cart-status" role="status" aria-live="polite">{cartStatus}</span>
      </div>
    </article>
  );
}
