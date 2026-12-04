import { describe, expect, it } from 'vitest';
import { gradeDasBolas, roteiroVideoDestaque, valorContando, intervaloEntreBolas, quadroDoVideo, quicar, roteiroVideoResultado, suavizar, trilhaDoVideo } from '../midias/video-resultado';

describe('vídeo do resultado', () => {
  it('Mega-Sena: 6 bolas a cada 0,55 s, destaque, próximo concurso e pausa no fim', () => {
    const r = roteiroVideoResultado({ bolas: 6, temProximo: true });
    expect(r.bolas.map((b) => b.de)).toEqual([700, 1250, 1800, 2350, 2900, 3450]);
    // última bola no lugar em 3,87 s; destaque 0,35 s depois; próximo 0,7 s depois do destaque
    expect(r.destaque.de).toBe(3450 + 420 + 350);
    expect(r.proximo!.de).toBe(r.destaque.de + 500 + 700);
    expect(r.duracaoMs).toBe(r.proximo!.de + 500 + 2600);
    expect(r.duracaoMs).toBeGreaterThan(8000);
    expect(r.duracaoMs).toBeLessThan(12000);
  });

  it('muitas bolas andam mais rápido: Lotofácil e Lotomania cabem em ~15 s', () => {
    expect(intervaloEntreBolas(6)).toBe(550);
    expect(intervaloEntreBolas(15)).toBe(300);
    expect(intervaloEntreBolas(20)).toBe(225);
    expect(intervaloEntreBolas(40)).toBe(180);
    expect(roteiroVideoResultado({ bolas: 20, temProximo: true }).duracaoMs).toBeLessThan(15000);
  });

  it('Dupla Sena: o 2º sorteio começa depois do 1º', () => {
    const r = roteiroVideoResultado({ bolas: 6, bolas2: 6 });
    expect(r.bolas2).toHaveLength(6);
    expect(r.bolas2[0]!.de).toBe(r.bolas[5]!.de + 420 + 450);
    expect(r.destaque.de).toBe(r.bolas2[5]!.de + 420 + 350);
    expect(r.proximo).toBeNull();
  });

  it('quadro: nada no começo, uma bola por vez no meio e tudo no lugar no fim', () => {
    const r = roteiroVideoResultado({ bolas: 6, temProximo: true });
    const q0 = quadroDoVideo(r, 0);
    expect(q0.cabecalho).toBe(0);
    expect(q0.bolas.every((b) => b === 0)).toBe(true);
    const meio = quadroDoVideo(r, 1250 + 210);
    expect(meio.bolas.slice(0, 2)).toEqual([1, 0.5]);
    expect(meio.bolas.slice(2).every((b) => b === 0)).toBe(true);
    expect(meio.destaque).toBe(0);
    const fim = quadroDoVideo(r, r.duracaoMs);
    expect([fim.cabecalho, ...fim.bolas, fim.destaque, fim.proximo].every((v) => v === 1)).toBe(true);
    expect(quadroDoVideo(roteiroVideoResultado({ bolas: 6 }), 1e9).proximo).toBe(0);
  });

  it('curvas de entrada começam em 0 e terminam em 1; a bola passa um pouco do tamanho', () => {
    expect([suavizar(0), suavizar(1), suavizar(-1), suavizar(2)]).toEqual([0, 1, 0, 1]);
    expect(quicar(0)).toBeCloseTo(0, 10);
    expect(quicar(1)).toBe(1);
    expect(Math.max(...Array.from({ length: 21 }, (_, i) => quicar(i / 20)))).toBeGreaterThan(1.05);
  });

  it('grade: 6 em 2 linhas de 3, 15 em 3 de 5, última linha centrada, tudo dentro da largura', () => {
    const seis = gradeDasBolas(6, 920, 0);
    expect(new Set(seis.posicoes.map((p) => p.y)).size).toBe(2);
    expect(seis.posicoes[0]!.raio).toBe(82);
    const quinze = gradeDasBolas(15, 920, 100);
    expect(new Set(quinze.posicoes.map((p) => p.y)).size).toBe(3);
    expect(quinze.posicoes[0]!.y).toBe(100 + quinze.posicoes[0]!.raio);
    const sete = gradeDasBolas(7, 920, 0);
    const ultima = sete.posicoes.filter((p) => p.y === sete.posicoes[6]!.y);
    expect(ultima).toHaveLength(3);
    // a linha de 3 fica no meio: o centro da bola do meio é o centro da área
    expect(ultima[1]!.x).toBeCloseTo(460, 5);
    for (const g of [seis, quinze, sete, gradeDasBolas(20, 920, 0)]) for (const p of g.posicoes) expect(p.x - p.raio >= 0 && p.x + p.raio <= 920).toBe(true);
    expect(gradeDasBolas(0, 920, 0)).toEqual({ posicoes: [], altura: 0 });
    // Dupla Sena: 6 numa linha só, menores
    const dupla = gradeDasBolas(6, 920, 0, { porLinha: 6, raioMax: 72, vao: 20 });
    expect(new Set(dupla.posicoes.map((p) => p.y)).size).toBe(1);
    expect(dupla.posicoes[0]!.raio).toBe(68);
    expect(dupla.altura).toBe(136);
  });

  it('trilha própria: acorde de fundo a cada 2 s, uma nota por dezena e acordes no destaque e no próximo', () => {
    const r = roteiroVideoResultado({ bolas: 6, temProximo: true });
    const n = trilhaDoVideo(r);
    const bolas = n.filter((x) => x.tipo === 'bola');
    expect(bolas.map((b) => b.em)).toEqual(r.bolas.map((b) => b.de));
    // sobe a cada dezena
    expect(bolas.every((b, i) => i === 0 || b.freq > bolas[i - 1]!.freq)).toBe(true);
    expect(n.filter((x) => x.tipo === 'acorde').map((x) => x.em)).toEqual([r.destaque.de, r.destaque.de, r.destaque.de, r.proximo!.de, r.proximo!.de, r.proximo!.de]);
    const fundo = n.filter((x) => x.tipo === 'fundo');
    expect(fundo.length).toBe(Math.ceil(r.duracaoMs / 2000) * 3);
    // nada passa do fim do vídeo e o lá de referência é 440 Hz
    expect(fundo.every((x) => x.em + x.dur <= r.duracaoMs)).toBe(true);
    expect(n.every((x) => x.vol > 0 && x.vol <= 0.25 && x.freq > 100 && x.freq < 2000)).toBe(true);
    // Lotomania (20 dezenas) volta ao começo da escala sem quebrar
    expect(trilhaDoVideo(roteiroVideoResultado({ bolas: 20 })).filter((x) => x.tipo === 'bola')).toHaveLength(20);
  });
});

