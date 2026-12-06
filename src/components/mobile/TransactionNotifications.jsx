import React, { useEffect, useRef, useState } from 'react';
import { BellRing, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';

export default function TransactionNotifications({ userId }) {
  const [notification, setNotification] = useState(null);
  const dismissTimer = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!supabase || !userId) return undefined;

    const channel = supabase
      .channel(`user:${userId}:reservation-notifications`, { config: { private: true } })
      .on('broadcast', { event: 'reservation_progress' }, ({ payload }) => {
        if (!payload?.title || !payload?.message || !payload?.reservation_id) return;
        setNotification({ ...payload, key: Date.now() });
        window.clearTimeout(dismissTimer.current);
        dismissTimer.current = window.setTimeout(() => setNotification(null), 9000);
      })
      .subscribe();

    return () => {
      window.clearTimeout(dismissTimer.current);
      supabase.removeChannel(channel);
    };
  }, [userId]);

  if (!notification) return null;

  const openReservation = () => {
    navigate(`/reservations?reservation=${encodeURIComponent(notification.reservation_id)}`);
    setNotification(null);
  };

  return (
    <aside className="transaction-notification" role="status" aria-live="polite" key={notification.key}>
      <BellRing aria-hidden="true" />
      <div className="transaction-notification-copy">
        <strong>{notification.title}</strong>
        <p>{notification.message}</p>
        <button type="button" onClick={openReservation}>View reservation</button>
      </div>
      <button className="transaction-notification-close" type="button" aria-label="Dismiss notification" onClick={() => setNotification(null)}>
        <X aria-hidden="true" />
      </button>
    </aside>
  );
}
