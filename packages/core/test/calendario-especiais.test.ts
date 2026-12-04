import { describe, expect, it } from 'vitest';
import { especialDoConcurso, numeroProjetado, proximosEspeciais, proximosSorteios, sorteiosNumerados } from '../calendario/especiais';
import { sorteiosDoDia } from '../calendario/sorteios';
import { diasAteAVirada, megaSoVendeVirada, proximaVirada, quandoEhAVirada } from '../calendario/virada';
import { resumoDoMes } from '../calendario/mes';

const sp = (iso: string) => new Date(`${iso}-03:00`);

const mega = { modalidade: 'mega-sena' as const, numero: 3088, dia: '2026-11-19' };

describe('calendário: número projetado e especiais', () => {
  it('conta os dias de sorteio da tabela, para frente e para trás', () => {
    // Mega: terça, quinta e domingo
    expect(numeroProjetado(mega, '2026-11-19')).toBe(3088);
    expect(numeroProjetado(mega, '2026-11-22')).toBe(3089);
    expect(numeroProjetado(mega, '2026-11-24')).toBe(3090);
    expect(numeroProjetado(mega, '2026-11-17')).toBe(3087);
    expect(numeroProjetado(mega, '2026-11-20')).toBeNull(); // sexta não tem Mega
  });
  it('Mega de final 0 ou 5 é destaque; outras loterias não', () => {
    expect(especialDoConcurso('mega-sena', 3090)).toMatch(/final 0/);
    expect(especialDoConcurso('mega-sena', 3095)).toMatch(/final 5/);
    expect(especialDoConcurso('mega-sena', 3091)).toBeNull();
    expect(especialDoConcurso('quina', 7180)).toBeNull();
    expect(especialDoConcurso('quina', 7185)).toMatch(/final 5/);
    expect(especialDoConcurso('lotofacil', 3850)).toMatch(/final 0/);
    expect(especialDoConcurso('lotofacil', 3845)).toBeNull();
    expect(especialDoConcurso('timemania', 2480)).toBeNull();
    const dia = sorteiosNumerados('2026-11-24').find((s) => s.modalidade === 'mega-sena')!;
    expect(dia).toMatchObject({ numero: 3090, destaque: 'final 0 (prêmio reforçado)' });
  });
  it('próximos 7 dias com os sorteios numerados; a Virada de 2026 é o concurso 3.100, em 01/01', () => {
    const p = proximosSorteios('2026-11-30');
    expect(p).toHaveLength(7);
    expect(p[0]!.dia).toBe('2026-11-30');
    const virada = sorteiosNumerados('2027-01-01').find((s) => s.modalidade === 'mega-sena')!;
    expect(virada.destaque).toBe('Mega da Virada');
    expect(virada.numero).toBe(3100);
  });
  it('números do dia 03/12/2026 e dos próximos batem com os concursos oficiais', () => {
    const n = (dia: string) => Object.fromEntries(sorteiosNumerados(dia).map((s) => [s.modalidade, s.numero]));
    expect(n('2026-12-03')).toEqual({ 'mega-sena': 3094, lotofacil: 3845, quina: 7177, timemania: 2476, 'dia-de-sorte': 1363 });
    expect(n('2026-12-04')).toMatchObject({ lotomania: 3007, 'dupla-sena': 3040, 'mais-milionaria': 413, 'super-sete': 930 });
    // a Mega-Sena 3.095 (domingo 06/12) é de final 5
    expect(sorteiosNumerados('2026-12-06').find((s) => s.modalidade === 'mega-sena')).toMatchObject({ numero: 3095, destaque: 'final 5 (prêmio reforçado)' });
  });
  it('feriados sem sorteio e as vendas exclusivas da Virada (sem Mega-Sena regular)', () => {
    expect(sorteiosDoDia('2026-11-20').sorteios).toEqual([]);
    expect(sorteiosDoDia('2026-11-20').avisos[0]).toMatch(/Consciência Negra/);
    expect(sorteiosDoDia('2026-12-25').sorteios).toEqual([]);
    expect(sorteiosDoDia('2026-12-15').sorteios.some((s) => s.modalidade === 'mega-sena')).toBe(true);
    expect(megaSoVendeVirada('2026-12-15')).toBeNull();
    expect(megaSoVendeVirada('2026-12-16')?.concurso).toBe(3100);
    expect(sorteiosDoDia('2026-12-17').sorteios.some((s) => s.modalidade === 'mega-sena')).toBe(false);
    expect(sorteiosDoDia('2026-12-17').sorteios.some((s) => s.modalidade === 'lotofacil')).toBe(true);
    expect(sorteiosDoDia('2026-12-16').avisos).toContain('Mega-Sena: começam as vendas exclusivas da Mega da Virada');
  });
  it('próxima Virada: a de 2026 até o sorteio em 01/01/2027; depois, a de 2027 pela regra antiga', () => {
    const v = proximaVirada(sp('2026-12-03T10:00:00'));
    expect(v).toMatchObject({ ano: 2026, concurso: 3100, confirmada: true, vendasExclusivasDe: '2026-12-16' });
    expect(quandoEhAVirada(v)).toBe('01/01 às 11h');
    expect(diasAteAVirada(v, '2026-12-03')).toBe(29);
    expect(v.apostasAte).toEqual(sp('2026-12-31T22:00:00'));
    expect(proximaVirada(sp('2027-01-01T12:00:00')).ano).toBe(2026);
    const w = proximaVirada(sp('2027-01-02T10:00:00'));
    expect(w).toMatchObject({ ano: 2027, concurso: null, confirmada: false });
    expect(quandoEhAVirada(w)).toBe('31/12 às 20h');
  });
});

