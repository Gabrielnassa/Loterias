-- Trilha de auditoria da conta: ações sensíveis (login, senha, equipe, lojas, estorno, sobra, exclusão, aprovação).
-- Sem senha/token/hash (filtrados na aplicação). Sai junto com a conta; a pessoa vira null se for excluída.
create table auditoria (
  id         bigserial primary key,
  em         timestamptz not null default now(),
  conta_id   uuid references contas (id) on delete cascade,
  usuario_id uuid references usuarios (id) on delete set null,
  acao       text not null,
  alvo       text,
  detalhes   jsonb not null default '{}'::jsonb
);
create index auditoria_conta_em on auditoria (conta_id, em desc);
create index auditoria_usuario_em on auditoria (usuario_id, em desc);
