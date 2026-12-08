import React from 'react';
import darkWordmark from '../../assets/bytesaver-wordmark-primary.png';
import lightWordmark from '../../assets/bytesaver-wordmark-light.png';

export default function BrandLogo({ className = '', alt = 'ByteSaver' }) {
  return (
    <span className={`brand-logo ${className}`.trim()}>
      <img className="brand-logo-dark" src={darkWordmark} alt={alt} />
      <img className="brand-logo-light" src={lightWordmark} alt="" aria-hidden="true" />
    </span>
  );
}
