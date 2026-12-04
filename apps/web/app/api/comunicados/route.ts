import { ehErroDeEntrada, respostaEntradaInvalida } from '@/lib/erros';
import { lerAvaliacaoComunicado } from '@radar/core';
import { ErroComunicado, avaliarComunicado, enviarComunicado, moderarComunicado, souAdmin } from '@/lib/comunicados';
import { lerCorpo, querJson } from '@/lib/contas/http';
import { contexto } from '@/lib/contexto';
import { fonteDeDados } from '@/lib/fonte-dados';

export const dynamic = 'force-dynamic';

/**
 * POST /api/comunicados (formulário ou JSON): acao=enviar | avaliar (todos logados; valor=util|nao-util|limpar) |
 * publicar | recusar | apagar (admin).
 */
export async function POST(req: Request) {
  const ctx = await contexto();
  if (!ctx) return Response.json({ erro: 'entre primeiro' }, { status: 401 });
  const d = (await lerCorpo(req)).tudo();
  const admin = souAdmin(ctx.usuario.email);
  // formulário: volta para o mural; JSON: responde em JSON
  const voltar = (q: string, ancora = '') => {
    const p = new URLSearchParams(q);
    return querJson(req) ? Response.json(p.has('erro') ? { erro: p.get('erro') } : { ok: p.get('ok') }, { status: p.has('erro') ? 400 : 200 }) : Response.redirect(new URL(`/comunicados?${q}${ancora}`, req.url), 303);
  };
  try {
    if (d.acao === 'enviar') {
      const s = await enviarComunicado(fonteDeDados(), d, { id: ctx.usuario.id, admin });
      return voltar(s === 'publicado' ? 'ok=publicado' : 'ok=enviado');
    }
    if (d.acao === 'avaliar') {
      const util = lerAvaliacaoComunicado(d.valor);
      if (util === undefined || !Number.isInteger(Number(d.id))) return Response.json({ erro: 'avaliação inválida' }, { status: 400 });
      await avaliarComunicado(fonteDeDados(), Number(d.id), ctx.usuario.id, util);
      return voltar('ok=avaliado', `#c${Number(d.id)}`);
    }
    if (!admin) return Response.json({ erro: 'só quem administra o sistema modera o mural' }, { status: 403 });
    if (d.acao === 'publicar' || d.acao === 'recusar' || d.acao === 'apagar') {
      await moderarComunicado(fonteDeDados(), Number(d.id), d.acao);
      return voltar('ok=moderado');
    }
    return Response.json({ erro: 'ação desconhecida' }, { status: 400 });
  } catch (e) {
    if (e instanceof ErroComunicado) return voltar(`erro=${encodeURIComponent(e.message)}`);
    if (ehErroDeEntrada(e)) return respostaEntradaInvalida();
    throw e;
  }
}
