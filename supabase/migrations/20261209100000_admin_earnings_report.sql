create or replace function public.admin_earnings_report(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  report_days integer := greatest(1, least(coalesce(p_days, 30), 365));
  report jsonb;
  local_today date := (now() at time zone 'Asia/Manila')::date;
begin
  if auth.uid() is null or not bytesaver_private.is_administrator() then
    raise exception 'Administrator access is required.';
  end if;

  with daily as (
    select
      calendar.day::date as report_date,
      coalesce(sum(reservation.fee), 0)::numeric(12, 2) as amount,
      count(reservation.id)::integer as paid_count
    from generate_series(
      (local_today - (report_days - 1))::timestamp,
      local_today::timestamp,
      interval '1 day'
    ) as calendar(day)
    left join public.listing_reservations as reservation
      on reservation.paid_at >= (calendar.day::date::timestamp at time zone 'Asia/Manila')
      and reservation.paid_at < ((calendar.day::date + 1)::timestamp at time zone 'Asia/Manila')
      and reservation.status in ('reserved', 'sold')
    group by calendar.day::date
  )
  select jsonb_build_object(
    'total', coalesce(sum(daily.amount), 0),
    'paid_reservations', coalesce(sum(daily.paid_count), 0),
    'daily', coalesce(jsonb_agg(
      jsonb_build_object(
        'date', to_char(daily.report_date, 'YYYY-MM-DD'),
        'amount', daily.amount,
        'paid_reservations', daily.paid_count
      ) order by daily.report_date
    ), '[]'::jsonb)
  ) into report
  from daily;

  return report;
end;
$$;

revoke all on function public.admin_earnings_report(integer) from public, anon;
grant execute on function public.admin_earnings_report(integer) to authenticated;
