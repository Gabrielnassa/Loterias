import { LIMITES_ALERTA_ZERAR } from '@radar/core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { acertoZerarDoBanco } from '../acerto-zerar';
import { criarSql, type Sql } from '../cliente';
import { migrar } from '../migrar';
import { recriarBancoDeTeste } from '../teste';

/** "Acertou X de Y" pelo banco (faixas de 5 min). Só com DATABASE_URL_TESTE; cria/APAGA radar_teste_acerto. */
const URL = process.env.DATABASE_URL_TESTE;
const suite = URL ? describe : describe.skip;

const H = 3_600_000;
const FECHA = new Date('2026-11-28T23:00:00Z');

suite('acerto do alerta "pode zerar" pelo banco', () => {
  let sql: Sql;

  beforeAll(async () => {
    sql = criarSql(await recriarBancoDeTeste(URL!, 'radar_teste_acerto'), { max: 2 });
    await migrar(sql, () => {});
    await sql`insert into lotericas (codigo_caixa, nome, cidade, uf) values ('100', 'Loja A', 'São Paulo', 'SP'), ('200', 'Loja B', 'São Paulo', 'SP')`;
    const [c] = await sql<{ id: string }[]>`
      insert into concursos (modalidade_id, numero, abre_em, fecha_em)
      select id, 1, ${new Date(FECHA.getTime() - 22 * H).toISOString()}::timestamptz, ${FECHA.toISOString()}::timestamptz from modalidades where slug = 'mega-sena'
      returning id::text`;
    const bolao = async (loja: string, idCaixa: string, total: number, disponiveis: number, status: string) => {
      const [b] = await sql<{ id: string }[]>`
        insert into boloes (id_caixa, loterica_id, concurso_id, jogos, dezenas, cotas_total, valor_cota, valor_aposta, cotas_disponiveis,
                            first_seen_at, last_seen_at, fila, fila_calculada, pos_entrada_calc_brasil, pos_entrada_calc_uf, pos_entrada_calc_cidade, status)
        select ${idCaixa}, l.id, ${c!.id}, 1, 6, ${total}, 10, 6, ${disponiveis}, ${new Date(FECHA.getTime() - 10 * H).toISOString()}::timestamptz,
               ${FECHA.toISOString()}::timestamptz, 1, 1, 1, 1, 1, ${status}
        from lotericas l where l.codigo_caixa = ${loja} returning id::text`;
      return b!.id;
    };
    // loja A: 200 cotas vendendo 3 a cada 5 min desde 7 h antes do fechamento (36/h) até esgotar
    const a = await bolao('100', 'A1', 200, 0, 'esgotado');
    await sql`
      insert into eventos_bolao (bolao_id, tipo, em, quantidade)
      select ${a}, 'venda', ${new Date(FECHA.getTime() - 7 * H).toISOString()}::timestamptz + j * interval '5 minutes', case when j < 67 then 3 else 2 end
      from generate_series(1, 67) j`;
    // loja B: 1000 cotas paradas (o mercado inteiro nunca zera)
    await bolao('200', 'B1', 1000, 1000, 'encerrado');
  });
  afterAll(async () => {
    await sql?.end();
  });

  it('loja que vendeu no ritmo: avisaria 5 h 15 antes e acertaria', async () => {
    const r = await acertoZerarDoBanco(sql, { modalidade: 'mega-sena', antesDe: new Date(FECHA.getTime() + H), regra: 'loja', limites: LIMITES_ALERTA_ZERAR, loja: '100' });
    expect(r).toMatchObject({ concursos: 1, avisos: 1, acertos: 1 });
    expect(r.itens[0]!.avisouEm).toBe(FECHA.getTime() - 6 * H + 45 * 60_000);
    expect(r.itens[0]!.restantes).toBe(200 - 63);
  });

  it('loja parada e mercado inteiro: sem aviso; concurso ainda aberto não entra', async () => {
    const limites = LIMITES_ALERTA_ZERAR;
    const antesDe = new Date(FECHA.getTime() + H);
    expect(await acertoZerarDoBanco(sql, { modalidade: 'mega-sena', antesDe, regra: 'loja', limites, loja: '200' })).toMatchObject({ concursos: 1, avisos: 0 });
    expect(await acertoZerarDoBanco(sql, { modalidade: 'mega-sena', antesDe, regra: 'mercado', limites })).toMatchObject({ concursos: 1, avisos: 0 });
    expect(await acertoZerarDoBanco(sql, { modalidade: 'mega-sena', antesDe, regra: 'loja', limites, loja: '999' })).toMatchObject({ concursos: 0, avisos: 0 });
    expect(await acertoZerarDoBanco(sql, { modalidade: 'mega-sena', antesDe: new Date(FECHA.getTime() - H), regra: 'mercado', limites })).toMatchObject({ concursos: 0 });
  });
});
