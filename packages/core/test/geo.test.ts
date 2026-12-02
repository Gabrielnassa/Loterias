import { describe, expect, it } from 'vitest';
import { distanciaKm, lerCoordenadas, noRaio } from '../raio-x/geo';

describe('concorrentes por distância', () => {
  it('lê coordenadas e links completos do Google Maps', () => {
    expect(lerCoordenadas('-23.5874, -46.6087')).toEqual({ lat: -23.5874, lng: -46.6087 });
    expect(lerCoordenadas('-23.5874,-46.6087')).toEqual({ lat: -23.5874, lng: -46.6087 });
    expect(lerCoordenadas('https://www.google.com/maps/place/X/@-23.5874123,-46.6087456,17z/data=!3m1')).toEqual({ lat: -23.587412, lng: -46.608746 });
    expect(lerCoordenadas('https://www.google.com/maps/place/X/data=!4m6!3m5!1s0x0:0x0!8m2!3d-23.59!4d-46.61')).toEqual({ lat: -23.59, lng: -46.61 });
    expect(lerCoordenadas('https://maps.google.com/?q=-23.59,-46.61')).toEqual({ lat: -23.59, lng: -46.61 });
    expect(lerCoordenadas('https://www.google.com/maps/search/?api=1&query=-23.59%2C-46.61')).toEqual({ lat: -23.59, lng: -46.61 });
  });

  it('recusa link curto, fora do Brasil e texto sem coordenadas', () => {
    expect(() => lerCoordenadas('https://maps.app.goo.gl/abc123')).toThrow(/link curto/);
    expect(() => lerCoordenadas('-46.61, -23.59')).toThrow(/fora do Brasil/);
    expect(() => lerCoordenadas('40.7, -74.0')).toThrow(/fora do Brasil/);
    expect(() => lerCoordenadas('Rua X, 123')).toThrow(/não achei/);
    expect(() => lerCoordenadas('')).toThrow(/informe/);
  });

  it('distância (haversine) e quem está no raio, do mais perto ao mais longe', () => {
    // Praça da Sé -> Av. Paulista (MASP): ~2,9 km em linha reta
    const se = { lat: -23.5503, lng: -46.6339 };
    const masp = { lat: -23.5614, lng: -46.6559 };
    expect(distanciaKm(se, masp)).toBeGreaterThan(2.5);
    expect(distanciaKm(se, masp)).toBeLessThan(3.2);
    const origem = { codigo: 'A', ...se };
    const r = noRaio(origem, [{ codigo: 'A', ...se }, { codigo: 'B', ...masp }, { codigo: 'C', lat: -23.551, lng: -46.634 }, { codigo: 'D', lat: -22.9, lng: -43.2 }], 3);
    expect(r.map((x) => x.codigo)).toEqual(['C', 'B']);
    expect(r[0]!.distanciaKm).toBeLessThan(0.2);
  });
});
