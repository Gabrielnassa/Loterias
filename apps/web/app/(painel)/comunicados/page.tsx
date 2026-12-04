import Link from 'next/link';
import { ExternalLink, Paperclip, Search, ThumbsDown, ThumbsUp } from 'lucide-react';
import { CabecalhoPagina } from '@/components/moldura/CabecalhoPagina';
import { IconeMenu } from '@/components/moldura/IconeMenu';
import type { IconeItem } from '@/lib/navegacao';
import { ASSUNTOS_COMUNICADO, NOME_ASSUNTO, type AssuntoComunicado } from '@radar/core';
import { listarComunicados, souAdmin } from '@/lib/comunicados';
import { contexto } from '@/lib/contexto';
import { fonteDeDados } from '@/lib/fonte-dados';
import { fmtDataCurta } from '@/lib/formato';

export const dynamic = 'force-dynamic';

const tamanhoArquivo = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
export const metadata = { title: 'Comunicados' };

/** Ícone e cor do ladrilho de cada assunto. */
const ICONE_ASSUNTO: Record<AssuntoComunicado, [IconeItem, string]> = {
  noticia: ['megafone', 'bg-blue-600'],
  aviso: ['sino', 'bg-amber-500'],
  manual: ['conferir', 'bg-violet-600'],
  midia: ['imagem', 'bg-rose-500'],
};

type Props = { searchParams: Promise<Record<string, string | undefined>> };

/**
 * Mural de comunicados para lotéricos: avisos, manuais e novidades publicados à mão por quem administra o
 * sistema. Qualquer pessoa pode mandar material, que entra depois de avaliado.
 */
