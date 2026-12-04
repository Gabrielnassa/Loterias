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
