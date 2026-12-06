import { LISTING_DISPLAY_FIELDS } from '../../listings/listingFields';

export const BROWSE_PAGE_SIZE = 10;

// Quote PostgREST values separately from escaping SQL LIKE wildcards.
function containsPattern(value) {
  const pattern = `%${value.replace(/[\\%_]/g, '\\$&')}%`;
  return `"${pattern.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

export function fetchMarketplacePage(client, { page, query, activeCategory, sortBy, selectedConditions, maxPrice }, signal) {
  // Preserve the RPC's approval, reservation visibility, and caller RLS checks.
  let request = client.rpc('browse_marketplace_listings', {}, { count: 'exact' })
    .select(LISTING_DISPLAY_FIELDS).lte('price', maxPrice);
    
  if (activeCategory !== 'All hardware') request = request.eq('category', activeCategory);
  // Words can match separate fields, e.g. "MSI B550".
  for (const term of query.trim().split(/\s+/).filter(Boolean)) {
    const pattern = containsPattern(term);
    request = request.or(['brand', 'model', 'description', 'category'].map((field) => `${field}.ilike.${pattern}`).join(','));
  }
  if (selectedConditions.length) request = request.or(selectedConditions.map((condition) => `condition.ilike.${containsPattern(condition)}`).join(','));
  if (sortBy === 'price-low' || sortBy === 'price-high') request = request.order('price', { ascending: sortBy === 'price-low' });
  // Unique tie-breaker keeps tied dates/prices stable across pages.
  request = request.order('created_at', { ascending: false, nullsFirst: false }).order('id', { ascending: false })
    .range((page - 1) * BROWSE_PAGE_SIZE, page * BROWSE_PAGE_SIZE - 1);
  return signal ? request.abortSignal(signal) : request;
}

export function fetchMarketplaceListing(client, id, signal) {
  // Use the same protected marketplace RPC as browse so held or sold items
  // stay hidden even when someone opens an old listing URL directly.
  let request = client.rpc('browse_marketplace_listings')
    .select(LISTING_DISPLAY_FIELDS).eq('id', id).maybeSingle();
  return signal ? request.abortSignal(signal) : request;
}

export function fetchSellerPublicProfile(client, sellerId, signal) {
  const request = client.rpc('seller_public_profile', { p_seller: sellerId });
  return signal ? request.abortSignal(signal) : request;
}
