import React from 'react';
import wordmark from '../assets/bytesaver-wordmark-primary.png';
import './SessionLoading.css';

const listingSkeletons = Array.from({ length: 6 }, (_, index) => index);
const categoryWidths = [92, 58, 58, 76, 102];

function Placeholder({ className = '' }) {
  return <span className={`session-skeleton ${className}`} />;
}

export default function SessionLoading() {
  return (
    <main className="session-loading" aria-busy="true">
      <span className="session-loading__announcement" role="status">Loading ByteSaver</span>
      <div className="session-loading__content" aria-hidden="true">
        <header className="session-loading__header">
          <img src={wordmark} alt="" />
          <div className="session-loading__header-actions">
            <Placeholder className="session-skeleton--circle" />
            <Placeholder className="session-skeleton--action" />
          </div>
        </header>

        <Placeholder className="session-loading__search" />
        <div className="session-loading__categories">
          {categoryWidths.map((width, index) => <Placeholder key={index} style={{ width }} />)}
        </div>

        <section className="session-loading__feature">
          <div className="session-loading__feature-copy">
            <Placeholder className="session-skeleton--feature-line" />
            <Placeholder className="session-skeleton--feature-line-short" />
          </div>
          <Placeholder className="session-skeleton--feature-image" />
        </section>

        <div className="session-loading__section-heading">
          <Placeholder className="session-skeleton--title" />
          <Placeholder className="session-skeleton--sort" />
        </div>

        <div className="session-loading__grid">
          {listingSkeletons.map((item) => (
            <article className="session-loading__listing" key={item}>
              <Placeholder className="session-skeleton--listing-image" />
              <div className="session-loading__listing-copy">
                <Placeholder className="session-skeleton--eyebrow" />
                <Placeholder className="session-skeleton--listing-title" />
                <Placeholder className="session-skeleton--price" />
                <div className="session-loading__listing-actions">
                  <Placeholder />
                  <Placeholder />
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      <nav className="session-loading__tabs" aria-hidden="true">
        {Array.from({ length: 4 }, (_, index) => (
          <span className="session-loading__tab" key={index}>
            <Placeholder className="session-skeleton--tab-icon" />
            <Placeholder className="session-skeleton--tab-label" />
          </span>
        ))}
      </nav>
    </main>
  );
}
