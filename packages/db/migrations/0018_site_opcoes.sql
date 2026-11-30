-- Site público: forma de venda, aviso em destaque, horário estruturado, liga/desliga do site e dos bolões,
-- bolões escondidos um a um, logo da lotérica e origem das visitas (link rastreado ?o=).
alter table sites add column forma_venda text not null default 'ambos' check (forma_venda in ('ambos', 'whatsapp', 'caixa'));
alter table sites add column aviso text check (char_length(aviso) <= 240);
-- "HH:MM-HH:MM" ou "fechado"; null = não informado
alter table sites add column horario_seg_sex text check (horario_seg_sex ~ '^([0-2][0-9]:[0-5][0-9]-[0-2][0-9]:[0-5][0-9]|fechado)$');
alter table sites add column horario_sabado text check (horario_sabado ~ '^([0-2][0-9]:[0-5][0-9]-[0-2][0-9]:[0-5][0-9]|fechado)$');
alter table sites add column horario_domingo text check (horario_domingo ~ '^([0-2][0-9]:[0-5][0-9]-[0-2][0-9]:[0-5][0-9]|fechado)$');
alter table sites add column publicado boolean not null default true;
alter table sites add column mostrar_boloes boolean not null default true;
alter table sites add column boloes_ocultos text[] not null default '{}';
-- logo (PNG, JPEG ou WebP, até 300 KB), servida em /api/site/{slug}/logo e usada nas artes
alter table sites add column logo bytea check (octet_length(logo) <= 307200);
alter table sites add column logo_tipo text check (logo_tipo in ('image/png', 'image/jpeg', 'image/webp'));
alter table sites add column logo_em timestamptz;

alter table site_eventos add column origem text check (origem ~ '^[a-z]{1,4}$');
