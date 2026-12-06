import React from 'react';
import './LoadingIndicator.css';

export default function LoadingIndicator({ size = 'large' }) {
  return (
    <div className={`jelly-loader jelly-loader--${size}`} aria-hidden="true">
      <div className="jelly-triangle">
        <div className="jelly-triangle__dot" />
        <div className="jelly-triangle__traveler" />
      </div>
      <svg className="jelly-maker" width="0" height="0" aria-hidden="true" focusable="false">
        <defs>
          <filter id="uib-jelly-triangle-ooze">
            <feGaussianBlur in="SourceGraphic" stdDeviation="7.3" result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7" result="ooze" />
            <feBlend in="SourceGraphic" in2="ooze" />
          </filter>
        </defs>
      </svg>
    </div>
  );
}
