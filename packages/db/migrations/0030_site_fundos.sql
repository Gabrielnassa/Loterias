-- Site público: mais fundos próprios do topo (bolas, trevos, confete, faixas). CSS do próprio sistema; param com
-- "reduzir movimento" no aparelho do visitante.
alter table sites drop constraint if exists sites_fundo_check;
alter table sites add constraint sites_fundo_check
  check (fundo in ('liso', 'ondas', 'brilho', 'pontos', 'bolas', 'trevos', 'confete', 'faixas'));
