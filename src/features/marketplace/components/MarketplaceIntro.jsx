import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUpRight, BadgeCheck, Cpu, Store } from 'lucide-react';
import { firstValue } from '../utils/listingUtils';
import '../styles/marketplace.css';
import '../styles/MarketplaceIntro.css';

export default function MarketplaceIntro({ onSell, imageListings = [], onViewListing }) {
  const slides = useMemo(() => imageListings.filter((listing) => listing?.image_url).slice(0, 5), [imageListings]);
  const [activeSlide, setActiveSlide] = useState(0);
  const currentListing = slides[activeSlide];
  const slidesKey = slides.map((listing) => `${listing.id}:${listing.image_url}`).join('|');
  const featuredTitle = currentListing
    ? firstValue(currentListing, ['title', 'name', 'listing_title'], `${currentListing.brand || ''} ${currentListing.model || ''}`.trim() || 'Featured hardware')
    : 'Your next upgrade starts here';
  const featuredPrice = currentListing ? firstValue(currentListing, ['price', 'asking_price', 'amount'], null) : null;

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
          <span className="section-index"><span aria-hidden="true" /> THE SMARTER HARDWARE MARKETPLACE</span>
        </div>
        <h1>Build more.<br /><em>Spend less.</em></h1>
        <p>Find pre-owned PC parts and gear at prices that make your next upgrade feel closer.</p>
        <div className="intro-actions">
          <a className="primary-action" href="#recent-deals">
            Explore hardware <ArrowDown aria-hidden="true" size={15} />
          </a>
          <button className="secondary-action" type="button" onClick={onSell}>
            <Store aria-hidden="true" size={15} /> List your hardware
          </button>
        </div>
        <div className="intro-proofline" aria-label="Marketplace benefits">
          <span><BadgeCheck aria-hidden="true" /> Clear listing details</span>
          <i aria-hidden="true" />
          <span><Cpu aria-hidden="true" /> Gear for every build</span>
        </div>
      </div>
      {currentListing && <div className="intro-image-showcase" aria-label="Featured hardware photos" aria-roledescription="carousel">
        <button key={currentListing.image_url} type="button" className="shop-featured-product intro-image-slide" onClick={() => onViewListing?.(currentListing)} aria-label={`View ${featuredTitle}`}>
          <img src={currentListing.image_url} alt="" />
          <span className="intro-featured-shade" aria-hidden="true" />
          <span className="intro-featured-label"><i /> Featured find <ArrowUpRight aria-hidden="true" size={15} /></span>
          <span className="intro-featured-info">
            <small>{currentListing.brand || currentListing.category_name || 'BYTE SAVER PICK'}</small>
            <strong>{featuredTitle}</strong>
            <b>{featuredPrice === null ? 'View listing' : `₱${Number(featuredPrice).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}</b>
          </span>
        </button>
        {slides.length > 1 && <div className="intro-slide-count" aria-live="polite">{String(activeSlide + 1).padStart(2, '0')} <span>/</span> {String(slides.length).padStart(2, '0')}</div>}
      </div>}
      <div className="intro-stats">
        <div className="intro-stat">
          <span>01 / DISCOVER</span>
          <strong>Upgrade smarter</strong>
          <small>Explore parts and peripherals</small>
        </div>
        <div className="intro-stat">
          <span>02 / SELL</span>
          <strong>Give gear a second life</strong>
          <small>List your hardware for buyers</small>
        </div>
        <div className="intro-stat intro-stat-note"><span>MADE FOR PC BUILDERS</span><strong>Good gear.<br />Better value.</strong><small>Start with the latest listings below.</small></div>
      </div>
    </section>
  );
}
