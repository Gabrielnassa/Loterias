-- Financeiro MKP: correção manual da sobra no fechamento (cotas "em pagamento" que o coletor não vê
-- resolverem). O coletor nunca mexe nela; vale no lugar de sobra_final quando preenchida.
alter table boloes add column sobra_corrigida integer check (sobra_corrigida >= 0);
alter table boloes add column sobra_corrigida_em timestamptz;
