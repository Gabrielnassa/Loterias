import { gradeDasBolas, MODALIDADES, quadroDoVideo, quicar, roteiroVideoResultado, suavizar, type ModalidadeSlug, type RoteiroVideo } from '@radar/core';
import { contraste, textoSobreCor } from './cor';

/**
 * Vídeo do resultado (1080 x 1920, story/reels/status): os dados que a tela manda ao navegador e o desenho de
 * cada quadro no canvas. Sem dependência do Node: roda no painel e na demonstração estática. O roteiro (quando
 * cada parte entra) é o de `@radar/core`.
 */
export interface DadosVideo {
  modalidade: ModalidadeSlug;
  nome: string;
  cor: string;
  concurso: number;
  /** "qui., 19/11/2026". */
  data: string;
  dezenas: number[];
  /** 2º sorteio da Dupla Sena. */
  dezenas2: number[] | null;
  /** Trevos, Time do Coração ou Mês da Sorte. */
  extra: string | null;
  /** "Acumulou!" ou "2 ganhadores de R$ ...". */
  destaque: string;
  proximo: { data: string | null; premio: number | null } | null;
  marca: { nome: string; contato: string | null; frase: string | null };
  /** Dados de exemplo (sem banco). */
  demonstracao: boolean;
}

export const LARGURA_VIDEO = 1080;
export const ALTURA_VIDEO = 1920;

const T = { papel: '#f7f6f2', tinta: '#1c1c1a', suave: '#6d6c66', linha: '#e3e2de', trilho: '#e4e2dc' };
const FONTE = '"IBM Plex Sans Variable", "IBM Plex Sans", system-ui, sans-serif';
const MARGEM = 80;
const ALTURA_RODAPE = 230;

/** Resultado real de exemplo (Mega-Sena 3.088, API oficial) para quando não há banco. */
export function videoDeDemonstracao(marca: DadosVideo['marca']): DadosVideo {
  return {
    modalidade: 'mega-sena',
    nome: MODALIDADES['mega-sena'].nome,
    cor: MODALIDADES['mega-sena'].cor,
    concurso: 3088,
    data: 'qui., 19/11/2026',
    dezenas: [10, 21, 24, 28, 34, 44],
    dezenas2: null,
    extra: null,
    destaque: 'Acumulou!',
    proximo: null,
    marca,
    demonstracao: true,
  };
}

export const roteiroDoVideo = (d: DadosVideo): RoteiroVideo => roteiroVideoResultado({ bolas: d.dezenas.length, bolas2: d.dezenas2?.length ?? 0, temProximo: !!d.proximo?.premio });

