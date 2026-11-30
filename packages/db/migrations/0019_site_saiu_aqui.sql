-- Site público: destaque "Saiu aqui!" (lista oficial de ganhadores da CAIXA + bolões premiados da loja) por prazo.
alter table sites add column saiu_aqui_dias smallint not null default 30 check (saiu_aqui_dias in (0, 7, 15, 30, 60, 90));
