/**
 * Folhas de etiquetas adesivas (altura 25,4 mm, as mais comuns nas papelarias), para imprimir pelo navegador
 * (salvar em PDF ou mandar para a impressora em "tamanho real"). Medidas em milímetros; o deslocamento
 * (dx, dy) corrige a impressora, conferido com a página de teste.
 */
export interface ModeloFolha {
  id: string;
  nome: string;
  /** 'A4' (210 x 297) ou 'letter' (Carta, 215,9 x 279,4). */
  papel: 'A4' | 'letter';
  larguraPapel: number;
  alturaPapel: number;
  colunas: number;
  linhas: number;
  largura: number;
  altura: number;
  margemSuperior: number;
  margemEsquerda: number;
  /** Distância entre o início de uma etiqueta e o da seguinte. */
  passoHorizontal: number;
  passoVertical: number;
}

export const MODELOS_FOLHA: readonly ModeloFolha[] = [
  { id: 'a4-33', nome: 'A4 · 33 etiquetas de 63,5 x 25,4 mm (3 x 11)', papel: 'A4', larguraPapel: 210, alturaPapel: 297, colunas: 3, linhas: 11, largura: 63.5, altura: 25.4, margemSuperior: 8.8, margemEsquerda: 7.2, passoHorizontal: 66, passoVertical: 25.4 },
  { id: 'carta-30', nome: 'Carta · 30 etiquetas de 66,7 x 25,4 mm (3 x 10)', papel: 'letter', larguraPapel: 215.9, alturaPapel: 279.4, colunas: 3, linhas: 10, largura: 66.7, altura: 25.4, margemSuperior: 12.7, margemEsquerda: 4.8, passoHorizontal: 69.85, passoVertical: 25.4 },
];

export const modeloFolha = (id: string | null | undefined): ModeloFolha => MODELOS_FOLHA.find((m) => m.id === id) ?? MODELOS_FOLHA[0]!;

export interface PosicaoEtiqueta {
  /** 1 = a de cima à esquerda; segue a linha. */
  numero: number;
  x: number;
  y: number;
  largura: number;
  altura: number;
}

/** Deslocamento limitado a ±10 mm (mais que isso é folha errada, não ajuste fino). */
export const limitarAjuste = (v: unknown): number => {
  const n = Number(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) ? Math.max(-10, Math.min(10, Math.round(n * 10) / 10)) : 0;
};

/**
 * Posições das etiquetas a imprimir: a partir da `inicio` (para aproveitar folha já usada), `quantidade`
 * etiquetas (padrão: até o fim da folha), com o deslocamento da impressora.
 */
export function posicoesEtiquetas(m: ModeloFolha, o: { inicio?: number; quantidade?: number; dx?: number; dy?: number } = {}): PosicaoEtiqueta[] {
  const total = m.colunas * m.linhas;
  const inicio = Math.min(total, Math.max(1, Math.floor(o.inicio ?? 1)));
  const quantidade = Math.min(total - inicio + 1, Math.max(0, Math.floor(o.quantidade ?? total)));
  const dx = limitarAjuste(o.dx);
  const dy = limitarAjuste(o.dy);
  const out: PosicaoEtiqueta[] = [];
  for (let k = 0; k < quantidade; k++) {
    const i = inicio - 1 + k;
    const linha = Math.floor(i / m.colunas);
    const coluna = i % m.colunas;
    out.push({ numero: i + 1, x: round(m.margemEsquerda + coluna * m.passoHorizontal + dx), y: round(m.margemSuperior + linha * m.passoVertical + dy), largura: m.largura, altura: m.altura });
  }
  return out;
}

const round = (v: number) => Math.round(v * 100) / 100;

/** As etiquetas cabem no papel? (o teste garante os modelos de fábrica). */
export function folhaCabe(m: ModeloFolha): boolean {
  const direita = m.margemEsquerda + (m.colunas - 1) * m.passoHorizontal + m.largura;
  const baixo = m.margemSuperior + (m.linhas - 1) * m.passoVertical + m.altura;
  return direita <= m.larguraPapel + 1e-6 && baixo <= m.alturaPapel + 1e-6;
}
