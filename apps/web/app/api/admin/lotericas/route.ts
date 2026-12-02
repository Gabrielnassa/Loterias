import { ErroAdmin, decidirLoja, lojasParaAprovar } from '@/lib/admin-lotericas';
import { lerCorpo, querJson } from '@/lib/contas/http';
import { contexto } from '@/lib/contexto';
import { auditar } from '@/lib/contas/auditoria';
import { repositorioContas } from '@/lib/contas/ativo';

export const dynamic = 'force-dynamic';

/** GET: fila de lotéricas aguardando aprovação (só administradores). */
export async function GET() {
  const ctx = await contexto();
  if (!ctx) return Response.json({ erro: 'entre primeiro' }, { status: 401 });
  try {
    return Response.json({ pendentes: await lojasParaAprovar(ctx.usuario.email) });
  } catch (e) {
    if (e instanceof ErroAdmin) return Response.json({ erro: e.message }, { status: 403 });
    throw e;
  }
}

/** POST (formulário ou JSON): conta, codigo, acao=aprovar|recusar, motivo (na recusa). */
export async function POST(req: Request) {
  const ctx = await contexto();
  if (!ctx) return Response.json({ erro: 'entre primeiro' }, { status: 401 });
  const d = (await lerCorpo(req)).tudo();
  const voltar = (q: string, status: number) =>
    querJson(req) ? Response.json(Object.fromEntries(new URLSearchParams(q)), { status }) : Response.redirect(new URL(`/admin/lotericas?${q}`, req.url), 303);
  try {
    const r = await decidirLoja(ctx.usuario.email, d);
    await auditar(repositorioContas(), { contaId: d.conta ?? null, usuarioId: ctx.usuario.id, acao: r === 'aprovada' ? 'loja-aprovada' : 'loja-recusada', alvo: d.codigo ?? null, detalhes: r === 'recusada' ? { motivo: d.motivo ?? null } : {} });
    return voltar(`ok=${r}`, 200);
  } catch (e) {
    if (e instanceof ErroAdmin) return voltar(`erro=${encodeURIComponent(e.message)}`, /administra/.test(e.message) ? 403 : 400);
    throw e;
  }
}
