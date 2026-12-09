import { useEffect, useRef, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { clearMarketplaceCache, fetchCachedMarketplaceCategories, fetchCachedMarketplacePage } from '../services/marketplaceService';

export default function useMarketplace(options) {
  const [categories, setCategories] = useState([]);
  const [result, setResult] = useState({ key: null, filterKey: null, listings: [], total: 0, error: '', loading: true });
  const [retry, setRetry] = useState(0);
  const requestKey = JSON.stringify(options);
  const previousFilters = useRef('');
  const currentFilterKey = JSON.stringify(Object.fromEntries(Object.entries(options).filter(([key]) => key !== 'page')));

  // Fetch the category menu once, independently of the current result page.
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const controller = new AbortController();
    fetchCachedMarketplaceCategories(supabase, controller.signal)
      .then(({ data, error }) => { if (active && !error) setCategories(data || []); })
      .catch(() => { /* The page supplies fallback categories. */ });
    const { data: authSubscription } = supabase.auth.onAuthStateChange(() => clearMarketplaceCache());
    return () => { active = false; controller.abort(); authSubscription.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const current = JSON.parse(requestKey);
    const filterKey = JSON.stringify(Object.fromEntries(Object.entries(current).filter(([key]) => key !== 'page')));
    const delay = current.page > 1 ? 550 : previousFilters.current && previousFilters.current !== filterKey ? 250 : 0;
    previousFilters.current = filterKey;
    setResult((previous) => previous.filterKey === filterKey
      ? { ...previous, key: requestKey, loading: true, error: '' }
      : { key: requestKey, filterKey, listings: [], total: 0, loading: true, error: '' });
    const timer = setTimeout(async () => {
      try {
        if (!supabase) throw new Error('Supabase is not configured.');
        const { data, count, error } = await fetchCachedMarketplacePage(supabase, current, controller.signal);
        if (!active) return;
        // Recover if a deletion/moderation decision removed the last page.
        if (error?.code === 'PGRST103') {
          setResult((previous) => ({
            key: requestKey,
            filterKey,
            listings: previous.filterKey === filterKey ? previous.listings : [],
            total: previous.filterKey === filterKey ? previous.listings.length : 0,
            loading: false,
            error: '',
          }));
          return;
        }
        if (error) throw error;
        setResult((previous) => {
          const currentListings = data || [];
          const canAppend = current.page > 1 && previous.filterKey === filterKey;
          let listings = currentListings;
          if (canAppend) {
            const knownIds = new Set(previous.listings.map((listing) => listing.id));
            listings = [...previous.listings, ...currentListings.filter((listing) => !knownIds.has(listing.id))];
          }
          return { key: requestKey, filterKey, listings, total: count ?? listings.length, loading: false, error: '' };
        });
      } catch {
        if (active) setResult((previous) => ({
          key: requestKey,
          filterKey,
          listings: previous.filterKey === filterKey ? previous.listings : [],
          total: previous.filterKey === filterKey ? previous.total : 0,
          loading: false,
          error: 'Unable to load listings. Please try again.',
        }));
      }
    }, delay);
    return () => { active = false; clearTimeout(timer); controller.abort(); };
  }, [requestKey, retry]);
  const sameFilters = result.filterKey === currentFilterKey;
  const listings = sameFilters ? result.listings : [];
  const loading = !sameFilters || result.loading || result.key !== requestKey;
  return {
    ...result,
    listings,
    total: sameFilters ? result.total : 0,
    error: sameFilters ? result.error : '',
    categories,
    loading,
    loadingMore: loading && listings.length > 0,
    reload: () => { clearMarketplaceCache(); setRetry((value) => value + 1); },
  };
}
