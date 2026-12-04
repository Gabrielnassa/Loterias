import { ehErroDeEntrada, respostaEntradaInvalida } from '@/lib/erros';
import { ANEXO_MAX_BYTES, lerAvaliacaoComunicado } from '@radar/core';
import { ErroComunicado, avaliarComunicado, enviarComunicado, moderarComunicado, souAdmin } from '@/lib/comunicados';
import { lerCorpo, querJson } from '@/lib/contas/http';
import { contexto } from '@/lib/contexto';
import { fonteDeDados } from '@/lib/fonte-dados';

export const dynamic = 'force-dynamic';

/**
 * POST /api/comunicados (formulário, multipart com `anexo` PDF/imagem até 5 MB, ou JSON): acao=enviar | avaliar (todos logados; valor=util|nao-util|limpar) |
 * publicar | recusar | apagar (admin).
 */
export async function POST(req: Request) {
  const ctx = await contexto();
  if (!ctx) return Response.json({ erro: 'entre primeiro' }, { status: 401 });
  // com anexo o formulário vem em multipart: lê uma vez só (campos + arquivo)
  let d: Record<string, string>;
  let arquivo: { bytes: Uint8Array; nome: string } | null = null;
  if ((req.headers.get('content-type') ?? '').includes('multipart/form-data')) {
    const f = await req.formData().catch(() => null);
    d = {};
    for (const [k, v] of f?.entries() ?? []) if (typeof v === 'string' && !(k in d)) d[k] = v;
    const a = f?.get('anexo');
    if (a && typeof a !== 'string' && a.size > 0) {
      if (a.size > ANEXO_MAX_BYTES) return Response.redirect(new URL(`/comunicados?erro=${encodeURIComponent('anexo grande demais (até 5 MB)')}`, req.url), 303);
      arquivo = { bytes: new Uint8Array(await a.arrayBuffer()), nome: a.name };
    }
  } else d = (await lerCorpo(req)).tudo();
  const admin = souAdmin(ctx.usuario.email);
  // formulário: volta para o mural; JSON: responde em JSON
  const voltar = (q: string, ancora = '') => {
    const p = new URLSearchParams(q);
    return querJson(req) ? Response.json(p.has('erro') ? { erro: p.get('erro') } : { ok: p.get('ok') }, { status: p.has('erro') ? 400 : 200 }) : Response.redirect(new URL(`/comunicados?${q}${ancora}`, req.url), 303);
  };
  try {
    if (d.acao === 'enviar') {
      const s = await enviarComunicado(fonteDeDados(), d, { id: ctx.usuario.id, admin }, arquivo);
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
