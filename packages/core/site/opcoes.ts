import { partesSP } from '../tempo/fuso';

/**
 * Opções do site público da lotérica: horário de funcionamento estruturado (e "aberto agora"), forma de
 * venda (WhatsApp, CAIXA ou ambos), aviso em destaque, bolões escondidos e origem das visitas por link
 * rastreado (`?o=wa`). Nada aqui identifica o visitante.
 */

// ---------------------------------------------------------------------------------------------
// Horário de funcionamento

/** "HH:MM-HH:MM" ou "fechado"; null = não informado. */
export type FaixaHorario = string | null;

export interface HorariosLoja {
  /** Segunda a sexta. */
  segSex: FaixaHorario;
  sabado: FaixaHorario;
  /** Domingo e feriados. */
  domingo: FaixaHorario;
}

const hhmm = (h: number, m: number) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

/**
 * Aceita "8-18", "08:00-18:00", "8h às 18h", "8h30 a 17h", "fechado"; devolve "08:00-18:00", "fechado" ou null (vazio).
 * Erro se não entender ou se o fim não vier depois do início.
 */
export function normalizarFaixaHorario(v: string | null | undefined): FaixaHorario {
  const t = (v ?? '').trim().toLowerCase();
  if (!t) return null;
  if (/^(fechad[oa]|não abre|nao abre|-)$/.test(t)) return 'fechado';
  const m = /^(\d{1,2})(?:[:h](\d{2})?)?\s*h?\s*(?:-|–|a|às|as|até|ate)\s*(\d{1,2})(?:[:h](\d{2})?)?\s*h?$/.exec(t);
  if (!m) throw new Error(`horário inválido: "${v}" (use 08:00-18:00 ou "fechado")`);
  const [h1, m1, h2, m2] = [Number(m[1]), Number(m[2] ?? 0), Number(m[3]), Number(m[4] ?? 0)];
  if (h1 > 23 || h2 > 24 || m1 > 59 || m2 > 59 || (h2 === 24 && m2 > 0)) throw new Error(`horário inválido: "${v}"`);
  if (h2 * 60 + m2 <= h1 * 60 + m1) throw new Error(`horário inválido: "${v}" (o fim precisa ser depois do início)`);
  return `${hhmm(h1, m1)}-${hhmm(h2, m2)}`;
}

const minutos = (s: string) => {
  const [h, m] = s.split(':').map(Number);
  return h! * 60 + m!;
};
const legivel = (f: string) => f.replace('-', ' às ').replace(/:00/g, 'h').replace(/(\d{2}):(\d{2})/g, '$1h$2');

/** "Seg a sex 8h às 18h · Sáb 8h às 13h · Dom e feriados fechado"; null se nada informado. */
export function textoHorarios(h: HorariosLoja): string | null {
  const partes: string[] = [];
  if (h.segSex) partes.push(`Seg a sex ${h.segSex === 'fechado' ? 'fechado' : legivel(h.segSex)}`);
  if (h.sabado) partes.push(`Sáb ${h.sabado === 'fechado' ? 'fechado' : legivel(h.sabado)}`);
  if (h.domingo) partes.push(`Dom e feriados ${h.domingo === 'fechado' ? 'fechado' : legivel(h.domingo)}`);
  return partes.length ? partes.join(' · ') : null;
}

const faixaDoDia = (h: HorariosLoja, isodow: number): FaixaHorario => (isodow === 7 ? h.domingo : isodow === 6 ? h.sabado : h.segSex);

export interface EstadoLoja {
  aberto: boolean;
  /** "fecha às 18h" / "abre às 8h" / "abre seg às 8h"; null se não dá para dizer. */
  texto: string;
}

/**
 * Aberto agora (horário de São Paulo)? Feriado não é conhecido: vale o dia da semana (o site avisa
 * "Dom e feriados"). null se o dia de hoje não foi informado.
 */
