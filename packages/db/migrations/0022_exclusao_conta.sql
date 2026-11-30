-- LGPD: "Excluir minha conta". O pedido bloqueia na hora (sessões encerradas, login recusado) e o worker apaga
-- em até 30 dias (a pessoa e as contas em que ela era a única pessoa, com o site das lojas que ficarem sem conta).
alter table usuarios add column exclusao_pedida_em timestamptz;
create index usuarios_exclusao on usuarios (exclusao_pedida_em) where exclusao_pedida_em is not null;
