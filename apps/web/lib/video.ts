import { gradeDasBolas, MODALIDADES, quadroDoVideo, quicar, roteiroVideoDestaque, roteiroVideoResultado, simularBolao, suavizar, valorContando, type ModalidadeSlug, type RoteiroVideo } from '@radar/core';
import { contraste, textoSobreCor } from './cor';
import { fmtMoeda, fmtPremio } from './formato';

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

/**
 * Vídeo de destaque no mesmo formato: "Saiu aqui!" (o maior prêmio da loja) e o maior bolão da Mega da Virada.
 * O valor conta até o total, os detalhes entram um a um e a chamada fecha; a mesma trilha e o mesmo rodapé.
 */
export interface DadosVideoDestaque {
  tipo: 'saiu-aqui' | 'virada';
  /** Rótulo do topo ("Saiu aqui!", "Mega da Virada 2026"). */
  rotulo: string;
  titulo: string;
  cor: string;
  /** Escuro (tinta + ouro) na Virada, como a arte dela. */
  escuro: boolean;
  valor: number;
  /** Embaixo do valor ("em prêmio", "valor do bolão"). */
  legenda: string;
  detalhes: string[];
  chamada: string | null;
  /** Linha fixa acima do rodapé. */
  nota: string;
  marca: DadosVideo['marca'];
  demonstracao: boolean;
  /** O que dizer quando é exemplo. */
  aviso: string | null;
}

export type QualquerVideo = DadosVideo | DadosVideoDestaque;
export const ehDestaque = (d: QualquerVideo): d is DadosVideoDestaque => 'valor' in d;

const OURO = '#e8b44c';

export function videoSaiuAqui(p: { modalidade: ModalidadeSlug; concurso: number; descricao: string; valor: number }, marca: DadosVideo['marca'], demonstracao: boolean): DadosVideoDestaque {
  const m = MODALIDADES[p.modalidade];
  return {
    tipo: 'saiu-aqui',
    rotulo: 'Saiu aqui!',
    titulo: `${m.nome} ${p.concurso.toLocaleString('pt-BR')}`,
    cor: m.cor,
    escuro: false,
    valor: p.valor,
    legenda: 'em prêmio para quem jogou aqui',
    detalhes: p.descricao.split(' · ').filter(Boolean),
    chamada: 'Parabéns aos ganhadores!',
    nota: 'Valores conforme o resultado oficial da CAIXA.',
    marca,
    demonstracao,
    aviso: demonstracao ? 'Exemplo: com o coletor ligado, sai o maior prêmio da loja nos últimos 30 dias (bolões premiados ou a lista oficial de ganhadores).' : null,
  };
}

export interface BolaoDaVirada {
  jogos: number;
  dezenas: number;
  cotasTotal: number;
  disponiveis: number;
  /** Cota com tarifa (o que o cliente paga). */
  valorCota: number;
  premioEstimado?: number | null;
}

export function videoVirada(b: BolaoDaVirada, o: { ano: number; dias: number }, marca: DadosVideo['marca'], demonstracao: boolean): DadosVideoDestaque {
  const vendidas = b.cotasTotal - b.disponiveis;
  return {
    tipo: 'virada',
    rotulo: `Mega da Virada ${o.ano}`,
    titulo: 'O maior bolão da casa',
    cor: OURO,
    escuro: true,
    valor: Math.round(b.valorCota * b.cotasTotal * 100) / 100,
    legenda: 'valor do bolão',
    detalhes: [
      `${b.jogos} ${b.jogos === 1 ? 'jogo' : 'jogos'} de ${b.dezenas} números`,
      `${b.cotasTotal} cotas de ${fmtMoeda(b.valorCota)}`,
      ...(b.premioEstimado ? [`Prêmio estimado de ${fmtPremio(b.premioEstimado)}`] : []),
      vendidas > 0 ? `Restam ${b.disponiveis} ${b.disponiveis === 1 ? 'cota' : 'cotas'}` : 'Todas as cotas à venda',
    ],
    chamada: o.dias <= 0 ? 'É hoje! Garanta a sua cota.' : `Faltam ${o.dias} ${o.dias === 1 ? 'dia' : 'dias'}. Garanta a sua cota!`,
    nota: 'Bolão CAIXA. Cotas sujeitas à disponibilidade.',
    marca,
    demonstracao,
    aviso: demonstracao ? 'Exemplo: ponha um bolão da Mega da Virada à venda e o vídeo sai com o maior deles.' : null,
  };
}

