-- Anexo do comunicado (PDF ou imagem, até 5 MB): o tipo é conferido pela assinatura do arquivo antes de gravar.
alter table comunicados
  add column anexo bytea,
  add column anexo_tipo text check (anexo_tipo in ('application/pdf', 'image/png', 'image/jpeg', 'image/webp')),
  add column anexo_nome text,
  add column anexo_tamanho integer check (anexo_tamanho between 1 and 5242880),
  add constraint comunicados_anexo_completo check ((anexo is null) = (anexo_tipo is null) and (anexo is null) = (anexo_nome is null));
