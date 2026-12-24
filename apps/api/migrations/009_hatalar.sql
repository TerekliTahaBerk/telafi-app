-- Uygulamada ve sunucuda çıkan hatalar. Aynı hata tek satırdır; kaç kişide, hangi gün ve sürümde çıktığı ayrı durur.
create table errors (
  id uuid primary key default gen_random_uuid(),
  fingerprint text not null unique,
  source text not null check (source in ('app', 'server')),
  kind text not null,
  place text not null,
  message text not null,
  stack text not null,
  first_at timestamptz not null,
  last_at timestamptz not null
);
create table error_hits (
  error_id uuid not null references errors on delete cascade,
  day date not null,
  user_id uuid references users on delete cascade,
  version text not null,
  os text not null,
  n int not null,
  last_at timestamptz not null,
  unique nulls not distinct (error_id, day, user_id, version, os)
);
create index on error_hits (day);
create index on error_hits (user_id);