export function estadoDaLoja(h: HorariosLoja, agora: Date): EstadoLoja | null {
  const p = partesSP(agora);
  const hoje = faixaDoDia(h, p.isodow);
  if (!hoje) return null;
  const agoraMin = p.hora * 60 + p.minuto;
  if (hoje !== 'fechado') {
    const [ini, fim] = hoje.split('-') as [string, string];
    if (agoraMin >= minutos(ini) && agoraMin < minutos(fim)) return { aberto: true, texto: `aberto agora · fecha às ${legivel(fim)}` };
    if (agoraMin < minutos(ini)) return { aberto: false, texto: `fechado agora · abre hoje às ${legivel(ini)}` };
  }
  const NOMES = ['', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
  for (let i = 1; i <= 7; i++) {
    const d = ((p.isodow - 1 + i) % 7) + 1;
    const f = faixaDoDia(h, d);
    if (f && f !== 'fechado') return { aberto: false, texto: `fechado agora · abre ${i === 1 ? 'amanhã' : NOMES[d]} às ${legivel(f.split('-')[0]!)}` };
  }
  return { aberto: false, texto: 'fechado agora' };
}

/** schema.org openingHours ("Mo-Fr 08:00-18:00"); dias fechados ou não informados ficam de fora. */
export function openingHoursSchema(h: HorariosLoja): string[] {
  const out: string[] = [];
  if (h.segSex && h.segSex !== 'fechado') out.push(`Mo-Fr ${h.segSex}`);
  if (h.sabado && h.sabado !== 'fechado') out.push(`Sa ${h.sabado}`);
  if (h.domingo && h.domingo !== 'fechado') out.push(`Su ${h.domingo}`);
  return out;
}

// ---------------------------------------------------------------------------------------------
// Forma de venda, aviso e bolões escondidos

export type FormaVenda = 'ambos' | 'whatsapp' | 'caixa';
export const FORMAS_VENDA: readonly FormaVenda[] = ['ambos', 'whatsapp', 'caixa'];
export const NOME_FORMA_VENDA: Record<FormaVenda, string> = {
  ambos: 'WhatsApp e site da CAIXA',
  whatsapp: 'Só pelo WhatsApp (reserva na loja)',
  caixa: 'Só pelo site da CAIXA',
};
export const ehFormaVenda = (v: unknown): v is FormaVenda => typeof v === 'string' && (FORMAS_VENDA as readonly string[]).includes(v);

/** Quais botões aparecem. Sem número de WhatsApp, o pedido pela loja não existe: vale a CAIXA. */
export function canaisDeVenda(forma: FormaVenda, temWhatsapp: boolean): { whatsapp: boolean; caixa: boolean } {
  const whatsapp = temWhatsapp && forma !== 'caixa';
  return { whatsapp, caixa: forma !== 'whatsapp' || !whatsapp };
}

export const AVISO_MAX = 240;

/** Aviso em destaque no topo do site: uma linha de texto simples (sem HTML), até 240 caracteres. */
export function normalizarAviso(v: string | null | undefined): string | null {
  const t = (v ?? '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim();
  if (!t) return null;
  if (t.length > AVISO_MAX) throw new Error(`aviso com mais de ${AVISO_MAX} caracteres`);
  return t;
}

/** Bolões que aparecem no site: todos menos os escondidos (ou nenhum, se a loja escondeu todos). */
export function boloesVisiveis<T extends { id: string }>(boloes: readonly T[], o: { mostrarBoloes: boolean; ocultos: readonly string[] }): T[] {
  if (!o.mostrarBoloes) return [];
  const ocultos = new Set(o.ocultos);
  return boloes.filter((b) => !ocultos.has(b.id));
}

// ---------------------------------------------------------------------------------------------
// Origem das visitas (link rastreado)

export const ORIGENS_VISITA = { wa: 'WhatsApp', ig: 'Instagram', fb: 'Facebook', tt: 'TikTok', g: 'Google', qr: 'QR code / adesivo', yt: 'YouTube', em: 'E-mail' } as const;
export type OrigemVisita = keyof typeof ORIGENS_VISITA;

/** `?o=wa` → 'wa'; desconhecida ou vazia = null (conta como "direto/outros"). */
export function normalizarOrigem(v: string | null | undefined): OrigemVisita | null {
  const t = (v ?? '').trim().toLowerCase();
  return t in ORIGENS_VISITA ? (t as OrigemVisita) : null;
}

/** Link do site com a origem, para colar na bio, no status do WhatsApp etc. */
export function linkComOrigem(url: string, origem: OrigemVisita): string {
  return `${url}${url.includes('?') ? '&' : '?'}o=${origem}`;
}

/** Quais bolões premiados da loja o site destaca: automático (3 maiores + recentes), os maiores ou os mais recentes. */
export type ModoPremiados = 'auto' | 'maiores' | 'recentes';
export const MODOS_PREMIADOS: readonly ModoPremiados[] = ['auto', 'maiores', 'recentes'];
export const NOME_MODO_PREMIADOS: Record<ModoPremiados, string> = { auto: 'Automático (3 maiores e os mais recentes)', maiores: 'Os 3 maiores', recentes: 'Os 7 mais recentes' };
export const ehModoPremiados = (v: unknown): v is ModoPremiados => typeof v === 'string' && (MODOS_PREMIADOS as readonly string[]).includes(v);

export function escolherPremiados<T extends { premio: number; data: string }>(premiados: readonly T[], modo: ModoPremiados): T[] {
  const recentes = [...premiados].sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : b.premio - a.premio));
  const maiores = [...premiados].sort((a, b) => b.premio - a.premio || (a.data < b.data ? 1 : -1));
  if (modo === 'maiores') return maiores.slice(0, 3);
  if (modo === 'recentes') return recentes.slice(0, 7);
  const top = maiores.slice(0, 3);
  return [...top, ...recentes.filter((p) => !top.includes(p))].slice(0, 6);
}

/** Fundo do topo do site: liso ou um dos fundos animados próprios (CSS; param com "reduzir movimento"). */
export type FundoSite = 'liso' | 'ondas' | 'brilho' | 'pontos' | 'bolas' | 'trevos' | 'confete' | 'faixas';
export const FUNDOS_SITE: readonly FundoSite[] = ['liso', 'ondas', 'brilho', 'pontos', 'bolas', 'trevos', 'confete', 'faixas'];
export const NOME_FUNDO_SITE: Record<FundoSite, string> = {
  liso: 'Liso',
  ondas: 'Ondas suaves',
  brilho: 'Brilho em movimento',
  pontos: 'Pontos flutuando',
  bolas: 'Bolas subindo',
  trevos: 'Trevos',
  confete: 'Confete',
  faixas: 'Faixas diagonais',
};
export const ehFundoSite = (v: unknown): v is FundoSite => typeof v === 'string' && (FUNDOS_SITE as readonly string[]).includes(v);
