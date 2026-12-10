import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import MarketplaceHeader from '../components/MarketplaceHeader';
import MarketplaceIntro from '../components/MarketplaceIntro';
import MarketplaceFilters from '../components/MarketplaceFilters';
import ListingCard from '../components/ListingCard';
import LoadingIndicator from '../../../components/LoadingIndicator';
import CartDrawer from '../../cart/components/CartDrawer';
import ListingSpecDropdown from '../../listings/components/ListingSpecDropdown';
import useMarketplace from '../hooks/useMarketplace';
import { fallbackCategories, firstValue } from '../utils/listingUtils';
import '../styles/marketplace.css';
import '../styles/MarketplacePage.css';

export { fallbackCategories } from '../utils/listingUtils';

function savedShowMyListings(userId) {
  if (!userId) return true;
  try {
    return window.localStorage.getItem(`bytesaver:show-my-listings:${userId}`) !== 'false';
  } catch {
    return true;
  }
}

function animateItemToCart(sourceButton) {
  const target = document.querySelector('.header-bag-button');
  const imageFrame = sourceButton?.closest('.listing-card')?.querySelector('.listing-image');
  if (!target || !imageFrame || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  const from = imageFrame.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  if (!from.width || !from.height || typeof Element.prototype.animate !== 'function') return;

  const flight = document.createElement('div');
  flight.className = 'cart-flight';
  flight.setAttribute('aria-hidden', 'true');
  const image = imageFrame.querySelector('img');
  if (image) {
    const imageClone = image.cloneNode(false);
    imageClone.alt = '';
    imageClone.removeAttribute('loading');
    flight.append(imageClone);
  } else {
    const fallback = document.createElement('span');
    fallback.className = 'cart-flight-fallback';
    fallback.textContent = imageFrame.querySelector('.listing-image-fallback')?.textContent?.trim() || 'ITEM';
    flight.append(fallback);
  }
  Object.assign(flight.style, {
    top: `${from.top}px`,
    left: `${from.left}px`,
    width: `${from.width}px`,
    height: `${from.height}px`,
    willChange: 'transform, opacity',
  });
  document.body.append(flight);

  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const animation = flight.animate([
    { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
    { transform: `translate3d(${dx * 0.62}px, ${dy * 0.62}px, 0) scale(.48)`, opacity: .96, offset: .68 },
    { transform: `translate3d(${dx}px, ${dy}px, 0) scale(.16)`, opacity: .2 },
  ], { duration: 560, easing: 'cubic-bezier(.22, .8, .2, 1)', fill: 'forwards' });

  animation.onfinish = () => {
    flight.remove();
    if (target.isConnected && typeof target.animate === 'function') {
      target.animate([
        { transform: 'scale(1)' },
        { transform: 'scale(1.16)' },
        { transform: 'scale(1)' },
      ], { duration: 220, easing: 'cubic-bezier(.22, .8, .2, 1)' });
    }
  };
  animation.oncancel = () => flight.remove();
}

export default function MarketplacePage({ session, profile, cartItems = [], onRemoveFromCart, onAddToCart, onSell, onViewListing, onReviewIdentities }) {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All hardware");
  const [sortBy, setSortBy] = useState("featured");
  const [showMyListings, setShowMyListings] = useState(() => savedShowMyListings(session?.user?.id));
  const [selectedConditions, setSelectedConditions] = useState([]);
  const [maxPrice, setMaxPrice] = useState(150000);
  const [cartOpen, setCartOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const loadMoreRef = useRef(null);
  const { listings, categories, total, loading, loadingMore, error, reload } = useMarketplace({ page, query, activeCategory, sortBy, selectedConditions, maxPrice, sellerId: session?.user?.id, showMyListings });
  const hasMore = listings.length < total;
  const supportsObserver = typeof window !== 'undefined' && 'IntersectionObserver' in window;
  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel || !supportsObserver || !hasMore || loading || error || listings.length === 0) return undefined;

    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      setPage((current) => current + 1);
    }, { rootMargin: '0px' });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [supportsObserver, hasMore, loading, error, listings.length]);
  const updateSearch = (value) => { setQuery(value); setPage(1); };
  const addListingToCart = async (listing, sourceButton) => {
    const result = await onAddToCart?.(listing);
    if (result?.added) animateItemToCart(sourceButton);
    return result;
  };

  const toggleShowMyListings = () => {
    const nextValue = !showMyListings;
    setShowMyListings(nextValue);
    try {
      window.localStorage.setItem(`bytesaver:show-my-listings:${session?.user?.id}`, String(nextValue));
    } catch {
      // Keep the control working for this visit if browser storage is unavailable.
    }
    setPage(1);
  };

  const categoryNames = useMemo(() => {
    const names = categories
      .map((category) =>
        firstValue(category, ["name", "title", "label", "category_name"]),
      )
      .filter(Boolean);

    return [
      "All hardware",
      ...(names.length ? names : fallbackCategories.slice(1)),
    ];
  }, [categories]);

  const resetFilters = () => {
    setPage(1);
    setActiveCategory("All hardware");
    setSelectedConditions([]);
    setMaxPrice(150000);
  };

  const toggleCondition = (condition) => {
    setPage(1);
    setSelectedConditions((current) =>
      current.includes(condition)
        ? current.filter((item) => item !== condition)
        : [...current, condition],
    );
  };

  return (
    <main className="marketplace-shell">
      <div className="mobile-marketplace-top-shell">
        <MarketplaceHeader session={session} profile={profile} cartItems={cartItems} onSell={onSell} onOpenCart={() => setCartOpen(true)} onReviewIdentities={onReviewIdentities} query={query} onSearch={updateSearch} />
        <div className="mobile-browse-tools">
          <label><Search aria-hidden="true" /><input type="search" value={query} onChange={(event) => updateSearch(event.target.value)} placeholder="Search hardware" aria-label="Search hardware" /></label>
          <button type="button" aria-label="Filters" aria-expanded={filtersOpen} aria-controls="mobile-marketplace-filters" onClick={() => setFiltersOpen((open) => !open)}><SlidersHorizontal aria-hidden="true" /></button>
        </div>
        <MarketplaceFilters
          categoryNames={categoryNames} activeCategory={activeCategory} setActiveCategory={(value) => { setActiveCategory(value); setPage(1); }}
          selectedConditions={selectedConditions} toggleCondition={toggleCondition}
          maxPrice={maxPrice} setMaxPrice={(value) => { setMaxPrice(value); setPage(1); }} resetFilters={resetFilters}
          filtersOpen={filtersOpen} filterId="mobile-marketplace-filters"
        />
      </div>

      <div className="marketplace-body">
        <MarketplaceFilters
          categoryNames={categoryNames} activeCategory={activeCategory} setActiveCategory={(value) => { setActiveCategory(value); setPage(1); }}
          selectedConditions={selectedConditions} toggleCondition={toggleCondition}
          maxPrice={maxPrice} setMaxPrice={(value) => { setMaxPrice(value); setPage(1); }} resetFilters={resetFilters}
          filtersOpen={filtersOpen} filterId="desktop-marketplace-filters"
        />

        <section className="marketplace-content">
          {!query && activeCategory === 'All hardware' && <MarketplaceIntro onSell={onSell} imageListings={listings} onViewListing={onViewListing} />}
          <div className="browse-listings-heading">
            <h2>{query || activeCategory !== 'All hardware' ? 'Search results' : 'Recent listings'}</h2>
            <label className="show-own-listings-toggle">
              <input type="checkbox" checked={showMyListings} onChange={toggleShowMyListings} />
              <span>Show my listings</span>
            </label>
          </div>
          <div className="browse-toolbar" id="recent-deals">
            <div className="active-deals">
              <span>LISTINGS:</span>
              <strong>{loading && listings.length === 0 ? 'Loading…' : `${total} listings`}</strong>
              <i>•</i>
              <b>{activeCategory}</b>
            </div>
            <label className="sort-control">
              <span>SORT BY:</span>
              <ListingSpecDropdown
                name="sortBy"
                value={sortBy}
                placeholder="Sort listings"
                options={[
                  { value: 'featured', label: 'Featured / Recent' },
                  { value: 'recent', label: 'Most Recent' },
                  { value: 'price-low', label: 'Price: Low to High' },
                  { value: 'price-high', label: 'Price: High to Low' },
                ]}
                onChange={(event) => { setSortBy(event.target.value); setPage(1); }}
              />
            </label>
          </div>

          <div className="browse-summary-row">
            <p className="browse-result-summary" role="status">{loading && listings.length === 0 ? '' : error && listings.length === 0 ? '' : listings.length > 0 ? `Showing ${listings.length} of ${total} listings` : '0 listings'}</p>
          </div>
          <div aria-busy={loading}>
          {loading && listings.length === 0 && (
            <div className="marketplace-state marketplace-state--loading" role="status" aria-live="polite">
              <LoadingIndicator />
              <span>Loading listings…</span>
            </div>
          )}
          {error && listings.length === 0 && (
            <div className="marketplace-state marketplace-state--error">
              {error}
              <button className="browse-retry" type="button" onClick={reload}>Try again</button>
            </div>
          )}
          {!loading && !error && listings.length === 0 && (
            <div className="marketplace-empty">
              <h2>No listings match your search.</h2>
              <p>Try a different search or change your filters.</p>
            </div>
          )}
          {listings.length > 0 && (
            <div className="listing-grid">
              {listings.map((listing, index) => (
                <ListingCard
                  key={listing.id || index}
                  listing={listing}
                  onView={() => onViewListing(listing)}
                  onAddToCart={addListingToCart}
                  isInCart={cartItems.some((item) => item.listing_id === listing.id)}
                  isOwnListing={listing.seller_id === session?.user?.id}
                />
              ))}
            </div>
          )}
          </div>
          {hasMore && supportsObserver && <div ref={loadMoreRef} className="browse-load-sentinel" aria-hidden="true" />}
          {loadingMore && <div className="browse-load-status" role="status" aria-live="polite"><LoadingIndicator size="small" /><span>Loading more listings…</span></div>}
          {error && listings.length > 0 && <div className="browse-load-error" role="status">{error}<button className="browse-retry" type="button" onClick={reload}>Retry</button></div>}
          {hasMore && !supportsObserver && !loading && <button className="browse-retry browse-load-button" type="button" onClick={() => setPage((current) => current + 1)}>Load more listings</button>}
        </section>
      </div>
      {cartOpen && (
        <CartDrawer cartItems={cartItems} onRemoveFromCart={onRemoveFromCart} onViewListing={onViewListing} onClose={() => setCartOpen(false)} />
      )}
    </main>
  );
}
