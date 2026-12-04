import type { NotaTrilha } from '@radar/core';

/**
 * Toca a partitura da trilha própria (`trilhaDoVideo`) num AudioContext, a partir de `inicio` (tempo do contexto, em
 * segundos). Senoide com ataque e queda curtos nas notas; triângulo bem baixo no fundo. Devolve o ganho mestre para
 * desligar antes do fim.
 */
export function tocarTrilha(ctx: AudioContext, destino: AudioNode, notas: readonly NotaTrilha[], inicio = ctx.currentTime + 0.05): GainNode {
  const mestre = ctx.createGain();
  mestre.gain.value = 0.8;
  mestre.connect(destino);
  for (const n of notas) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = n.tipo === 'fundo' ? 'triangle' : 'sine';
    o.frequency.value = n.freq;
    const t0 = inicio + n.em / 1000;
    const t1 = t0 + n.dur / 1000;
    const ataque = n.tipo === 'fundo' ? 0.4 : 0.015;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(n.vol, t0 + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, Math.max(t0 + ataque + 0.02, t1));
    o.connect(g).connect(mestre);
    o.start(t0);
    o.stop(t1 + 0.05);
  }
  return mestre;
}
