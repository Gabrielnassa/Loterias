import { lerCorpo, querJson } from '@/lib/contas/http';
import { contexto } from '@/lib/contexto';
import { fonteDeDados } from '@/lib/fonte-dados';
import { ErroPremio, informarPremio } from '@/lib/premio';

export const dynamic = 'force-dynamic';

/** POST (formulário ou JSON): modalidade, concurso, valor ("3,5 milhões"; vazio apaga). Só sem o estimado oficial. */
export async function POST(req: Request) {
  const d = (await lerCorpo(req)).tudo();
  const volta = d.voltar && /^\/(estatisticas|mercado|minha)/.test(d.voltar) ? d.voltar : '/estatisticas';
  const ir = (q: string, status: number) => {
    if (querJson(req)) return Response.json(Object.fromEntries(new URLSearchParams(q)), { status });
    const u = new URL(volta, req.url);
    for (const [k, v] of new URLSearchParams(q)) u.searchParams.set(k, v);
    return Response.redirect(u, 303);
  };
  try {
    const r = await informarPremio(fonteDeDados(), await contexto(), d);
    return ir(`ok=${r.valor === null ? 'premio-apagado' : 'premio-informado'}`, 200);
  } catch (e) {
    if (e instanceof ErroPremio) return ir(`erro=${encodeURIComponent(e.message)}`, /administra/.test(e.message) ? 403 : 400);
    throw e;
  }
}
