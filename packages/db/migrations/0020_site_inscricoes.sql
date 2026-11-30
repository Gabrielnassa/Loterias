-- Site público: aviso de bolão novo por Web Push para quem pediu no site (anônimo: só a inscrição do navegador).
create table site_inscricoes (
  id          bigserial primary key,
  site_id     bigint not null references sites (id) on delete cascade,
  endpoint    text not null unique check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  p256dh      text not null check (char_length(p256dh) <= 200),
  auth        text not null check (char_length(auth) <= 100),
  criado_em   timestamptz not null default now(),
  enviado_em  timestamptz
);
create index site_inscricoes_site on site_inscricoes (site_id);

-- a loja pode desligar; o último aviso mandado (no máximo 1 a cada 3 h)
alter table sites add column avisos_visitantes boolean not null default true;
alter table sites add column visitantes_avisados_em timestamptz;
