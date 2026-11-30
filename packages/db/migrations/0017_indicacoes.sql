-- Indicação: quem indicou ganha 1 mês grátis quando a conta indicada paga a 1ª mensalidade.
alter table contas add column codigo_indicacao text unique check (codigo_indicacao ~ '^[A-HJ-NP-Z2-9]{8}$');
create table indicacoes (
  id               bigserial primary key,
  conta_indicadora uuid not null references contas (id) on delete cascade,
  conta_indicada   uuid not null unique references contas (id) on delete cascade,
  criado_em        timestamptz not null default now(),
  recompensada_em  timestamptz,
  check (conta_indicadora <> conta_indicada)
);
create index indicacoes_indicadora on indicacoes (conta_indicadora);
