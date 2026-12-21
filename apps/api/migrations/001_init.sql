create table users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  locale text not null default 'tr',
  time_zone text not null default 'Europe/Istanbul',
  birth_year int,
  exam text,
  track text,
  app_account_token uuid not null unique default gen_random_uuid(),
  is_reviewer boolean not null default false,
  created_at timestamptz not null default now()
);

create table login_codes (
  id bigint generated always as identity primary key,
  email text not null,
  code_hash text not null,
  attempts int not null default 0,
  used_at timestamptz,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index on login_codes (email, created_at desc);

create table rate_events (
  key text not null,
  at timestamptz not null default now()
);
create index on rate_events (key, at);

create table sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users on delete cascade,
  token_hash text not null unique,
  created_at timestamptz not null default now(),
  last_used_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index on sessions (user_id);

create table guardian_consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users on delete cascade,
  guardian_email text not null,
  token_hash text not null unique,
  text_version text not null,
  requested_at timestamptz not null default now(),
  approved_at timestamptz,
  revoked_at timestamptz
);
create index on guardian_consents (user_id, requested_at desc);

create table ai_consents (
  id bigint generated always as identity primary key,
  user_id uuid not null references users on delete cascade,
  text_version text not null,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz
);
create unique index ai_consents_one_active on ai_consents (user_id) where revoked_at is null;

create table questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users on delete cascade,
  client_id uuid not null,
  status text not null default 'queued' check (status in ('queued','reading','review','failed','active')),
  failure text,
  photo_key text,
  figure_key text,
  exam text,
  topic_id text,
  text text not null default '',
  options jsonb not null default '[]',
  math jsonb not null default '{}',
  has_figure boolean not null default false,
  figure_box jsonb,
  confidence real,
  your_answer text,
  correct_answer text,
  reason text,
  note text not null default '',
  explanation text,
  hint text,
  explanation_status text not null default 'none',
  stage int not null default 0,
  filled boolean not null default false,
  due_on date,
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, client_id)
);
create index on questions (user_id, status, created_at desc);

create table attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references users on delete cascade,
  question_id uuid not null references questions on delete cascade,
  client_id uuid not null,
  answer text not null,
  correct boolean not null,
  at timestamptz not null,
  unique (user_id, client_id)
);
create index on attempts (question_id, at);

-- Aylık hak. Soru silinse de kullanılan hak geri gelmez; başarısız okuma satır bırakmaz.
create table usage_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references users on delete cascade,
  kind text not null check (kind in ('question','pdf')),
  ref uuid not null,
  at timestamptz not null default now(),
  unique (kind, ref)
);
create index on usage_events (user_id, kind, at);

-- Maliyet ölçümü. İçerik tutulmaz.
create table ai_calls (
  id bigint generated always as identity primary key,
  user_id uuid references users on delete cascade,
  kind text not null,
  model text not null,
  input_tokens int not null,
  output_tokens int not null,
  cache_read_tokens int not null default 0,
  cache_write_tokens int not null default 0,
  cost_usd numeric(12,6) not null,
  ok boolean not null,
  at timestamptz not null default now()
);

create table insights (
  user_id uuid not null references users on delete cascade,
  week_start date not null,
  locale text not null,
  stats_hash text not null,
  sentence text,
  subjects jsonb not null default '[]',
  created_at timestamptz not null default now(),
  primary key (user_id, week_start, locale)
);

create table pdf_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users on delete cascade,
  question_ids uuid[] not null,
  answer_key boolean not null,
  work_space boolean not null,
  locale text not null,
  status text not null default 'queued' check (status in ('queued','done','failed')),
  file_key text,
  token_hash text unique,
  expires_at timestamptz,
  emailed_at timestamptz,
  created_at timestamptz not null default now()
);
create index on pdf_jobs (user_id, created_at desc);

create table subscriptions (
  original_transaction_id text primary key,
  user_id uuid not null references users on delete cascade,
  product_id text not null,
  environment text not null,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  auto_renew boolean not null default true,
  signed_at timestamptz not null,
  updated_at timestamptz not null default now()
);
create index on subscriptions (user_id);

create table store_notifications (
  uuid text primary key,
  type text not null,
  subtype text,
  original_transaction_id text,
  received_at timestamptz not null default now()
);
