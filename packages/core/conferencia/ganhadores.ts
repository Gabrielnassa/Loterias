import { semAcento } from '../dominio/jogo';
import type { ModalidadeSlug } from '../dominio/modalidades';

/**
 * "Saiu aqui!": a lista oficial de ganhadores que a CAIXA publica com cada resultado
 * (`listaMunicipioUFGanhadores`: cidade, UF, nome da unidade lotérica quando informado e quantos ganharam).
 * A CAIXA nem sempre traz o nome da lotérica; sem nome, o prêmio NÃO é atribuído a nenhuma loja (nada de
 * "saiu aqui" só porque foi na mesma cidade).
 */
export interface GanhadorOficial {
  municipio: string;
  uf: string;
  /** Nome fantasia da unidade lotérica, quando a CAIXA informa. */
  nomeLoterica: string | null;
  ganhadores: number;
  /** Faixa (1 = prêmio principal). */
  posicao: number;
  /** Aposta feita pela internet/app (canal eletrônico), sem lotérica. */
  canalEletronico: boolean;
}

const texto = (v: unknown) => (typeof v === 'string' ? v.replace(/\u0000/g, '').trim() : '');

/** Lê `listaMunicipioUFGanhadores` do JSON bruto do resultado (tolerante: ignora itens estranhos). */
export function lerGanhadoresOficiais(bruto: unknown): GanhadorOficial[] {
  const lista = bruto && typeof bruto === 'object' ? (bruto as Record<string, unknown>).listaMunicipioUFGanhadores : null;
  if (!Array.isArray(lista)) return [];
  const out: GanhadorOficial[] = [];
  for (const x of lista) {
    if (!x || typeof x !== 'object') continue;
    const r = x as Record<string, unknown>;
    const municipio = texto(r.municipio);
    const ganhadores = Number(r.ganhadores);
    if (!municipio || !Number.isFinite(ganhadores) || ganhadores <= 0) continue;
    const uf = texto(r.uf).toUpperCase();
    const nome = texto(r.nomeFatansiaUL ?? r.nomeFantasiaUL);
    out.push({
      municipio,
      uf,
      nomeLoterica: nome || null,
      ganhadores,
      posicao: Number(r.posicao) || 1,
      canalEletronico: /CANAL ELETR/i.test(semAcento(municipio)) || uf === '--',
    });
  }
  return out;
}

/** Nome para comparar: sem acento, sem pontuação e sem as palavras genéricas ("lotérica", "loterias"...). */
export function nomeComparavel(nome: string): string {
  return semAcento(nome)
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .split(' ')
    .filter((p) => p && !['LOTERICA', 'LOTERICAS', 'LOTERIA', 'LOTERIAS', 'CASA', 'DA', 'DE', 'DO', 'DOS', 'DAS', 'E', 'LTDA', 'ME', 'EIRELI'].includes(p))
    .join(' ');
}

/**
 * Ganhadores da lista oficial que são desta lotérica: mesma UF, mesma cidade e o nome da unidade bate
 * (um contém o outro, depois de tirar as palavras genéricas; ao menos 4 letras).
 */
export function ganhadoresDaLoterica(lista: readonly GanhadorOficial[], l: { nome: string; cidade: string; uf: string }): GanhadorOficial[] {
  const nome = nomeComparavel(l.nome);
  const cidade = nomeComparavel(l.cidade);
  if (nome.replace(/ /g, '').length < 4) return [];
  return lista.filter((g) => {
    if (g.canalEletronico || !g.nomeLoterica) return false;
    if (g.uf !== l.uf.toUpperCase() || nomeComparavel(g.municipio) !== cidade) return false;
    const n = nomeComparavel(g.nomeLoterica);
    return n.replace(/ /g, '').length >= 4 && (n.includes(nome) || nome.includes(n));
  });
}

export const PRAZOS_SAIU_AQUI = [0, 7, 15, 30, 60, 90] as const;
export type PrazoSaiuAqui = (typeof PRAZOS_SAIU_AQUI)[number];
export const ehPrazoSaiuAqui = (v: unknown): v is PrazoSaiuAqui => (PRAZOS_SAIU_AQUI as readonly number[]).includes(Number(v));

export interface PremioSaiuAqui {
  modalidade: ModalidadeSlug;
  concurso: number;
  /** YYYY-MM-DD do sorteio. */
  data: string;
  /** "Sena", "15 acertos", ou as faixas do bolão. */
  descricao: string;
  /** Quantos ganharam (aposta da lotérica: lista oficial; bolão: 1). */
  ganhadores: number;
  /** Valor total que saiu na loja (R$), quando conhecido. */
  valor: number | null;
  origem: 'lista-oficial' | 'bolao';
}

/**
 * Os prêmios do destaque "Saiu aqui!": só os dos últimos `dias` (0 = desligado), sem repetir o mesmo concurso
 * (vale a lista oficial, que é da CAIXA), do mais recente para o mais antigo.
 */
export function premiosSaiuAqui(itens: readonly PremioSaiuAqui[], dias: number, hoje: string): PremioSaiuAqui[] {
  if (!dias) return [];
  const limite = new Date(Date.parse(`${hoje}T12:00:00Z`) - (dias - 1) * 86_400_000).toISOString().slice(0, 10);
  const porConcurso = new Map<string, PremioSaiuAqui>();
  for (const p of itens) {
    if (p.data < limite || p.data > hoje) continue;
    const k = `${p.modalidade}-${p.concurso}`;
    const atual = porConcurso.get(k);
    if (!atual || (atual.origem === 'bolao' && p.origem === 'lista-oficial')) porConcurso.set(k, p);
  }
  return [...porConcurso.values()].sort((a, b) => b.data.localeCompare(a.data) || (b.valor ?? 0) - (a.valor ?? 0));
}
