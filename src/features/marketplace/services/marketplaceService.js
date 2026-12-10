import { LISTING_DISPLAY_FIELDS } from '../../listings/listingFields';

export const BROWSE_PAGE_SIZE = 10;

// Short lived browser cache for public marketplace data. The browse RPC still
// runs with the signed-in Supabase client; we only reuse its successful result
// briefly to avoid repeating identical reads while navigating the app.
const MARKETPLACE_TTL_MS = 15_000;
const CATEGORY_TTL_MS = 5 * 60_000;
const SELLER_PROFILE_TTL_MS = 60_000;
const MAX_CACHE_ENTRIES = 100;
const responseCache = new Map();

function readCached(key, ttl) {
  const entry = responseCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.createdAt > ttl) {
    responseCache.delete(key);
    return null;
  }
  return entry.value;
}

function saveCached(key, value) {
  const now = Date.now();
  for (const [entryKey, entry] of responseCache) {
    if (now - entry.createdAt > CATEGORY_TTL_MS) responseCache.delete(entryKey);
  }
  if (!responseCache.has(key) && responseCache.size >= MAX_CACHE_ENTRIES) {
    responseCache.delete(responseCache.keys().next().value);
  }
  responseCache.set(key, { createdAt: now, value });
}

export function clearMarketplaceCache() {
  responseCache.clear();
}

async function getCacheScope(client) {
  const { data } = await client.auth.getSession();
  return data.session?.user?.id || 'anonymous';
}

export async function fetchCachedMarketplacePage(client, options, signal) {
  const scope = await getCacheScope(client);
  const key = `marketplace:${scope}:${JSON.stringify(options)}`;
  const cached = readCached(key, MARKETPLACE_TTL_MS);
  if (cached) return cached;

  const { data, count, error } = await fetchMarketplacePage(client, options, signal);
  if (!error && !signal?.aborted) {
    const value = { data, count, error: null };
    saveCached(key, value);
    return value;
  }
  return { data, count, error };
}

export async function fetchCachedMarketplaceCategories(client, signal) {
  const key = 'marketplace:categories';
  const cached = readCached(key, CATEGORY_TTL_MS);
  if (cached) return cached;

  const result = await client.from('categories').select('id, name').eq('is_active', true).order('name').abortSignal(signal);
  if (!result.error && !signal?.aborted) saveCached(key, result);
  return result;
}

export async function fetchCachedMarketplaceListing(client, id, signal) {
  const scope = await getCacheScope(client);
  const key = `listing:${scope}:${id}`;
  const cached = readCached(key, MARKETPLACE_TTL_MS);
  if (cached) return cached;

  const result = await fetchMarketplaceListing(client, id, signal);
  if (!result.error && !signal?.aborted) saveCached(key, result);
  return result;
}

export async function fetchCachedSellerPublicProfile(client, sellerId, signal) {
  const scope = await getCacheScope(client);
  const key = `seller-profile:${scope}:${sellerId}`;
  const cached = readCached(key, SELLER_PROFILE_TTL_MS);
  if (cached) return cached;

  const result = await fetchSellerPublicProfile(client, sellerId, signal);
  if (!result.error && !signal?.aborted) saveCached(key, result);
  return result;
}

// Quote PostgREST values separately from escaping SQL LIKE wildcards.
function containsPattern(value) {
  const pattern = `%${value.replace(/[\\%_]/g, '\\$&')}%`;
  return `"${pattern.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

export function fetchMarketplacePage(client, { page, query, activeCategory, sortBy, selectedConditions, maxPrice, sellerId, showMyListings = true }, signal) {
  // Preserve the RPC's approval, reservation visibility, and caller RLS checks.
  let request = client.rpc('browse_marketplace_listings', {}, { count: 'exact' })
    .select(LISTING_DISPLAY_FIELDS).lte('price', maxPrice);

  if (!showMyListings && sellerId) request = request.neq('seller_id', sellerId);
    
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
