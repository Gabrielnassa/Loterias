import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import satori from 'satori';
import { MODALIDADES, type JogoEmDestaque, type ModalidadeSlug } from '@radar/core';
import { NOME_MODALIDADE } from './formato';

/**
 * Gerador de artes (Fase 5) com Satori -> SVG -> PNG (resvg), 1080 x 1080 para Instagram/WhatsApp.
 * Design próprio do Radar (faixa com a cor da loteria, bolas brancas, rodapé com a marca da
 * lotérica). Tipos: resultado do sorteio, bolões disponíveis, bolão premiado e "Saiu aqui!".
 */
export type TipoArte = 'resultado' | 'boloes' | 'premiado' | 'saiu-aqui' | 'adesivo' | 'story' | 'balcao' | 'amanha' | 'semana';
export const TIPOS_ARTE: TipoArte[] = ['resultado', 'boloes', 'premiado', 'saiu-aqui', 'adesivo', 'story', 'balcao', 'amanha', 'semana'];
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
}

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

function escurecer(hex: string, f = 0.55): string {
  const n = parseInt(hex.slice(1), 16);
  const c = (s: number) => Math.round(((n >> s) & 255) * f);
  return `rgb(${c(16)}, ${c(8)}, ${c(0)})`;
}

function moldura(cor: string, rotulo: string, titulo: string, subtitulo: string, corpo: No, marca: Marca, altura = 1080): No {
  return h(
    'div',
    { width: 1080, height: altura, flexDirection: 'column', backgroundImage: `linear-gradient(160deg, ${cor} 0%, ${escurecer(cor)} 100%)`, color: 'white', fontFamily: 'Inter' },
    h(
      'div',
      { flexDirection: 'column', padding: '64px 72px 0 72px' },
      h('div', { fontSize: 30, fontWeight: 700, letterSpacing: 6, opacity: 0.85 }, rotulo.toUpperCase()),
      h('div', { fontSize: 84, fontWeight: 700, marginTop: 12, lineHeight: 1.05 }, titulo),
      h('div', { fontSize: 36, marginTop: 8, opacity: 0.9 }, subtitulo),
    ),
    h('div', { flex: 1, flexDirection: 'column', justifyContent: 'center', padding: '0 72px' }, corpo),
    h(
      'div',
      { backgroundColor: 'rgba(255,255,255,0.95)', color: '#0f172a', padding: '32px 72px', alignItems: 'center', gap: 28 },
      marca.logo ? { type: 'img', props: { src: marca.logo, width: 104, height: 104, style: { objectFit: 'contain', borderRadius: 16 } } } : null,
      h(
        'div',
        { flexDirection: 'column', flex: 1 },
        h('div', { fontSize: 44, fontWeight: 700 }, marca.nome),
        h(
          'div',
          { fontSize: 28, marginTop: 6, color: '#334155', flexWrap: 'wrap' },
          [marca.whatsapp ? `WhatsApp ${fone(marca.whatsapp)}` : null, marca.instagram ? `@${marca.instagram}` : null, marca.endereco ?? marca.cidadeUf ?? null].filter(Boolean).join('   ·   '),
        ),
      ),
    ),
  );
}

function bolas(dezenas: number[], extra?: string | null): No {
  const tam = dezenas.length > 10 ? 96 : 128;
  return h(
    'div',
    { flexDirection: 'column', alignItems: 'center' },
    h(
      'div',
      { flexWrap: 'wrap', justifyContent: 'center', gap: 22 },
      ...dezenas.map((d) =>
        h('div', { width: tam, height: tam, borderRadius: tam, backgroundColor: 'white', color: '#0f172a', alignItems: 'center', justifyContent: 'center', fontSize: tam * 0.45, fontWeight: 700 }, String(d).padStart(2, '0')),
      ),
    ),
    extra ? h('div', { fontSize: 36, marginTop: 28, fontWeight: 700 }, extra) : null,
  );
}

