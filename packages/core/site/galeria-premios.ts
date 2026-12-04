import type { PremioSaiuAqui } from '../conferencia/ganhadores';
import { ehModalidade, MODALIDADES, type ModalidadeSlug } from '../dominio/modalidades';

/**
 * Galeria de prêmios do site público: cada concurso premiado na loja vira uma página própria
 * (`/{slug}/premios/{modalidade}-{concurso}`) com prévia para compartilhar. Mesma regra do destaque "Saiu aqui!": a
 * lista oficial da CAIXA vale no lugar dos bolões do mesmo concurso (não soma duas vezes o mesmo prêmio); sem ela,
 * os bolões premiados do concurso ficam juntos, com o valor somado.
 */
export interface LinhaPremio {
  descricao: string;
  ganhadores: number;
  valor: number | null;
}

export interface PremioGaleria {
  id: string;
  modalidade: ModalidadeSlug;
  concurso: number;
  /** YYYY-MM-DD do sorteio. */
  data: string;
  origem: PremioSaiuAqui['origem'];
  linhas: LinhaPremio[];
  /** Soma dos valores conhecidos; null se nenhum foi informado. */
  valor: number | null;
}

export const idDoPremio = (modalidade: ModalidadeSlug, concurso: number) => `${modalidade}-${concurso}`;

/** "mega-sena-3088" → { modalidade, concurso }; qualquer outra coisa → null. */
export function lerIdDoPremio(id: string | null | undefined): { modalidade: ModalidadeSlug; concurso: number } | null {
  const m = /^([a-z+-]+?)-(\d{1,6})$/.exec(id ?? '');
  if (!m || !ehModalidade(m[1]!)) return null;
  return { modalidade: m[1]!, concurso: Number(m[2]) };
}

/** Prêmios da loja nos últimos `dias` (até hoje), um por concurso, do mais recente para o mais antigo. */
export function galeriaDePremios(itens: readonly PremioSaiuAqui[], o: { dias: number; hoje: string }): PremioGaleria[] {
  const limite = new Date(Date.parse(`${o.hoje}T12:00:00Z`) - (o.dias - 1) * 86_400_000).toISOString().slice(0, 10);
  const porConcurso = new Map<string, PremioGaleria>();
  for (const p of itens) {
    if (p.data < limite || p.data > o.hoje) continue;
    const id = idDoPremio(p.modalidade, p.concurso);
    const linha: LinhaPremio = { descricao: p.descricao, ganhadores: p.ganhadores, valor: p.valor };
    const atual = porConcurso.get(id);
    if (!atual || (atual.origem === 'bolao' && p.origem === 'lista-oficial')) {
      porConcurso.set(id, { id, modalidade: p.modalidade, concurso: p.concurso, data: p.data, origem: p.origem, linhas: [linha], valor: p.valor });
    } else if (atual.origem === p.origem) {
      atual.linhas.push(linha);
      atual.valor = atual.valor === null && p.valor === null ? null : Math.round(((atual.valor ?? 0) + (p.valor ?? 0)) * 100) / 100;
    }
  }
  for (const p of porConcurso.values()) p.linhas.sort((a, b) => (b.valor ?? 0) - (a.valor ?? 0));
  return [...porConcurso.values()].sort((a, b) => b.data.localeCompare(a.data) || (b.valor ?? 0) - (a.valor ?? 0));
}

const NOME_FAIXA: Partial<Record<ModalidadeSlug, Record<number, string>>> = {
  'mega-sena': { 6: 'Sena', 5: 'Quina', 4: 'Quadra' },
  'dupla-sena': { 6: 'Sena', 5: 'Quina', 4: 'Quadra', 3: 'Terno' },
  quina: { 5: 'Quina', 4: 'Quadra', 3: 'Terno', 2: 'Duque' },
};

/** "a", "a e b", "a, b e c". */
const juntar = (partes: readonly string[]) => (partes.length < 2 ? (partes[0] ?? '') : `${partes.slice(0, -1).join(', ')} e ${partes.at(-1)}`);

/**
 * Faixas premiadas de um bolão em palavras curtas, da maior para a menor, somando a mesma faixa de jogos diferentes:
 * "Quina e 2 quadras", "14 acertos", "60 prêmios de 11 acertos". Passando de 3 faixas, as menores viram
 * "mais N prêmios menores" (a lista inteira não cabe num cartão nem numa prévia de link).
 */
export function descreverFaixas(modalidade: ModalidadeSlug, faixas: readonly { acertos: number | null; quantidade: number; descricao: string }[]): string {
  const nomes = NOME_FAIXA[modalidade];
  const grupos = new Map<string, { acertos: number | null; descricao: string; quantidade: number }>();
  for (const f of faixas) {
    const k = `${f.acertos}|${f.descricao}`;
    const g = grupos.get(k);
    if (g) g.quantidade += f.quantidade;
    else grupos.set(k, { acertos: f.acertos, descricao: f.descricao, quantidade: f.quantidade });
  }
  const ordem = [...grupos.values()].sort((a, b) => (b.acertos ?? -1) - (a.acertos ?? -1));
  const partes = ordem.slice(0, 3).map((f) => {
    const curto = f.acertos !== null ? nomes?.[f.acertos] : undefined;
    if (curto) return f.quantidade > 1 ? `${f.quantidade} ${curto.toLowerCase()}s` : curto;
    return f.quantidade > 1 ? `${f.quantidade} prêmios de ${f.descricao}` : f.descricao;
  });
  const resto = ordem.slice(3).reduce((s, f) => s + f.quantidade, 0);
  if (resto) partes.push(`mais ${resto} ${resto === 1 ? 'prêmio menor' : 'prêmios menores'}`);
  return juntar(partes);
}

const moeda = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const numeroConcurso = (n: number) => n.toLocaleString('pt-BR');

/** Título do prêmio: "Mega-Sena 3.088: Quadra". */
export function tituloDoPremio(p: Pick<PremioGaleria, 'modalidade' | 'concurso' | 'linhas'>): string {
  const desc = p.linhas.length === 1 ? p.linhas[0]!.descricao : `${p.linhas.length} prêmios`;
  return `${MODALIDADES[p.modalidade].nome} ${numeroConcurso(p.concurso)}: ${desc}`;
}

/** Mensagem pronta para WhatsApp/redes: "Saiu aqui na Lotérica X! Mega-Sena 3.088: Quadra, R$ 730,43. https://…". */
export function textoCompartilharPremio(p: PremioGaleria, loja: string, url: string): string {
  return `Saiu aqui na ${loja}! ${tituloDoPremio(p)}${p.valor ? `, ${moeda(p.valor)}` : ''}. ${url}`.replace(/\s+/g, ' ').trim();
}
