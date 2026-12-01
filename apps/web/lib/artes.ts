import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import satori from 'satori';
import { MODALIDADES, type JogoEmDestaque, type ModalidadeSlug } from '@radar/core';
import { NOME_MODALIDADE } from './formato';

/**
 * Gerador de artes (Fase 5) com Satori -> SVG -> PNG (resvg), 1080 x 1080 para Instagram/WhatsApp.
 * Design próprio, no visual do painel: papel claro, tinta quase preta, a cor da loteria só na faixa do
 * topo, nas bolas e nos destaques, e o rodapé escuro com a marca da lotérica (nome, logo, contatos, 18+).
 * Fonte IBM Plex Sans (a mesma do painel). Tipos: resultado, bolões disponíveis, premiado, "Saiu aqui!",
 * adesivo com QR, story de um bolão, bolão de balcão (3 estilos), "corre amanhã" e sorteios da semana.
 */
export type TipoArte = 'resultado' | 'boloes' | 'premiado' | 'saiu-aqui' | 'adesivo' | 'story' | 'balcao' | 'amanha' | 'semana' | 'virada';
export const TIPOS_ARTE: TipoArte[] = ['resultado', 'boloes', 'premiado', 'saiu-aqui', 'adesivo', 'story', 'balcao', 'amanha', 'semana', 'virada'];
/** Story (1080 x 1920); as outras são quadradas (1080 x 1080). */
export const ALTURA_ARTE: Partial<Record<TipoArte, number>> = { story: 1920 };

export interface Marca {
  nome: string;
  whatsapp?: string | null;
  instagram?: string | null;
  endereco?: string | null;
  cidadeUf?: string | null;
  /** Logo da lotérica como data URI (PNG ou JPEG), no rodapé ao lado do nome. */
  logo?: string | null;
  /** Faixa da marca no rodapé: completa (nome, contatos), só o nome, ou sem faixa (fica só o 18+ no canto). */
  faixa?: FaixaMarca;
  /** Frase curta da loja no rodapé (ex.: "A sorte mora aqui"). */
  frase?: string | null;
}

export type FaixaMarca = 'completa' | 'nome' | 'nenhuma';
export const FAIXAS_MARCA: readonly FaixaMarca[] = ['completa', 'nome', 'nenhuma'];

export interface DadosResultado {
  modalidade: ModalidadeSlug;
  concurso: number;
  data: string;
  dezenas: number[];
  extra?: string | null;
  /** "Acumulou! Próximo concurso: R$ 45 milhões" ou "2 ganhadores de R$ 12 milhões". */
  destaque: string;
}

export interface DadosBoloes {
  itens: { modalidade: ModalidadeSlug; concurso: number; formato: string; valorCota: number; restam: number }[];
}

export interface DadosPremio {
  modalidade: ModalidadeSlug;
  concurso: number;
  /** Ex.: "Quadra" ou "4 quadras e 1 quina". */
  descricao: string;
  valor: number;
  /** Jogos do bolão com os números acertados marcados (arte do premiado). */
  jogos?: JogoEmDestaque[];
}

type No = { type: string; props: Record<string, unknown> };
const h = (type: string, style: Record<string, unknown>, ...children: (No | string | null | false | undefined)[]): No => ({
  type,
  props: { style: { display: 'flex', ...style }, children: children.filter((c) => c !== null && c !== false && c !== undefined) },
});

