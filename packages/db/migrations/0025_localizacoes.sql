-- Localização das lotéricas informada por cada conta (a vitrine não traz endereço): concorrentes por distância.
create table conta_localizacoes (
  conta_id        uuid not null references contas (id) on delete cascade,
  loterica_codigo text not null,
  lat             double precision not null check (lat between -34.5 and 6),
  lng             double precision not null check (lng between -74.5 and -28),
  atualizado_em   timestamptz not null default now(),
  primary key (conta_id, loterica_codigo)
);
