import { lerCorpo, querJson } from '@/lib/contas/http';
import { contexto } from '@/lib/contexto';
import { fonteDeDados } from '@/lib/fonte-dados';
import { ErroLocalizacao, salvarLocalizacao } from '@/lib/localizacoes';

export const dynamic = 'force-dynamic';

/** POST (formulário ou JSON): codigo + local (coordenadas ou link do Google Maps); acao=remover apaga. */
export async function POST(req: Request) {
  const ctx = await contexto();
  if (!ctx) return Response.json({ erro: 'entre primeiro' }, { status: 401 });
  const d = (await lerCorpo(req)).tudo();
  const volta = d.voltar && d.voltar.startsWith('/concorrencia/raio') ? d.voltar : '/concorrencia/raio';
  const ir = (q: string, status: number) => {
    if (querJson(req)) return Response.json(Object.fromEntries(new URLSearchParams(q)), { status });
    const u = new URL(volta, req.url);
    for (const [k, v] of new URLSearchParams(q)) u.searchParams.set(k, v);
    return Response.redirect(u, 303);
  };
  try {
    const codigo = await salvarLocalizacao(fonteDeDados(), ctx, d);
    return ir(`ok=${d.acao === 'remover' ? 'removida' : 'salva'}&codigo=${codigo}`, 200);
  } catch (e) {
    if (e instanceof ErroLocalizacao) return ir(`erro=${encodeURIComponent(e.message)}`, 400);
    throw e;
  }
}
