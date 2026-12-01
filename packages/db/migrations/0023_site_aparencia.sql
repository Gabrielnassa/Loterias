-- Site público: quais premiados destacar, fundo do topo (liso ou animado, CSS próprio) e foto da fachada da loja.
alter table sites add column premiados_modo text not null default 'auto' check (premiados_modo in ('auto', 'maiores', 'recentes'));
alter table sites add column fundo text not null default 'liso' check (fundo in ('liso', 'ondas', 'brilho', 'pontos'));
-- foto da fachada (PNG, JPEG ou WebP, até 600 KB), servida em /api/site/{slug}/fachada, no topo do site
alter table sites add column fachada bytea check (octet_length(fachada) <= 614400);
alter table sites add column fachada_tipo text check (fachada_tipo in ('image/png', 'image/jpeg', 'image/webp'));
alter table sites add column fachada_em timestamptz;
