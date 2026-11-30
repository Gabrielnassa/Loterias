-- Site público: pixel de anúncios (carrega só depois do "aceito" do visitante, LGPD) e domínio próprio.
alter table sites add column pixel_meta text check (pixel_meta ~ '^[0-9]{6,20}$');
alter table sites add column tag_google text check (tag_google ~ '^(G|AW|GT)-[A-Z0-9]{4,20}$');
-- ex.: bolao.minhaloterica.com.br (o DNS do domínio aponta para o servidor; o HTTPS sai sozinho)
alter table sites add column dominio text unique check (dominio ~ '^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$');