/** "R$ 45 milhões", "R$ 1,5 milhão", "R$ 800 mil" ou o valor inteiro. */
export function premioCurto(v: number): string {
  if (v >= 1e6) {
    const m = v / 1e6;
    return `R$ ${m.toLocaleString('pt-BR', { maximumFractionDigits: m >= 10 ? 0 : 1 })} ${m < 2 ? 'milhão' : 'milhões'}`;
  }
  if (v >= 1e4) return `R$ ${Math.round(v / 1e3).toLocaleString('pt-BR')} mil`;
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/** A cor da loteria como texto sobre o papel: escurece as claras até dar contraste ≥ 3 (Lotomania, Super Sete). */
function corComoTexto(cor: string): string {
  const n = parseInt(cor.slice(1), 16);
  let c = cor;
  for (let f = 0.8; contraste(c, T.papel) < 3 && f > 0.2; f -= 0.1) c = `rgb(${Math.round(((n >> 16) & 255) * f)}, ${Math.round(((n >> 8) & 255) * f)}, ${Math.round((n & 255) * f)})`;
  return c;
}

/** Quebra o texto em até `max` linhas que cabem em `largura`. */
function linhas(ctx: CanvasRenderingContext2D, texto: string, largura: number, max = 2): string[] {
  const out: string[] = [];
  let atual = '';
  for (const p of texto.split(/\s+/)) {
    const tentativa = atual ? `${atual} ${p}` : p;
    if (ctx.measureText(tentativa).width <= largura || !atual) atual = tentativa;
    else {
      out.push(atual);
      atual = p;
    }
  }
  if (atual) out.push(atual);
  return out.length > max ? [...out.slice(0, max - 1), out.slice(max - 1).join(' ')] : out;
}

function texto(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, o: { tam: number; peso?: number; cor: string; alinhar?: CanvasTextAlign; alfa?: number; espaco?: number }) {
  ctx.save();
  ctx.globalAlpha = o.alfa ?? 1;
  ctx.font = `${o.peso ?? 400} ${o.tam}px ${FONTE}`;
  ctx.fillStyle = o.cor;
  ctx.textAlign = o.alinhar ?? 'left';
  ctx.textBaseline = 'alphabetic';
  if (o.espaco && 'letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${o.espaco}px`;
  ctx.fillText(s, x, y);
  ctx.restore();
}

function bola(ctx: CanvasRenderingContext2D, x: number, y: number, raio: number, n: number, cor: string, p: number) {
  // o lugar da bola aparece desde o início: um anel fino
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, raio - 2, 0, Math.PI * 2);
  ctx.strokeStyle = T.trilho;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
  if (p <= 0) return;
  const s = quicar(p);
  ctx.save();
  ctx.globalAlpha = Math.min(1, p * 2.5);
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.arc(0, 0, raio, 0, Math.PI * 2);
  ctx.fillStyle = cor;
  ctx.fill();
  ctx.font = `700 ${Math.round(raio * 0.86)}px ${FONTE}`;
  ctx.fillStyle = textoSobreCor(cor, T.tinta);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(n).padStart(2, '0'), 0, raio * 0.06);
  ctx.restore();
}

