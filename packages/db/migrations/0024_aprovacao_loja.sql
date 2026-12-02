-- Aprovação manual da lotérica por um administrador (prompt mestre v2). verificada_em = aprovada em.
alter table conta_lojas add column recusada_em timestamptz;
alter table conta_lojas add column recusa_motivo text;
alter table conta_lojas add column decidida_por text;
create index conta_lojas_pendentes on conta_lojas (criado_em) where verificada_em is null and recusada_em is null;
