import { ehErroDeEntrada, respostaEntradaInvalida } from '@/lib/erros';
import { erro, json } from '@/lib/api';
import { atualizarBolaoBalcao, boloesBalcao, criarBolaoBalcao, ErroBalcao } from '@/lib/balcao';
import { lerCorpo, querJson } from '@/lib/contas/http';
import { fonteDeDados } from '@/lib/fonte-dados';
import { minhaLoterica, MinhaIndisponivel } from '@/lib/minha';

export const dynamic = 'force-dynamic';

/** GET /api/minha/balcao?loja=: bolões de balcão da loja. */
export async function GET(req: Request) {
  const fonte = fonteDeDados();
  try {
    const loja = await minhaLoterica(fonte, new URL(req.url).searchParams.get('loja'));
    return json({ boloes: await boloesBalcao(fonte, loja.codigoCaixa) });
  } catch (e) {
    if (e instanceof MinhaIndisponivel) return erro(e.message, 409);
    if (ehErroDeEntrada(e)) return respostaEntradaInvalida();
    throw e;
  }
}

/**
 * POST /api/minha/balcao?loja= (formulário ou JSON): acao=criar (com a declaração de registro no terminal),
 * acao=cotas (id, disponiveis), acao=ocultar / mostrar (id).
 */
export async function POST(req: Request) {
  const fonte = fonteDeDados();
  const s = new URL(req.url).searchParams;
  try {
    const loja = await minhaLoterica(fonte, s.get('loja'));
    const d = (await lerCorpo(req)).tudo();
    if (d.acao === 'criar') await criarBolaoBalcao(fonte, loja.codigoCaixa, d);
    else if (d.acao === 'cotas') await atualizarBolaoBalcao(fonte, loja.codigoCaixa, Number(d.id), { disponiveis: Number(d.disponiveis) });
    else if (d.acao === 'ocultar' || d.acao === 'mostrar') await atualizarBolaoBalcao(fonte, loja.codigoCaixa, Number(d.id), { ativo: d.acao === 'mostrar' });
    else return erro('ação desconhecida', 400);
    if (querJson(req)) return json({ ok: true, boloes: await boloesBalcao(fonte, loja.codigoCaixa) });
    return Response.redirect(new URL(`/minha/site?loja=${loja.codigoCaixa}&ok=balcao#balcao`, req.url), 303);
  } catch (e) {
    if (e instanceof MinhaIndisponivel || e instanceof ErroBalcao) {
      if (querJson(req)) return erro((e as Error).message, e instanceof MinhaIndisponivel ? 409 : 400);
      return Response.redirect(new URL(`/minha/site?loja=${s.get('loja') ?? ''}&erro=${encodeURIComponent((e as Error).message)}#balcao`, req.url), 303);
    }
    if (ehErroDeEntrada(e)) return respostaEntradaInvalida();
    throw e;
  }
}
