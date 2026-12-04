import { anexoDoComunicado, souAdmin } from '@/lib/comunicados';
import { contexto } from '@/lib/contexto';
import { fonteDeDados } from '@/lib/fonte-dados';

export const dynamic = 'force-dynamic';

/**
 * GET /api/comunicados/{id}/anexo: o arquivo anexado (PDF ou imagem). Só para quem está logado; pendente e recusado
 * só para quem administra. O tipo foi conferido pela assinatura ao gravar; `nosniff` impede o navegador de adivinhar.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await contexto();
  if (!ctx) return Response.json({ erro: 'entre primeiro' }, { status: 401 });
  const { id } = await params;
  const a = await anexoDoComunicado(fonteDeDados(), Number(id), souAdmin(ctx.usuario.email));
  if (!a) return Response.json({ erro: 'anexo não encontrado' }, { status: 404 });
  return new Response(a.bytes as BodyInit, {
    headers: {
      'content-type': a.tipo,
      'content-length': String(a.bytes.length),
      'content-disposition': `inline; filename="${a.nome.replace(/[^\x20-\x7e]/g, '_')}"; filename*=UTF-8''${encodeURIComponent(a.nome)}`,
      'x-content-type-options': 'nosniff',
      'cache-control': 'private, max-age=300',
    },
  });
}
