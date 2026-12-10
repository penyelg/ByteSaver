begin;

alter policy "Active accounts access saved carts" on public.cart_items
  with check (
    (select bytesaver_private.is_verified())
    and exists (
      select 1
      from public.listings as listing
      where listing.id = listing_id
        and listing.moderation_status = 'approved'
        and listing.seller_id <> (select auth.uid())
    )
  );

commit;
