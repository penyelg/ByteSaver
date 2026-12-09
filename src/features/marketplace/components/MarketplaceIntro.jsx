import React, { useEffect, useMemo, useState } from 'react';
import '../styles/marketplace.css';
import '../styles/MarketplaceIntro.css';

export default function MarketplaceIntro({ onSell, imageListings = [], onViewListing }) {
  const slides = useMemo(() => imageListings.filter((listing) => listing?.image_url).slice(0, 5), [imageListings]);
  const [activeSlide, setActiveSlide] = useState(0);
  const currentListing = slides[activeSlide];
  const slidesKey = slides.map((listing) => `${listing.id}:${listing.image_url}`).join('|');

  useEffect(() => {
    setActiveSlide((index) => (slides.length ? index % slides.length : 0));
  }, [slides.length]);

  useEffect(() => {
    if (slides.length < 2) return undefined;
    const timer = window.setInterval(() => setActiveSlide((index) => (index + 1) % slides.length), 5000);
    return () => window.clearInterval(timer);
  }, [slidesKey, slides.length]);

  return (
    <section className={`marketplace-intro${currentListing ? ' marketplace-intro--has-image' : ''}`} id="browse" aria-label="Marketplace introduction">
      <div className="intro-copy">
        <div className="intro-badges">
          <span className="section-index">● MARKETPLACE / 01</span>
        </div>
        <h1>Find parts for<br /><em>your next build.</em></h1>
        <p>Browse pre-owned hardware from sellers in Isabel.</p>
        <div className="intro-actions">
          <a className="primary-action" href="#recent-deals">
            EXPLORE HARDWARE
          </a>
          <button className="secondary-action" type="button" onClick={onSell}>
            LIST HARDWARE
          </button>
        </div>
      </div>
      {currentListing && <div className="intro-image-showcase" aria-label="Featured hardware photos" aria-roledescription="carousel">
        <button key={currentListing.image_url} type="button" className="shop-featured-product intro-image-slide" onClick={() => onViewListing(currentListing)} aria-label={`View ${currentListing.brand || ''} ${currentListing.model || 'featured hardware'}`}>
          <img src={currentListing.image_url} alt="" />
        </button>
      </div>}
      <div className="intro-stats">
        <div className="intro-stat">
          <span>STATUS</span>
          <strong>● LIVE</strong>
          <small>APPROVED LISTINGS</small>
        </div>
        <div className="intro-stat">
          <span>SAVINGS AVG.</span>
          <strong>SMART PRICES</strong>
          <small>FOR PINOY BUILDERS</small>
        </div>
      </div>
    </section>
  );
}
