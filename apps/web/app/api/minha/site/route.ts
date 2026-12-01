import { ehErroDeEntrada, respostaEntradaInvalida } from '@/lib/erros';
import { erro, json } from '@/lib/api';
import { fonteDeDados } from '@/lib/fonte-dados';
import { minhaLoterica, MinhaIndisponivel } from '@/lib/minha';
import { metricasDoSiteNoPeriodo, salvarBoloesDoSite, salvarFachada, salvarLogo, salvarSite, sitesConhecidos } from '@/lib/site';

export const dynamic = 'force-dynamic';

/** GET /api/minha/site?loja=&dias=30: configuração e métricas do site público. */
export async function GET(req: Request) {
  const s = new URL(req.url).searchParams;
  const fonte = fonteDeDados();
  try {
    const loja = await minhaLoterica(fonte, s.get('loja'));
    const site = (await sitesConhecidos(fonte)).find((x) => x.loterica.codigoCaixa === loja.codigoCaixa);
    if (!site) return erro('sem site para esta lotérica', 404);
    return json({ site, metricas: await metricasDoSiteNoPeriodo(fonte, site, Number(s.get('dias')) || 30) });
  } catch (e) {
    if (e instanceof MinhaIndisponivel) return erro(e.message, 409);
    if (ehErroDeEntrada(e)) return respostaEntradaInvalida();
    throw e;
  }
}

/**
 * POST /api/minha/site?loja= (formulário ou JSON): grava o site (precisa do banco).
 * `acao`: vazio = dados do site; `boloes` = esconder/mostrar bolões (`mostrarBoloes`, `todos` e `mostrar` com os ids);
 * `logo` = envia o arquivo `logo` (PNG/JPEG/WebP até 300 KB) ou apaga com `remover`; `fachada` = foto da fachada (até 600 KB).
 */
export async function POST(req: Request) {
  const s = new URL(req.url).searchParams;
  const fonte = fonteDeDados();
  const tipo = req.headers.get('content-type') ?? '';
  const ehJson = tipo.includes('application/json');
  const voltar = (loja: string, ancora: string, msg?: string) =>
    Response.redirect(new URL(`/minha/site?loja=${encodeURIComponent(loja)}&secao=${ancora}${msg ? `&erro=${encodeURIComponent(msg)}` : '&ok=1'}#${ancora}`, req.url), 303);
  if (fonte.tipo !== 'postgres') return erro('editar o site precisa do banco (DATABASE_URL)', 409);
  let loja;
  try {
    loja = await minhaLoterica(fonte, s.get('loja'));
  } catch (e) {
    if (e instanceof MinhaIndisponivel) return erro(e.message, 409);
    if (ehErroDeEntrada(e)) return respostaEntradaInvalida();
    throw e;
  }
  const form = ehJson ? null : await req.formData();
  const dados: Record<string, unknown> = ehJson ? ((await req.json()) as Record<string, unknown>) : Object.fromEntries([...form!.entries()].filter(([, v]) => typeof v === 'string'));
  const acao = String(dados.acao ?? '');
  const ancora = acao === 'boloes' ? 'boloes-no-site' : acao === 'logo' || acao === 'fachada' ? 'logo' : 'dados';
  try {
    if (acao === 'boloes') {
      const todos = form ? form.getAll('todos').map(String) : ((dados.todos as string[] | undefined) ?? []);
      const mostrar = new Set(form ? form.getAll('mostrar').map(String) : ((dados.mostrar as string[] | undefined) ?? []));
      const site = (await sitesConhecidos(fonte)).find((x) => x.loterica.codigoCaixa === loja.codigoCaixa);
      // os que estavam escondidos e não apareceram nesta lista (já saíram da vitrine) continuam como estavam
      const ocultos = [...new Set([...(site?.boloesOcultos ?? []).filter((id) => !todos.includes(id)), ...todos.filter((id) => !mostrar.has(id))])];
      const mostrarBoloes = dados.mostrarBoloes === true || dados.mostrarBoloes === 'on' || dados.mostrarBoloes === 'true';
      await salvarBoloesDoSite(fonte, loja.codigoCaixa, { mostrarBoloes, ocultos });
      return ehJson ? json({ ok: true, mostrarBoloes, ocultos }) : voltar(loja.codigoCaixa, ancora);
    }
    if (acao === 'fachada') {
      const arquivo = form?.get('fachada');
      const remover = dados.remover === 'on' || dados.remover === '1' || dados.remover === true;
      if (remover) await salvarFachada(fonte, loja.codigoCaixa, null);
      else if (arquivo && typeof arquivo !== 'string' && arquivo.size > 0) await salvarFachada(fonte, loja.codigoCaixa, new Uint8Array(await arquivo.arrayBuffer()));
      else throw new Error('escolha uma foto');
      return ehJson ? json({ ok: true }) : voltar(loja.codigoCaixa, ancora);
    }
    if (acao === 'logo') {
      const arquivo = form?.get('logo');
      const remover = dados.remover === 'on' || dados.remover === '1' || dados.remover === true;
      if (remover) await salvarLogo(fonte, loja.codigoCaixa, null);
      else if (arquivo && typeof arquivo !== 'string' && arquivo.size > 0) await salvarLogo(fonte, loja.codigoCaixa, new Uint8Array(await arquivo.arrayBuffer()));
      else throw new Error('escolha um arquivo de imagem');
      return ehJson ? json({ ok: true }) : voltar(loja.codigoCaixa, ancora);
    }
    const site = await salvarSite(fonte, loja.codigoCaixa, dados as Record<string, string>);
    return ehJson ? json(site) : voltar(loja.codigoCaixa, ancora);
  } catch (e) {
    return ehJson ? erro((e as Error).message, 400) : voltar(loja.codigoCaixa, ancora, (e as Error).message);
  }
}
