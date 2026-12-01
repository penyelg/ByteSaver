import React from 'react'
import wordmark from '../../assets/bytesaver-wordmark-primary.png'

export default function BrandPanel() {
  return (
    <section className="brand-panel" aria-label="ByteSaver introduction">
      <div className="brand-panel__grid" />
      <div className="brand-panel__content">
        <div className="eyebrow"><span className="status-dot" /> MARKETPLACE / ISABEL</div>
        <img className="brand-mark" src={wordmark} alt="ByteSaver" />
        <p className="brand-panel__lead">Pre-owned hardware from sellers in Isabel.</p>
        <div className="signal-list" aria-label="Product benefits">
          <span>Compare listings from sellers in Isabel</span>
          <span>Browse hardware at different prices</span>
          <span>List parts you no longer need</span>
        </div>
        <div className="brand-panel__footer">SMART UPGRADES. LIGHTER PRICE.</div>
      </div>
    </section>
  )
}
