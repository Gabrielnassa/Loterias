import ExcelJS from 'exceljs';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { horarioSP, normalizarResultadoCaixa } from '@radar/core';
import { criarDb, criarSql, migrar, recriarBancoDeTeste, type Sql } from '@radar/db';
import { semearHistoricoSimulado } from '@radar/db/seed';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GET as getBoloes } from '../app/api/minha/boloes/route';
import { POST as postEstorno } from '../app/api/minha/boloes/[id]/estorno/route';
import { GET as getConferencia } from '../app/api/minha/conferencia/route';
import { GET as getFinanceiro } from '../app/api/minha/financeiro/route';
import { FonteSimuladaRaioX } from '../lib/dados';
import { FontePostgresRaioX } from '../lib/dados-postgres';
import { definirFonteDeDados } from '../lib/fonte-dados';
import { concorrentesNoRaio, localizacoesDaConta, salvarLocalizacao } from '../lib/localizacoes';
import { informarPremio, podeInformarPremio } from '../lib/premio';
import type { ContextoSessao } from '../lib/contas/sessao';
import { boloesMkp, conferenciaMkp, detalheBolaoMkp, fechamentosParaConferir, financeiroMkp, posicaoMinha } from '../lib/minha';
import { POST as postSobra } from '../app/api/minha/boloes/[id]/sobra/route';

/** Fase 3 (Minha lotérica) sobre o banco com o seed. Roda só com DATABASE_URL_TESTE (banco radar_teste_minha). */
const URL = process.env.DATABASE_URL_TESTE;
const suite = URL ? describe : describe.skip;
const ATE = horarioSP(2026, 11, 21, 12, 0);
const req = (caminho: string, init?: RequestInit) => new Request(`http://teste.local${caminho}`, init);

