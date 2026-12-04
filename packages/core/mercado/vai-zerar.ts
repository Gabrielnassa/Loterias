import type { Previsao } from './previsao';

/**
 * "Vai zerar?": transforma a previsão de fechamento (concursos parecidos) num veredito simples por concurso e
 * numa recomendação para quem pensa em abrir mais bolão.
 *  - ainda cedo: menos de 25% da janela de vendas (a previsão oscila muito);
 *  - deve zerar: em 70% ou mais dos parecidos a sobra, aplicada ao que está à venda agora, some (ou a faixa toda é 0);
 *  - deve sobrar: em 30% ou menos zera e até o melhor cenário sobra;
 *  - em aberto: o resto.
 * Recomendação: deve zerar = bom para abrir; deve sobrar com mais de 30% do R$ à venda sobrando = evitar; senão, com cuidado.
 * Maturidade: firme a partir da metade da janela.
 */
export type VereditoZerar = 'deve-zerar' | 'em-aberto' | 'deve-sobrar' | 'ainda-cedo';
export type RecomendacaoAbrir = 'bom-para-abrir' | 'com-cuidado' | 'evitar';

export interface AvaliacaoZerar {
  veredito: VereditoZerar;
  recomendacao: RecomendacaoAbrir;
  maturidade: 'cedo' | 'firme';
  /** Fração dos concursos parecidos em que zeraria (0 a 1); null sem previsão. */
  chanceZerar: number | null;
  /** R$ que deve sobrar / R$ à venda agora. */
  pctValorSobra: number | null;
  explicacao: string;
}

export const LIMITES_ZERAR = { cedo: 0.25, firme: 0.5, zera: 0.7, sobra: 0.3, evitar: 0.3 } as const;
export type LimitesZerar = { cedo: number; firme: number; zera: number; sobra: number; evitar: number };

/**
 * Alertas "pode zerar" (prompt mestre v2): só quando a previsão se mantém por `manterMin` minutos seguidos e
 * faltam até `janelaH` horas para o fechamento; o do mercado também exige folga (`margem` do tempo que resta)
 * e prazo para cadastrar (`prazoCadastroMin`).
 */
export const LIMITES_ALERTA_ZERAR = { manterMin: 45, janelaH: 6, margem: 0.7, prazoCadastroMin: 60 } as const;
export type LimitesAlertaZerar = { manterMin: number; janelaH: number; margem: number; prazoCadastroMin: number };

/**
 * Prazo para cadastrar bolão: minutos antes do fechamento das cotas em que a CAIXA para de aceitar bolão novo.
 * Regra INFERIDA (visto 1 h 15 antes do fechamento); confirmar na 1ª sessão real. Configurável em
 * RADAR_LIMITES_ZERAR (`cadastroMin`, de 0 a 240).
 */
export const PRAZO_CADASTRO_MIN = 75;

/** Até quando dá para cadastrar bolão no concurso e quanto falta (null = já passou). */
export function prazoDeCadastro(fechaEm: Date, agora: Date, minutos: number = PRAZO_CADASTRO_MIN): { ate: Date; faltaMin: number | null } {
  const ate = new Date(fechaEm.getTime() - minutos * 60_000);
  const falta = (ate.getTime() - agora.getTime()) / 60_000;
  return { ate, faltaMin: falta > 0 ? Math.floor(falta) : null };
}

export interface ConfigZerar {
  veredito: LimitesZerar;
  alerta: LimitesAlertaZerar;
  /** Minutos antes do fechamento em que acaba o cadastro de bolão (`prazoDeCadastro`). */
  cadastroMin: number;
  /** Chaves recusadas (o padrão vale no lugar delas). */
  erros: string[];
}

/**
 * Limiares configuráveis (RADAR_LIMITES_ZERAR, JSON): {"zera":0.75,"janelaH":4,...}. Frações entre 0 e 1,
 * cedo < firme, sobra < zera; manterMin de 5 a 180; janelaH de 1 a 24; prazoCadastroMin de 0 a 180.
 * Chave desconhecida ou valor fora da faixa vira erro e vale o padrão.
 */
