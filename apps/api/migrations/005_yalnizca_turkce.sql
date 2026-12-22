-- Uygulama yalnızca Türkçe; dil artık saklanmaz.
alter table users drop column locale;
alter table pdf_jobs drop column locale;
delete from insights where locale <> 'tr';
alter table insights drop column locale cascade;
alter table insights add primary key (user_id, week_start);
