import { chanceDeAlgumPremio, probabilidadesDoJogo } from '../conferencia/probabilidade';
import { semAcento } from '../dominio/jogo';
import type { ModalidadeSlug } from '../dominio/modalidades';
import { tarifaPorCota } from '../regras/financeiro';
import { diaSP } from '../tempo/fuso';
import { centavos } from '../util/estatistica';

/**
 * Site público da lotérica (Fase 5): regras puras de endereço (slug), links de WhatsApp e da CAIXA,
 * chance do prêmio de cada bolão, filtros e métricas de acesso (sem dado pessoal: o visitante é um
 * id aleatório do navegador).
 */

/** Primeiro nível de rota já usado pelo painel: não pode virar endereço de lotérica. */
export const ROTAS_RESERVADAS = new Set([
  'api', 'minha', 'mercado', 'estatisticas', 'mega-da-virada', 'ranking', 'comparar', 'ao-vivo', 'aberturas', 'lotericas',
  'sitemap.xml', 'robots.txt', 'favicon.ico', '_next', 'calendario', 'simulador', 'loteca', 'admin', 'login',
  // telas do painel, de acesso e a apresentação (uma rota fixa vence o [slug] e o site ficaria inacessível)
  'conheca', 'entrar', 'cadastro', 'convite', 'conta', 'equipe', 'planos', 'gestao', 'notificacoes', 'monitoradas',
  'ajuda', 'comunicados', 'concorrencia', 'elite', 'status', 'sem-permissao', 'manifest.webmanifest',
]);

export function slugDoNome(nome: string): string {
  return semAcento(nome).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
}

export function slugValido(slug: string): boolean {
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) && slug.length <= 60 && !ROTAS_RESERVADAS.has(slug);
}

/** Só dígitos; número brasileiro sem DDI (10 ou 11 dígitos) ganha o 55. */
export function normalizarWhatsapp(numero: string | null | undefined): string | null {
  const d = (numero ?? '').replace(/\D/g, '');
  if (!d) return null;
  if (d.length === 10 || d.length === 11) return `55${d}`;
  return d.length >= 12 && d.length <= 15 ? d : null;
}

export function linkWhatsapp(numero: string, texto: string): string {
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
}

/** Link público da lotérica no portal Loterias CAIXA (rota `#/bolao-caixa/{código}`, sem login). */
export function linkCaixaLoterica(codigo: string, sobrescrever?: string | null): string {
  return sobrescrever || `https://www.loteriasonline.caixa.gov.br/silce-web/#/bolao-caixa/${codigo}`;
}

/** Valor da cota que o cliente paga (base + tarifa de serviço truncada). */
export function valorCotaComTarifa(valorBase: number, tarifaInformada?: number | null): number {
  return centavos(valorBase + (tarifaInformada ?? tarifaPorCota(valorBase)));
}

export interface ItemPedido {
  modalidade: string;
  concurso: number;
  formato: string;
  cotas: number;
  valorCota: number;
}

/** Mensagem do pedido/reserva pelo WhatsApp (o cliente confirma com a lotérica). */
export function mensagemPedido(nomeLoterica: string, itens: readonly ItemPedido[]): string {
  if (!itens.length) return `Olá, ${nomeLoterica}! Quero saber dos bolões disponíveis.`;
  const linhas = itens.map((i) => `• ${i.cotas} cota${i.cotas > 1 ? 's' : ''} ${i.modalidade} ${i.concurso} (${i.formato}) a R$ ${i.valorCota.toFixed(2).replace('.', ',')}`);
  const total = centavos(itens.reduce((s, i) => s + i.cotas * i.valorCota, 0));
  return [`Olá, ${nomeLoterica}! Quero reservar:`, ...linhas, `Total: R$ ${total.toFixed(2).replace('.', ',')}`].join('\n');
}

export interface ChanceBolao {
  /** Chance do prêmio principal (aprox.: soma dos jogos), "1 em X". */
  principalUmEm: number | null;
  /** Chance de algum prêmio em pelo menos um jogo (aprox.), "1 em X". */
  algumPremioUmEm: number | null;
  descricaoPrincipal: string | null;
}