describe('resumo do mês', () => {
  it('dezembro de 2026: especiais, feriado, vendas exclusivas e o fim das apostas da Virada', () => {
    const r = resumoDoMes(2026, 12, '2026-12-03');
    // os 6 especiais de dezembro do cronograma da CAIXA
    expect(r.especiais.map((e) => `${e.dia.slice(8)} ${e.modalidade} ${e.numero}`)).toEqual([
      '01 quina 7175',
      '06 mega-sena 3095',
      '09 lotofacil 3850',
      '13 quina 7185',
      '21 lotofacil 3860',
      '24 quina 7195',
    ]);
    expect(r.avisos).toEqual(
      expect.arrayContaining([
        { dia: '2026-12-16', texto: 'Mega-Sena: começam as vendas exclusivas da Mega da Virada' },
        { dia: '2026-12-25', texto: 'Feriado (Natal): sem sorteio' },
        { dia: '2026-12-31', texto: 'Mega da Virada 3100: apostas até 22h' },
      ]),
    );
    expect(r.avisos.map((a) => a.dia)).toEqual([...r.avisos.map((a) => a.dia)].sort());
    const mega = r.loterias.find((l) => l.modalidade === 'mega-sena')!;
    expect(mega.diasSemana).toEqual([2, 4, 7]);
    expect(mega.proximo).toEqual({ dia: '2026-12-03', numero: 3094, destaque: null });
    expect(r.loterias.find((l) => l.modalidade === 'lotomania')!.proximo).toMatchObject({ dia: '2026-12-04', numero: 3007 });
    expect(r.sorteios).toBeGreaterThan(100);
  });
  it('janeiro de 2027 traz o sorteio da Virada às 11h do dia 1º', () => {
    const r = resumoDoMes(2027, 1, '2026-12-03');
    expect(r.avisos[0]).toEqual({ dia: '2027-01-01', texto: 'Feriado (Confraternização Universal): sem sorteio, só a Mega da Virada' });
    expect(r.avisos).toContainEqual({ dia: '2027-01-01', texto: 'Mega da Virada 3100: sorteio às 11h' });
    expect(r.especiais[0]).toMatchObject({ dia: '2027-01-01', modalidade: 'mega-sena', numero: 3100, destaque: 'Mega da Virada' });
  });
});

describe('próximos concursos especiais', () => {
  it('lista os que ainda não sortearam, com a abertura dos bolões 45 min depois do sorteio anterior', () => {
    const agora = sp('2026-12-04T09:00:00');
    const [a, b] = proximosEspeciais(agora, '2026-12-04');
    // Mega 3095 no domingo 06/12 (final 5); o sorteio anterior da Mega foi qui 03/12 às 21h → abre 21:45
    expect(a).toMatchObject({ modalidade: 'mega-sena', numero: 3095 });
    expect(a!.abreEm!.toISOString()).toBe(sp('2026-12-03T21:45:00').toISOString());
    // Lotofácil 3850 na quarta 09/12 (final 0): abre ter 08/12 às 21:45
    expect(b).toMatchObject({ modalidade: 'lotofacil', numero: 3850 });
    expect(b!.abreEm!.toISOString()).toBe(sp('2026-12-08T21:45:00').toISOString());
  });
  it('o especial já sorteado sai da lista', () => {
    const depois = proximosEspeciais(sp('2026-12-06T12:00:00'), '2026-12-06', 1);
    expect(depois[0]).toMatchObject({ modalidade: 'lotofacil', numero: 3850 });
  });
});

describe('calendário: Loteria Federal', () => {
  it('quarta à noite e domingo às 11h; nada no sábado (mudou para domingo) nem em feriado', () => {
    expect(sorteiosDoDia('2026-12-02').federal).toBe('à noite'); // quarta
    expect(sorteiosDoDia('2026-12-06').federal).toBe('11h'); // domingo
    expect(sorteiosDoDia('2026-12-05').federal).toBeNull(); // sábado
    expect(sorteiosDoDia('2026-12-04').federal).toBeNull(); // sexta
    expect(sorteiosDoDia('2026-12-25').federal).toBeNull(); // feriado sem sorteio
    // a Federal não entra na lista de sorteios com bolão
    expect(sorteiosDoDia('2026-12-02').sorteios.some((s) => (s.modalidade as string) === 'federal')).toBe(false);
  });
});
