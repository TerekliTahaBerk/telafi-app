-- Günlük satış sayacı. Kişiye ya da işleme bağlı hiçbir bilgi yoktur; tutar, liranın binde biridir.
create table store_days (
  day date not null,
  event text not null,
  product_id text not null,
  n int not null default 0,
  paid bigint not null default 0,
  primary key (day, event, product_id)
);
-- Sayaçtan önceki ilk satışlar. O güne kadar Türkiye'de tek fiyat vardı: 99,99 ve 599,99 TL.
insert into store_days (day, event, product_id, n, paid)
select (n.received_at at time zone 'Europe/Istanbul')::date, 'new', s.product_id, count(*), count(*) * case when s.product_id like '%.yillik' then 599990 else 99990 end
from store_notifications n join subscriptions s using (original_transaction_id)
where s.environment = 'Production' and n.type = 'SUBSCRIBED'
group by 1, 3;

create table summary_mails (
  day date primary key,
  sent_at timestamptz not null default now()
);
