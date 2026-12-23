-- "Bilemedim" de bir cevaptır: şık yoktur, yanlış sayılır.
alter table attempts alter column answer drop not null;
