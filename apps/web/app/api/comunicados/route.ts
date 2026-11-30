import { ErroComunicado, enviarComunicado, moderarComunicado, souAdmin } from '@/lib/comunicados';
import { contexto } from '@/lib/contexto';
import { fonteDeDados } from '@/lib/fonte-dados';

export const dynamic = 'force-dynamic';

/** POST /api/comunicados (formulário): acao=enviar (todos logados) | publicar | recusar | apagar (admin). */
export async function POST(req: Request) {
  const ctx = await contexto();
  if (!ctx) return Response.json({ erro: 'entre primeiro' }, { status: 401 });
  const d = Object.fromEntries((await req.formData()).entries()) as Record<string, string>;
  const admin = souAdmin(ctx.usuario.email);
  const voltar = (q: string) => Response.redirect(new URL(`/comunicados?${q}`, req.url), 303);
  try {
    if (d.acao === 'enviar') {
      const s = await enviarComunicado(fonteDeDados(), d, { id: ctx.usuario.id, admin });
      return voltar(s === 'publicado' ? 'ok=publicado' : 'ok=enviado');
    }
    if (!admin) return Response.json({ erro: 'só quem administra o sistema modera o mural' }, { status: 403 });
    if (d.acao === 'publicar' || d.acao === 'recusar' || d.acao === 'apagar') {
      await moderarComunicado(fonteDeDados(), Number(d.id), d.acao);
      return voltar('ok=moderado');
    }
    return Response.json({ erro: 'ação desconhecida' }, { status: 400 });
  } catch (e) {
    if (e instanceof ErroComunicado) return voltar(`erro=${encodeURIComponent(e.message)}`);
    throw e;
  }
}
