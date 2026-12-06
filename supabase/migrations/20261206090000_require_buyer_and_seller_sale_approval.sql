begin;

alter table public.listing_reservations
  add column buyer_approved_at timestamptz,
  add column seller_approved_at timestamptz;

create or replace function public.list_my_listing_reservations(p_user uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', r.id, 'item_name', r.item_name, 'item_price', r.item_price, 'fee', r.fee,
    'expires_at', r.expires_at, 'is_seller', r.seller_id = p_user,
    'status', case when r.status in ('pending', 'reserved') and r.expires_at <= now() then 'expired' else r.status end,
    'buyer_approved', r.buyer_approved_at is not null,
    'seller_approved', r.seller_approved_at is not null,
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

create or replace function public.finish_listing_reservation(p_id uuid, p_seller uuid) returns boolean
language plpgsql set search_path = '' as $$
declare
  reservation public.listing_reservations;
begin
  select * into reservation from public.listing_reservations where id = p_id for update;
  if not found or p_seller not in (reservation.buyer_id, reservation.seller_id)
    or reservation.status not in ('reserved', 'sold')
    or (reservation.status = 'reserved' and reservation.expires_at <= clock_timestamp())
    or not bytesaver_private.reservation_eligible(p_seller) then
    return false;
  end if;

  update public.listing_reservations
  set buyer_approved_at = case when p_seller = reservation.buyer_id then coalesce(buyer_approved_at, clock_timestamp()) else buyer_approved_at end,
      seller_approved_at = case when p_seller = reservation.seller_id then coalesce(seller_approved_at, clock_timestamp()) else seller_approved_at end,
      status = case
        when (p_seller = reservation.buyer_id or buyer_approved_at is not null)
          and (p_seller = reservation.seller_id or seller_approved_at is not null) then 'sold'
        else 'reserved'
      end
  where id = p_id;
  return true;
end;
$$;

revoke all on function public.list_my_listing_reservations(uuid), public.finish_listing_reservation(uuid,uuid) from public, anon, authenticated;
grant execute on function public.list_my_listing_reservations(uuid), public.finish_listing_reservation(uuid,uuid) to service_role;

commit;
