import { describe, expect, it } from 'vitest';
import { acertoDoAlertaZerar, serieDasFaixas, serieZerar, type SerieZerar } from '../notificacoes/acerto-zerar';
import { alertaZerar, alertaZerarForte, textoAcertoZerar } from '../notificacoes/alertas';
import type { BolaoMercado } from '../mercado/vitrine';

const H = 3_600_000;
const M = 60_000;
const FECHA = Date.parse('2026-11-28T23:00:00Z');

/** Pontos a cada 5 min de 7 h antes do fechamento até 5 min antes; `f(min)` dá as cotas vendidas acumuladas. */
function serie(chave: string, inicial: number, f: (min: number) => number): SerieZerar {
  const pontos = [];
  for (let min = 0; min < 7 * 60; min += 5) {
    const vendidas = Math.min(inicial, f(min));
    pontos.push({ t: FECHA - 7 * H + min * M, restantes: inicial - vendidas, vendidas });
  }
  return { chave, fechaEm: FECHA, pontos };
}

// 3 cotas a cada 5 min (36 por hora) desde o começo
const constante = (min: number) => (min / 5) * 3;

describe('acerto do alerta "pode zerar"', () => {
  it('seus bolões: avisa depois de 45 min mantido e acerta quando o ritmo segue', () => {
    const a = acertoDoAlertaZerar([serie('mega-sena-1', 200, constante)], { regra: 'loja' });
    expect(a).toMatchObject({ concursos: 1, avisos: 1, acertos: 1 });
    const [i] = a.itens;
    // a janela abre 6 h antes; com 200 − 36 = 164 cotas e 36/h, acaba em 4,6 h → mantido 45 min
    expect(i!.avisouEm).toBe(FECHA - 6 * H + 45 * M);
    expect(i!.restantes).toBe(200 - ((60 + 45) / 5) * 3);
    expect(i!.vendidasDepois).toBeGreaterThanOrEqual(i!.restantes);
  });

  it('erra quando as vendas param depois do aviso; não avisa sem vendas', () => {
    const para = (min: number) => constante(Math.min(min, 120));
    const a = acertoDoAlertaZerar([serie('mega-sena-2', 200, para), serie('mega-sena-3', 200, () => 0), serie('mega-sena-4', 300, constante)], { regra: 'loja' });
    // 300 cotas a 36/h não acabam em 7 h: sem aviso
    expect(a).toMatchObject({ concursos: 3, avisos: 1, acertos: 0 });
    expect(a.itens[0]!.chave).toBe('mega-sena-2');
  });

  it('mercado: exige a folga (acaba em até 70% do tempo) e ao menos 1 h para cadastrar', () => {
    // 1000 cotas e 36/h: nunca acaba com folga → sem aviso
    expect(acertoDoAlertaZerar([serie('a', 1000, constante)], { regra: 'mercado' }).avisos).toBe(0);
    // 200 cotas a 36/h: a folga de 70% só aparece com 4,75 h para fechar; mantido 45 min → aviso com 4 h
    const r = acertoDoAlertaZerar([serie('b', 200, constante)], { regra: 'mercado' });
    expect(r.avisos).toBe(1);
    const i = r.itens[0]!;
    expect(FECHA - i.avisouEm).toBe(4 * H);
    expect(i.acertou).toBe(true);
    // limites mais curtos (janela de 2 h): o aviso vem mais tarde
    const curto = acertoDoAlertaZerar([serie('b', 200, constante)], { regra: 'mercado', limites: { janelaH: 2, manterMin: 45, margem: 0.7, prazoCadastroMin: 60 } });
    expect(curto.itens[0]?.avisouEm ?? Infinity).toBeGreaterThanOrEqual(i.avisouEm);
  });

  it('série a partir dos bolões: mercado inteiro ou só a loja; sumir = vendeu o resto', () => {
    const b = (id: string, loja: string, mudancas: [number, number][], saiuEm: number | null): BolaoMercado => ({
      id, loterica: { codigoCaixa: loja, nome: 'L', cidade: 'São Paulo', uf: 'SP' }, modalidade: 'mega-sena', concurso: 1, jogos: 1, dezenas: 7,
      cotasTotal: 10, valorCotaBase: 10, fila: 1, entrouEm: FECHA - 10 * H, disponiveisNaEntrada: 10, mudancas, saiuEm,
    });
    const boloes = [b('1', '100', [[FECHA - 3 * H, 4]], null), b('2', '200', [], FECHA - 2 * H)];
    const todos = serieZerar('x', FECHA, boloes);
    expect(todos.pontos).toHaveLength(84);
    expect(todos.pontos[0]).toEqual({ t: FECHA - 7 * H, restantes: 20, vendidas: 0 });
    expect(todos.pontos.at(-1)).toEqual({ t: FECHA - 5 * M, restantes: 4, vendidas: 16 });
    const loja = serieZerar('x', FECHA, boloes, { loja: '100' });
    expect(loja.pontos.at(-1)).toEqual({ t: FECHA - 5 * M, restantes: 4, vendidas: 6 });
    expect(serieZerar('x', FECHA, boloes, { loja: '999' }).pontos).toEqual([]);
    // sem pontos não conta como concurso olhado
    expect(acertoDoAlertaZerar([serieZerar('x', FECHA, [])], { regra: 'loja' }).concursos).toBe(0);
  });

  it('texto do acerto no alerta', () => {
    expect(textoAcertoZerar(null)).toBeNull();
    expect(textoAcertoZerar({ concursos: 0, avisos: 0, acertos: 0 })).toBeNull();
    expect(textoAcertoZerar({ concursos: 12, avisos: 0, acertos: 0 })).toBe('Nos últimos 12 concursos este aviso não teria saído.');
    expect(textoAcertoZerar({ concursos: 12, avisos: 7, acertos: 5 })).toBe('Antes, este aviso acertou 5 de 7 vezes (últimos 12 concursos).');
    expect(textoAcertoZerar({ concursos: 1, avisos: 1, acertos: 1 })).toBe('Antes, este aviso acertou 1 de 1 vez (último concurso).');
    const agora = new Date(FECHA - 3 * H);
    const loja = { codigoCaixa: '2894', nome: 'Loja', cidade: 'São Paulo', uf: 'SP' };
    expect(alertaZerar({ loterica: loja, modalidade: 'mega-sena', concurso: 3090, restantes: 10, horas: 1, agora, acerto: { concursos: 8, avisos: 4, acertos: 3 } }).corpo).toMatch(/acertou 3 de 4 vezes \(últimos 8 concursos\)\.$/);
    expect(alertaZerarForte({ modalidade: 'mega-sena', concurso: 3090, restantes: 10, horas: 1, fechaEm: new Date(FECHA), agora }).corpo).toMatch(/cadastrar\.$/);
  });
});

