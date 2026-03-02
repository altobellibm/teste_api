-- up migration
create index idx_canal_fts on dcanal using gin(to_tsvector('portuguese', veiculo));

alter table dcanal 
add column if not exists logo_new uuid null;

update dcanal
set logo_new = logo::uuid
where logo is not null;

alter table dcanal
drop column if exists logo;

alter table dcanal
rename column logo_new to logo;

alter table dcanal add constraint fk_blob_logo foreign key (logo) references fsb.blob_content (id);

-- down migration
drop index if exists idx_canal_fts;