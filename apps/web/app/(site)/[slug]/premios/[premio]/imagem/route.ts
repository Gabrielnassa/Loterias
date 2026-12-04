import { artePremioDoSite } from '@/lib/artes-dados';
import { renderizarPng } from '@/lib/artes';
import { fonteDeDados } from '@/lib/fonte-dados';
import { galeriaDoSite, siteDoSlug } from '@/lib/site';
import { lerIdDoPremio } from '@radar/core';

export const dynamic = 'force-dynamic';

/** Prévia do link de um prêmio (PNG 1080 x 1080): a arte "Saiu aqui!" com a marca da loja. Só prêmios da galeria. */
export async function GET(_req: Request, ctx: { params: Promise<{ slug: string; premio: string }> }) {
  const { slug, premio: id } = await ctx.params;
  const nada = () => new Response('não encontrado', { status: 404 });
  if (!lerIdDoPremio(id)) return nada();
  const fonte = fonteDeDados();
  const site = await siteDoSlug(fonte, slug);
  if (!site || !site.publicado) return nada();
  const premio = (await galeriaDoSite(fonte, site).catch(() => [])).find((p) => p.id === id);
  if (!premio) return nada();
  const png = await renderizarPng(await artePremioDoSite(fonte, site, premio), 1080);
  return new Response(new Uint8Array(png), { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=3600' } });
}
