/**
 * Vídeo do resultado (story 1080 x 1920): o roteiro de quando cada parte entra e a posição das bolas. Só contas;
 * quem desenha (canvas no navegador) e grava (MediaRecorder) é a web. O mesmo roteiro serve à prévia em laço e à
 * gravação, então o vídeo baixado é exatamente o que a pessoa viu.
 *
 * Ordem: cabeçalho (loteria, concurso e data) → bolas uma a uma (Dupla Sena: 2º sorteio depois) → destaque
 * (acumulou / ganhadores) → próximo concurso (quando houver) → pausa no quadro final.
 */

export interface RoteiroVideo {
  duracaoMs: number;
  cabecalho: Janela;
  /** Início de cada bola do 1º sorteio, na ordem do sorteio. */
  bolas: Janela[];
  /** 2º sorteio (Dupla Sena); vazio nas outras. */
  bolas2: Janela[];
  destaque: Janela;
  proximo: Janela | null;
}

export interface Janela {
  /** ms desde o início do vídeo. */
  de: number;
  /** Duração da entrada em ms. */
  dur: number;
}

export interface QuadroVideo {
  /** Progresso de entrada de cada parte (0 = não apareceu, 1 = no lugar). */
  cabecalho: number;
  bolas: number[];
  bolas2: number[];
  destaque: number;
  proximo: number;
}

const ENTRADA_CABECALHO = 600;
const ENTRADA_BOLA = 420;
const ENTRADA_TEXTO = 500;
/** Tempo para todas as bolas de um sorteio começarem a aparecer (a Lotomania tem 20). */
const TEMPO_DAS_BOLAS = 4500;
const PAUSA_FINAL = 2600;

/** Intervalo entre uma bola e a próxima: 0,55 s com poucas, mais rápido com muitas (mín. 0,18 s). */
export function intervaloEntreBolas(n: number): number {
  if (n <= 1) return 0;
  return Math.round(Math.min(550, Math.max(180, TEMPO_DAS_BOLAS / n)));
}

export function roteiroVideoResultado(o: { bolas: number; bolas2?: number; temProximo?: boolean }): RoteiroVideo {
  const cabecalho = { de: 0, dur: ENTRADA_CABECALHO };
  let t = 700;
  const serie = (n: number) => {
    const passo = intervaloEntreBolas(n);
    const js = Array.from({ length: n }, (_, i) => ({ de: t + i * passo, dur: ENTRADA_BOLA }));
    if (n) t = js[n - 1]!.de + ENTRADA_BOLA;
    return js;
  };
  const bolas = serie(Math.max(0, o.bolas));
  let bolas2: Janela[] = [];
  if (o.bolas2) {
    t += 450;
    bolas2 = serie(o.bolas2);
  }
  const destaque = { de: t + 350, dur: ENTRADA_TEXTO };
  t = destaque.de + destaque.dur;
  let proximo: Janela | null = null;
  if (o.temProximo) {
    proximo = { de: t + 700, dur: ENTRADA_TEXTO };
    t = proximo.de + proximo.dur;
  }
  return { duracaoMs: t + PAUSA_FINAL, cabecalho, bolas, bolas2, destaque, proximo };
}

const progresso = (j: Janela | null, t: number) => (!j ? 0 : t <= j.de ? 0 : t >= j.de + j.dur ? 1 : (t - j.de) / j.dur);

/** O estado de cada parte no instante `t` (ms); depois do fim fica tudo no lugar. */
export function quadroDoVideo(r: RoteiroVideo, t: number): QuadroVideo {
  return {
    cabecalho: progresso(r.cabecalho, t),
    bolas: r.bolas.map((j) => progresso(j, t)),
    bolas2: r.bolas2.map((j) => progresso(j, t)),
    destaque: progresso(r.destaque, t),
    proximo: progresso(r.proximo, t),
  };
}

/** Desaceleração suave (texto entrando). */
export const suavizar = (x: number) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
/** Passa um pouco do tamanho e volta (bola "caindo" no lugar); 0 → 0 e 1 → 1. */
export function quicar(x: number): number {
  const p = Math.min(1, Math.max(0, x));
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * (p - 1) ** 3 + c1 * (p - 1) ** 2;
}

export interface PosicaoBola {
  x: number;
  y: number;
  raio: number;
}

/**
 * Bolas em linhas centradas numa área de `largura` px a partir de `topo`: até 4 numa linha só, até 9 em duas
 * linhas, mais que isso em linhas de 5 (Lotofácil 3 x 5, Lotomania 4 x 5); `porLinha` fixa outro arranjo. O raio
 * cabe na linha (máx. `raioMax`).
 */
export function gradeDasBolas(n: number, largura: number, topo: number, o: { raioMax?: number; vao?: number; porLinha?: number } = {}): { posicoes: PosicaoBola[]; altura: number } {
  if (n <= 0) return { posicoes: [], altura: 0 };
  const raioMax = o.raioMax ?? 82;
  const vao = o.vao ?? 22;
  const porLinha = Math.min(n, o.porLinha ?? (n <= 4 ? n : n <= 9 ? Math.ceil(n / 2) : 5));
  const raio = Math.min(raioMax, Math.floor((largura - vao * (porLinha - 1)) / porLinha / 2));
  const linhas = Math.ceil(n / porLinha);
  const posicoes: PosicaoBola[] = [];
  for (let i = 0; i < n; i++) {
    const linha = Math.floor(i / porLinha);
    const naLinha = linha === linhas - 1 ? n - linha * porLinha : porLinha;
    const col = i - linha * porLinha;
    const larguraLinha = naLinha * raio * 2 + (naLinha - 1) * vao;
    posicoes.push({ x: (largura - larguraLinha) / 2 + raio + col * (raio * 2 + vao), y: topo + raio + linha * (raio * 2 + vao), raio });
  }
  return { posicoes, altura: linhas * raio * 2 + (linhas - 1) * vao };
}
