import { fonteDeDados } from '@/lib/fonte-dados';
import { cancelarInscricao, inscreverVisitante, siteDoSlug, validarInscricao } from '@/lib/site';

export const dynamic = 'force-dynamic';

/**
 * POST /api/site/{slug}/inscricao (a inscrição de Web Push do navegador): o visitante pede aviso de bolão novo.
 * DELETE com {endpoint}: cancela. Nada pessoal é guardado (só o endereço do serviço de push e as chaves).
 */
export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const fonte = fonteDeDados();
  const site = await siteDoSlug(fonte, slug);
  if (!site || !site.publicado || !site.avisosVisitantes || site.siteId === null) return new Response(null, { status: 404 });
  const i = validarInscricao(await req.json().catch(() => null));
  if (!i) return new Response(null, { status: 400 });
  await inscreverVisitante(fonte, site, i);
  return new Response(null, { status: 204 });
}

export async function DELETE(req: Request) {
  const corpo = (await req.json().catch(() => null)) as { endpoint?: unknown } | null;
  if (typeof corpo?.endpoint !== 'string' || !corpo.endpoint.startsWith('https://')) return new Response(null, { status: 400 });
  await cancelarInscricao(fonteDeDados(), corpo.endpoint);
  return new Response(null, { status: 204 });
}
