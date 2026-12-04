/**
 * Mural de comunicados: mantido à mão. Quem administra o sistema (e-mails em RADAR_ADMINS) publica;
 * qualquer pessoa logada pode ENVIAR material, que fica pendente até o admin avaliar. Nunca há robô
 * logando em portal de parceiros para copiar circulares.
 */
export const ASSUNTOS_COMUNICADO = ['noticia', 'aviso', 'manual', 'midia'] as const;
export type AssuntoComunicado = (typeof ASSUNTOS_COMUNICADO)[number];
export const NOME_ASSUNTO: Record<AssuntoComunicado, string> = { noticia: 'Notícia', aviso: 'Aviso', manual: 'Manual', midia: 'Mídia' };

/** Admins do sistema pela lista de e-mails (separados por vírgula ou espaço, sem diferenciar maiúsculas). */
export function ehAdmin(email: string | null | undefined, admins: string | null | undefined): boolean {
  if (!email || !admins) return false;
  const lista = admins.split(/[\s,;]+/).map((x) => x.trim().toLowerCase()).filter(Boolean);
  return lista.includes(email.trim().toLowerCase());
}

export interface EntradaComunicado {
  titulo: string;
  resumo: string;
  corpo?: string | null;
  assunto: string;
  link?: string | null;
}

export function validarComunicado(e: EntradaComunicado): { ok: true; valor: { titulo: string; resumo: string; corpo: string | null; assunto: AssuntoComunicado; link: string | null } } | { ok: false; erro: string } {
  const titulo = (e.titulo ?? '').trim();
  const resumo = (e.resumo ?? '').trim();
  if (titulo.length < 4 || titulo.length > 160) return { ok: false, erro: 'título entre 4 e 160 caracteres' };
  if (resumo.length < 10 || resumo.length > 600) return { ok: false, erro: 'resumo entre 10 e 600 caracteres' };
  if (!(ASSUNTOS_COMUNICADO as readonly string[]).includes(e.assunto)) return { ok: false, erro: 'assunto inválido' };
  const link = (e.link ?? '').trim();
  if (link && !/^https:\/\/[^\s]+$/.test(link)) return { ok: false, erro: 'o link precisa começar com https://' };
  const corpo = (e.corpo ?? '').trim();
  if (corpo.length > 20000) return { ok: false, erro: 'texto longo demais (até 20 mil caracteres)' };
  return { ok: true, valor: { titulo, resumo, corpo: corpo || null, assunto: e.assunto as AssuntoComunicado, link: link || null } };
}

/** Selo "novo": publicado nos últimos 7 dias. */
export function comunicadoNovo(publicadoEm: Date | null, agora: Date, dias = 7): boolean {
  return !!publicadoEm && agora.getTime() - publicadoEm.getTime() <= dias * 86_400_000;
}

/**
 * "Foi útil?": o valor do botão vira true (útil), false (não útil) ou null (desfazer); qualquer outra coisa é inválida
 * (undefined).
 */
export function lerAvaliacaoComunicado(valor: string | null | undefined): boolean | null | undefined {
  if (valor === 'util') return true;
  if (valor === 'nao-util') return false;
  if (valor === 'limpar') return null;
  return undefined;
}

/** Anexo do comunicado (PDF ou imagem): o tipo vem da assinatura do arquivo, nunca da extensão nem do navegador. */
export const TIPOS_ANEXO = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'] as const;
export type TipoAnexo = (typeof TIPOS_ANEXO)[number];
export const ANEXO_MAX_BYTES = 5 * 1024 * 1024;
const EXTENSAO: Record<TipoAnexo, string> = { 'application/pdf': 'pdf', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };

export function tipoDoAnexo(b: Uint8Array): TipoAnexo | null {
  const txt = (i: number, n: number) => String.fromCharCode(...b.slice(i, i + n));
  if (b.length > 5 && txt(0, 5) === '%PDF-') return 'application/pdf';
  if (b.length > 8 && b[0] === 0x89 && txt(1, 3) === 'PNG') return 'image/png';
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length > 12 && txt(0, 4) === 'RIFF' && txt(8, 4) === 'WEBP') return 'image/webp';
  return null;
}

/** Nome mostrado e usado no download: sem pasta, sem caracteres de controle, até 100 letras, com a extensão do tipo real. */
export function nomeDoAnexo(nome: string | null | undefined, tipo: TipoAnexo): string {
  const base = (nome ?? '').split(/[\\/]/).pop()!.replace(/[\u0000-\u001f\u007f"<>|*?:]/g, '').replace(/\s+/g, ' ').trim();
  const semExt = base.replace(/\.[a-z0-9]{1,5}$/i, '').slice(0, 90).trim() || 'anexo';
  return `${semExt}.${EXTENSAO[tipo]}`;
}

export function validarAnexo(bytes: Uint8Array, nome: string | null | undefined): { ok: true; valor: { tipo: TipoAnexo; nome: string; tamanho: number } } | { ok: false; erro: string } {
  if (!bytes.length) return { ok: false, erro: 'o anexo está vazio' };
  if (bytes.length > ANEXO_MAX_BYTES) return { ok: false, erro: 'anexo grande demais (até 5 MB)' };
  const tipo = tipoDoAnexo(bytes);
  if (!tipo) return { ok: false, erro: 'o anexo precisa ser PDF, PNG, JPEG ou WebP' };
  return { ok: true, valor: { tipo, nome: nomeDoAnexo(nome, tipo), tamanho: bytes.length } };
}
