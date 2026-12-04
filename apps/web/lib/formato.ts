/** Formatação para a interface (sem depender do core: pode ir para componentes de cliente). */
const FUSO = 'America/Sao_Paulo';
const hora = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
const horaMin = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const dataCurta = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, day: '2-digit', month: '2-digit' });
const dataLonga = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const inteiro = new Intl.NumberFormat('pt-BR');

export const fmtHora = (d: Date | string) => hora.format(new Date(d));
/** Hora sem segundos ("20:00"), para horários marcados (sorteio, fechamento). */
export const fmtHoraMin = (d: Date | string) => horaMin.format(new Date(d));
export const fmtDataCurta = (d: Date | string) => dataCurta.format(typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(`${d}T15:00:00Z`) : new Date(d));
export const fmtDataLonga = (d: Date | string) => dataLonga.format(new Date(d));
/** Negativo com o sinal de menos tipográfico (−): o hífen deixava o navegador quebrar a linha entre o sinal e o valor. */
export const fmtMoeda = (v: number) => moeda.format(v).replace('-', '\u2212');
/**
 * Dinheiro abreviado para indicadores estreitos: "R$ 850 mi", "R$ 3,92 mi", "R$ 48,7 mil"; abaixo de R$ 10 mil, o
 * valor inteiro. O valor completo vai no `title` do indicador.
 */
export function fmtMoedaCurta(v: number): string {
  const a = Math.abs(v);
  const sinal = v < 0 ? '\u2212' : '';
  const num = (x: number) => {
    const casas = x < 10 ? 2 : x < 100 ? 1 : 0;
    return x.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: casas });
  };
  if (a >= 1e9) return `${sinal}R$ ${num(a / 1e9)} bi`;
  if (a >= 1e6) return `${sinal}R$ ${num(a / 1e6)} mi`;
  if (a >= 1e4) return `${sinal}R$ ${num(a / 1e3)} mil`;
  return fmtMoeda(v);
}
export const fmtInt = (v: number) => inteiro.format(v);
export const fmtPct = (v: number | null | undefined, casas = 0) => (v === null || v === undefined ? '—' : `${(v * 100).toFixed(casas).replace('.', ',').replace('-', '\u2212')}%`);

/** Atraso desde T0: "+7 s", "+2 min 05 s". */
export function fmtAtraso(s: number | null | undefined): string {
  if (s === null || s === undefined) return '—';
  const t = Math.round(s);
  if (t < 60) return `+${t} s`;
  const m = Math.floor(t / 60);
  const r = t % 60;
  return `+${m} min ${String(r).padStart(2, '0')} s`;
}

export const DIAS_SEMANA = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

export const NOME_MODALIDADE: Record<string, string> = {
  'mega-sena': 'Mega-Sena',
  lotofacil: 'Lotofácil',
  quina: 'Quina',
  lotomania: 'Lotomania',
  'dupla-sena': 'Dupla Sena',
  timemania: 'Timemania',
  'dia-de-sorte': 'Dia de Sorte',
  'super-sete': 'Super Sete',
  'mais-milionaria': '+Milionária',
  loteca: 'Loteca',
};

export const NOME_ESCOPO: Record<string, string> = { cidade: 'Cidade', uf: 'Estado (UF)', brasil: 'Brasil' };

/** Prêmio por extenso e curto: "R$ 45 milhões", "R$ 1,5 milhão", "R$ 800 mil" ou o valor inteiro. */
export function fmtPremio(v: number): string {
  if (v >= 1e6) {
    const m = v / 1e6;
    return `R$ ${m.toLocaleString('pt-BR', { maximumFractionDigits: m >= 10 ? 0 : 1 })} ${m < 2 ? 'milhão' : 'milhões'}`;
  }
  if (v >= 1e4) return `R$ ${Math.round(v / 1e3).toLocaleString('pt-BR')} mil`;
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