describe('série pelas faixas (o que o banco manda) = série pelos bolões', () => {
  it('mesmos pontos para mercado e loja', () => {
    const inicio = FECHA - 7 * H;
    const passo = 5 * M;
    const k = (t: number) => Math.max(0, Math.ceil((t - inicio) / passo));
    const b = (id: string, loja: string, entrouEm: number, entrada: number, mudancas: [number, number][], saiuEm: number | null): BolaoMercado => ({
      id, loterica: { codigoCaixa: loja, nome: 'L', cidade: 'São Paulo', uf: 'SP' }, modalidade: 'mega-sena', concurso: 1, jogos: 1, dezenas: 7,
      cotasTotal: 20, valorCotaBase: 10, fila: 1, entrouEm, disponiveisNaEntrada: entrada, mudancas, saiuEm,
    });
    const boloes = [
      b('1', '100', FECHA - 10 * H, 20, [[FECHA - 8 * H, 15], [FECHA - 3 * H - 2 * M, 9], [FECHA - 2 * H, 11], [FECHA - 30 * M, 6]], null),
      b('2', '200', FECHA - 4 * H + 1, 12, [[FECHA - 3 * H, 7]], FECHA - H - 7 * M),
      b('3', '100', FECHA - 20 * M, 20, [[FECHA - 10 * M, 18]], null),
    ];
    // o que o banco teria: disponíveis no fim e cada venda/devolução dentro da série
    const fim = (x: BolaoMercado) => (x.saiuEm !== null ? 0 : (x.mudancas.at(-1)?.[1] ?? x.disponiveisNaEntrada));
    const eventos = (x: BolaoMercado) => {
      const out: { kEvento: number; kEntrada: number; cotas: number }[] = [];
      let antes = x.disponiveisNaEntrada;
      for (const [t, d] of x.mudancas) {
        if (t >= inicio) out.push({ kEvento: k(t), kEntrada: k(x.entrouEm), cotas: antes - d });
        antes = d;
      }
      if (x.saiuEm !== null && antes > 0) out.push({ kEvento: k(x.saiuEm), kEntrada: k(x.entrouEm), cotas: antes });
      return out;
    };
    for (const loja of [null, '100']) {
      const bs = loja ? boloes.filter((x) => x.loterica.codigoCaixa === loja) : boloes;
      const pelasFaixas = serieDasFaixas({ chave: 'x', fechaEm: FECHA, inicio, passoMin: 5, entradas: bs.map((x) => ({ k: k(x.entrouEm), cotas: fim(x) })), eventos: bs.flatMap(eventos) });
      const pelosBoloes = serieZerar('x', FECHA, boloes, { loja });
      expect(pelasFaixas.pontos.map((p) => p.restantes)).toEqual(pelosBoloes.pontos.map((p) => p.restantes));
      // vendidas: as duas contam desde pontos diferentes; as diferenças (o que o alerta usa) batem
      const dif = (s: SerieZerar) => s.pontos.map((p, i) => p.vendidas - (s.pontos[i - 1]?.vendidas ?? p.vendidas));
      expect(dif(pelasFaixas)).toEqual(dif(pelosBoloes));
    }
    expect(serieDasFaixas({ chave: 'x', fechaEm: FECHA, inicio, passoMin: 5, entradas: [], eventos: [] }).pontos).toEqual([]);
  });
});
