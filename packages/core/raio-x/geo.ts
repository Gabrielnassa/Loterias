/**
 * Concorrentes por distância (prompt mestre v2: "escolha concorrentes por raio a partir da minha lotérica").
 * A vitrine da CAIXA não traz endereço nem bairro: a localização de cada lotérica é informada pela conta
 * (coordenadas ou link do Google Maps) e fica só nela. Nada é enviado a serviço de mapas.
 */
export interface Coordenadas {
  lat: number;
  lng: number;
}

// caixa que cobre o Brasil com folga (lat −34..+6, lng −74..−28)
const NO_BRASIL = (c: Coordenadas) => c.lat >= -34.5 && c.lat <= 6 && c.lng >= -74.5 && c.lng <= -28;

/**
 * Lê "-23.58, -46.60" (como o Google Maps copia) ou um link do Maps com as coordenadas
 * (`@lat,lng`, `!3dlat!4dlng`, `?q=lat,lng`, `ll=`/`query=`). Link curto (maps.app.goo.gl) não traz as
 * coordenadas: erro com a dica. Fora do Brasil: erro.
 */
export function lerCoordenadas(texto: string): Coordenadas {
  const t = (texto ?? '').trim();
  if (!t) throw new RangeError('informe as coordenadas ou o link do Google Maps');
  if (/goo\.gl\/|maps\.app\./i.test(t)) throw new RangeError('link curto não traz a localização: no Google Maps, clique com o botão direito no ponto e copie as coordenadas');
  const num = '(-?\\d{1,3}(?:\\.\\d+)?)';
  const padroes = [
    new RegExp(`!3d${num}!4d${num}`),
    new RegExp(`@${num},${num}`),
    new RegExp(`[?&](?:q|ll|query|center|destination)=${num}(?:,|%2C)\\s*${num}`, 'i'),
    new RegExp(`^${num}\\s*[,;\\s]\\s*${num}$`),
  ];
  for (const p of padroes) {
    const m = p.exec(t.replace(/(\d),(\d{3,})(?=\D|$)/g, '$1.$2').replace(/\s+/g, ' '));
    if (!m) continue;
    const c = { lat: Number(m[1]), lng: Number(m[2]) };
    if (!Number.isFinite(c.lat) || !Number.isFinite(c.lng)) continue;
    if (!NO_BRASIL(c)) throw new RangeError('essa localização fica fora do Brasil: confira a ordem (latitude, longitude)');
    return { lat: Math.round(c.lat * 1e6) / 1e6, lng: Math.round(c.lng * 1e6) / 1e6 };
  }
  throw new RangeError('não achei as coordenadas: cole algo como -23.5874, -46.6087 ou o link completo do Google Maps');
}

/** Distância em linha reta (haversine), em km. */
export function distanciaKm(a: Coordenadas, b: Coordenadas): number {
  const R = 6371.0088;
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Os pontos a até `raioKm` da origem (a própria origem fora), do mais perto para o mais longe. */
export function noRaio<T extends { codigo: string } & Coordenadas>(origem: { codigo: string } & Coordenadas, pontos: readonly T[], raioKm: number): (T & { distanciaKm: number })[] {
  return pontos
    .filter((p) => p.codigo !== origem.codigo)
    .map((p) => ({ ...p, distanciaKm: Math.round(distanciaKm(origem, p) * 100) / 100 }))
    .filter((p) => p.distanciaKm <= raioKm + 1e-9)
    .sort((a, b) => a.distanciaKm - b.distanciaKm || a.codigo.localeCompare(b.codigo));
}

export const RAIOS_KM = [1, 2, 3, 5, 10] as const;
