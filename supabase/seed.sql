-- seed.sql — local development seed (`npx supabase db reset`).
-- The same rows are inserted by migrations/0001_foundation.sql so they also
-- reach the hosted project. Safe to run more than once.

insert into public.jurisdictions (code, name, level, has_regions, coverage, sort_order)
values
  ('NG', 'Nigeria',        'country', true,  'partial',     1),
  ('GB', 'United Kingdom', 'country', true,  'coming_soon', 2),
  ('DE', 'Germany',        'country', false, 'coming_soon', 3)
on conflict (code) do nothing;

insert into public.jurisdictions (parent_id, code, name, level, coverage, sort_order)
select parent.id, v.code, v.name, 'region', v.coverage::public.coverage_level, v.sort_order
from (
  values
    ('NG', 'NG-LA',  'Lagos State',               'partial',     1),
    ('NG', 'NG-FC',  'Federal Capital Territory', 'coming_soon', 2),
    ('NG', 'NG-OG',  'Ogun State',                'coming_soon', 3),
    ('NG', 'NG-OY',  'Oyo State',                 'coming_soon', 4),
    ('NG', 'NG-RI',  'Rivers State',              'coming_soon', 5),
    ('GB', 'GB-EAW', 'England & Wales',           'coming_soon', 1),
    ('GB', 'GB-SCT', 'Scotland',                  'coming_soon', 2),
    ('GB', 'GB-NIR', 'Northern Ireland',          'coming_soon', 3)
) as v (parent_code, code, name, coverage, sort_order)
join public.jurisdictions parent on parent.code = v.parent_code
on conflict (code) do nothing;
