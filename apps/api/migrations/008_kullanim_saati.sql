-- Uygulama hangi gün ve saatte kullanıldı. Yalnızca yönetim istatistiği içindir, içerik tutmaz. Gün ve saat Türkiye'ye göredir.
create table activity_hours (
  user_id uuid not null references users on delete cascade,
  day date not null,
  hour smallint not null,
  last_at timestamptz not null,
  primary key (user_id, day, hour)
);
create index on activity_hours (day);
-- Ölçümden önceki günler: kullanıcının kayıtlı bir işi olan saatler.
insert into activity_hours (user_id, day, hour, last_at)
select user_id, (at at time zone 'Europe/Istanbul')::date, extract(hour from at at time zone 'Europe/Istanbul'), max(at)
from (
  select id as user_id, created_at as at from users
  union all select user_id, created_at from sessions
  union all select user_id, created_at from questions
  union all select user_id, at from usage_events
  union all select user_id, at from attempts
  union all select user_id, created_at from pdf_jobs
) x where at <= now()
group by 1, 2, 3;
