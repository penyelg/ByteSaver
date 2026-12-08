import React, { useRef } from 'react';
import { LISTING_IMAGE_ASPECT_RATIO } from '../utils/normalizeListingImage';
import './ListingImageCropper.css';

const clamp = (value) => Math.min(100, Math.max(0, value));

export default function ListingImageCropper({ src, dimensions, position, onPositionChange, onImageLoad }) {
  const frameRef = useRef(null);
  const dragRef = useRef(null);
  const isWide = dimensions && dimensions.width / dimensions.height > LISTING_IMAGE_ASPECT_RATIO;
  const objectPosition = isWide ? `${position.x}% 50%` : `50% ${position.y}%`;

  function startDrag(event) {
    if (!dimensions || Math.abs(dimensions.width / dimensions.height - LISTING_IMAGE_ASPECT_RATIO) < 0.01) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { x: event.clientX, y: event.clientY, position: { ...position } };
  }

  function moveCrop(event) {
    if (!dragRef.current || !frameRef.current) return;
    const bounds = frameRef.current.getBoundingClientRect();
    const start = dragRef.current;
    if (isWide) {
      const overflow = Math.max(1, bounds.width * (dimensions.width / dimensions.height / LISTING_IMAGE_ASPECT_RATIO - 1));
      onPositionChange({ ...start.position, x: clamp(start.position.x - ((event.clientX - start.x) / overflow) * 100) });
    } else {
      const overflow = Math.max(1, bounds.height * (LISTING_IMAGE_ASPECT_RATIO / (dimensions.width / dimensions.height) - 1));
      onPositionChange({ ...start.position, y: clamp(start.position.y - ((event.clientY - start.y) / overflow) * 100) });
    }
  }

  function endDrag(event) {
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  function nudgeCrop(event) {
    const step = event.shiftKey ? 5 : 1.5;
    if (isWide && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
      onPositionChange({ ...position, x: clamp(position.x + (event.key === 'ArrowRight' ? step : -step)) });
    } else if (!isWide && ['ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      onPositionChange({ ...position, y: clamp(position.y + (event.key === 'ArrowDown' ? step : -step)) });
    }
  }

  return (
    <div
      ref={frameRef}
      className={`listing-image-cropper${dimensions && (isWide || dimensions.width / dimensions.height < LISTING_IMAGE_ASPECT_RATIO) ? ' listing-image-cropper--draggable' : ''}`}
      role="group"
      aria-label="Adjust product photo crop"
      tabIndex={0}
      onPointerDown={startDrag}
      onPointerMove={moveCrop}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={nudgeCrop}
    >
      <img src={src} alt="Preview of the 4:3 listing photo crop" onLoad={(event) => onImageLoad({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })} style={{ objectPosition }} draggable="false" />
      <span className="listing-image-cropper-grid" aria-hidden="true" />
      {dimensions && (isWide || dimensions.width / dimensions.height < LISTING_IMAGE_ASPECT_RATIO) && <span className="listing-image-cropper-hint" aria-hidden="true">DRAG TO FRAME</span>}
    </div>
  );
}