/** Bolão de exemplo da Virada (10 jogos de 8 números, 40 cotas), com o preço do simulador. */
export function bolaoDaViradaDeExemplo(): BolaoDaVirada {
  const s = simularBolao({ modalidade: 'mega-sena', numeros: 8, jogos: 10, cotas: 40 });
  return { jogos: 10, dezenas: 8, cotasTotal: 40, disponiveis: 40, valorCota: s.valorCotaComTarifa };
}

export const roteiroDoVideo = (d: QualquerVideo): RoteiroVideo =>
  ehDestaque(d) ? roteiroVideoDestaque({ detalhes: d.detalhes.length, temChamada: !!d.chamada }) : roteiroVideoResultado({ bolas: d.dezenas.length, bolas2: d.dezenas2?.length ?? 0, temProximo: !!d.proximo?.premio });

export const tituloDoVideo = (d: QualquerVideo) => (ehDestaque(d) ? `${d.rotulo} · ${d.titulo}` : `${d.nome} ${d.concurso}`);
export const descricaoDoVideo = (d: QualquerVideo) => (ehDestaque(d) ? `${d.rotulo}: ${d.titulo}, ${fmtMoeda(d.valor)}` : `${d.nome} ${d.concurso}, ${d.dezenas.join(', ')}`);

/** "R$ 45 milhões", "R$ 1,5 milhão", "R$ 800 mil" ou o valor inteiro. */
export const premioCurto = fmtPremio;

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

  rodape(ctx, d.marca, 'Confira sempre o resultado oficial da CAIXA.', T.suave);
}