suite('Minha lotérica (Fase 3) no Postgres', () => {
  let sql: Sql;
  let pg: FontePostgresRaioX;

  beforeAll(async () => {
    sql = criarSql(await recriarBancoDeTeste(URL!, 'radar_teste_minha'), { max: 4 });
    await migrar(sql, () => {});
    await semearHistoricoSimulado(criarDb(sql), { ate: ATE, semanas: 3, nLotericas: 150 });
    pg = new FontePostgresRaioX(sql, () => ATE, { minhaLoterica: '980011' });
    definirFonteDeDados(pg);
  }, 120_000);
  afterAll(async () => {
    definirFonteDeDados(undefined);
    await sql?.end();
  });

  it('Bolões MKP: franquia, internet x balcão, break-even, colocação', async () => {
    const d = await boloesMkp(pg, { dias: 7 });
    expect(d.loterica.codigoCaixa).toBe('980011');
    expect(d.linhas.length).toBeGreaterThan(5);
    expect(d.linhas.some((l) => l.vendidasBalcao > 0)).toBe(true);
    for (const l of d.linhas) {
      expect(l.vendidasInternet + l.vendidasBalcao + l.disponiveis).toBe(l.cotasTotal);
      expect(l.colocacaoEntrada!.uf.pagina).toBe(Math.ceil(l.colocacaoEntrada!.uf.posicao / 30));
    }
    expect(d.franquia.limite).toBe(8000);
  });

  it('Detalhe do bolão: cotas internet x balcão, break-even com e sem comissão, eventos; outra loja = null', async () => {
    const d = await boloesMkp(pg, { dias: 7 });
    const comBalcao = d.linhas.find((l) => l.vendidasBalcao > 0)!;
    // o seed não grava eventos (quem grava é o coletor): dois eventos fora de ordem
    await sql`insert into eventos_bolao (bolao_id, tipo, em, quantidade) values
      (${comBalcao.id}, 'venda', ${new Date(comBalcao.entradaEm.getTime() + 60_000).toISOString()}::timestamptz, 2),
      (${comBalcao.id}, 'bolao_novo', ${comBalcao.entradaEm.toISOString()}::timestamptz, null)`;
    const x = (await detalheBolaoMkp(pg, { id: String(comBalcao.id) }))!;
    expect(x.comBanco).toBe(true);
    expect(x.detalhe.cotas.balcao).toBe(comBalcao.cotasTotal - comBalcao.cotasDigitais);
    expect(x.detalhe.cotas.internet + x.detalhe.cotas.balcao).toBe(comBalcao.cotasTotal);
    expect(x.detalhe.financeiro.lucro).toBeCloseTo(comBalcao.lucro, 2);
    expect(x.detalhe.eventos.map((e) => [e.tipo, e.quantidade])).toEqual([['bolao_novo', null], ['venda', 2]]);
    if (x.detalhe.breakEven.semComissao.cotasFaltando !== null && x.detalhe.breakEven.comComissao.cotasFaltando !== null) {
      expect(x.detalhe.breakEven.semComissao.cotasFaltando).toBeGreaterThanOrEqual(x.detalhe.breakEven.comComissao.cotasFaltando);
    }
    // id de outra lotérica, inexistente ou inválido não abre nada
    const [outro] = await sql<{ id: number }[]>`select b.id from boloes b join lotericas l on l.id = b.loterica_id where l.codigo_caixa <> '980011' limit 1`;
    expect(await detalheBolaoMkp(pg, { id: String(outro!.id) })).toBeNull();
    expect(await detalheBolaoMkp(pg, { id: 'abc' })).toBeNull();
  });

  it('Concorrentes por distância: salva coordenadas/link na conta, mostra quem está no raio, remove', async () => {
    const [conta] = await sql<{ id: string }[]>`insert into contas (nome) values ('Conta Raio') returning id`;
    const ctx = { conta: { id: conta!.id, nome: 'Conta Raio' }, lojas: [{ codigo: '980011', nome: 'Minha', franquiaLimite: 8000 }] } as unknown as ContextoSessao;
    const outras = (await sql<{ codigo_caixa: string }[]>`select codigo_caixa from lotericas where codigo_caixa <> '980011' and uf = (select uf from lotericas where codigo_caixa = '980011') order by codigo_caixa limit 3`).map((r) => r.codigo_caixa);
    await salvarLocalizacao(pg, ctx, { codigo: '980011', local: '-23.5503, -46.6339' });
    await salvarLocalizacao(pg, ctx, { codigo: outras[0]!, local: 'https://www.google.com/maps/place/X/@-23.5614,-46.6559,17z' }); // ~2,9 km
    await salvarLocalizacao(pg, ctx, { codigo: outras[1]!, local: '-23.5510, -46.6340' }); // ~0,1 km
    await salvarLocalizacao(pg, ctx, { codigo: outras[2]!, local: '-22.90, -43.20' }); // Rio
    await expect(salvarLocalizacao(pg, ctx, { codigo: outras[2]!, local: 'https://maps.app.goo.gl/x' })).rejects.toThrow(/link curto/);
    const r = await concorrentesNoRaio(pg, ctx, { origem: '980011', raioKm: 3, semanas: 4 });
    expect(r.linhas.map((l) => l.codigo)).toEqual([outras[1], outras[0]]);
    expect(r.linhas[0]!.distanciaKm).toBeLessThan(0.2);
    expect(r.salvas).toHaveLength(4);
    await salvarLocalizacao(pg, ctx, { codigo: outras[1]!, acao: 'remover' });
    expect((await concorrentesNoRaio(pg, ctx, { origem: '980011', raioKm: 3, semanas: 4 })).linhas.map((l) => l.codigo)).toEqual([outras[0]]);
    // outra conta não vê as localizações desta
    const [c2] = await sql<{ id: string }[]>`insert into contas (nome) values ('Outra') returning id`;
    expect(await localizacoesDaConta(pg, { conta: { id: c2!.id } } as unknown as ContextoSessao)).toEqual([]);
  });

  it('Prêmio do próximo concurso: informado só sem o oficial; com administradores, só eles', async () => {
    const [c] = await sql<{ slug: string; numero: number; id: number }[]>`select m.slug, c.numero, c.id from concursos c join modalidades m on m.id = c.modalidade_id order by c.id desc limit 1`;
    await sql`update concursos set premio_estimado = null, premio_informado = null where id = ${c!.id}`;
    const ctx = { usuario: { email: 'dono@exemplo.com' } } as unknown as ContextoSessao;
    expect(await informarPremio(pg, ctx, { modalidade: c!.slug, concurso: String(c!.numero), valor: '3,5 milhões' })).toEqual({ valor: 3_500_000 });
    const [g] = await sql<{ p: string; por: string }[]>`select premio_informado::text as p, premio_informado_por as por from concursos where id = ${c!.id}`;
    expect([Number(g!.p), g!.por]).toEqual([3_500_000, 'dono@exemplo.com']);
    await expect(informarPremio(pg, ctx, { modalidade: c!.slug, concurso: '999999', valor: '1 mi' })).rejects.toThrow(/não encontrado/);
    await expect(informarPremio(pg, ctx, { modalidade: c!.slug, concurso: String(c!.numero), valor: 'muito' })).rejects.toThrow(/inválido/);
    await sql`update concursos set premio_estimado = 2000000 where id = ${c!.id}`;
    await expect(informarPremio(pg, ctx, { modalidade: c!.slug, concurso: String(c!.numero), valor: '5 mi' })).rejects.toThrow(/já publicou/);
    process.env.RADAR_ADMINS = 'admin@exemplo.com';
    try {
      expect(podeInformarPremio(ctx)).toBe(false);
      expect(podeInformarPremio({ usuario: { email: 'admin@exemplo.com' } } as unknown as ContextoSessao)).toBe(true);
    } finally {
      delete process.env.RADAR_ADMINS;
    }
  });

  it('Franquia: as cotas impressas no balcão não entram', async () => {
    const d = await boloesMkp(pg, { dias: 1 });
    const hoje = d.linhas.filter((l) => !l.estornado && l.entradaEm.getTime() >= new Date(`${d.franquia.dia}T08:00:00Z`).getTime() && l.entradaEm.getTime() < new Date(`${d.franquia.dia}T08:00:00Z`).getTime() + 18 * 3_600_000);
    const soInternet = hoje.reduce((s, l) => s + l.cotasDigitais * l.valorCota, 0);
    expect(d.franquia.usado).toBeCloseTo(soInternet, 1);
  });

  it('Financeiro MKP: total = soma dos bolões; dia a dia e maiores lucros/prejuízos', async () => {
    const f = await financeiroMkp(pg, { de: '2026-11-01', ate: '2026-11-21' });
    expect(f.boloes.length).toBeGreaterThan(10);
    expect(f.total.lucro).toBeCloseTo(f.boloes.reduce((s, b) => s + b.lucro, 0), 1);
    expect(f.porDia.reduce((s, d) => s + d.cotasVendidas, 0)).toBe(f.total.cotasVendidas);
    expect(f.maioresLucros.every((b) => b.lucro > 0)).toBe(true);
  });

  it('Conferência MKP: prêmio da lotérica = prêmio / cotas x sobradas', async () => {
    const c = await conferenciaMkp(pg, { dias: 30 });
    expect(c.linhas.length).toBeGreaterThan(5);
    for (const l of c.linhas) expect(l.premioLoterica).toBeCloseTo((l.premioTotal / l.cotasTotal) * l.cotasSobradas, 1);
    expect(c.linhas.every((l) => l.origemResultado === 'seed')).toBe(true);
    // períodos pela data do sorteio
    const mes = await conferenciaMkp(pg, { periodo: 'este-mes' });
    expect([mes.de, mes.ate]).toEqual(['2026-11-01', '2026-11-21']);
    expect(mes.linhas.length).toBeGreaterThan(0);
    expect(mes.linhas.every((l) => l.dataApuracao >= '2026-11-01' && l.dataApuracao <= '2026-11-21')).toBe(true);
    const passado = await conferenciaMkp(pg, { periodo: 'mes-passado' });
    expect(passado.linhas.every((l) => l.dataApuracao >= '2026-10-01' && l.dataApuracao <= '2026-10-31')).toBe(true);
    const tudo = await conferenciaMkp(pg, { periodo: 'tudo' });
    expect(tudo.de).toBeNull();
    expect(tudo.linhas.length).toBeGreaterThanOrEqual(Math.max(c.linhas.length, mes.linhas.length + passado.linhas.length));
  });

  it('Conferência das outras modalidades: +Milionária (trevos) e Loteca (duplo), com resultado REAL', async () => {
    const fixture = (nome: string) =>
      normalizarResultadoCaixa(JSON.parse(readFileSync(join(import.meta.dirname, '..', '..', '..', 'packages', 'core', 'fonte', 'fixtures', 'resultados', `${nome}.json`), 'utf8')));
    const arr = (xs: number[]) => `{${xs.join(',')}}`;
    const casos = [
      { slug: 'mais-milionaria', r: fixture('maismilionaria-408'), jogos: [
        { numeros: [5, 20, 33, 35, 1, 2, 3], trevos: [1, 3, 6], colunas: null },
        { numeros: [5, 20, 33, 35, 38, 46], trevos: null, colunas: null }, // veio sem os trevos: aviso, não soma
      ] },
      { slug: 'loteca', r: fixture('loteca-1283'), jogos: [
        { numeros: [], trevos: null, colunas: ['2X1121221XXX12'.split('').map((c, i) => (i === 0 ? [c, '1'] : [c]))].flat() },
      ] },
    ];
    for (const { slug, r, jogos } of casos) {
      const [c] = await sql`insert into concursos (modalidade_id, numero, data_sorteio, origem)
        select id, ${r.concurso}, ${r.dataApuracao}::date, 'seed' from modalidades where slug = ${slug} returning id`;
      const [b] = await sql`insert into boloes (id_caixa, loterica_id, concurso_id, jogos, dezenas, cotas_total, valor_cota, valor_aposta,
          cotas_disponiveis, first_seen_at, last_seen_at, fila, fila_calculada, pos_entrada_calc_brasil, pos_entrada_calc_uf, pos_entrada_calc_cidade, status, sobra_final)
        select ${`teste:${slug}`}, l.id, ${c!.id}, ${jogos.length}, 7, 10, 10, 100, 4, ${new Date(ATE.getTime() - 86_400_000).toISOString()}::timestamptz,
          ${ATE.toISOString()}::timestamptz, 1, 1, 1, 1, 1, 'encerrado', 4
        from lotericas l where l.codigo_caixa = '980011' returning id`;
      for (const [ordem, j] of jogos.entries()) {
        await sql`insert into bolao_jogos (bolao_id, ordem, numeros, trevos, colunas)
          values (${b!.id}, ${ordem}, ${arr(j.numeros)}::int[], ${j.trevos ? arr(j.trevos) : null}::int[], ${j.colunas === null ? null : JSON.stringify(j.colunas)}::jsonb)`;
      }
      await sql`insert into resultados (concurso_id, data_apuracao, dezenas, trevos, partidas, acumulado, origem)
        values (${c!.id}, ${r.dataApuracao}::date, ${arr(r.dezenas)}::int[], ${r.trevos ? arr(r.trevos) : null}::int[], ${r.partidas ? JSON.stringify(r.partidas) : null}::jsonb, ${r.acumulado}, 'caixa')`;
      for (const x of r.rateios) {
        await sql`insert into rateios (concurso_id, faixa, descricao, acertos, ganhadores, valor_premio)
          values (${c!.id}, ${x.faixa}, ${x.descricao}, ${x.acertos}, ${x.ganhadores}, ${x.valorPremio})`;
      }
    }
    const conf = await conferenciaMkp(pg, { dias: 30 });
    const mais = conf.linhas.find((l) => l.modalidade === 'mais-milionaria')!;
    expect(mais.sorteio).toBe('05 20 33 35 38 46 + trevos 1 3');
    expect(mais.premioTotal).toBe(6386.69); // 4+2 x3, 4+1/0 x6, 3+2 x4, 3+1 x8
    expect(mais.premioLoterica).toBe(2554.68); // 6.386,69 / 10 x 4
    expect(mais.avisos).toEqual(['jogo 2: jogo sem os trevos']);
    const loteca = conf.linhas.find((l) => l.modalidade === 'loteca')!;
    expect(loteca.sorteio).toBe('2X1121221XXX12');
    expect(loteca.faixasTexto).toEqual(['1× 1º (14 acertos)', '1× 2º (13 acertos)']);
    expect(loteca.premioTotal).toBe(12588.1);
    expect(loteca.origemResultado).toBe('caixa');
  });

  it('Posição na abertura 7/30/90', async () => {
    for (const dias of [7, 30, 90]) {
      const p = await posicaoMinha(pg, { dias });
      expect(p.calendario).toHaveLength(dias);
    }
  });

  it('estorno manual tira o bolão do financeiro e pode ser desfeito', async () => {
    const antes = await financeiroMkp(pg, { de: '2026-11-01', ate: '2026-11-21' });
    const alvo = antes.boloes.find((b) => b.lucro !== 0)!;
    const r = await postEstorno(req(`/api/minha/boloes/${alvo.id}/estorno`, { method: 'POST', body: JSON.stringify({ estornado: true }) }), { params: Promise.resolve({ id: alvo.id }) });
    expect(await r.json()).toMatchObject({ estornado: true, mudou: true });
    const depois = await financeiroMkp(pg, { de: '2026-11-01', ate: '2026-11-21' });
    expect(depois.total.lucro).toBeCloseTo(antes.total.lucro - alvo.lucro, 1);
    const [ev] = await sql`select count(*)::int as n from eventos_bolao where bolao_id = ${Number(alvo.id)} and tipo = 'estorno'`;
    expect(ev!.n).toBe(1);
    await postEstorno(req('/x', { method: 'POST', body: JSON.stringify({ estornado: false }) }), { params: Promise.resolve({ id: alvo.id }) });
    expect((await financeiroMkp(pg, { de: '2026-11-01', ate: '2026-11-21' })).total.lucro).toBeCloseTo(antes.total.lucro, 1);
    // pedido inválido
    expect((await postEstorno(req('/x', { method: 'POST', body: '{}' }), { params: Promise.resolve({ id: alvo.id }) })).status).toBe(400);
  });

  it('financeiro: calendário, destaques e a correção manual da sobra no fechamento', async () => {
    const antes = await financeiroMkp(pg, { de: '2026-11-01', ate: '2026-11-21' });
    expect(antes.calendario.flat().filter((c) => !c.fora)).toHaveLength(21);
    expect(antes.destaques.melhorDia).not.toBeNull();
    expect(antes.destaques.formatoMaisUsado?.formato).toMatch(/^\d+J-\d+D-\d+C$/);
    const fechamentos = await fechamentosParaConferir(pg, { de: '2026-11-01', ate: '2026-11-21' });
    const alvo = fechamentos.find((f) => f.sobraLida >= 2)!;
    expect(alvo).toBeTruthy();
    const linha = antes.boloes.find((b) => b.id === String(alvo.id))!;
    // 2 cotas que estavam "em pagamento" foram pagas: a sobra cai 2 e o lucro sobe
    const r = await postSobra(req(`/api/minha/boloes/${alvo.id}/sobra`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sobra: alvo.sobraLida - 2 }) }), { params: Promise.resolve({ id: String(alvo.id) }) });
    expect(r.status).toBe(200);
    const depois = await financeiroMkp(pg, { de: '2026-11-01', ate: '2026-11-21' });
    const linhaDepois = depois.boloes.find((b) => b.id === String(alvo.id))!;
    expect(linhaDepois.cotasSobradas).toBe(linha.cotasSobradas - 2);
    expect(linhaDepois.lucro).toBeGreaterThan(linha.lucro);
    expect((await fechamentosParaConferir(pg, { de: '2026-11-01', ate: '2026-11-21' })).find((f) => f.id === alvo.id)?.sobraCorrigida).toBe(alvo.sobraLida - 2);
    // acima das cotas da internet: recusado; vazio volta à leitura do coletor
    const ruim = await postSobra(req('/x', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sobra: alvo.cotasDigitais + 1 }) }), { params: Promise.resolve({ id: String(alvo.id) }) });
    expect(ruim.status).toBe(400);
    await postSobra(req('/x', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sobra: null }) }), { params: Promise.resolve({ id: String(alvo.id) }) });
    expect((await financeiroMkp(pg, { de: '2026-11-01', ate: '2026-11-21' })).total.lucro).toBeCloseTo(antes.total.lucro, 1);
  });

  it('exporta CSV e Excel (bolões, financeiro, conferência)', async () => {
    const csv = await (await getBoloes(req('/api/minha/boloes?dias=7&formato=csv'))).text();
    expect(csv.split('\r\n')[0]).toContain('Modalidade;Concurso;Entrada;Formato');
    const fin = await getFinanceiro(req('/api/minha/financeiro?de=2026-11-01&ate=2026-11-21&formato=xlsx'));
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await fin.arrayBuffer());
    expect(wb.getWorksheet('Financeiro')!.rowCount).toBeGreaterThan(10);
    const conf = await (await getConferencia(req('/api/minha/conferencia?dias=30&formato=csv'))).text();
    expect(conf).toContain('Seu prêmio (R$)');
  });
});