/**
 * Chance do bolão: soma das chances dos jogos (os jogos de um bolão são diferentes; a soma é uma
 * aproximação boa para eventos raros). Usa as mesmas tabelas oficiais de probabilidade.
 */
export function chanceDoBolao(modalidade: ModalidadeSlug, jogos: number, dezenas: number): ChanceBolao {
  if (modalidade === 'loteca') return { principalUmEm: null, algumPremioUmEm: null, descricaoPrincipal: null };
  try {
    const fs = probabilidadesDoJogo(modalidade, { numeros: dezenas });
    const p1 = fs[0]!;
    // Dupla Sena: o prêmio principal pode sair em qualquer um dos 2 sorteios
    const porJogo = modalidade === 'dupla-sena' ? 1 - (1 - p1.probabilidade) ** 2 : p1.probabilidade;
    const principal = Math.min(1, porJogo * jogos);
    const qualquer = 1 - (1 - Math.min(1, chanceDeAlgumPremio(modalidade, { numeros: dezenas }))) ** jogos;
    return {
      principalUmEm: principal > 0 ? Math.round(1 / principal) : null,
      algumPremioUmEm: qualquer > 0 ? Math.max(1, Math.round((1 / qualquer) * 10) / 10) : null,
      descricaoPrincipal: p1.descricao,
    };
  } catch {
    return { principalUmEm: null, algumPremioUmEm: null, descricaoPrincipal: null };
  }
}

export type OrdemSite = 'concurso' | 'preco' | 'restam';

export interface BolaoDoSite {
  id: string;
  modalidade: ModalidadeSlug;
  concurso: number;
  jogos: number;
  dezenas: number;
  cotasTotal: number;
  disponiveis: number;
  valorCotaBase: number;
  fechaEm: Date | null;
}

export function filtrarBoloesDoSite<T extends BolaoDoSite>(boloes: readonly T[], f: { modalidade?: ModalidadeSlug | null; valorMax?: number | null; ordem?: OrdemSite }): T[] {
  const r = boloes.filter((b) => b.disponiveis > 0 && (!f.modalidade || b.modalidade === f.modalidade) && (!f.valorMax || valorCotaComTarifa(b.valorCotaBase) <= f.valorMax));
  const ordem = f.ordem ?? 'concurso';
  return r.sort((a, b) =>
    ordem === 'preco'
      ? a.valorCotaBase - b.valorCotaBase
      : ordem === 'restam'
        ? a.disponiveis - b.disponiveis
        : (a.fechaEm?.getTime() ?? Infinity) - (b.fechaEm?.getTime() ?? Infinity) || a.modalidade.localeCompare(b.modalidade) || a.valorCotaBase - b.valorCotaBase,
  );
}

export type TipoEventoSite = 'visita' | 'whatsapp' | 'caixa' | 'carrinho';

export interface EventoSite {
  em: Date;
  tipo: TipoEventoSite;
  visitante: string;
  /** Origem da visita pelo link rastreado (`?o=wa`); null = direto/outros. */
  origem?: string | null;
}

export interface MetricasSite {
  visitas: number;
  pessoas: number;
  whatsapp: number;
  caixa: number;
  carrinho: number;
  /** Cliques (WhatsApp + CAIXA) por visita. */
  conversao: number | null;
  porDia: { dia: string; visitas: number; pessoas: number; whatsapp: number; caixa: number; carrinho: number }[];
  /** Visitas por origem do link (null = direto/outros), da maior para a menor. */
  porOrigem: { origem: string | null; visitas: number; pessoas: number }[];
}