/** Linha da fonte e rodapé escuro com a marca da lotérica e o 18+ (fixos em todos os vídeos). */
function rodape(ctx: CanvasRenderingContext2D, marca: DadosVideo['marca'], nota: string, corNota: string, fundo: string = T.tinta) {
  const W = LARGURA_VIDEO;
  const util = W - MARGEM * 2;
  texto(ctx, nota, W / 2, ALTURA_VIDEO - ALTURA_RODAPE - 44, { tam: 26, cor: corNota, alinhar: 'center' });
  ctx.fillStyle = fundo;
  ctx.fillRect(0, ALTURA_VIDEO - ALTURA_RODAPE, W, ALTURA_RODAPE);
  const yR = ALTURA_VIDEO - ALTURA_RODAPE;
  ctx.font = `700 46px ${FONTE}`;
  texto(ctx, linhas(ctx, marca.nome, util - 140, 1)[0]!, MARGEM, yR + 92, { tam: 46, peso: 700, cor: '#ffffff' });
  const sub = [marca.frase, marca.contato].filter(Boolean).join('  ·  ');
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

/** Ajusta o tamanho da fonte para o texto caber na largura (do maior para o menor). */
function tamanhoQueCabe(ctx: CanvasRenderingContext2D, s: string, largura: number, max: number, min: number, peso = 700): number {
  for (let tam = max; tam > min; tam -= 4) {
    ctx.font = `${peso} ${tam}px ${FONTE}`;
    if (ctx.measureText(s).width <= largura) return tam;
  }
  return min;
}

/** Quadro do instante `t` (ms) do vídeo de destaque ("Saiu aqui!" ou maior bolão da Virada). */
export function desenharVideoDestaque(ctx: CanvasRenderingContext2D, d: DadosVideoDestaque, r: RoteiroVideo, t: number) {
  const q = quadroDoVideo(r, t);
  const W = LARGURA_VIDEO;
  const util = W - MARGEM * 2;
  const fundo = d.escuro ? '#1c1c1a' : T.papel;
  const tinta = d.escuro ? '#ffffff' : T.tinta;
  const suave = d.escuro ? 'rgba(255,255,255,0.68)' : T.suave;
  const corValor = d.escuro ? d.cor : corComoTexto(d.cor);
  ctx.clearRect(0, 0, W, ALTURA_VIDEO);
  ctx.fillStyle = fundo;
  ctx.fillRect(0, 0, W, ALTURA_VIDEO);
  ctx.fillStyle = d.cor;
  ctx.fillRect(0, 0, W, 16);

  // cabeçalho
  const c = suavizar(q.cabecalho);
  const dy = (1 - c) * 28;
  ctx.save();
  ctx.globalAlpha = c;
  ctx.beginPath();
  ctx.arc(MARGEM + 11, 150 + dy - 12, 11, 0, Math.PI * 2);
  ctx.fillStyle = d.cor;
  ctx.fill();
  ctx.restore();
  texto(ctx, d.rotulo, MARGEM + 36, 150 + dy, { tam: 34, peso: 600, cor: suave, alfa: c });
  const tamTitulo = tamanhoQueCabe(ctx, d.titulo, util, 96, 60);
  texto(ctx, d.titulo, MARGEM, 262 + dy, { tam: tamTitulo, peso: 700, cor: tinta, alfa: c, espaco: -2 });

  // anéis do radar atrás do valor (a marca do Radar), abrindo com o cabeçalho
  const cy = 660;
  ctx.save();
  ctx.strokeStyle = d.cor;
  ctx.lineWidth = 3;
  [250, 340, 430].forEach((raio, i) => {
    ctx.globalAlpha = c * (d.escuro ? 0.22 : 0.16) * (1 - i * 0.25);
    ctx.beginPath();
    ctx.arc(W / 2, cy, raio * (0.85 + 0.15 * c), 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.restore();

  // valor contando (o espaço é medido pelo valor final, para o texto não mudar de tamanho)
  const e = q.destaque;
  const final = fmtMoeda(d.valor);
  const tamValor = tamanhoQueCabe(ctx, final, util, 150, 72);
  if (e > 0) {
    const atual = e >= 1 ? final : fmtMoeda(valorContando(d.valor, e)).replace(/,\d{2}$/, ',00');
    texto(ctx, atual, W / 2, cy + tamValor * 0.36, { tam: tamValor, peso: 700, cor: corValor, alinhar: 'center', alfa: Math.min(1, e * 3), espaco: -3 });
    texto(ctx, d.legenda, W / 2, cy + tamValor * 0.36 + 76, { tam: 40, peso: 600, cor: suave, alinhar: 'center', alfa: Math.min(1, e * 3) });
  }

  // detalhes um a um
  let y = 1150;
  d.detalhes.forEach((s, i) => {
    const p = suavizar(q.bolas[i] ?? 0);
    if (p > 0) texto(ctx, s, W / 2, y + (1 - p) * 24, { tam: 46, peso: 600, cor: tinta, alinhar: 'center', alfa: p });
    y += 72;
  });

  // chamada
  const p = suavizar(q.proximo);
  if (p > 0 && d.chamada) {
    const fio = Math.max(y + 4, 1420);
    ctx.save();
    ctx.globalAlpha = p;
    ctx.fillStyle = d.escuro ? 'rgba(255,255,255,0.18)' : T.linha;
    ctx.fillRect(MARGEM, fio, util, 3);
    ctx.restore();
    const tamC = tamanhoQueCabe(ctx, d.chamada, util, 64, 40);
    texto(ctx, d.chamada, W / 2, fio + 90 + (1 - p) * 24, { tam: tamC, peso: 700, cor: corValor, alinhar: 'center', alfa: p, espaco: -1 });
  }

  // no fundo escuro, o rodapé fica um tom acima para a marca da loja não sumir
  rodape(ctx, d.marca, d.nota, suave, d.escuro ? '#2c2b28' : T.tinta);
}

/** Desenha qualquer um dos vídeos. */
export function desenharQualquerVideo(ctx: CanvasRenderingContext2D, d: QualquerVideo, r: RoteiroVideo, t: number) {
  if (ehDestaque(d)) desenharVideoDestaque(ctx, d, r, t);
  else desenharVideo(ctx, d, r, t);
}