export default async function Comunicados({ searchParams }: Props) {
  const sp = await searchParams;
  const fonte = fonteDeDados();
  const ctx = await contexto();
  const admin = souAdmin(ctx?.usuario.email);
  const assunto = sp.assunto && (ASSUNTOS_COMUNICADO as readonly string[]).includes(sp.assunto) ? sp.assunto : null;
  const lista = await listarComunicados(fonte, { admin, busca: sp.q ?? null, assunto, usuarioId: ctx?.usuario.id ?? null });
  const comBanco = fonte.tipo === 'postgres';
  const mensagem = sp.ok === 'enviado' ? 'Recebido! O material entra no mural depois de avaliado.' : sp.ok === 'publicado' ? 'Publicado no mural.' : sp.ok === 'moderado' ? 'Mural atualizado.' : sp.ok === 'avaliado' ? 'Obrigado pela avaliação.' : null;

  return (
    <div className="space-y-5">
      <CabecalhoPagina titulo="Comunicados">
        Avisos, manuais e novidades para lotéricos, publicados à mão. Tem algo útil para compartilhar? Mande no formulário abaixo.
        {admin ? (
          <p className="mt-1 text-sm">
            Administração:{' '}
            <a className="link" href="/admin/lotericas">
              aprovar lotéricas cadastradas
            </a>
          </p>
        ) : null}
      </CabecalhoPagina>
      {mensagem ? <p className="rounded-md border border-sky-600/40 bg-sky-50 px-3 py-2 text-sm dark:bg-sky-500/10">{mensagem}</p> : null}
      {sp.erro ? <p className="rounded-md border border-rose-500/40 bg-rose-50 px-3 py-2 text-sm text-rose-900 dark:bg-rose-500/10 dark:text-rose-200">{sp.erro}</p> : null}

      <section className="cartao space-y-3">
        <form method="get" action="/comunicados" role="search" className="flex gap-2">
          {assunto ? <input type="hidden" name="assunto" value={assunto} /> : null}
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Buscar comunicado</span>
            <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
            <input name="q" defaultValue={sp.q ?? ''} className="campo h-11 w-full pl-9" placeholder="Buscar por título ou resumo" />
          </label>
          <button className="botao h-11" type="submit">
            Buscar
          </button>
        </form>
        <nav aria-label="Assunto" className="flex flex-wrap gap-1.5">
          {[null, ...ASSUNTOS_COMUNICADO].map((a) => {
            const ativo = a === assunto;
            const q = new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), ...(a ? { assunto: a } : {}) }).toString();
            return (
              <Link
                key={a ?? 'todos'}
                href={`/comunicados${q ? `?${q}` : ''}`}
                aria-current={ativo ? 'page' : undefined}
                className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium ${
                  ativo ? 'border-sky-700 bg-sky-700 text-white dark:border-sky-400 dark:bg-sky-400 dark:text-zinc-950' : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800'
                }`}
              >
                {a ? <IconeMenu nome={ICONE_ASSUNTO[a][0]} className="size-3.5" /> : null}
                {a ? NOME_ASSUNTO[a] : 'Todos'}
              </Link>
            );
          })}
        </nav>
      </section>

      {!comBanco ? (
        <p className="cartao text-sm text-zinc-500">O mural precisa do banco de dados (sistema completo).</p>
      ) : lista.length ? (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {lista.map((c) => (
            <article key={c.id} id={`c${c.id}`} className={`cartao flex scroll-mt-24 flex-col gap-3 ${c.situacao !== 'publicado' ? 'border-dashed opacity-90' : ''}`}>
              <div className="flex items-center gap-3">
                <span aria-hidden className={`inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-white ${ICONE_ASSUNTO[c.assunto][1]}`}>
                  <IconeMenu nome={ICONE_ASSUNTO[c.assunto][0]} className="size-[18px]" />
                </span>
                <span className="min-w-0 flex-1 text-[13px] leading-tight">
                  <span className="block font-semibold">{NOME_ASSUNTO[c.assunto]}</span>
                  <span className="text-zinc-500">{fmtDataCurta(c.publicadoEm ?? c.criadoEm)}</span>
                </span>
                {c.novo ? <span className="selo border-sky-600/30 bg-sky-50 text-sky-800 dark:border-sky-400/30 dark:bg-sky-400/10 dark:text-sky-200">novo</span> : null}
                {c.situacao !== 'publicado' ? <span className="selo border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">{c.situacao}</span> : null}
              </div>
              <div className="space-y-1.5">
                <h2 className="text-[16px] font-semibold leading-snug">{c.titulo}</h2>
                <p className="text-[14px] leading-relaxed text-zinc-600 dark:text-zinc-400">{c.resumo}</p>
              </div>
              {c.corpo ? (
                <details className="group text-sm">
                  <summary className="cursor-pointer list-none font-medium text-sky-700 hover:underline dark:text-sky-300">
                    <span className="group-open:hidden">Ler comunicado →</span>
                    <span className="hidden group-open:inline">Fechar o texto</span>
                  </summary>
                  <p className="mt-2 whitespace-pre-line leading-relaxed">{c.corpo}</p>
                </details>
              ) : null}
              {c.link ? (
                <a className="inline-flex w-fit items-center gap-1 text-sm font-medium text-sky-700 hover:underline dark:text-sky-300" href={c.link} target="_blank" rel="noopener noreferrer">
                  Abrir o material <ExternalLink aria-hidden className="size-3.5" />
                </a>
              ) : null}
              {c.anexo ? (
                <div className="space-y-2">
                  {c.anexo.tipo !== 'application/pdf' ? (
                    <a href={`/api/comunicados/${c.id}/anexo`} target="_blank" rel="noopener" className="block w-fit">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/api/comunicados/${c.id}/anexo`} alt={`Anexo: ${c.anexo.nome}`} loading="lazy" className="max-h-56 rounded-md border border-zinc-200 object-contain dark:border-zinc-800" />
                    </a>
                  ) : null}
                  <a className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-sky-700 hover:underline dark:text-sky-300" href={`/api/comunicados/${c.id}/anexo`} target="_blank" rel="noopener">
                    <Paperclip aria-hidden className="size-3.5" />
                    {c.anexo.nome}
                    <span className="font-normal text-zinc-500">
                      ({c.anexo.tipo === 'application/pdf' ? 'PDF' : 'imagem'}, {tamanhoArquivo(c.anexo.tamanho)})
                    </span>
                  </a>
                </div>
              ) : null}
              <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-3 text-[13px] dark:border-zinc-800">
                {c.situacao === 'publicado' && ctx ? (
                  <form method="post" action="/api/comunicados" className="flex items-center gap-1.5">
                    <input type="hidden" name="acao" value="avaliar" />
                    <input type="hidden" name="id" value={c.id} />
                    <span className="mr-1 text-zinc-500">Foi útil?</span>
                    <button
                      name="valor"
                      value={c.minha === true ? 'limpar' : 'util'}
                      aria-pressed={c.minha === true}
                      title={c.minha === true ? 'Desfazer' : 'Útil'}
                      className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 ${c.minha === true ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-500/10 dark:text-emerald-200' : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800'}`}
                    >
                      <ThumbsUp aria-hidden className="size-3.5" />
                      <span className="tabular">{c.uteis}</span>
                      <span className="sr-only">acharam útil</span>
                    </button>
                    <button
                      name="valor"
                      value={c.minha === false ? 'limpar' : 'nao-util'}
                      aria-pressed={c.minha === false}
                      title={c.minha === false ? 'Desfazer' : 'Não ajudou'}
                      className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 ${c.minha === false ? 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-400/30 dark:bg-rose-500/10 dark:text-rose-200' : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800'}`}
                    >
                      <ThumbsDown aria-hidden className="size-3.5" />
                      <span className="tabular">{c.naoUteis}</span>
                      <span className="sr-only">não ajudou</span>
                    </button>
                  </form>
                ) : null}
                {admin ? (
                  <form method="post" action="/api/comunicados" className="ml-auto flex gap-2">
                    <input type="hidden" name="id" value={c.id} />
                    {c.situacao !== 'publicado' ? (
                      <button className="botao" name="acao" value="publicar">
                        Publicar
                      </button>
                    ) : null}
                    {c.situacao === 'pendente' ? (
                      <button className="botao" name="acao" value="recusar">
                        Recusar
                      </button>
                    ) : null}
                    <button className="botao" name="acao" value="apagar">
                      Apagar
                    </button>
                  </form>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="cartao text-sm text-zinc-500">Nenhum comunicado {sp.q || assunto ? 'com esses filtros' : 'publicado ainda'}.</p>
      )}

      {ctx && comBanco ? (
        <section className="cartao space-y-3">
          <h2 className="font-semibold">{admin ? 'Publicar comunicado' : 'Enviar material para o mural'}</h2>
          {!admin ? <p className="text-sm text-zinc-500">A equipe avalia antes de publicar. Não envie dados de clientes nem senhas.</p> : null}
          <form method="post" action="/api/comunicados" encType="multipart/form-data" className="grid gap-3 md:grid-cols-2">
            <input type="hidden" name="acao" value="enviar" />
            <label className="flex flex-col gap-1">
              <span className="rotulo">Título</span>
              <input name="titulo" required minLength={4} maxLength={160} className="campo" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="rotulo">Assunto</span>
              <select name="assunto" className="campo" defaultValue="aviso">
                {ASSUNTOS_COMUNICADO.map((a) => (
                  <option key={a} value={a}>
                    {NOME_ASSUNTO[a]}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 md:col-span-2">
              <span className="rotulo">Resumo</span>
              <input name="resumo" required minLength={10} maxLength={600} className="campo" />
            </label>
            <label className="flex flex-col gap-1 md:col-span-2">
              <span className="rotulo">Texto (opcional)</span>
              <textarea name="corpo" rows={4} className="campo" />
            </label>
            <label className="flex flex-col gap-1 md:col-span-2">
              <span className="rotulo">Link do arquivo ou da página (opcional, https)</span>
              <input name="link" type="url" placeholder="https://" className="campo" />
            </label>
            <label className="flex flex-col gap-1 md:col-span-2">
              <span className="rotulo">Anexo (opcional: PDF, PNG, JPEG ou WebP, até 5 MB)</span>
              <input name="anexo" type="file" accept="application/pdf,image/png,image/jpeg,image/webp" className="campo h-auto py-1.5 text-sm" />
            </label>
            <div>
              <button className="botao botao-primario" type="submit">
                {admin ? 'Publicar' : 'Enviar'}
              </button>
            </div>
          </form>
        </section>
      ) : null}
    </div>
  );
}
