import { CabecalhoPagina } from '@/components/moldura/CabecalhoPagina';
import Link from 'next/link';
import { RAIOS_KM } from '@radar/core';
import { contexto } from '@/lib/contexto';
import { fonteDeDados } from '@/lib/fonte-dados';
import { fmtAtraso, fmtPct } from '@/lib/formato';
import { concorrentesNoRaio } from '@/lib/localizacoes';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Concorrentes por distância' };

type Props = { searchParams: Promise<Record<string, string | undefined>> };

/**
 * Concorrentes por distância da sua loja. A vitrine da CAIXA não informa endereço: você diz onde fica cada
 * lotérica (coordenadas ou link do Google Maps) e o Radar calcula a distância em linha reta.
 */
export default async function ConcorrentesPorRaio({ searchParams }: Props) {
  const sp = await searchParams;
  const fonte = fonteDeDados();
  const ctx = await contexto();
  const minhas = ctx?.lojas ?? [];
  const origem = (sp.loja && minhas.some((l) => l.codigo === sp.loja) ? sp.loja : minhas[0]?.codigo) ?? '';
  const raio = (RAIOS_KM as readonly number[]).includes(Number(sp.raio)) ? Number(sp.raio) : 2;
  const semanas = Math.min(13, Math.max(1, Number(sp.semanas) || 4));
  const comBanco = fonte.tipo === 'postgres' && !!ctx?.conta;
  const r = comBanco ? await concorrentesNoRaio(fonte, ctx, { origem, raioKm: raio, semanas }) : null;
  const voltar = `/concorrencia/raio?${new URLSearchParams({ loja: origem, raio: String(raio), semanas: String(semanas) })}`;
  const msg = sp.ok === 'salva' ? `Localização da lotérica ${sp.codigo} salva.` : sp.ok === 'removida' ? `Localização da lotérica ${sp.codigo} removida.` : null;

  return (
    <div className="space-y-5">
      <CabecalhoPagina titulo="Concorrentes por distância">
        As lotéricas a até {raio} km da sua loja e como elas se saem na abertura nas últimas {semanas} semanas. A CAIXA não informa o endereço das lotéricas: diga abaixo onde fica cada
        uma (a sua também). Distância em linha reta. Por bairro e cidade: <Link className="link" href="/concorrencia">Concorrência por bairro</Link>.
      </CabecalhoPagina>
      {msg ? <p className="rounded-md border border-sky-600/40 bg-sky-50 px-3 py-2 text-sm dark:bg-sky-500/10">{msg}</p> : null}
      {sp.erro ? <p className="rounded-md border border-rose-500/40 bg-rose-50 px-3 py-2 text-sm text-rose-900 dark:bg-rose-500/10 dark:text-rose-200">{sp.erro}</p> : null}

      {!comBanco ? (
        <p className="cartao text-sm text-zinc-500">Precisa do sistema completo (banco de dados) e de uma conta: as localizações ficam guardadas na sua conta.</p>
      ) : (
        <>
          <form method="get" action="/concorrencia/raio" className="cartao flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1">
              <span className="rotulo">Sua loja</span>
              <select name="loja" defaultValue={origem} className="campo">
                {minhas.map((l) => (
                  <option key={l.codigo} value={l.codigo}>
                    {l.nome}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="rotulo">Raio</span>
              <select name="raio" defaultValue={String(raio)} className="campo">
                {RAIOS_KM.map((k) => (
                  <option key={k} value={k}>
                    {k} km
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="rotulo">Período</span>
              <select name="semanas" defaultValue={String(semanas)} className="campo">
                {[2, 4, 8, 13].map((n) => (
                  <option key={n} value={n}>
                    {n} semanas
                  </option>
                ))}
              </select>
            </label>
            <button className="botao" type="submit">
              Ver
            </button>
          </form>

          {!r?.origem ? (
            <p className="cartao text-sm">Primeiro informe a localização da sua loja ({minhas.find((l) => l.codigo === origem)?.nome ?? origem}) no formulário abaixo.</p>
          ) : r.linhas.length ? (
            <div className="cartao overflow-x-auto p-0">
              <table className="tabela">
                <thead>
                  <tr>
                    <th>Lotérica</th>
                    <th className="text-right">Distância</th>
                    <th className="text-right">Aberturas</th>
                    <th className="text-right">Atraso mediano</th>
                    <th className="text-right">Pág. 1 (UF)</th>
                  </tr>
                </thead>
                <tbody className="tabular">
                  {r.linhas.map((l) => (
                    <tr key={l.codigo}>
                      <td>
                        <Link className="link" href={`/lotericas/${encodeURIComponent(l.codigo)}`}>
                          {l.nome}
                        </Link>{' '}
                        <span className="codigo text-xs text-zinc-500">{l.codigo}</span>
                      </td>
                      <td className="text-right">{l.distanciaKm.toFixed(2).replace('.', ',')} km</td>
                      <td className="text-right">{l.metricas?.participacoes ?? 0}</td>
                      <td className="text-right">{fmtAtraso(l.metricas?.atrasoMedianoS ?? null)}</td>
                      <td className="text-right">{fmtPct(l.metricas?.pctPagina1 ?? null)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="cartao text-sm text-zinc-500">Nenhuma lotérica com localização informada a até {raio} km. Aumente o raio ou informe mais lotéricas abaixo.</p>
          )}

          <section className="cartao space-y-3">
            <h2 className="text-base font-semibold">Onde fica cada lotérica</h2>
            <p className="text-sm text-zinc-500">
              No Google Maps, clique com o botão direito no ponto da lotérica e clique nas coordenadas para copiar (ex.: -23.5874, -46.6087), ou cole o link completo da página do
              lugar. Link curto do celular (maps.app.goo.gl) não traz a localização. Fica só na sua conta.
            </p>
            <form method="post" action="/api/localizacoes" className="flex flex-wrap items-end gap-3">
              <input type="hidden" name="voltar" value={voltar} />
              <label className="flex flex-col gap-1">
                <span className="rotulo">Código da lotérica</span>
                <input name="codigo" required className="campo w-36" placeholder="ex.: 2894" defaultValue={r?.origem ? '' : origem} />
              </label>
              <label className="flex flex-col gap-1">
                <span className="rotulo">Coordenadas ou link do Google Maps</span>
                <input name="local" required className="campo w-96 max-w-full" placeholder="-23.5874, -46.6087" />
              </label>
              <button className="botao botao-primario" type="submit">
                Salvar
              </button>
            </form>
            {r?.salvas.length ? (
              <div className="overflow-x-auto">
              <table className="tabela text-sm">
                <tbody>
                  {r.salvas.map((s) => (
                    <tr key={s.codigo}>
                      <td>
                        {s.nome} <span className="codigo text-xs text-zinc-500">{s.codigo}</span>
                      </td>
                      <td className="tabular text-zinc-500">
                        {s.lat.toFixed(5)}, {s.lng.toFixed(5)}
                      </td>
                      <td className="text-right">
                        <form method="post" action="/api/localizacoes">
                          <input type="hidden" name="voltar" value={voltar} />
                          <input type="hidden" name="acao" value="remover" />
                          <input type="hidden" name="codigo" value={s.codigo} />
                          <button type="submit" className="text-xs text-zinc-500 underline-offset-2 hover:underline">
                            remover
                          </button>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            ) : null}
          </section>
        </>
      )}
    </div>
  );
}
