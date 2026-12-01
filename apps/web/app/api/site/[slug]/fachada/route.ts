import { fonteDeDados } from '@/lib/fonte-dados';
import { fachadaDoSite } from '@/lib/site';

export const dynamic = 'force-dynamic';

/** GET /api/site/{slug}/fachada: a foto da fachada enviada em Meu site (pública, como o próprio site). */
export async function GET(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const foto = await fachadaDoSite(fonteDeDados(), slug).catch(() => null);
  if (!foto) return new Response(null, { status: 404 });
  // com ?v= (data do envio) o endereço muda a cada foto nova: pode guardar por muito tempo
  const fixa = new URL(req.url).searchParams.has('v');
  return new Response(Buffer.from(foto.bytes), {
    headers: {
      'content-type': foto.tipo,
      'cache-control': fixa ? 'public, max-age=31536000, immutable' : 'public, max-age=300',
      'x-content-type-options': 'nosniff',
      'content-security-policy': "default-src 'none'",
    },
  });
}
