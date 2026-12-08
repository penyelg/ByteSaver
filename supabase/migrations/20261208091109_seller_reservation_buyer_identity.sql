begin;

create or replace function public.list_my_listing_reservations_page(
  p_user uuid,
  p_is_seller boolean,
  p_limit integer,
  p_offset integer,
  p_selected_id uuid default null
) returns jsonb
language sql stable security invoker set search_path = '' as $$
  with scoped as materialized (
    select r.id, r.created_at, r.status, r.expires_at
    from public.listing_reservations r
    where not p_is_seller
      and r.buyer_id = p_user
      and bytesaver_private.reservation_eligible(p_user)
    union all
    select r.id, r.created_at, r.status, r.expires_at
    from public.listing_reservations r
    where p_is_seller
      and r.seller_id = p_user
      and bytesaver_private.reservation_eligible(p_user)
  ),
  totals as (
    select count(*)::integer as total,
      coalesce(bool_or(status in ('pending', 'reserved') and expires_at > now()), false) as has_active
    from scoped
  ),
  page_ids as (
    select id, created_at
    from scoped
    order by (id = p_selected_id) desc, created_at desc, id desc
    limit p_limit offset p_offset
  ),
  page_rows as (
    select
      r.id,
      r.item_name,
      r.item_price,
      r.fee,
      r.expires_at,
      r.status,
      r.paid_at,
      r.buyer_approved_at,
      r.seller_approved_at,
      r.checkout_url,
      r.buyer_id,
      r.created_at,
      l.reservation_contact_allowed,
      seller.display_name as seller_name,
      seller.avatar_url as seller_avatar_url,
      seller.phone as seller_phone,
      buyer.display_name as buyer_name,
      buyer.avatar_url as buyer_avatar_url
    from page_ids p
    join public.listing_reservations r on r.id = p.id
    join public.listings l on l.id = r.listing_id
    join public.users seller on seller.id = r.seller_id
    join public.users buyer on buyer.id = r.buyer_id
  )
  select jsonb_build_object(
    'total', totals.total,
    'has_active', totals.has_active,
    'reservations', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', r.id,
          'item_name', r.item_name,
          'item_price', r.item_price,
          'fee', r.fee,
          'expires_at', r.expires_at,
          'is_seller', p_is_seller,
          'status', case when r.status in ('pending', 'reserved') and r.expires_at <= now() then 'expired' else r.status end,
          'buyer_approved', r.buyer_approved_at is not null,
          'seller_approved', r.seller_approved_at is not null,
          'seller_name', coalesce(nullif(btrim(r.seller_name), ''), 'ByteSaver seller'),
          'seller_avatar_url', case when r.seller_avatar_url like 'https://lh3.googleusercontent.com/%' then r.seller_avatar_url end,
          'checkout_url', case when not p_is_seller and r.status = 'pending' and r.expires_at > now() then r.checkout_url end,
          'seller_phone', case when not p_is_seller and r.status = 'reserved' and r.expires_at > now()
            and r.reservation_contact_allowed and bytesaver_private.reservation_eligible(r.buyer_id)
            and r.seller_phone ~ '^\+639[0-9]{9}$' then r.seller_phone end
        ) || case
          when p_is_seller and r.paid_at is not null then jsonb_build_object(
            'buyer_name', coalesce(nullif(btrim(r.buyer_name), ''), 'ByteSaver buyer'),
            'buyer_avatar_url', case when r.buyer_avatar_url like 'https://lh3.googleusercontent.com/%' then r.buyer_avatar_url end
          )
          else '{}'::jsonb
        end
        order by (r.id = p_selected_id) desc, r.created_at desc, r.id desc
      )
      from page_rows r
    ), '[]'::jsonb)
  )
  from totals;
$$;

commit;
