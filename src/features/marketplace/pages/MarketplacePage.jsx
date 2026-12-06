import React, { useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import MarketplaceHeader from '../components/MarketplaceHeader';
import MarketplaceIntro from '../components/MarketplaceIntro';
import MarketplaceFilters from '../components/MarketplaceFilters';
import ListingCard from '../components/ListingCard';
import CartDrawer from '../../cart/components/CartDrawer';
import useMarketplace from '../hooks/useMarketplace';
import { fallbackCategories, firstValue } from '../utils/listingUtils';
import { BROWSE_PAGE_SIZE } from '../services/marketplaceService';
import '../styles/marketplace.css';
import '../styles/MarketplacePage.css';

export { fallbackCategories } from '../utils/listingUtils';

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
  const [selectedConditions, setSelectedConditions] = useState([]);
  const [maxPrice, setMaxPrice] = useState(150000);
  const [cartOpen, setCartOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const { listings, categories, total, loading, error, reload } = useMarketplace({ page, query, activeCategory, sortBy, selectedConditions, maxPrice });
  const pageCount = Math.max(1, Math.ceil(total / BROWSE_PAGE_SIZE));
  useEffect(() => {
    if (!loading && !error && page > pageCount) setPage(pageCount);
  }, [loading, error, page, pageCount]);
  const updateSearch = (value) => { setQuery(value); setPage(1); };
  const changePage = (next) => {
    setPage(next);
    document.getElementById('recent-deals')?.scrollIntoView({ block: 'start' });
  };
  const addListingToCart = async (listing, sourceButton) => {
    const result = await onAddToCart?.(listing);
    if (result?.added) animateItemToCart(sourceButton);
    return result;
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
          {!query && activeCategory === 'All hardware' && page === 1 && <MarketplaceIntro onSell={onSell} listing={loading ? undefined : listings.find((listing) => listing.image_url)} onViewListing={onViewListing} />}
          <h2 className="mobile-browse-title">{query || activeCategory !== 'All hardware' ? 'Search results' : 'Recent listings'}</h2>
          <div className="browse-toolbar" id="recent-deals">
            <div className="active-deals">
              <span>LISTINGS:</span>
              <strong>{loading ? 'Loading…' : `${total} listings`}</strong>
              <i>•</i>
              <b>{activeCategory}</b>
            </div>
            <label className="sort-control">
              <span>SORT BY:</span>
              <select
                value={sortBy}
                onChange={(event) => { setSortBy(event.target.value); setPage(1); }}
              >
                <option value="featured">Featured / Recent</option>
                <option value="recent">Most Recent</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
              </select>
            </label>
          </div>

          <p className="browse-result-summary" role="status">{loading ? 'Loading listings…' : error ? '' : total > 0 ? `Showing ${(page - 1) * BROWSE_PAGE_SIZE + 1}–${Math.min(page * BROWSE_PAGE_SIZE, total)} of ${total} listings` : '0 listings'}</p>
          <div aria-busy={loading}>
          {loading && (
            <div className="marketplace-state">LOADING LISTINGS…</div>
          )}
          {!loading && error && (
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
          {!loading && !error && listings.length > 0 && (
            <div className="listing-grid">
              {listings.map((listing, index) => (
                <ListingCard
                  key={listing.id || index}
                  listing={listing}
                  onView={() => onViewListing(listing)}
                  onAddToCart={addListingToCart}
                  isInCart={cartItems.some((item) => item.listing_id === listing.id)}
                />
              ))}
            </div>
          )}
          </div>
          {!error && total > 0 && <nav className="browse-pagination" aria-label="Browse pages">
            <button type="button" disabled={loading || page <= 1} onClick={() => changePage(page - 1)}>Previous</button>
            <span>Page {Math.min(page, pageCount)} of {pageCount}</span>
            <button type="button" disabled={loading || page >= pageCount} onClick={() => changePage(page + 1)}>Next</button>
          </nav>}
        </section>
      </div>
      {cartOpen && (
        <CartDrawer cartItems={cartItems} onRemoveFromCart={onRemoveFromCart} onViewListing={onViewListing} onClose={() => setCartOpen(false)} />
      )}
    </main>
  );
}
