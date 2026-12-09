begin;

create or replace function bytesaver_private.broadcast_reservation_progress()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  item_label text;
  notification_title text;
  notification_message text;
begin
  item_label := coalesce(nullif(btrim(new.item_name), ''), 'your item');

  if tg_op = 'INSERT' then
    perform realtime.send(
      jsonb_build_object(
        'reservation_id', new.id,
        'title', 'New reservation',
        'message', 'A buyer started a reservation for ' || item_label || '. The reservation fee is awaiting confirmation.'
      ),
      'reservation_progress',
      'user:' || new.seller_id::text || ':reservation-notifications',
      true
    );
    perform realtime.send(
      jsonb_build_object(
        'reservation_id', new.id,
        'title', 'Reservation started',
        'message', 'Your reservation for ' || item_label || ' is awaiting payment confirmation.'
      ),
      'reservation_progress',
      'user:' || new.buyer_id::text || ':reservation-notifications',
      true
    );
    return new;
  end if;

  if new.status is distinct from old.status then
    case new.status
      when 'reserved' then
        notification_title := 'Reservation fee confirmed';
        notification_message := 'The reservation fee for ' || item_label || ' is confirmed. Coordinate item payment and handover.';
      when 'sold' then
        notification_title := 'Transaction complete';
        notification_message := 'Both parties confirmed the transaction for ' || item_label || '.';
      when 'expired' then
        notification_title := 'Reservation expired';
        notification_message := 'The reservation for ' || item_label || ' has expired.';
      when 'failed' then
        notification_title := 'Checkout failed';
        notification_message := 'Checkout for ' || item_label || ' could not be completed.';
      when 'payment_review' then
        notification_title := 'Payment needs review';
        notification_message := 'The reservation fee for ' || item_label || ' is being reviewed.';
      else
        notification_title := 'Reservation updated';
        notification_message := 'There is an update to the reservation for ' || item_label || '.';
    end case;

    perform realtime.send(
      jsonb_build_object('reservation_id', new.id, 'title', notification_title, 'message', notification_message),
      'reservation_progress',
      'user:' || new.buyer_id::text || ':reservation-notifications',
      true
    );
    perform realtime.send(
      jsonb_build_object('reservation_id', new.id, 'title', notification_title, 'message', notification_message),
      'reservation_progress',
      'user:' || new.seller_id::text || ':reservation-notifications',
      true
    );
  elsif new.buyer_approved_at is distinct from old.buyer_approved_at and new.buyer_approved_at is not null then
    perform realtime.send(
      jsonb_build_object(
        'reservation_id', new.id,
        'title', 'Buyer confirmed the transaction',
        'message', 'The buyer confirmed ' || item_label || '. Confirm your side to complete the transaction.'
      ),
      'reservation_progress',
      'user:' || new.seller_id::text || ':reservation-notifications',
      true
    );
  elsif new.seller_approved_at is distinct from old.seller_approved_at and new.seller_approved_at is not null then
    perform realtime.send(
      jsonb_build_object(
        'reservation_id', new.id,
        'title', 'Seller confirmed the transaction',
        'message', 'The seller confirmed ' || item_label || '. Confirm your side to complete the transaction.'
      ),
      'reservation_progress',
      'user:' || new.buyer_id::text || ':reservation-notifications',
      true
    );
  end if;

  return new;
end;
$$;

revoke all on function bytesaver_private.broadcast_reservation_progress() from public, anon, authenticated;

drop trigger if exists listing_reservation_insert_notification on public.listing_reservations;
create trigger listing_reservation_insert_notification
after insert on public.listing_reservations
for each row execute function bytesaver_private.broadcast_reservation_progress();

drop trigger if exists listing_reservation_update_notification on public.listing_reservations;
create trigger listing_reservation_update_notification
after update of status, buyer_approved_at, seller_approved_at on public.listing_reservations
for each row execute function bytesaver_private.broadcast_reservation_progress();

drop policy if exists "reservation participants receive progress notifications" on realtime.messages;
create policy "reservation participants receive progress notifications"
on realtime.messages
for select
to authenticated
using (
  extension = 'broadcast'
  and (select realtime.topic()) = ('user:' || (select auth.uid())::text || ':reservation-notifications')
);

commit;
