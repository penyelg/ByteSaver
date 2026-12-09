begin;

create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;

do $$
declare
  trgm_schema text;
  search_column text;
  index_name text;
begin
  select n.nspname into trgm_schema
  from pg_extension e
  join pg_namespace n on n.oid = e.extnamespace
  where e.extname = 'pg_trgm';

  foreach search_column in array array['brand', 'model', 'description', 'category', 'condition'] loop
    index_name := 'listings_' || search_column || '_trgm_idx';
    execute format(
      'create index if not exists %I on public.listings using gin (%I %I.gin_trgm_ops) where moderation_status = %L',
      index_name, search_column, trgm_schema, 'approved'
    );
  end loop;
end;
$$;

commit;
