-- Fotoğrafta görünmeyen şıkların harfleri ve okurken emin olunmayan yerler.
alter table questions add column missing jsonb not null default '[]', add column unsure jsonb not null default '[]';
-- Kitapçıkta dizilmeye hazır soru sayısı.
alter table pdf_jobs add column ready int not null default 0;
-- İçgörü bir kullanıcının bütün cevaplarını tarih sırasıyla okur.
create index on attempts (user_id, at);
