-- "Foi útil?" nos comunicados: uma avaliação por pessoa (útil ou não), que ela pode trocar ou desfazer.
create table comunicado_avaliacoes (
  comunicado_id bigint not null references comunicados (id) on delete cascade,
  usuario_id    uuid not null references usuarios (id) on delete cascade,
  util          boolean not null,
  em            timestamptz not null default now(),
  primary key (comunicado_id, usuario_id)
);
