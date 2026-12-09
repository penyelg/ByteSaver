begin;

create or replace function public.start_listing_reservation(
  p_id uuid, p_listing uuid, p_buyer uuid, p_price numeric, p_fee numeric, p_hold_minutes integer
) returns public.listing_reservations language plpgsql set search_path = '' as $$
declare
  listing public.listings;
  reservation public.listing_reservations;
begin
  select * into listing from public.listings where id = p_listing for update;
  if not found or listing.seller_id = p_buyer or not listing.reservation_contact_allowed
    or not bytesaver_private.reservation_eligible(p_buyer)
    or not bytesaver_private.reservation_eligible(listing.seller_id)
    or not exists (select 1 from public.users where id = listing.seller_id and phone ~ '^\+639[0-9]{9}$')
  then
    raise exception 'This listing cannot be reserved.';
  end if;

  update public.listing_reservations set status = 'expired'
    where listing_id = p_listing and status in ('pending', 'reserved') and expires_at <= clock_timestamp();
  select * into reservation from public.listing_reservations
    where listing_id = p_listing and status in ('pending', 'reserved', 'sold');
  if found then
    if reservation.status = 'pending' and reservation.buyer_id = p_buyer then
      return reservation;
    end if;
    raise exception 'This listing is already held or sold.';
  end if;

  if listing.price is null or listing.price <= 0 or listing.price <> p_price then
    raise exception 'The listing price changed. Refresh before reserving.';
  end if;
  if p_fee is distinct from round(listing.price * 0.05, 2) then
    raise exception 'The reservation bond must be 5%% of the item price.';
  end if;

  insert into public.listing_reservations (id, listing_id, buyer_id, seller_id, item_name, item_price, fee, hold_minutes, expires_at)
  values (p_id, p_listing, p_buyer, listing.seller_id, concat_ws(' ', listing.brand, listing.model),
    listing.price, p_fee, p_hold_minutes, clock_timestamp() + interval '20 minutes')
  returning * into reservation;
  return reservation;
end;
$$;

commit;
