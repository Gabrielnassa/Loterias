import { ehErroDeEntrada, respostaEntradaInvalida } from '@/lib/erros';
import { erro } from '@/lib/api';
import { renderizarPng, TIPOS_ARTE, type TipoArte } from '@/lib/artes';
import { dadosDaArte, ErroArte } from '@/lib/artes-dados';
import { fonteDeDados } from '@/lib/fonte-dados';
import { MinhaIndisponivel } from '@/lib/minha';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * GET /api/artes/{tipo}?loja=&tamanho=1080&baixar=1: PNG com a marca da lotérica. Tipos: resultado (&modalidade=&data=),
 * boloes, premiado, saiu-aqui, adesivo, story (&bolao=, 1080 x 1920), balcao (&modalidade=&concurso=&jogos=&numeros=&cotas=&sorteio=&estilo=)
 * e amanha.
 */
export async function GET(req: Request, ctx: { params: Promise<{ tipo: string }> }) {
  const { tipo } = await ctx.params;
  if (!(TIPOS_ARTE as string[]).includes(tipo)) return erro(`tipo de arte desconhecido: ${tipo}`, 404);
  const s = new URL(req.url).searchParams;
  try {
    const p = (k: string) => s.get(k);
    const { no, demonstracao } = await dadosDaArte(fonteDeDados(), tipo as TipoArte, {
      loja: p('loja'), modalidade: p('modalidade'), bolao: p('bolao'), data: p('data'), estilo: p('estilo'), concurso: p('concurso'), jogos: p('jogos'), numeros: p('numeros'), cotas: p('cotas'), sorteio: p('sorteio'), faixa: p('faixa'), frase: p('frase'),
    });
    const tamanho = Math.min(2160, Math.max(270, Number(s.get('tamanho')) || 1080));
    const png = await renderizarPng(no, tamanho);
    return new Response(new Uint8Array(png), {
      headers: {
        'content-type': 'image/png',
        'cache-control': 'no-store',
        'x-dados': demonstracao ? 'demonstracao' : 'reais',
        ...(s.get('baixar') ? { 'content-disposition': `attachment; filename="arte-${tipo}.png"` } : {}),
      },
    });
  } catch (e) {
    if (e instanceof MinhaIndisponivel) return erro(e.message, 409);
    if (e instanceof ErroArte) return erro(e.message, 400);
    if (ehErroDeEntrada(e)) return respostaEntradaInvalida();
    throw e;
  }
}
