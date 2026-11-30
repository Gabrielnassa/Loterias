-- Site público: dados legais do rodapé (permissionária CAIXA) e liga/desliga dos prêmios no site.
alter table sites add column razao_social text;
alter table sites add column cnpj text check (cnpj ~ '^[0-9]{14}$');
alter table sites add column mostrar_premios boolean not null default true;
