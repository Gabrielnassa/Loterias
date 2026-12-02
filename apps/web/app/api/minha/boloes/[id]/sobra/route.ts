import { erro } from '@/lib/api';
import { fonteDeDados } from '@/lib/fonte-dados';
import { corrigirSobra, MinhaIndisponivel } from '@/lib/minha';
import { auditar } from '@/lib/contas/auditoria';
import { repositorioContas } from '@/lib/contas/ativo';
import { contexto } from '@/lib/contexto';

export const dynamic = 'force-dynamic';

/**
 * POST /api/minha/boloes/{id}/sobra (formulário `sobra` ou JSON {"sobra": n|null}): corrige a sobra de um bolão
 * encerrado. Vazio/null = volta a valer a sobra lida pelo coletor. O formulário volta para o Financeiro.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const json = (req.headers.get('content-type') ?? '').includes('application/json');
  let bruto: unknown;
  let voltar: string | null = null;
  if (json) bruto = ((await req.json().catch(() => null)) as { sobra?: unknown } | null)?.sobra ?? null;
  else {
    const f = await req.formData();
    bruto = String(f.get('sobra') ?? '').trim();
    voltar = String(f.get('voltar') ?? '');
  }
  const sobra = bruto === null || bruto === '' ? null : Number(bruto);
  const ir = (msg?: string) => {
    const u = new URL(voltar && voltar.startsWith('/minha/') ? voltar : '/minha/financeiro', req.url);
    if (msg) u.searchParams.set('erro', msg);
    else u.searchParams.set('ok', '1');
    u.hash = 'fechamentos';
    return Response.redirect(u, 303);
  };
  if (!Number.isInteger(id)) return erro('bolão inválido', 400);
  try {
    await corrigirSobra(fonteDeDados(), id, sobra === null || Number.isNaN(sobra) ? null : sobra);
    const ctx = await contexto();
    if (ctx) await auditar(repositorioContas(), { contaId: ctx.conta?.id ?? null, usuarioId: ctx.usuario.id, acao: 'sobra-corrigida', alvo: `#${id}`, detalhes: { sobra: sobra === null || Number.isNaN(sobra) ? 'leitura do coletor' : sobra } });
    return json ? Response.json({ id, sobra }) : ir();
  } catch (e) {
    if (e instanceof MinhaIndisponivel) return erro(e.message, 409);
    return json ? erro((e as Error).message, 400) : ir((e as Error).message);
  }
}
