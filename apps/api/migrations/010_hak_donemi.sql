-- Aylık hak artık ayın birinde değil, kişinin kendi gününde yenilenir.

-- Süren abonelik döneminin başı. Eski kayıtlarda bitişten geri sayılır; bundan sonra Apple'ın bildirdiği alım anı yazılır.
alter table subscriptions add column started_at timestamptz not null default now();
update subscriptions set started_at = expires_at - case when product_id like '%.yillik' then interval '1 year' else interval '1 month' end;

-- Başlangıçtan aydan aya sayılan ve `at` anını içine alan dönem. Kısa ayda ayın son gününe gelir, sonraki uzun ayda kendi gününe döner.
create function quota_period(anchor timestamptz, at timestamptz) returns table (from_at timestamptz, next_at timestamptz)
language sql immutable as $$
  select (a + make_interval(months => k)) at time zone 'Europe/Istanbul', (a + make_interval(months => k + 1)) at time zone 'Europe/Istanbul'
  from (select a, m - (a + make_interval(months => m) > n)::int as k
    from (select a, n, ((extract(year from n) - extract(year from a)) * 12 + extract(month from n) - extract(month from a))::int as m
      from (select anchor at time zone 'Europe/Istanbul' as a, at at time zone 'Europe/Istanbul' as n) t) d) p
$$;

-- Her kullanıcının planı ve hakkının dönemi. Plus'ta dönem alındığı an, ücretsizde kayıt gününün başında başlar; biten Plus'tan sonra ücretsiz hak bittiği an başlar.
create view plans as
select u.id as user_id, s.product_id, s.environment, s.expires_at, s.auto_renew, s.started_at, q.from_at, q.next_at
from users u
left join lateral (
  select product_id, environment, expires_at, auto_renew, started_at from subscriptions
  where user_id = u.id and revoked_at is null and expires_at > now()
  order by environment = 'Production' desc, expires_at desc limit 1) s on true
cross join lateral quota_period(coalesce(s.started_at, greatest(
  date_trunc('day', u.created_at at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul',
  (select max(least(expires_at, revoked_at)) from subscriptions where user_id = u.id))), now()) q;