export function lerLimitesZerar(texto: string | null | undefined): ConfigZerar {
  const veredito: LimitesZerar = { ...LIMITES_ZERAR };
  const alerta: LimitesAlertaZerar = { ...LIMITES_ALERTA_ZERAR };
  const erros: string[] = [];
  let cadastroMin = PRAZO_CADASTRO_MIN;
  if (!texto || !texto.trim()) return { veredito, alerta, cadastroMin, erros };
  let bruto: unknown;
  try {
    bruto = JSON.parse(texto);
  } catch {
    return { veredito, alerta, cadastroMin, erros: ['JSON inválido'] };
  }
  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) return { veredito, alerta, cadastroMin, erros: ['use um objeto JSON'] };
  const faixas: Record<string, [number, number, 'veredito' | 'alerta' | 'cadastro']> = {
    cadastroMin: [0, 240, 'cadastro'],
    cedo: [0, 1, 'veredito'], firme: [0, 1, 'veredito'], zera: [0, 1, 'veredito'], sobra: [0, 1, 'veredito'], evitar: [0, 1, 'veredito'],
    manterMin: [5, 180, 'alerta'], janelaH: [1, 24, 'alerta'], margem: [0.1, 1, 'alerta'], prazoCadastroMin: [0, 180, 'alerta'],
  };
  for (const [k, v] of Object.entries(bruto as Record<string, unknown>)) {
    const f = faixas[k];
    if (!f) {
      erros.push(`${k}: chave desconhecida`);
      continue;
    }
    if (typeof v !== 'number' || !Number.isFinite(v) || v < f[0] || v > f[1]) {
      erros.push(`${k}: use um número de ${f[0]} a ${f[1]}`);
      continue;
    }
    if (f[2] === 'cadastro') cadastroMin = v;
    else if (f[2] === 'veredito') (veredito as Record<string, number>)[k] = v;
    else (alerta as Record<string, number>)[k] = v;
  }
  if (veredito.cedo >= veredito.firme) {
    erros.push('cedo precisa ser menor que firme');
    veredito.cedo = LIMITES_ZERAR.cedo;
    veredito.firme = LIMITES_ZERAR.firme;
  }
  if (veredito.sobra >= veredito.zera) {
    erros.push('sobra precisa ser menor que zera');
    veredito.sobra = LIMITES_ZERAR.sobra;
    veredito.zera = LIMITES_ZERAR.zera;
  }
  return { veredito, alerta, cadastroMin, erros };
}

export function avaliarZerar(i: { fracao: number; cotasAVenda: number; valorAVenda: number; previsao: Previsao | null }, l: LimitesZerar = LIMITES_ZERAR): AvaliacaoZerar {
  const maturidade = i.fracao >= l.firme ? 'firme' : 'cedo';
  if (i.cotasAVenda <= 0) {
    return { veredito: 'deve-zerar', recomendacao: 'bom-para-abrir', maturidade, chanceZerar: 1, pctValorSobra: 0, explicacao: 'Nada à venda agora: tudo o que entrou já vendeu.' };
  }
  const p = i.previsao;
  const parecidos = p?.parecidos ?? [];
  const chanceZerar = parecidos.length ? parecidos.filter((x) => x.razaoCotas * i.cotasAVenda < 0.5).length / parecidos.length : null;
  const pctValorSobra = p && i.valorAVenda > 0 ? Math.min(1, Math.max(0, p.valorSobra.previsto / i.valorAVenda)) : null;
  if (i.fracao < l.cedo || !p || chanceZerar === null) {
    return {
      veredito: 'ainda-cedo',
      recomendacao: 'com-cuidado',
      maturidade: 'cedo',
      chanceZerar,
      pctValorSobra,
      explicacao: !p ? 'Ainda sem concursos parecidos suficientes para prever.' : 'Começo da janela de vendas: a previsão ainda oscila muito.',
    };
  }
  let veredito: VereditoZerar;
  if (chanceZerar >= l.zera || p.cotasSobra.max <= 0) veredito = 'deve-zerar';
  else if (chanceZerar <= l.sobra && p.cotasSobra.min > 0) veredito = 'deve-sobrar';
  else veredito = 'em-aberto';
  const recomendacao: RecomendacaoAbrir = veredito === 'deve-zerar' ? 'bom-para-abrir' : veredito === 'deve-sobrar' && (pctValorSobra ?? 0) > l.evitar ? 'evitar' : 'com-cuidado';
  const pct = (v: number) => `${Math.round(v * 100)}%`;
  const explicacao =
    veredito === 'deve-zerar'
      ? `Em ${pct(chanceZerar)} dos concursos parecidos tudo o que está à venda agora teria vendido.`
      : veredito === 'deve-sobrar'
        ? `Só em ${pct(chanceZerar)} dos parecidos zeraria; devem sobrar de ${Math.round(p.cotasSobra.min).toLocaleString('pt-BR')} a ${Math.round(p.cotasSobra.max).toLocaleString('pt-BR')} cotas.`
        : `Zeraria em ${pct(chanceZerar)} dos parecidos: pode ir para os dois lados.`;
  return { veredito, recomendacao, maturidade, chanceZerar, pctValorSobra, explicacao };
}
