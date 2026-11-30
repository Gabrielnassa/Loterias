import { criarSql, type Sql } from '@radar/db';

/**
 * Domínio próprio do site público: qual slug atende um Host (ex.: bolao.minhaloterica.com.br -> /loja-x).
 * Consulta o banco com cache de 60 s (o porteiro chama a cada requisição de outro domínio).
 */
const GLOBAL = globalThis as unknown as { __radarDominios?: Map<string, { slug: string | null; em: number }>; __radarDominiosSql?: Sql };
const VALIDADE_MS = 60_000;

/** O host do próprio sistema (RADAR_SITE_URL); requisições nele nunca são de domínio próprio. */
export function hostDoSistema(): string | null {
  const u = process.env.RADAR_SITE_URL;
  if (!u) return null;
  try {
    return new URL(u).hostname.toLowerCase();
  } catch {
    return null;
  }
}

/** Host que pode ser domínio próprio: tem ponto, não é IP nem o do sistema nem nome interno. */
export function podeSerDominioProprio(host: string): boolean {
  const h = host.toLowerCase();
  if (!h.includes('.') || /^\d+(\.\d+){3}$/.test(h) || h.endsWith('.localhost') || h.endsWith('.local')) return false;
  const sistema = hostDoSistema();
  return !sistema || (h !== sistema && !h.endsWith(`.${sistema}`) && h !== `www.${sistema}`);
}

export async function slugDoDominio(host: string): Promise<string | null> {
  const url = process.env.DATABASE_URL;
  if (!url || !podeSerDominioProprio(host)) return null;
  const h = host.toLowerCase();
  GLOBAL.__radarDominios ??= new Map();
  const c = GLOBAL.__radarDominios.get(h);
  if (c && Date.now() - c.em < VALIDADE_MS) return c.slug;
  GLOBAL.__radarDominiosSql ??= criarSql(url, { max: 1 });
  let slug: string | null = null;
  try {
    const [r] = await GLOBAL.__radarDominiosSql<{ slug: string }[]>`select slug from sites where dominio = ${h} and ativo`;
    slug = r?.slug ?? null;
  } catch {
    slug = null;
  }
  GLOBAL.__radarDominios.set(h, { slug, em: Date.now() });
  return slug;
}