const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const fone = (w: string) => {
  const d = w.replace(/\D/g, '').replace(/^55/, '');
  return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : d.length === 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}` : w;
};

/** Cores das artes (as mesmas do painel). */
const T = { papel: '#f7f6f2', cartao: '#ffffff', tinta: '#1c1c1a', suave: '#6d6c66', linha: '#e3e2de', trilho: '#e9e8e3', marca: '#16586b' };
const FONTE = 'Plex';

function escurecer(hex: string, f = 0.55): string {
  const n = parseInt(hex.slice(1), 16);
  const c = (s: number) => Math.round(((n >> s) & 255) * f);
  return `rgb(${c(16)}, ${c(8)}, ${c(0)})`;
}

function rgb(cor: string): [number, number, number] {
  const m = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(cor);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  const n = parseInt(cor.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
/** Luminância relativa (WCAG) de uma cor #rrggbb ou rgb(r, g, b). */
export function luminancia(cor: string): number {
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const [r, g, b] = rgb(cor);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
/** Contraste WCAG entre duas cores (1 a 21). */
export function contraste(a: string, b: string): number {
  const [x, y] = [luminancia(a), luminancia(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}
/** Texto sobre a cor da loteria: branco quando dá contraste de texto grande (≥ 3), senão tinta (Lotomania, Timemania, Super Sete). */
export const textoSobre = (cor: string) => (contraste('#ffffff', cor) >= 3 ? '#ffffff' : T.tinta);
/** A cor da loteria como texto sobre o papel claro; as claras demais escurecem até dar contraste ≥ 3. */
export function corComoTexto(cor: string): string {
  let c = cor;
  for (let f = 0.8; contraste(c, T.papel) < 3 && f > 0.2; f -= 0.1) c = escurecer(cor, f);
  return c;
}
/** A cor da loteria sobre a tinta (cartaz escuro): ela mesma se der contraste, senão branco. */
const corSobreTinta = (cor: string) => (contraste(cor, T.tinta) >= 3 ? cor : '#ffffff');

const contatos = (marca: Marca) => [marca.whatsapp ? `WhatsApp ${fone(marca.whatsapp)}` : null, marca.instagram ? `@${marca.instagram}` : null, marca.endereco ?? marca.cidadeUf ?? null].filter(Boolean).join('   ·   ');

/** Rodapé com a assinatura da lotérica: escuro na arte clara e claro na arte escura. */
function rodape(marca: Marca, escuro: boolean): No | null {
  if (marca.faixa === 'nenhuma') return null;
  const fundo = escuro ? T.cartao : T.tinta;
  const texto = escuro ? T.tinta : '#ffffff';
  const suave = escuro ? T.suave : 'rgba(255,255,255,0.7)';
  return h(
    'div',
    { backgroundColor: fundo, color: texto, padding: '32px 80px', alignItems: 'center', gap: 28 },
    marca.logo
      ? h('div', { width: 104, height: 104, borderRadius: 20, backgroundColor: '#ffffff', border: escuro ? `2px solid ${T.linha}` : 'none', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }, { type: 'img', props: { src: marca.logo, width: 88, height: 88, style: { objectFit: 'contain' } } })
      : null,
    h(
      'div',
      { flexDirection: 'column', flex: 1 },
      h('div', { fontSize: 40, fontWeight: 700, letterSpacing: -0.5 }, marca.nome),
      marca.frase ? h('div', { fontSize: 25, marginTop: 4, fontWeight: 600, color: escuro ? T.marca : '#e8b44c' }, marca.frase) : null,
      marca.faixa === 'nome' ? null : h('div', { fontSize: 25, marginTop: 6, color: suave, flexWrap: 'wrap' }, contatos(marca)),
    ),
    h('div', { flexShrink: 0, border: `2px solid ${escuro ? T.linha : 'rgba(255,255,255,0.45)'}`, borderRadius: 999, padding: '6px 16px', fontSize: 24, fontWeight: 600, color: suave }, '18+'),
  );
}

interface OpcoesMoldura {
  altura?: number;
  /** Fundo de tinta e texto claro (estilo "cartaz" do balcão). */
  escuro?: boolean;
  /** Cabeçalho menor, para artes com muito conteúdo (semana). */
  compacto?: boolean;
}

/**
 * Molde comum: faixa fina com a cor da loteria, rótulo com o ponto colorido, título grande, subtítulo,
 * corpo centrado e o rodapé da lotérica. Nada de padding na raiz (no Satori ele soma ao tamanho).
 */
function moldura(cor: string, rotulo: string, titulo: string, subtitulo: string, corpo: No, marca: Marca, o: OpcoesMoldura = {}): No {
  const escuro = !!o.escuro;
  const suave = escuro ? 'rgba(255,255,255,0.7)' : T.suave;
  return h(
    'div',
    { width: 1080, height: o.altura ?? 1080, flexDirection: 'column', backgroundColor: escuro ? T.tinta : T.papel, color: escuro ? '#ffffff' : T.tinta, fontFamily: FONTE, position: 'relative' },
    h('div', { height: 14, backgroundColor: cor, flexShrink: 0 }),
    h(
      'div',
      { flexDirection: 'column', padding: o.compacto ? '44px 80px 0 80px' : '60px 80px 0 80px', flexShrink: 0 },
      h('div', { alignItems: 'center', gap: 14 }, h('div', { width: 20, height: 20, borderRadius: 20, backgroundColor: cor }), h('div', { fontSize: 30, fontWeight: 600, color: suave }, rotulo)),
      h('div', { fontSize: o.compacto ? 64 : 88, fontWeight: 700, marginTop: o.compacto ? 12 : 18, lineHeight: 1.02, letterSpacing: o.compacto ? -1.5 : -2.5 }, titulo),
      h('div', { fontSize: o.compacto ? 30 : 34, marginTop: o.compacto ? 8 : 14, color: suave }, subtitulo),
    ),
    h('div', { flex: 1, flexDirection: 'column', justifyContent: 'center', padding: marca.faixa === 'nenhuma' ? '0 80px 72px 80px' : '0 80px' }, corpo),
    rodape(marca, escuro),
    marca.faixa === 'nenhuma'
      ? h('div', { position: 'absolute', right: 40, bottom: 36, border: `2px solid ${escuro ? 'rgba(255,255,255,0.45)' : T.linha}`, borderRadius: 999, padding: '6px 16px', fontSize: 24, fontWeight: 600, color: suave }, '18+')
      : null,
  );
}

/** Cartão branco com borda fina (linhas de bolões, cota, jogos). */
const cartao = (style: Record<string, unknown>, ...filhos: (No | string | null | false | undefined)[]) => h('div', { backgroundColor: T.cartao, border: `2px solid ${T.linha}`, borderRadius: 20, color: T.tinta, ...style }, ...filhos);
const ponto = (cor: string, tam = 18) => h('div', { width: tam, height: tam, borderRadius: tam, backgroundColor: cor, flexShrink: 0 });

function bolas(dezenas: number[], cor: string, extra?: string | null): No {
  const tam = dezenas.length > 10 ? 96 : 128;
  return h(
    'div',
    { flexDirection: 'column', alignItems: 'center' },
    h(
      'div',
      { flexWrap: 'wrap', justifyContent: 'center', gap: 20 },
      ...dezenas.map((d) => h('div', { width: tam, height: tam, borderRadius: tam, backgroundColor: cor, color: textoSobre(cor), alignItems: 'center', justifyContent: 'center', fontSize: tam * 0.44, fontWeight: 700, letterSpacing: -1 }, String(d).padStart(2, '0'))),
    ),
    extra ? h('div', { fontSize: 34, marginTop: 28, fontWeight: 600 }, extra) : null,
  );
}

export function arteResultado(d: DadosResultado, marca: Marca): No {
  const m = MODALIDADES[d.modalidade];
  const corpo = h('div', { flexDirection: 'column', alignItems: 'center' }, bolas(d.dezenas, m.cor, d.extra), cartao({ marginTop: 44, borderRadius: 24, padding: '16px 34px', fontSize: 34, fontWeight: 600, textAlign: 'center' }, d.destaque));
  return moldura(m.cor, 'Resultado', `${NOME_MODALIDADE[d.modalidade]} ${d.concurso}`, d.data, corpo, marca);
}

export function arteBoloes(d: DadosBoloes, marca: Marca): No {
  const cor = d.itens[0] ? MODALIDADES[d.itens[0].modalidade].cor : T.marca;
  const linhas = d.itens.slice(0, 5).map((b) =>
    cartao(
      { alignItems: 'center', gap: 22, padding: '16px 28px', marginBottom: 12 },
      h('div', { width: 12, height: 60, borderRadius: 6, backgroundColor: MODALIDADES[b.modalidade].cor, flexShrink: 0 }),
      h('div', { flexDirection: 'column', flex: 1 }, h('div', { fontSize: 34, fontWeight: 700 }, `${NOME_MODALIDADE[b.modalidade]} ${b.concurso}`), h('div', { fontSize: 24, color: T.suave, marginTop: 2 }, `${b.formato} · restam ${b.restam}`)),
      h('div', { fontSize: 42, fontWeight: 700, letterSpacing: -1 }, brl(b.valorCota)),
    ),
  );
  const corpo = d.itens.length
    ? h('div', { flexDirection: 'column' }, ...linhas, d.itens.length > 5 ? h('div', { fontSize: 26, color: T.suave, marginTop: 4 }, `+ ${d.itens.length - 5} bolões à venda`) : null)
    : h('div', { fontSize: 44, fontWeight: 600 }, 'Novos bolões em breve. Fale com a gente!');
  return moldura(cor, 'Bolões disponíveis', 'Garanta sua cota', 'Cotas oficiais CAIXA, com tarifa de serviço', corpo, marca);
}

/** Linhas de números do bolão; os acertados na cor da loteria, os outros só contornados. */
function jogosMarcados(jogos: JogoEmDestaque[], cor: string, tam = 56): No {
  return h(
    'div',
    { flexDirection: 'column', alignItems: 'center', gap: 12, marginTop: 28 },
    ...jogos.map((j) =>
      h(
        'div',
        { flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
        ...j.numeros.map((x) =>
          h(
            'div',
            {
              width: tam,
              height: tam,
              borderRadius: tam,
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: tam * 0.42,
              fontWeight: 700,
              ...(x.acertou ? { backgroundColor: cor, color: textoSobre(cor) } : { backgroundColor: T.cartao, border: `3px solid ${T.linha}`, color: '#a09f98' }),
            },
            String(x.n).padStart(2, '0'),
          ),
        ),
      ),
    ),
  );
}

export function artePremiado(d: DadosPremio, marca: Marca): No {
  const cor = MODALIDADES[d.modalidade].cor;
  const comJogos = !!d.jogos?.length;
  const corpo = h(
    'div',
    { flexDirection: 'column', alignItems: 'center' },
    h('div', { fontSize: comJogos ? 40 : 52, fontWeight: 600, textAlign: 'center', color: T.suave }, d.descricao),
    h('div', { fontSize: comJogos ? 100 : 128, fontWeight: 700, marginTop: comJogos ? 4 : 16, letterSpacing: -4, color: corComoTexto(cor) }, brl(d.valor)),
    comJogos ? jogosMarcados(d.jogos!, cor, d.jogos!.some((j) => j.numeros.length > 10) ? 44 : 56) : h('div', { fontSize: 34, marginTop: 16, color: T.suave }, 'de prêmio para os nossos cotistas'),
  );
  return moldura(cor, 'Bolão premiado', `${NOME_MODALIDADE[d.modalidade]} ${d.concurso}`, 'Parabéns aos ganhadores!', corpo, marca);
}

export function arteSaiuAqui(d: DadosPremio, marca: Marca): No {
  const cor = MODALIDADES[d.modalidade].cor;
  const corpo = h(
    'div',
    { flexDirection: 'column', alignItems: 'center' },
    h('div', { fontSize: 176, fontWeight: 700, lineHeight: 1, letterSpacing: -7, gap: 40 }, h('span', {}, 'Saiu'), h('span', { color: corComoTexto(cor) }, 'aqui!')),
    h('div', { fontSize: 46, fontWeight: 600, marginTop: 36, textAlign: 'center' }, `${d.descricao} da ${NOME_MODALIDADE[d.modalidade]} ${d.concurso}`),
    cartao({ marginTop: 26, borderRadius: 24, padding: '14px 36px', fontSize: 68, fontWeight: 700, letterSpacing: -2 }, brl(d.valor)),
  );
  return moldura(cor, 'Premiado na lotérica', 'A sorte passou por aqui', 'Venha fazer a sua aposta', corpo, marca);
}

export interface DadosAdesivo {
  /** Endereço do site público (vai no QR code). */
  url: string;
  /** QR code em SVG (gerado com a lib qrcode). */
  qrSvg: string;
}

/** Adesivo para a vitrine e o balcão: "Bolões aqui" com o QR code do site da lotérica. */
export function arteAdesivo(d: DadosAdesivo, marca: Marca): No {
  const qr = `data:image/svg+xml;base64,${Buffer.from(d.qrSvg).toString('base64')}`;
  const corpo = h(
    'div',
    { alignItems: 'center', gap: 52 },
    cartao({ borderRadius: 28, padding: 24, flexShrink: 0 }, { type: 'img', props: { src: qr, width: 340, height: 340, style: { width: 340, height: 340 } } }),
    h(
      'div',
      { flexDirection: 'column', flex: 1 },
      h('div', { fontSize: 48, fontWeight: 700, lineHeight: 1.1, letterSpacing: -1 }, 'Aponte a câmera do celular'),
      h('div', { fontSize: 31, marginTop: 18, color: T.suave, lineHeight: 1.35 }, 'Veja os bolões à venda, escolha a sua cota e peça pelo WhatsApp.'),
      h('div', { fontSize: 25, marginTop: 22, fontWeight: 600, color: T.marca }, d.url.replace(/^https?:\/\//, '')),
    ),
  );
  return moldura(T.marca, 'Bolão CAIXA', 'Bolões aqui', 'Cotas oficiais das Loterias CAIXA', corpo, marca);
}

// IBM Plex Sans (SIL Open Font License, ver assets/fontes/LICENSE-IBM-Plex-OFL.txt), lida do disco: o
// webpack transformaria `new URL(..., import.meta.url)` em URL pública, que o fs não abre. O Satori não lê
// woff2, por isso os .woff estáticos (400, 600 e 700).
function arquivoFonte(nome: string): string {
  const candidatos = [join(process.cwd(), 'assets', 'fontes', nome), join(process.cwd(), 'apps', 'web', 'assets', 'fontes', nome), join(process.cwd(), '..', 'web', 'assets', 'fontes', nome)];
  const achado = candidatos.find((c) => existsSync(c));
  if (!achado) throw new Error(`fonte das artes não encontrada (${nome}); rode a web a partir de apps/web`);
  return achado;
}

let fontes: { name: string; data: Buffer; weight: 400 | 600 | 700; style: 'normal' }[] | null = null;
function carregarFontes() {
  fontes ??= ([400, 600, 700] as const).map((weight) => ({ name: FONTE, data: readFileSync(arquivoFonte(`ibm-plex-sans-latin-${weight}-normal.woff`)), weight, style: 'normal' as const }));
  return fontes;
}

/** Desenha a arte em PNG (largura `tamanho`; a altura segue a proporção da arte: 1080 x 1080 ou o story 1080 x 1920). */
export async function renderizarPng(no: No, tamanho = 1080): Promise<Buffer> {
  const estilo = (no.props.style ?? {}) as { width?: number; height?: number };
  const svg = await satori(no as unknown as Parameters<typeof satori>[0], { width: estilo.width ?? 1080, height: estilo.height ?? 1080, fonts: carregarFontes() });
  return Buffer.from(new Resvg(svg, { fitTo: { mode: 'width', value: tamanho } }).render().asPng());
}

// ---------------------------------------------------------------------------------------------
// Story por bolão, gerador de balcão e "corre amanhã"

export interface DadosStoryBolao {
  modalidade: ModalidadeSlug;
  concurso: number;
  /** "sábado, 06/12 às 21h" */
  sorteio: string | null;
  premioEstimado: number | null;
  jogos: number;
  dezenas: number;
  /** Valor da cota COM tarifa. */
  valorCota: number;
  restam: number;
  total: number;
  /** Até 4 jogos para mostrar (opcional). */
  numeros?: number[][] | null;
  /** Rótulo do canal ("Reserve pelo WhatsApp (11) 9..." ou o site). */
  chamada: string;
}

/** Selo 18+ grande no canto do story (o rodapé também leva o 18+). */
const selo18 = () => h('div', { position: 'absolute', top: 74, right: 80, width: 104, height: 104, borderRadius: 104, border: `5px solid ${T.tinta}`, alignItems: 'center', justifyContent: 'center', fontSize: 36, fontWeight: 700, color: T.tinta }, '18+');

/** Story 1080 x 1920 de UM bolão à venda: loteria, concurso, sorteio, prêmio, jogos, cota e cotas que restam. */
export function arteStoryBolao(d: DadosStoryBolao, marca: Marca): No {
  const m = MODALIDADES[d.modalidade];
  const vendidas = Math.max(0, d.total - d.restam);
  const pct = d.total ? vendidas / d.total : 0;
  const corpo = h(
    'div',
    { flexDirection: 'column', gap: 40 },
    d.premioEstimado ? h('div', { flexDirection: 'column' }, h('div', { fontSize: 34, color: T.suave }, 'Prêmio estimado'), h('div', { fontSize: 112, fontWeight: 700, lineHeight: 1.05, letterSpacing: -4, color: corComoTexto(m.cor) }, brl(d.premioEstimado))) : null,
    h('div', { fontSize: 44, fontWeight: 700 }, `${d.jogos} ${d.jogos > 1 ? 'jogos' : 'jogo'} de ${d.dezenas} números`),
    d.numeros?.length
      ? h(
          'div',
          { flexDirection: 'column', gap: 10 },
          ...d.numeros.slice(0, 4).map((j) => cartao({ fontSize: j.length > 12 ? 30 : 38, fontWeight: 600, letterSpacing: 2, borderRadius: 16, padding: '12px 22px' }, j.map((x) => String(x).padStart(2, '0')).join('  '))),
          d.numeros.length > 4 ? h('div', { fontSize: 30, color: T.suave }, `+ ${d.numeros.length - 4} jogos`) : null,
        )
      : null,
    cartao(
      { flexDirection: 'column', borderRadius: 28, padding: '36px 40px' },
      h('div', { justifyContent: 'space-between', alignItems: 'flex-end' }, h('div', { fontSize: 38, color: T.suave }, 'Cota'), h('div', { fontSize: 116, fontWeight: 700, lineHeight: 1, letterSpacing: -4 }, brl(d.valorCota))),
      h('div', { marginTop: 30, height: 24, borderRadius: 24, backgroundColor: T.trilho }, h('div', { width: `${Math.round(pct * 100)}%`, height: 24, borderRadius: 24, backgroundColor: m.cor })),
      h('div', { marginTop: 14, fontSize: 34, fontWeight: 700 }, d.restam === 1 ? 'Última cota!' : `Restam ${d.restam} de ${d.total} cotas`),
    ),
    h('div', { fontSize: 36, fontWeight: 700, color: T.marca }, d.chamada),
  );
  const no = moldura(m.cor, 'Bolão CAIXA', `${NOME_MODALIDADE[d.modalidade]} ${d.concurso}`, d.sorteio ? `Sorteio ${d.sorteio}` : 'Cotas oficiais CAIXA, com tarifa de serviço', corpo, marca, { altura: 1920 });
  (no.props.children as No[]).push(selo18());
  return no;
}

export type EstiloBalcao = 'faixa' | 'cartaz' | 'minimo';
export const ESTILOS_BALCAO: EstiloBalcao[] = ['faixa', 'cartaz', 'minimo'];

export interface DadosBalcao {
  modalidade: ModalidadeSlug;
  concurso: number;
  jogos: number;
  numeros: number;
  cotas: number;
  /** Valor da cota COM tarifa (o que o cliente paga). */
  valorCota: number;
  sorteio: string | null;
}

/**
 * Bolão de balcão (registrado no terminal) com os dados digitados pelo dono, em 3 estilos próprios:
 * faixa (papel claro com o cartão da cota), cartaz (fundo de tinta, preço enorme) e mínimo (branco, sem rodapé).
 */
export function arteBalcao(d: DadosBalcao, estilo: EstiloBalcao, marca: Marca): No {
  const m = MODALIDADES[d.modalidade];
  const nome = d.concurso ? `${NOME_MODALIDADE[d.modalidade]} ${d.concurso}` : NOME_MODALIDADE[d.modalidade]!;
  const detalhe = `${d.jogos} ${d.jogos > 1 ? 'jogos' : 'jogo'} de ${d.numeros} números · ${d.cotas} cotas`;
  const aviso = 'Bolão CAIXA registrado na lotérica · cota garantida após a confirmação · 18+';
  if (estilo === 'cartaz') {
    const corpo = h(
      'div',
      { flexDirection: 'column', alignItems: 'center', textAlign: 'center' },
      h('div', { fontSize: 44, fontWeight: 600 }, detalhe),
      h('div', { fontSize: 200, fontWeight: 700, lineHeight: 1, marginTop: 30, letterSpacing: -8, color: corSobreTinta(m.cor) }, brl(d.valorCota)),
      h('div', { fontSize: 38, marginTop: 10, color: 'rgba(255,255,255,0.7)' }, 'por cota'),
      d.sorteio ? h('div', { fontSize: 36, marginTop: 36, fontWeight: 600 }, `Sorteio ${d.sorteio}`) : null,
      h('div', { fontSize: 23, marginTop: 28, color: 'rgba(255,255,255,0.6)' }, aviso),
    );
    return moldura(m.cor, 'Bolão no balcão', nome, 'Garanta a sua cota na loja', corpo, marca, { escuro: true });
  }
  if (estilo === 'minimo') {
    return h(
      'div',
      // sem padding na raiz: no Satori ele soma ao tamanho e a arte passaria de 1080 (o fim seria cortado)
      { width: 1080, height: 1080, flexDirection: 'column', backgroundColor: T.cartao, color: T.tinta, fontFamily: FONTE, position: 'relative' },
      h(
        'div',
        { flexDirection: 'column', position: 'absolute', left: 80, right: 80, top: 80 },
        h('div', { height: 14, width: 200, backgroundColor: m.cor, borderRadius: 7 }),
        h('div', { fontSize: 32, fontWeight: 600, marginTop: 44, color: corComoTexto(m.cor) }, 'Bolão no balcão'),
        h('div', { fontSize: 100, fontWeight: 700, marginTop: 10, lineHeight: 1.02, letterSpacing: -3 }, nome),
        h('div', { fontSize: 36, marginTop: 20, color: T.suave }, detalhe),
        d.sorteio ? h('div', { fontSize: 34, marginTop: 8, color: T.suave }, `Sorteio ${d.sorteio}`) : null,
      ),
      h(
        'div',
        { flexDirection: 'column', position: 'absolute', left: 80, right: 80, bottom: 72 },
        h('div', { fontSize: 136, fontWeight: 700, lineHeight: 1, letterSpacing: -5 }, brl(d.valorCota)),
        h('div', { fontSize: 32, color: T.suave, marginTop: 8 }, 'por cota'),
        h('div', { height: 2, backgroundColor: T.linha, marginTop: 34 }),
        h('div', { marginTop: 22, justifyContent: 'space-between', alignItems: 'center', gap: 24 }, h('div', { fontSize: 30, fontWeight: 700 }, marca.nome), h('div', { fontSize: 27, color: T.suave }, marca.whatsapp ? `WhatsApp ${fone(marca.whatsapp)}` : (marca.cidadeUf ?? ''))),
        h('div', { fontSize: 21, marginTop: 12, color: '#a09f98' }, aviso),
      ),
    );
  }
  const corpo = h(
    'div',
    { flexDirection: 'column' },
    cartao(
      { borderRadius: 28, padding: '36px 44px', flexDirection: 'column', borderLeft: `14px solid ${m.cor}` },
      h('div', { fontSize: 38, fontWeight: 600 }, detalhe),
      h('div', { justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 22 }, h('div', { fontSize: 36, color: T.suave }, 'Cota'), h('div', { fontSize: 124, fontWeight: 700, lineHeight: 1, letterSpacing: -4 }, brl(d.valorCota))),
    ),
    d.sorteio ? h('div', { fontSize: 36, fontWeight: 600, marginTop: 30 }, `Sorteio ${d.sorteio}`) : null,
    h('div', { fontSize: 23, marginTop: 18, color: T.suave }, aviso),
  );
  return moldura(m.cor, 'Bolão no balcão', nome, 'Reserve a sua cota', corpo, marca);
}

export interface DadosAmanha {
  /** "terça, 02/12" */
  dia: string;
  itens: { modalidade: ModalidadeSlug; concurso: number | null; premioEstimado: number | null }[];
}

/** "Corre amanhã": os sorteios do dia seguinte com o prêmio estimado (quando a CAIXA já divulgou). */
export function arteAmanha(d: DadosAmanha, marca: Marca): No {
  const cor = d.itens[0] ? MODALIDADES[d.itens[0].modalidade].cor : T.marca;
  const linhas = d.itens.slice(0, 6).map((i) =>
    cartao(
      { justifyContent: 'space-between', alignItems: 'center', padding: '18px 28px', marginBottom: 12, gap: 20 },
      h('div', { alignItems: 'center', gap: 18 }, ponto(MODALIDADES[i.modalidade].cor, 24), h('div', { fontSize: 36, fontWeight: 700 }, `${NOME_MODALIDADE[i.modalidade]}${i.concurso ? ` ${i.concurso}` : ''}`)),
      h('div', { fontSize: 40, fontWeight: 700, letterSpacing: -1, color: i.premioEstimado ? T.tinta : T.suave }, i.premioEstimado ? brl(i.premioEstimado) : 'aposte já'),
    ),
  );
  const corpo = d.itens.length ? h('div', { flexDirection: 'column' }, ...linhas) : h('div', { fontSize: 44, fontWeight: 600 }, 'Sem sorteio amanhã. Aproveite para garantir a sua cota!');
  return moldura(cor, 'Corre amanhã', 'Prêmios de amanhã', d.dia, corpo, marca, { compacto: d.itens.length > 4 });
}

export interface DadosSemana {
  /** "30/11 a 06/12" */
  periodo: string;
  dias: { rotulo: string; sorteios: { modalidade: ModalidadeSlug; numero: number | null; destaque: string | null }[] }[];
}

/** Sorteios dos próximos 7 dias (calendário para salvar como imagem). */
export function arteSemana(d: DadosSemana, marca: Marca): No {
  const linhas = d.dias.map((dia, i) =>
    h(
      'div',
      { alignItems: 'flex-start', gap: 18, padding: '9px 0', borderTop: i ? `2px solid ${T.linha}` : 'none' },
      h('div', { width: 150, fontSize: 24, fontWeight: 700, flexShrink: 0, paddingTop: 3 }, dia.rotulo),
      h(
        'div',
        { flexWrap: 'wrap', gap: 8, flex: 1 },
        ...(dia.sorteios.length
          ? dia.sorteios.map((s) =>
              h(
                'div',
                {
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 20,
                  borderRadius: 999,
                  padding: '4px 12px',
                  ...(s.destaque ? { backgroundColor: T.tinta, color: '#ffffff', fontWeight: 700 } : { backgroundColor: T.cartao, border: `2px solid ${T.linha}`, fontWeight: 600 }),
                },
                ponto(MODALIDADES[s.modalidade].cor, 14),
                `${NOME_MODALIDADE[s.modalidade]}${s.numero ? ` ${s.numero}` : ''}${s.destaque ? ` · ${s.destaque.replace(' (prêmio reforçado)', '')}` : ''}`,
              ),
            )
          : [h('div', { fontSize: 22, color: T.suave, paddingTop: 3 }, 'sem sorteio')]),
      ),
    ),
  );
  return moldura(T.marca, 'Calendário', 'Sorteios da semana', d.periodo, h('div', { flexDirection: 'column' }, ...linhas), marca, { compacto: true });
}

export interface DadosVirada {
  /** Dias até 31/12 (0 = hoje). */
  dias: number;
  ano: number;
  premioEstimado: number | null;
  /** A menor cota com tarifa entre os bolões da Virada à venda na loja (opcional). */
  cotaDesde: number | null;
}

/** Visual especial da Mega da Virada: fundo de tinta com ocre, contagem dos dias e o prêmio estimado. */
export function arteVirada(d: DadosVirada, marca: Marca): No {
  const ouro = '#e8b44c';
  const corpo = h(
    'div',
    { flexDirection: 'column', alignItems: 'center', textAlign: 'center' },
    h('div', { fontSize: 40, fontWeight: 600, color: 'rgba(255,255,255,0.75)' }, d.dias === 0 ? 'É hoje, às 20h' : 'Faltam'),
    d.dias === 0 ? null : h('div', { fontSize: 230, fontWeight: 700, lineHeight: 1, letterSpacing: -8, color: ouro }, String(d.dias)),
    d.dias === 0 ? null : h('div', { fontSize: 44, fontWeight: 600, marginTop: 4 }, d.dias === 1 ? 'dia para a Virada' : 'dias para a Virada'),
    d.premioEstimado ? h('div', { fontSize: 32, marginTop: 34, color: 'rgba(255,255,255,0.75)' }, 'Prêmio estimado') : null,
    d.premioEstimado ? h('div', { fontSize: 76, fontWeight: 700, letterSpacing: -2, color: ouro }, brl(d.premioEstimado)) : null,
    h('div', { fontSize: 34, fontWeight: 600, marginTop: d.premioEstimado ? 26 : 40 }, d.cotaDesde ? `Cotas de bolão a partir de ${brl(d.cotaDesde)}` : 'Garanta a sua cota de bolão'),
  );
  return moldura(ouro, `Mega da Virada ${d.ano}`, 'A maior do ano', 'Sorteio em 31/12 às 20h', corpo, marca, { escuro: true });
}
