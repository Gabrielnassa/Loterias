import { fonteDeDados } from '@/lib/fonte-dados';
import { logoDoSite } from '@/lib/site';

export const dynamic = 'force-dynamic';

/** GET /api/site/{slug}/logo: a logo enviada em Meu site (pública, como o próprio site). */
export async function GET(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const logo = await logoDoSite(fonteDeDados(), slug).catch(() => null);
  if (!logo) return new Response(null, { status: 404 });
  // com ?v= (data do envio) o endereço muda a cada logo nova: pode guardar por muito tempo
  const fixa = new URL(req.url).searchParams.has('v');
  return new Response(Buffer.from(logo.bytes), {
    headers: {
      'content-type': logo.tipo,
      'cache-control': fixa ? 'public, max-age=31536000, immutable' : 'public, max-age=300',
      'x-content-type-options': 'nosniff',
      'content-security-policy': "default-src 'none'",
    },
  });
}
