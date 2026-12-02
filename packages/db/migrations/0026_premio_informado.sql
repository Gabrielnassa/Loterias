-- Prêmio do próximo concurso informado à mão enquanto a CAIXA não publica o estimado (vale só até o oficial).
alter table concursos add column premio_informado numeric(16, 2);
alter table concursos add column premio_informado_em timestamptz;
alter table concursos add column premio_informado_por text;
