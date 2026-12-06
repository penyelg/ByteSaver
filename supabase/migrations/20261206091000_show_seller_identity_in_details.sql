begin;

create function bytesaver_private.seller_public_profile(p_seller uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', u.id,
    'name', coalesce(nullif(btrim(u.display_name), ''), 'ByteSaver seller'),
    'avatar_url', case
      when u.avatar_url like 'https://lh3.googleusercontent.com/%' then u.avatar_url
      else null
    end
  )
  from public.users u
  where auth.uid() is not null and u.id = p_seller
    and (
      exists (
        select 1 from public.listings l
        where l.seller_id = u.id and l.moderation_status = 'approved'
          and not bytesaver_private.listing_hidden_from_marketplace(l.id)
      )
      or exists (
        select 1 from public.listing_reservations r
        where r.seller_id = u.id and auth.uid() in (r.seller_id, r.buyer_id)
      )
    );
$$;

create function public.seller_public_profile(p_seller uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select bytesaver_private.seller_public_profile(p_seller);
$$;

create or replace function public.list_my_listing_reservations(p_user uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', r.id, 'item_name', r.item_name, 'item_price', r.item_price, 'fee', r.fee,
    'expires_at', r.expires_at, 'is_seller', r.seller_id = p_user,
    'status', case when r.status in ('pending', 'reserved') and r.expires_at <= now() then 'expired' else r.status end,
    'buyer_approved', r.buyer_approved_at is not null,
    'seller_approved', r.seller_approved_at is not null,
    'seller_name', coalesce(nullif(btrim(u.display_name), ''), 'ByteSaver seller'),
    'seller_avatar_url', case when u.avatar_url like 'https://lh3.googleusercontent.com/%' then u.avatar_url end,
    'checkout_url', case when r.buyer_id = p_user and r.status = 'pending' and r.expires_at > now() then r.checkout_url end,
    'seller_phone', case when r.buyer_id = p_user and r.status = 'reserved' and r.expires_at > now()
      and l.reservation_contact_allowed and bytesaver_private.reservation_eligible(r.seller_id)
      and u.phone ~ '^\+639[0-9]{9}$' then u.phone end
  ) order by r.created_at desc), '[]'::jsonb)
  from public.listing_reservations r
  join public.listings l on l.id = r.listing_id
  join public.users u on u.id = r.seller_id
  where (r.buyer_id = p_user or r.seller_id = p_user) and bytesaver_private.reservation_eligible(p_user);
$$;

revoke all on function bytesaver_private.seller_public_profile(uuid), public.seller_public_profile(uuid)
  from public, anon, authenticated;
grant execute on function bytesaver_private.seller_public_profile(uuid), public.seller_public_profile(uuid)
  to authenticated;
revoke all on function public.list_my_listing_reservations(uuid) from public, anon, authenticated;
grant execute on function public.list_my_listing_reservations(uuid) to service_role;

commit;