suite('várias lotéricas do dono (multi-loja) no Postgres', () => {
  let sql: Sql;
  beforeAll(async () => {
    sql = criarSql(await recriarBancoDeTeste(URL!, 'radar_teste_multiloja'), { max: 2 });
    await migrar(sql, () => {});
    await semearHistoricoSimulado(criarDb(sql), { ate: ATE, semanas: 2, nLotericas: 60 });
  }, 120_000);
  afterAll(async () => {
    await sql?.end();
  });

  it('aceita o código em qualquer forma, com nome, e marca a loja que ainda não tem dados', async () => {
    const pg = new FontePostgresRaioX(sql, () => ATE, { minhaLoterica: '21.002894-7=Coli Loterias, 980011' });
    const lojas = await pg.minhasLotericas();
    expect(lojas.map((l) => [l.codigoCaixa, l.nome, l.semDados ?? false])).toEqual([
      ['2894', 'Coli Loterias', true],
      ['980011', 'Lotérica Trevo de Ouro', false],
    ]);
    // a 1ª é a padrão; a Coli ainda não tem bolões no banco (só o seed fictício)
    const coli = await boloesMkp(pg, { loja: '002894' });
    expect(coli.loterica.codigoCaixa).toBe('2894');
    expect(coli.linhas).toEqual([]);
    expect(coli.franquia.limite).toBe(8000);
    const demo = await boloesMkp(pg, { loja: '980011' });
    expect(demo.linhas.length).toBeGreaterThan(0);
    await expect(boloesMkp(pg, { loja: '123456' })).rejects.toThrow(/não está entre as suas/);
  });
});

describe('Minha lotérica sem banco', () => {
  it('bolões vêm da vitrine (sem balcão nem estorno); financeiro e conferência respondem 409 pedindo o banco', async () => {
    const fonte = new FonteSimuladaRaioX(() => ATE, 60 * 60_000, { semanas: 2, nLotericas: 100 });
    definirFonteDeDados(fonte);
    const d = await boloesMkp(fonte, { dias: 7 });
    expect(d.pelaVitrine).toBe(true);
    for (const l of d.linhas) {
      expect(l.vendidasBalcao).toBe(0);
      expect(l.estornado).toBe(false);
      if (l.status === 'a_venda') expect(l.colocacaoAtual?.brasil.posicao).toBeGreaterThan(0);
    }
    const r = await getBoloes(req('/api/minha/boloes'));
    expect(r.status).toBe(200);
    await expect(financeiroMkp(fonte, {})).rejects.toThrow(/banco/);
    definirFonteDeDados(undefined);
  });
});
