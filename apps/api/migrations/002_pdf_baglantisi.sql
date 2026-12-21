-- PDF bağlantısı artık APP_SECRET ile imzalanıyor; saklanan özet gereksiz.
alter table pdf_jobs drop column token_hash;
-- İçgörü cümlesi yazılamadıysa bir saat sonra yeniden denensin diye son deneme zamanı.
alter table insights add column tried_at timestamptz not null default now();