/** Desenha o quadro do instante `t` (ms) do vídeo. */
export function desenharVideo(ctx: CanvasRenderingContext2D, d: DadosVideo, r: RoteiroVideo, t: number) {
  const q = quadroDoVideo(r, t);
  const W = LARGURA_VIDEO;
  const util = W - MARGEM * 2;
  const destaqueCor = corComoTexto(d.cor);
  ctx.clearRect(0, 0, W, ALTURA_VIDEO);
  ctx.fillStyle = T.papel;
  ctx.fillRect(0, 0, W, ALTURA_VIDEO);
  ctx.fillStyle = d.cor;
  ctx.fillRect(0, 0, W, 16);

  // cabeçalho: rótulo, loteria e concurso, data
  const c = suavizar(q.cabecalho);
  const dy = (1 - c) * 28;
  ctx.save();
  ctx.globalAlpha = c;
  ctx.beginPath();
  ctx.arc(MARGEM + 11, 150 + dy - 12, 11, 0, Math.PI * 2);
  ctx.fillStyle = d.cor;
  ctx.fill();
  ctx.restore();
  texto(ctx, 'Resultado', MARGEM + 36, 150 + dy, { tam: 34, peso: 600, cor: T.suave, alfa: c });
  texto(ctx, `${d.nome} ${d.concurso.toLocaleString('pt-BR')}`, MARGEM, 262 + dy, { tam: d.nome.length > 12 ? 82 : 96, peso: 700, cor: T.tinta, alfa: c, espaco: -2 });
  texto(ctx, d.data, MARGEM, 326 + dy, { tam: 38, cor: T.suave, alfa: c });

  // bolas (Dupla Sena: dois blocos com rótulo)
  let y = 440;
  const blocos: [number[], number[], string | null][] = d.dezenas2?.length
    ? [
        [d.dezenas, q.bolas, '1º sorteio'],
        [d.dezenas2, q.bolas2, '2º sorteio'],
      ]
    : [[d.dezenas, q.bolas, null]];
  // Dupla Sena: cada sorteio numa linha; poucas bolas grandes; Lotofácil e Lotomania menores
  const arranjo = d.dezenas2?.length ? { porLinha: 6, raioMax: 72, vao: 20 } : { raioMax: d.dezenas.length <= 9 ? 112 : d.dezenas.length <= 15 ? 84 : 70, vao: 26 };
  for (const [nums, ps, rotulo] of blocos) {
    if (rotulo) {
      texto(ctx, rotulo, W / 2, y + 34, { tam: 34, peso: 600, cor: T.suave, alinhar: 'center', alfa: Math.max(0.35, ps[0] ?? 0) });
      y += 64;
    }
    const g = gradeDasBolas(nums.length, util, y, arranjo);
    g.posicoes.forEach((p, i) => bola(ctx, MARGEM + p.x, p.y, p.raio, nums[i]!, d.cor, ps[i] ?? 0));
    y += g.altura + 56;
  }

  // destaque e o complemento (trevos, time, mês); o espaço é reservado desde o início para nada pular
  const e = suavizar(q.destaque);
  const dyE = (1 - e) * 24;
  ctx.font = `700 76px ${FONTE}`;
  const ls = linhas(ctx, d.destaque, util);
  if (e > 0) ls.forEach((l, i) => texto(ctx, l, W / 2, y + 70 + i * 88 + dyE, { tam: 76, peso: 700, cor: destaqueCor, alinhar: 'center', alfa: e, espaco: -1.5 }));
  y += 70 + (ls.length - 1) * 88;
  if (d.extra) {
    if (e > 0) texto(ctx, d.extra, W / 2, y + 64 + dyE, { tam: 40, peso: 600, cor: T.tinta, alinhar: 'center', alfa: e });
    y += 64;
  }

  // próximo concurso: separado por um fio; desce até perto do rodapé quando sobra espaço
  const p = suavizar(q.proximo);
  if (p > 0 && d.proximo?.premio) {
    const fio = Math.max(y + 50, 1320);
    const dyP = (1 - p) * 24;
    ctx.save();
    ctx.globalAlpha = p;
    ctx.fillStyle = T.linha;
    ctx.fillRect(MARGEM, fio, util, 3);
    ctx.restore();
    texto(ctx, d.proximo.data ? `Próximo concurso · ${d.proximo.data}` : 'Próximo concurso', MARGEM, fio + 80 + dyP, { tam: 36, peso: 600, cor: T.suave, alfa: p });
    texto(ctx, premioCurto(d.proximo.premio), MARGEM, fio + 188 + dyP, { tam: 104, peso: 700, cor: T.tinta, alfa: p, espaco: -3 });
    texto(ctx, 'prêmio estimado', MARGEM, fio + 240 + dyP, { tam: 32, cor: T.suave, alfa: p });
  }

  // fonte e rodapé da lotérica (fixos)
  texto(ctx, 'Confira sempre o resultado oficial da CAIXA.', W / 2, ALTURA_VIDEO - ALTURA_RODAPE - 44, { tam: 26, cor: T.suave, alinhar: 'center' });
  ctx.fillStyle = T.tinta;
  ctx.fillRect(0, ALTURA_VIDEO - ALTURA_RODAPE, W, ALTURA_RODAPE);
  const yR = ALTURA_VIDEO - ALTURA_RODAPE;
  ctx.font = `700 46px ${FONTE}`;
  texto(ctx, linhas(ctx, d.marca.nome, util - 140, 1)[0]!, MARGEM, yR + 92, { tam: 46, peso: 700, cor: '#ffffff' });
  const sub = [d.marca.frase, d.marca.contato].filter(Boolean).join('  ·  ');
  if (sub) {
    ctx.font = `400 28px ${FONTE}`;
    texto(ctx, linhas(ctx, sub, util - 140, 1)[0]!, MARGEM, yR + 146, { tam: 28, cor: 'rgba(255,255,255,0.72)' });
  }
  // 18+
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(W - MARGEM - 96, yR + 58, 96, 50, 25);
  ctx.stroke();
  ctx.restore();
  texto(ctx, '18+', W - MARGEM - 48, yR + 93, { tam: 26, peso: 600, cor: 'rgba(255,255,255,0.72)', alinhar: 'center' });
}
