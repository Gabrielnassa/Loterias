import { CabecalhoPagina } from '@/components/moldura/CabecalhoPagina';
import Link from 'next/link';
import { ABAS_CENTRAL, DIRECOES_PAGINA, lerAbaCentral, MODOS_VENDAS, naAba, NOME_CATEGORIA, RESUMO_SEMANAL } from '@radar/core';
import { FormAcao, MensagemDaConsulta } from '@/components/FormAcao';
import { PushAparelho } from '@/components/PushAparelho';
import { OpcaoSomAviso } from '@/components/moldura/SomDeAviso';
import { chavePublicaVapid, repositorioAvisos } from '@/lib/avisos/ativo';
import { sincronizarAlertasSimulados } from '@/lib/avisos/painel';
import { contexto } from '@/lib/contexto';
import { fonteDeDados } from '@/lib/fonte-dados';
import { fmtDataCurta, fmtHora } from '@/lib/formato';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Notificações' };

type Props = { searchParams: Promise<Record<string, string | undefined>> };

const OPCOES: [string, string][] = [
  ['monitoradas', 'Monitorada entrou na abertura'],
  ['resumoSemanal', `Resumo semanal das monitoradas (segunda, ${RESUMO_SEMANAL.hora})`],
  ['resultados', 'Resultados dos sorteios'],
  ['previsaoZerar', 'Vai zerar (seus bolões, e o sinal forte do mercado nas horas finais)'],
  ['paginas', 'Posição na vitrine (1ª posição e quando o bolão muda de página)'],
  ['premios', 'Prêmios na lotérica (bolões e lista oficial de ganhadores)'],
  ['fiados', 'Fiados a cobrar hoje (uma vez por dia, às 9h, para quem abre Fiados)'],
];

