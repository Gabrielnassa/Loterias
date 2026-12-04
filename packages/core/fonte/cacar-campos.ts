import { CAMINHOS_CAIXA } from './adaptadores/caixa-bruto';

/**
 * Caça de campos no JSON bruto da CAIXA (P0 da comparação de 04/12/2026): na 1ª sessão real o adaptador guarda as
 * respostas das rotas de bolões (pasta local, fora do git) e este módulo lista todas as chaves com exemplos,
 * marcando as que podem trazer o que ainda falta: situação do bolão (esgotado / retirado / cancelado), cotas
 * impressas no balcão, cotas em confirmação e hora de inclusão.
 */

/** Só estas rotas são guardadas; a de dados do usuário (`usuarios/recuperar-dados`) NUNCA. */
export const ROTAS_BRUTO_GUARDAR: readonly string[] = [CAMINHOS_CAIXA.boloesDisponiveis, CAMINHOS_CAIXA.boloesDisponiveisLink, CAMINHOS_CAIXA.detalharBolao, CAMINHOS_CAIXA.parametrosBolao];

/** Chaves com cara de dado pessoal: o valor sai antes de gravar (LGPD), a chave fica para a análise. */
const CHAVE_PESSOAL = /cpf|e-?mail|telefone|celular|nascimento|senha|token|cep\b|logradouro|nomeUsuario|nomeApostador|apostador/i;

export function limparBruto(x: unknown): unknown {
  if (Array.isArray(x)) return x.map(limparBruto);
  if (x && typeof x === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(x as Record<string, unknown>)) out[k] = CHAVE_PESSOAL.test(k) ? '[removido]' : limparBruto(v);
    return out;
  }
  return x;
}

/** O que procurar pelo nome da chave (sem acento, minúsculas). */
export const CAMPOS_PROCURADOS: readonly [string, RegExp][] = [
  ['situação do bolão', /situa|status|estado(?!cidade)|ativo|disponivel/],
  ['retirado / cancelado', /retirad|removid|excluid|cancel|estorn|baixad/],
  ['balcão / impressas', /impress|balcao|tfl|fisic|terminal/],
  ['em confirmação', /confirm|reserv|pendent|pagament|aguard/],
  ['hora de inclusão', /inclus|cadastr|criad|insercao|inserid|datahora|dthr|dtinc|publica/],
];

export interface CampoEncontrado {
  /** Caminho da chave, com `[]` no lugar dos índices (ex.: `boloes[].qtdCotasDisponiveis`). */
  caminho: string;
  vezes: number;
  /** Até 5 valores diferentes (texto curto). */
  exemplos: string[];
  /** Rótulos de `CAMPOS_PROCURADOS` que o nome da chave bate. */
  marcas: string[];
}

const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function cacarCampos(documentos: readonly unknown[]): CampoEncontrado[] {
  const mapa = new Map<string, { vezes: number; exemplos: Set<string>; marcas: string[] }>();
  const visitar = (x: unknown, caminho: string) => {
    if (Array.isArray(x)) {
      for (const y of x) visitar(y, `${caminho}[]`);
      return;
    }
    if (x && typeof x === 'object') {
      for (const [k, v] of Object.entries(x as Record<string, unknown>)) {
        const c = caminho ? `${caminho}.${k}` : k;
        let e = mapa.get(c);
        if (!e) {
          const nome = semAcento(k);
          e = { vezes: 0, exemplos: new Set(), marcas: CAMPOS_PROCURADOS.filter(([, re]) => re.test(nome)).map(([r]) => r) };
          mapa.set(c, e);
        }
        e.vezes++;
        if (v === null || typeof v !== 'object') {
          if (e.exemplos.size < 5) e.exemplos.add(String(v).slice(0, 40));
        }
        visitar(v, c);
      }
    }
  };
  for (const d of documentos) visitar(d, '');
  return [...mapa.entries()]
    .map(([caminho, e]) => ({ caminho, vezes: e.vezes, exemplos: [...e.exemplos], marcas: e.marcas }))
    .sort((a, b) => Number(b.marcas.length > 0) - Number(a.marcas.length > 0) || a.caminho.localeCompare(b.caminho));
}