export function metricasDoSite(eventos: readonly EventoSite[]): MetricasSite {
  const dias = new Map<string, { visitas: number; pessoas: Set<string>; whatsapp: number; caixa: number; carrinho: number }>();
  const pessoas = new Set<string>();
  const tot = { visitas: 0, whatsapp: 0, caixa: 0, carrinho: 0 };
  const origens = new Map<string | null, { visitas: number; pessoas: Set<string> }>();
  for (const e of eventos) {
    const d = diaSP(e.em);
    const a = dias.get(d) ?? { visitas: 0, pessoas: new Set<string>(), whatsapp: 0, caixa: 0, carrinho: 0 };
    if (e.tipo === 'visita') {
      a.visitas++;
      tot.visitas++;
      a.pessoas.add(e.visitante);
      pessoas.add(e.visitante);
      const o = origens.get(e.origem ?? null) ?? { visitas: 0, pessoas: new Set<string>() };
      o.visitas++;
      o.pessoas.add(e.visitante);
      origens.set(e.origem ?? null, o);
    } else {
      a[e.tipo]++;
      tot[e.tipo]++;
    }
    dias.set(d, a);
  }
  return {
    ...tot,
    pessoas: pessoas.size,
    conversao: tot.visitas ? (tot.whatsapp + tot.caixa) / tot.visitas : null,
    porDia: [...dias.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([dia, a]) => ({ dia, visitas: a.visitas, pessoas: a.pessoas.size, whatsapp: a.whatsapp, caixa: a.caixa, carrinho: a.carrinho })),
    porOrigem: [...origens.entries()].map(([origem, o]) => ({ origem, visitas: o.visitas, pessoas: o.pessoas.size })).sort((a, b) => b.visitas - a.visitas),
  };
}

// ---------------------------------------------------------------------------------------------
// Pixel de anúncios e domínio próprio do site público

/** ID do Pixel da Meta (só dígitos, 6 a 20). Vazio = sem pixel; inválido = erro. */
export function normalizarPixelMeta(v: string | null | undefined): string | null {
  const s = (v ?? '').replace(/\s+/g, '');
  if (!s) return null;
  if (!/^\d{6,20}$/.test(s)) throw new Error('ID do Pixel da Meta inválido: só números (ex.: 1234567890123456)');
  return s;
}

/** Tag do Google (Analytics G-..., Ads AW-..., ou GT-...). */
export function normalizarTagGoogle(v: string | null | undefined): string | null {
  const s = (v ?? '').trim().toUpperCase();
  if (!s) return null;
  if (!/^(G|AW|GT)-[A-Z0-9]{4,20}$/.test(s)) throw new Error('Tag do Google inválida (ex.: G-ABC123XYZ ou AW-123456789)');
  return s;
}

/**
 * Domínio próprio do site (ex.: bolao.minhaloterica.com.br). Aceita colado com https:// e barra no fim.
 * Não aceita IP, porta, caminho nem o domínio do próprio sistema.
 */
export function normalizarDominio(v: string | null | undefined, dominioDoSistema?: string | null): string | null {
  let s = (v ?? '').trim().toLowerCase();
  if (!s) return null;
  s = s.replace(/^https?:\/\//, '').replace(/\/+$/, '');
  const rotulo = '[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?';
  if (!new RegExp(`^${rotulo}(\\.${rotulo})+$`).test(s) || /^\d+(\.\d+){3}$/.test(s) || !/[a-z]/.test(s.split('.').at(-1)!)) {
    throw new Error('domínio inválido: use só o nome, ex.: bolao.minhaloterica.com.br');
  }
  const sistema = (dominioDoSistema ?? '').replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase();
  if (sistema && (s === sistema || s.endsWith(`.${sistema}`))) throw new Error('esse é o domínio do próprio sistema: use um domínio seu');
  return s;
}

/** CNPJ com os dígitos verificadores; devolve só os 14 dígitos (vazio = null). */
export function normalizarCnpj(v: string | null | undefined): string | null {
  const d = (v ?? '').replace(/\D/g, '');
  if (!d) return null;
  if (d.length !== 14 || /^(\d)\1+$/.test(d)) throw new Error('CNPJ inválido');
  const dv = (base: string) => {
    const pesos = base.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const r = [...base].reduce((s, c, i) => s + Number(c) * pesos[i]!, 0) % 11;
    return r < 2 ? 0 : 11 - r;
  };
  if (dv(d.slice(0, 12)) !== Number(d[12]) || dv(d.slice(0, 13)) !== Number(d[13])) throw new Error('CNPJ inválido');
  return d;
}

export function formatarCnpj(d: string): string {
  return d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
}

/** Link de rota no mapa pelo endereço (busca pública, sem chave). */
export function linkComoChegar(endereco: string, cidade: string, uf: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${endereco}, ${cidade} - ${uf}`)}`;
}
