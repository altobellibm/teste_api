-- Up Migration
create extension if not exists "uuid-ossp";

alter table dmarca 
add column if not exists logo_new uuid null;

update dmarca
set logo_new = logo::uuid
where logo is not null;

alter table dmarca
drop column if exists logo;

alter table dmarca
rename column logo_new to logo;

alter table dmarca add constraint fk_blob_logo foreign key (logo) references fsb.blob_content (id);
-- Down Migration