export default async function Notificacoes({ searchParams }: Props) {
  const sp = await searchParams;
  const repo = repositorioAvisos();
  const ctx = await contexto();
  if (!repo || !ctx) {
    return (
      <div className="cartao space-y-2 text-sm">
        <h1 className="text-lg font-semibold">Notificações</h1>
        <p>A central de notificações e o push precisam das contas ligadas (DATABASE_URL, ou RADAR_AUTH=memoria para testar).</p>
      </div>
    );
  }
  await sincronizarAlertasSimulados(repo, fonteDeDados(), ctx);
  const [todas, aparelhos, naoLidas] = await Promise.all([repo.notificacoes(ctx.usuario.id, 200), repo.aparelhos(ctx.usuario.id), repo.naoLidas(ctx.usuario.id)]);
  const aba = lerAbaCentral(sp.aba);
  const lista = naAba(todas, aba).slice(0, 60);

  return (
    <div className="space-y-6">
      <CabecalhoPagina
        titulo="Notificações"
        acoes={
          <>
            {naoLidas ? (
              <FormAcao acao="/api/notificacoes">
                <input type="hidden" name="acao" value="ler-todas" />
                <button type="submit" className="botao">
                  Marcar todas como lidas
                </button>
              </FormAcao>
            ) : null}
          </>
        }
      >
        {naoLidas ? `${naoLidas} não lidas` : 'Tudo lido'} · preferências por aparelho
      </CabecalhoPagina>
      <MensagemDaConsulta ok={sp.ok} erro={sp.erro} />

      <section id="este-aparelho" className="cartao scroll-mt-20 space-y-3">
        <h2 className="font-semibold">Este aparelho</h2>
        <PushAparelho chavePublica={await chavePublicaVapid()} aparelhos={aparelhos.map((a) => ({ id: a.id, endpoint: a.endpoint }))} />
        <div className="mt-3 border-t border-zinc-100 pt-3 dark:border-zinc-800">
          <OpcaoSomAviso />
        </div>
        <p className="text-xs text-zinc-500">
          Instale o Radar como aplicativo (menu do navegador › Instalar / Adicionar à Tela de Início) para receber os avisos mesmo com ele fechado.
        </p>
      </section>

      {aparelhos.length ? (
        <section className="cartao space-y-4">
          <h2 className="font-semibold">Seus aparelhos e o que cada um recebe</h2>
          {aparelhos.map((a) => (
            <div key={a.id} className="space-y-3 border-t border-zinc-100 pt-3 first:border-0 first:pt-0 dark:border-zinc-800">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <span className="font-medium">{a.nome ?? 'Aparelho'}</span>
                <span className="text-xs text-zinc-500">ligado em {fmtDataCurta(a.criadoEm)}</span>
              </div>
              <FormAcao acao="/api/notificacoes" className="space-y-3">
                <input type="hidden" name="acao" value="preferencias" />
                <input type="hidden" name="aparelho" value={a.id} />
                <fieldset className="space-y-1">
                  <legend className="rotulo">Vendas da sua lotérica</legend>
                  {MODOS_VENDAS.map(([v, t]) => (
                    <label key={v} className="flex items-center gap-2 text-sm">
                      <input type="radio" name="vendas" value={v} defaultChecked={a.preferencias.vendas === v} />
                      {t}
                    </label>
                  ))}
                </fieldset>
                <fieldset className="space-y-1">
                  <legend className="rotulo">Também avisar</legend>
                  {OPCOES.map(([k, t]) => (
                    <label key={k} className="flex items-center gap-2 text-sm">
                      <input type="checkbox" name={k} value="1" defaultChecked={a.preferencias[k as keyof typeof a.preferencias] === true} />
                      {t}
                    </label>
                  ))}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pl-6 text-sm">
                    <span className="text-zinc-600 dark:text-zinc-400">Mudança de página:</span>
                    {(['cidade', 'uf', 'brasil'] as const).map((e) => (
                      <label key={e} className="inline-flex items-center gap-1.5">
                        <input type="checkbox" name="paginaEscopos" value={e} defaultChecked={a.preferencias.paginaEscopos.includes(e)} />
                        {e === 'cidade' ? 'cidade' : e === 'uf' ? 'estado' : 'Brasil'}
                      </label>
                    ))}
                    <select name="paginaDirecao" defaultValue={a.preferencias.paginaDirecao} className="campo h-8 w-auto py-0 text-[13px]" aria-label="Quando avisar a mudança de página">
                      {DIRECOES_PAGINA.map(([v, t]) => (
                        <option key={v} value={v}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <label className="flex flex-wrap items-center gap-2 text-sm">
                    Prêmio mínimo para avisar neste aparelho: R$
                    <input name="premioMinimo" type="number" min={0} step="1" defaultValue={a.preferencias.premioMinimo || ''} placeholder="qualquer valor" className="campo w-32" />
                  </label>
                </fieldset>
                <button type="submit" className="botao botao-primario">
                  Salvar deste aparelho
                </button>
              </FormAcao>
              <FormAcao acao="/api/notificacoes" confirmar="Parar o push neste aparelho?">
                <input type="hidden" name="acao" value="remover-aparelho" />
                <input type="hidden" name="aparelho" value={a.id} />
                <button type="submit" className="text-xs text-zinc-500 underline-offset-2 hover:underline">
                  remover aparelho
                </button>
              </FormAcao>
            </div>
          ))}
        </section>
      ) : null}

      <section className="cartao space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Central</h2>
          <nav className="flex flex-wrap gap-1 text-sm" aria-label="Filtrar notificações">
            {ABAS_CENTRAL.map(([id, nome]) => {
              const n = naAba(todas, id).filter((x) => !x.lidaEm).length;
              return (
                <Link key={id} href={id === 'todas' ? '/notificacoes' : `/notificacoes?aba=${id}`} className={`rounded-md px-2.5 py-1 ${aba === id ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900' : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'}`} aria-current={aba === id ? 'page' : undefined}>
                  {nome}
                  {n ? <span className="ml-1 text-xs opacity-70">{n}</span> : null}
                </Link>
              );
            })}
          </nav>
        </div>
        {lista.length ? (
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {lista.map((n) => (
              <li key={n.id} className={`flex gap-3 py-3 ${n.lidaEm ? 'opacity-70' : ''}`}>
                <span aria-hidden className={`mt-1.5 inline-block size-2 shrink-0 rounded-full ${n.lidaEm ? 'bg-transparent' : 'bg-sky-500'}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    {n.url ? (
                      <Link className="font-medium hover:underline" href={n.url}>
                        {n.titulo}
                      </Link>
                    ) : (
                      <span className="font-medium">{n.titulo}</span>
                    )}
                    <span className="text-xs text-zinc-500 tabular">
                      {fmtDataCurta(n.criadoEm)} {fmtHora(n.criadoEm).slice(0, 5)}
                    </span>
                  </div>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">{n.corpo}</p>
                  <p className="text-xs text-zinc-400">{NOME_CATEGORIA[n.categoria] ?? n.categoria}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : aba !== 'todas' ? (
          <p className="py-4 text-sm text-zinc-500">Nada nesta aba.</p>
        ) : (
          <p className="py-4 text-sm text-zinc-500">
            Nada por aqui ainda. Escolha lotéricas em{' '}
            <Link className="link" href="/monitoradas">
              Monitoradas
            </Link>{' '}
            para saber quando entram na abertura.
          </p>
        )}
      </section>
    </div>
  );
}