describe('vídeo de destaque (Saiu aqui! e maior bolão da Virada)', () => {
  it('cabeçalho → valor contando → detalhes um a um → chamada → pausa', () => {
    const r = roteiroVideoDestaque({ detalhes: 3, temChamada: true });
    expect(r.bolas2).toEqual([]);
    expect(r.destaque.de).toBeGreaterThan(r.cabecalho.de);
    expect(r.bolas).toHaveLength(3);
    expect(r.bolas[0]!.de).toBeGreaterThanOrEqual(r.destaque.de + r.destaque.dur);
    expect(r.bolas[1]!.de).toBeGreaterThan(r.bolas[0]!.de);
    expect(r.proximo!.de).toBeGreaterThan(r.bolas[2]!.de + r.bolas[2]!.dur);
    expect(r.duracaoMs).toBeGreaterThan(r.proximo!.de + r.proximo!.dur);
    // sem detalhes nem chamada: termina logo depois do valor
    const curto = roteiroVideoDestaque({ detalhes: 0 });
    expect(curto.proximo).toBeNull();
    expect(curto.duracaoMs).toBeLessThan(r.duracaoMs);
  });

  it('o valor conta de 0 até o exato, sem passar e sem voltar', () => {
    expect(valorContando(730.43, 0)).toBe(0);
    expect(valorContando(730.43, 1)).toBe(730.43);
    let antes = 0;
    for (let p = 0.05; p < 1; p += 0.05) {
      const v = valorContando(730.43, p);
      expect(v).toBeGreaterThanOrEqual(antes);
      expect(v).toBeLessThanOrEqual(730);
      antes = v;
    }
  });

  it('a trilha toca uma nota por detalhe e um acorde no valor e na chamada', () => {
    const r = roteiroVideoDestaque({ detalhes: 2, temChamada: true });
    const notas = trilhaDoVideo(r);
    expect(notas.filter((n) => n.tipo === 'bola')).toHaveLength(2);
    expect(notas.filter((n) => n.tipo === 'acorde').map((n) => n.em)).toEqual(expect.arrayContaining([r.destaque.de, r.proximo!.de]));
  });
});