export function arteResultado(d: DadosResultado, marca: Marca): No {
  const m = MODALIDADES[d.modalidade];
  return moldura(m.cor, 'Resultado', `${NOME_MODALIDADE[d.modalidade]} ${d.concurso}`, d.data, h('div', { flexDirection: 'column', alignItems: 'center' }, bolas(d.dezenas, d.extra), h('div', { fontSize: 40, marginTop: 40, fontWeight: 700, textAlign: 'center' }, d.destaque)), marca);
}

export function arteBoloes(d: DadosBoloes, marca: Marca): No {
  const cor = d.itens[0] ? MODALIDADES[d.itens[0].modalidade].cor : '#0e7490';
  const linhas = d.itens.slice(0, 6).map((b) =>
    h(
      'div',
      { justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 20, padding: '18px 28px', marginBottom: 14 },
      h('div', { flexDirection: 'column' }, h('div', { fontSize: 36, fontWeight: 700 }, `${NOME_MODALIDADE[b.modalidade]} ${b.concurso}`), h('div', { fontSize: 26, opacity: 0.85 }, `${b.formato} · restam ${b.restam}`)),
      h('div', { fontSize: 44, fontWeight: 700 }, brl(b.valorCota)),
    ),
  );
  const corpo = d.itens.length ? h('div', { flexDirection: 'column' }, ...linhas) : h('div', { fontSize: 44 }, 'Novos bolões em breve. Fale com a gente!');
  return moldura(cor, 'Bolões disponíveis', 'Garanta sua cota', 'Cotas oficiais CAIXA, com tarifa de serviço', corpo, marca);
}

/** Linhas de números do bolão; os acertados em destaque (bola branca), os outros só contornados. */
function jogosMarcados(jogos: JogoEmDestaque[], tam = 56): No {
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
              ...(x.acertou ? { backgroundColor: 'white', color: '#0f172a' } : { border: '3px solid rgba(255,255,255,0.45)', color: 'rgba(255,255,255,0.75)' }),
            },
            String(x.n).padStart(2, '0'),
          ),
        ),
      ),
    ),
  );
}

export function artePremiado(d: DadosPremio, marca: Marca): No {
  const comJogos = !!d.jogos?.length;
  const corpo = h(
    'div',
    { flexDirection: 'column', alignItems: 'center' },
    h('div', { fontSize: comJogos ? 44 : 56, fontWeight: 700, textAlign: 'center' }, d.descricao),
    h('div', { fontSize: comJogos ? 96 : 120, fontWeight: 700, marginTop: comJogos ? 8 : 24 }, brl(d.valor)),
    comJogos ? jogosMarcados(d.jogos!, d.jogos!.some((j) => j.numeros.length > 10) ? 44 : 56) : h('div', { fontSize: 34, marginTop: 16, opacity: 0.9 }, 'de prêmio para os nossos cotistas'),
  );
  return moldura(MODALIDADES[d.modalidade].cor, 'Bolão premiado', `${NOME_MODALIDADE[d.modalidade]} ${d.concurso}`, 'Parabéns aos ganhadores!', corpo, marca);
}

