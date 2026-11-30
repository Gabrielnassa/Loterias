-- Mural de comunicados (mantido à mão): admin publica; quem está logado envia material para avaliação.
create table comunicados (
  id           bigserial primary key,
  titulo       text not null,
  resumo       text not null,
  corpo        text,
  assunto      text not null check (assunto in ('noticia', 'aviso', 'manual', 'midia')),
  link         text check (link ~ '^https://'),
  situacao     text not null default 'pendente' check (situacao in ('pendente', 'publicado', 'recusado')),
  enviado_por  uuid references usuarios (id) on delete set null,
  criado_em    timestamptz not null default now(),
  publicado_em timestamptz
);
create index comunicados_publicados on comunicados (publicado_em desc) where situacao = 'publicado';
