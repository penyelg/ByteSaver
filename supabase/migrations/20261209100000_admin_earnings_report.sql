create or replace function public.admin_earnings_report(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  report jsonb;
begin
  if not bytesaver_private.is_administrator() then
    raise exception using errcode = '42501', message = 'Administrator access required.';
  end if;

  if p_days is null or p_days not in (7, 30, 90, 365) then
    raise exception using errcode = '22023', message = 'Choose a supported reporting period.';
  end if;

  with calendar as (
    select (pg_catalog.timezone('Asia/Manila', pg_catalog.now())::date - offsets.day_offset)::date as day
    from pg_catalog.generate_series(0, p_days - 1) as offsets(day_offset)
  ), daily as (
    select
      calendar.day,
      coalesce(pg_catalog.sum(reservation.fee), 0)::numeric(12, 2) as amount,
      pg_catalog.count(reservation.id)::integer as paid_count
    from calendar
    left join public.listing_reservations as reservation
      on reservation.paid_at >= (calendar.day::timestamp at time zone 'Asia/Manila')
      and reservation.paid_at < ((calendar.day + 1)::timestamp at time zone 'Asia/Manila')
      and reservation.status in ('reserved', 'sold')
    group by calendar.day
  )
  select pg_catalog.jsonb_build_object(
    'total', coalesce(pg_catalog.sum(daily.amount), 0),
    'paid_reservations', coalesce(pg_catalog.sum(daily.paid_count), 0),
    'daily', coalesce(
      pg_catalog.jsonb_agg(
        pg_catalog.jsonb_build_object(
          'date', pg_catalog.to_char(daily.day, 'YYYY-MM-DD'),
          'amount', daily.amount,
          'paid_reservations', daily.paid_count
        ) order by daily.day
      ),
      '[]'::jsonb
    )
  )
  into report
  from daily;

  return report;
end;
$$;

revoke all on function public.admin_earnings_report(integer) from public, anon;
grant execute on function public.admin_earnings_report(integer) to authenticated;