export function arteSaiuAqui(d: DadosPremio, marca: Marca): No {
  const corpo = h('div', { flexDirection: 'column', alignItems: 'center' }, h('div', { fontSize: 170, fontWeight: 700, lineHeight: 1 }, 'Saiu aqui!'), h('div', { fontSize: 52, fontWeight: 700, marginTop: 32, textAlign: 'center' }, `${d.descricao} da ${NOME_MODALIDADE[d.modalidade]} ${d.concurso}`), h('div', { fontSize: 72, fontWeight: 700, marginTop: 20 }, brl(d.valor)));
  return moldura(MODALIDADES[d.modalidade].cor, 'Premiado na lotérica', 'A sorte passou por aqui', 'Venha fazer a sua aposta', corpo, marca);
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
    { alignItems: 'center', gap: 48 },
    h('div', { backgroundColor: 'white', borderRadius: 28, padding: 22 }, { type: 'img', props: { src: qr, width: 360, height: 360, style: { width: 360, height: 360 } } }),
    h(
      'div',
      { flexDirection: 'column', flex: 1 },
      h('div', { fontSize: 46, fontWeight: 700, lineHeight: 1.15 }, 'Aponte a câmera do celular'),
      h('div', { fontSize: 32, marginTop: 16, opacity: 0.92, lineHeight: 1.3 }, 'Veja os bolões à venda, escolha a sua cota e peça pelo WhatsApp.'),
      h('div', { fontSize: 24, marginTop: 22, opacity: 0.8 }, d.url.replace(/^https?:\/\//, '')),
    ),
  );
  return moldura('#0f766e', 'Bolão CAIXA', 'Bolões aqui', 'Cotas oficiais das Loterias CAIXA', corpo, marca);
}

// Inter (SIL Open Font License, ver assets/fontes/LICENSE-Inter-OFL.txt), lida do disco: o webpack
// transformaria `new URL(..., import.meta.url)` em URL pública, que o fs não abre.
function arquivoFonte(nome: string): string {
  const candidatos = [join(process.cwd(), 'assets', 'fontes', nome), join(process.cwd(), 'apps', 'web', 'assets', 'fontes', nome), join(process.cwd(), '..', 'web', 'assets', 'fontes', nome)];
  const achado = candidatos.find((c) => existsSync(c));
  if (!achado) throw new Error(`fonte das artes não encontrada (${nome}); rode a web a partir de apps/web`);
  return achado;
}

let fontes: { name: string; data: Buffer; weight: 400 | 700; style: 'normal' }[] | null = null;
function carregarFontes() {
  fontes ??= [
    { name: 'Inter', data: readFileSync(arquivoFonte('inter-latin-400-normal.woff')), weight: 400, style: 'normal' },
    { name: 'Inter', data: readFileSync(arquivoFonte('inter-latin-700-normal.woff')), weight: 700, style: 'normal' },
  ];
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

const selo18 = () => h('div', { position: 'absolute', top: 56, right: 56, width: 112, height: 112, borderRadius: 112, border: '6px solid white', alignItems: 'center', justifyContent: 'center', fontSize: 40, fontWeight: 700 }, '18+');

/** Story 1080 x 1920 de UM bolão à venda: loteria, concurso, sorteio, prêmio, jogos, cota e cotas que restam. */
export function arteStoryBolao(d: DadosStoryBolao, marca: Marca): No {
  const m = MODALIDADES[d.modalidade];
  const vendidas = Math.max(0, d.total - d.restam);
  const pct = d.total ? vendidas / d.total : 0;
  const corpo = h(
    'div',
    { flexDirection: 'column', gap: 36 },
    d.premioEstimado ? h('div', { flexDirection: 'column' }, h('div', { fontSize: 34, opacity: 0.85 }, 'Prêmio estimado'), h('div', { fontSize: 104, fontWeight: 700, lineHeight: 1.05 }, brl(d.premioEstimado))) : null,
    h('div', { fontSize: 44, fontWeight: 700 }, `${d.jogos} ${d.jogos > 1 ? 'jogos' : 'jogo'} de ${d.dezenas} números`),
    d.numeros?.length
      ? h(
          'div',
          { flexDirection: 'column', gap: 10 },
          ...d.numeros.slice(0, 4).map((j) => h('div', { fontSize: j.length > 12 ? 30 : 38, letterSpacing: 2, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 16, padding: '10px 20px' }, j.map((x) => String(x).padStart(2, '0')).join('  '))),
          d.numeros.length > 4 ? h('div', { fontSize: 30, opacity: 0.85 }, `+ ${d.numeros.length - 4} jogos`) : null,
        )
      : null,
    h(
      'div',
      { flexDirection: 'column', backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 28, padding: '32px 36px' },
      h('div', { justifyContent: 'space-between', alignItems: 'flex-end' }, h('div', { fontSize: 38 }, 'Cota'), h('div', { fontSize: 112, fontWeight: 700, lineHeight: 1 }, brl(d.valorCota))),
      h('div', { marginTop: 28, height: 28, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.25)' }, h('div', { width: `${Math.round(pct * 100)}%`, height: 28, borderRadius: 28, backgroundColor: 'white' })),
      h('div', { marginTop: 14, fontSize: 34, fontWeight: 700 }, d.restam === 1 ? 'Última cota!' : `Restam ${d.restam} de ${d.total} cotas`),
    ),
    h('div', { fontSize: 36, fontWeight: 700 }, d.chamada),
  );
  const no = moldura(m.cor, 'Bolão CAIXA', `${NOME_MODALIDADE[d.modalidade]} ${d.concurso}`, d.sorteio ? `Sorteio ${d.sorteio}` : 'Cotas oficiais CAIXA, com tarifa de serviço', corpo, marca, 1920);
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

/** Bolão de balcão (registrado no terminal) com os dados digitados pelo dono, em 3 estilos próprios. */
export function arteBalcao(d: DadosBalcao, estilo: EstiloBalcao, marca: Marca): No {
  const m = MODALIDADES[d.modalidade];
  const nome = d.concurso ? `${NOME_MODALIDADE[d.modalidade]} ${d.concurso}` : NOME_MODALIDADE[d.modalidade]!;
  const detalhe = `${d.jogos} ${d.jogos > 1 ? 'jogos' : 'jogo'} de ${d.numeros} números · ${d.cotas} cotas`;
  const rodape = 'Bolão CAIXA registrado na lotérica · cota garantida após a confirmação · 18+';
  if (estilo === 'cartaz') {
    const corpo = h(
      'div',
      { flexDirection: 'column', alignItems: 'center', textAlign: 'center' },
      h('div', { fontSize: 46, fontWeight: 700 }, detalhe),
      h('div', { fontSize: 210, fontWeight: 700, lineHeight: 1, marginTop: 28 }, brl(d.valorCota)),
      h('div', { fontSize: 40, marginTop: 8, opacity: 0.9 }, 'por cota'),
      d.sorteio ? h('div', { fontSize: 38, marginTop: 36, fontWeight: 700 }, `Sorteio ${d.sorteio}`) : null,
      h('div', { fontSize: 24, marginTop: 30, opacity: 0.8 }, rodape),
    );
    return moldura(m.cor, 'Bolão no balcão', nome, 'Garanta a sua cota na loja', corpo, marca);
  }
  if (estilo === 'minimo') {
    return h(
      'div',
      // sem padding na raiz: no Satori ele soma ao tamanho e a arte passaria de 1080 (o fim seria cortado)
      { width: 1080, height: 1080, flexDirection: 'column', backgroundColor: '#fbfaf6', color: '#111827', fontFamily: 'Inter', position: 'relative' },
      h(
        'div',
        { flexDirection: 'column', position: 'absolute', left: 80, right: 80, top: 80 },
        h('div', { height: 18, width: 220, backgroundColor: m.cor, borderRadius: 9 }),
        h('div', { fontSize: 34, fontWeight: 700, marginTop: 44, letterSpacing: 6, color: m.cor }, 'BOLÃO NO BALCÃO'),
        h('div', { fontSize: 100, fontWeight: 700, marginTop: 10, lineHeight: 1.05 }, nome),
        h('div', { fontSize: 38, marginTop: 18, color: '#374151' }, detalhe),
        d.sorteio ? h('div', { fontSize: 34, marginTop: 8, color: '#374151' }, `Sorteio ${d.sorteio}`) : null,
      ),
      h(
        'div',
        { flexDirection: 'column', position: 'absolute', left: 80, right: 80, bottom: 72 },
        h('div', { fontSize: 132, fontWeight: 700, lineHeight: 1 }, brl(d.valorCota)),
        h('div', { fontSize: 32, color: '#374151', marginTop: 6 }, 'por cota'),
        h('div', { height: 2, backgroundColor: '#e5e7eb', marginTop: 32 }),
        h('div', { marginTop: 22, justifyContent: 'space-between', alignItems: 'center', gap: 24 }, h('div', { fontSize: 30, fontWeight: 700 }, marca.nome), h('div', { fontSize: 28, color: '#374151' }, marca.whatsapp ? `WhatsApp ${fone(marca.whatsapp)}` : (marca.cidadeUf ?? ''))),
        h('div', { fontSize: 21, marginTop: 12, color: '#6b7280' }, rodape),
      ),
    );
  }
  const corpo = h(
    'div',
    { flexDirection: 'column' },
    h(
      'div',
      { backgroundColor: 'white', color: '#0f172a', borderRadius: 28, padding: '36px 44px', flexDirection: 'column' },
      h('div', { fontSize: 40, fontWeight: 700 }, detalhe),
      h('div', { justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 20 }, h('div', { fontSize: 36, color: '#334155' }, 'Cota'), h('div', { fontSize: 120, fontWeight: 700, lineHeight: 1, color: m.cor }, brl(d.valorCota))),
    ),
    d.sorteio ? h('div', { fontSize: 38, fontWeight: 700, marginTop: 28 }, `Sorteio ${d.sorteio}`) : null,
    h('div', { fontSize: 24, marginTop: 20, opacity: 0.85 }, rodape),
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
  const cor = d.itens[0] ? MODALIDADES[d.itens[0].modalidade].cor : '#0e7490';
  const linhas = d.itens.slice(0, 6).map((i) =>
    h(
      'div',
      { justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 20, padding: '18px 28px', marginBottom: 14 },
      h('div', { alignItems: 'center', gap: 18 }, h('div', { width: 26, height: 26, borderRadius: 26, backgroundColor: MODALIDADES[i.modalidade].cor, border: '3px solid white' }), h('div', { fontSize: 38, fontWeight: 700 }, `${NOME_MODALIDADE[i.modalidade]}${i.concurso ? ` ${i.concurso}` : ''}`)),
      h('div', { fontSize: 42, fontWeight: 700 }, i.premioEstimado ? brl(i.premioEstimado) : 'aposte já'),
    ),
  );
  const corpo = d.itens.length ? h('div', { flexDirection: 'column' }, ...linhas) : h('div', { fontSize: 44 }, 'Sem sorteio amanhã. Aproveite para garantir a sua cota!');
  return moldura(cor, 'Corre amanhã', 'Prêmios de amanhã', d.dia, corpo, marca);
}

export interface DadosSemana {
  /** "30/11 a 06/12" */
  periodo: string;
  dias: { rotulo: string; sorteios: { modalidade: ModalidadeSlug; numero: number | null; destaque: string | null }[] }[];
}

/** Sorteios dos próximos 7 dias (calendário para salvar como imagem). */
export function arteSemana(d: DadosSemana, marca: Marca): No {
  const linhas = d.dias.map((dia) =>
    h(
      'div',
      { alignItems: 'flex-start', gap: 18, padding: '7px 0', borderBottom: '1px solid rgba(255,255,255,0.18)' },
      h('div', { width: 140, fontSize: 25, fontWeight: 700, flexShrink: 0 }, dia.rotulo),
      h(
        'div',
        { flexWrap: 'wrap', gap: 9, flex: 1 },
        ...(dia.sorteios.length
          ? dia.sorteios.map((s) =>
              h(
                'div',
                { alignItems: 'center', gap: 7, fontSize: 21, ...(s.destaque ? { backgroundColor: 'rgba(255,255,255,0.92)', color: '#0f172a', borderRadius: 12, padding: '2px 10px', fontWeight: 700 } : {}) },
                h('div', { width: 16, height: 16, borderRadius: 16, backgroundColor: MODALIDADES[s.modalidade].cor, border: '2px solid white' }),
                `${NOME_MODALIDADE[s.modalidade]}${s.numero ? ` ${s.numero}` : ''}${s.destaque ? ` · ${s.destaque.replace(' (prêmio reforçado)', '')}` : ''}`,
              ),
            )
          : [h('div', { fontSize: 24, opacity: 0.7 }, 'sem sorteio')]),
      ),
    ),
  );
  return moldura('#1e3a5f', 'Calendário', 'Sorteios da semana', d.periodo, h('div', { flexDirection: 'column' }, ...linhas), marca);
}
