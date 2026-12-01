begin;

-- Keep payment confirmation and new reservation attempts serialized on the
-- listing row. A late successful payment is recorded for review, but cannot
-- replace a newer buyer's active hold.
create or replace function public.confirm_listing_reservation(
  p_id uuid, p_session text, p_payment text, p_fee numeric, p_currency text
) returns void language plpgsql set search_path = '' as $$
declare
  listing_id uuid;
  reservation public.listing_reservations;
begin
  select r.listing_id into listing_id
    from public.listing_reservations r where r.id = p_id;
  if not found then
    raise exception 'Payment does not match a reservation.';
  end if;

  -- start_listing_reservation takes this lock first too, so both operations
  -- decide the winner in the same order.
  perform 1 from public.listings where id = listing_id for update;
  select * into reservation from public.listing_reservations where id = p_id for update;

  if reservation.xendit_session_id is distinct from p_session
    or reservation.fee is distinct from p_fee or p_currency is distinct from 'PHP'
    or nullif(p_payment, '') is null then
    raise exception 'Payment does not match a reservation.';
  end if;
  if reservation.xendit_payment_id = p_payment then return; end if;
  if reservation.xendit_payment_id is not null then raise exception 'Payment already recorded.'; end if;

  if reservation.status = 'pending' and reservation.expires_at > clock_timestamp()
    and bytesaver_private.reservation_eligible(reservation.buyer_id)
    and bytesaver_private.reservation_eligible(reservation.seller_id)
    and not exists (
      select 1 from public.listing_reservations other
      where other.listing_id = reservation.listing_id and other.id <> reservation.id
        and other.status in ('reserved', 'sold')
        and (other.status = 'sold' or other.expires_at > clock_timestamp())
    ) then
    update public.listing_reservations
      set status = 'reserved', paid_at = clock_timestamp(), xendit_payment_id = p_payment,
        expires_at = clock_timestamp() + make_interval(mins => reservation.hold_minutes)
      where id = p_id;
  elsif reservation.status in ('pending', 'expired', 'failed') then
    update public.listing_reservations
      set status = 'payment_review', paid_at = clock_timestamp(), xendit_payment_id = p_payment
      where id = p_id;
  else
    raise exception 'Unexpected reservation status.';
  end if;
end;
$$;

revoke all on function public.confirm_listing_reservation(uuid,text,text,numeric,text)
  from public, anon, authenticated;
grant execute on function public.confirm_listing_reservation(uuid,text,text,numeric,text)
  to service_role;

commit;
