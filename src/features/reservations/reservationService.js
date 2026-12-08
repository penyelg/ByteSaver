import { supabase } from '../../lib/supabase';

export const peso = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });
export const reservationDate = new Intl.DateTimeFormat('en-PH', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Manila',
});

const RESERVATION_LIST_TTL_MS = 3_000;
const RESERVATION_CACHE_LIMIT = 50;
const reservationCache = new Map();

export function clearReservationCache() {
  reservationCache.clear();
}

async function reservationCacheKey(values) {
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user?.id || 'anonymous';
  return `reservation-list:${userId}:${JSON.stringify({
    page: values.page ?? 1,
    page_size: values.page_size ?? 5,
    is_seller: values.is_seller === true,
    selected_id: values.selected_id ?? null,
  })}`;
}

export async function reservationRequest(action, values = {}, { bypassCache = false } = {}) {
  const cacheKey = action === 'list' ? await reservationCacheKey(values) : null;
  if (cacheKey && !bypassCache) {
    const cached = reservationCache.get(cacheKey);
    if (cached && Date.now() - cached.createdAt < RESERVATION_LIST_TTL_MS) return cached.data;
    reservationCache.delete(cacheKey);
  }

  const { data, error } = await supabase.functions.invoke('reservations', {
    body: { action, ...values },
  });
  if (error) {
    const body = await error.context?.json?.().catch(() => null);
    throw new Error(body?.error || error.message);
  }

  if (action === 'list' && cacheKey) {
    if (reservationCache.size >= RESERVATION_CACHE_LIMIT && !reservationCache.has(cacheKey)) {
      reservationCache.delete(reservationCache.keys().next().value);
    }
    reservationCache.set(cacheKey, { createdAt: Date.now(), data });
  } else if (['checkout', 'sold', 'payment-status'].includes(action)) {
    // A payment check may observe an externally updated status, and checkout
    // or completion changes the reservation list immediately.
    clearReservationCache();
  }

  return data;
}
