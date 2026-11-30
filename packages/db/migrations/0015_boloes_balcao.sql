-- Bolões de BALCÃO no site: Bolão CAIXA registrado no terminal (TFL) que não foi para o Marketplace.
-- O site só reserva pelo WhatsApp; a cota só vale depois da confirmação na loja. Bolão informal: nunca.
create table boloes_balcao (
  id                    bigserial primary key,
  loterica_id           bigint not null references lotericas (id),
  modalidade_id         smallint not null references modalidades (id),
  concurso              integer not null check (concurso > 0),
  jogos                 integer not null check (jogos > 0),
  numeros               integer not null check (numeros > 0),
  cotas_total           integer not null check (cotas_total > 0),
  cotas_disponiveis     integer not null check (cotas_disponiveis >= 0 and cotas_disponiveis <= cotas_total),
  valor_cota            numeric(10, 2) not null,  -- sem tarifa
  sorteio_em            timestamptz not null,
  registrado_no_terminal boolean not null check (registrado_no_terminal),
  ativo                 boolean not null default true,
  criado_em             timestamptz not null default now(),
  atualizado_em         timestamptz not null default now()
);
create index boloes_balcao_loterica on boloes_balcao (loterica_id, sorteio_em);
