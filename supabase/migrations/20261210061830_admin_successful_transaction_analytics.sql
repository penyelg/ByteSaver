begin;

create index if not exists listing_reservations_paid_at_confirmed
  on public.listing_reservations (paid_at)
  where status in ('reserved', 'sold');

create index if not exists listing_reservations_sold_completed_at
  on public.listing_reservations (greatest(buyer_approved_at, seller_approved_at))
  where status = 'sold'
    and buyer_approved_at is not null
    and seller_approved_at is not null;

create or replace function public.admin_earnings_report(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  report_days integer := greatest(1, least(coalesce(p_days, 30), 365));
  local_today date := (now() at time zone 'Asia/Manila')::date;
  period_start timestamptz;
  period_end timestamptz;
  report jsonb;
begin
  if auth.uid() is null or not bytesaver_private.is_administrator() then
    raise exception 'Administrator access is required.';
  end if;

  period_start := ((local_today - (report_days - 1))::timestamp at time zone 'Asia/Manila');
  period_end := ((local_today + 1)::timestamp at time zone 'Asia/Manila');

  with calendar as (
    select generate_series(
      (local_today - (report_days - 1))::timestamp,
      local_today::timestamp,
      interval '1 day'
    )::date as report_date
  ), fees_by_day as (
    select
      (reservation.paid_at at time zone 'Asia/Manila')::date as report_date,
      sum(reservation.fee) as amount,
      count(*)::integer as paid_reservations
    from public.listing_reservations as reservation
    where reservation.paid_at >= period_start
      and reservation.paid_at < period_end
      and reservation.status in ('reserved', 'sold')
    group by (reservation.paid_at at time zone 'Asia/Manila')::date
  ), completed_by_day as (
    select
      (greatest(reservation.buyer_approved_at, reservation.seller_approved_at) at time zone 'Asia/Manila')::date as report_date,
      sum(reservation.item_price) as completed_item_value,
      count(*)::integer as completed_transactions
    from public.listing_reservations as reservation
    where reservation.status = 'sold'
      and reservation.buyer_approved_at is not null
      and reservation.seller_approved_at is not null
      and greatest(reservation.buyer_approved_at, reservation.seller_approved_at) >= period_start
      and greatest(reservation.buyer_approved_at, reservation.seller_approved_at) < period_end
    group by (greatest(reservation.buyer_approved_at, reservation.seller_approved_at) at time zone 'Asia/Manila')::date
  ), daily as (
    select
      calendar.report_date,
      coalesce(fees_by_day.amount, 0)::numeric(14, 2) as amount,
      coalesce(fees_by_day.paid_reservations, 0)::integer as paid_reservations,
      coalesce(completed_by_day.completed_item_value, 0)::numeric(14, 2) as completed_item_value,
      coalesce(completed_by_day.completed_transactions, 0)::integer as completed_transactions
    from calendar
    left join fees_by_day using (report_date)
    left join completed_by_day using (report_date)
  )
  select jsonb_build_object(
    'total', coalesce(sum(daily.amount), 0),
    'paid_reservations', coalesce(sum(daily.paid_reservations), 0),
    'completed_transactions', coalesce(sum(daily.completed_transactions), 0),
    'completed_item_value', coalesce(sum(daily.completed_item_value), 0),
    'daily', coalesce(jsonb_agg(
      jsonb_build_object(
        'date', to_char(daily.report_date, 'YYYY-MM-DD'),
        'amount', daily.amount,
        'paid_reservations', daily.paid_reservations,
        'completed_transactions', daily.completed_transactions,
        'completed_item_value', daily.completed_item_value
      ) order by daily.report_date
    ), '[]'::jsonb)
  ) into report
  from daily;

  return report;
end;
$$;

revoke all on function public.admin_earnings_report(integer) from public, anon;
grant execute on function public.admin_earnings_report(integer) to authenticated;

commit;
