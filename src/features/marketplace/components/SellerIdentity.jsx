import React, { useState } from 'react';
import { UserRound } from 'lucide-react';
import './SellerIdentity.css';

export default function SellerIdentity({ name, avatarUrl, compact = false }) {
  const [failedAvatar, setFailedAvatar] = useState('');
  const showAvatar = avatarUrl && avatarUrl !== failedAvatar;

  return (
    <div className={`seller-identity${compact ? ' seller-identity--compact' : ''}`}>
      <span className="seller-identity-avatar" aria-hidden="true">
        {showAvatar ? <img src={avatarUrl} alt="" referrerPolicy="no-referrer" onError={() => setFailedAvatar(avatarUrl)} /> : <UserRound />}
      </span>
      <span className="seller-identity-copy">
        {!compact && <span className="seller-identity-label">Seller</span>}
        <strong>{name || 'ByteSaver seller'}</strong>
      </span>
    </div>
  );
}
