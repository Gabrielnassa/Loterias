import { CabecalhoPagina } from '@/components/moldura/CabecalhoPagina';
import { ErroAdmin, aprovacaoLigada, lojasParaAprovar } from '@/lib/admin-lotericas';
import { contexto } from '@/lib/contexto';
import { fmtDataCurta } from '@/lib/formato';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Aprovar lotéricas' };

type Props = { searchParams: Promise<Record<string, string | undefined>> };

/**
 * Fila de lotéricas cadastradas que aguardam a aprovação de quem administra o sistema (RADAR_ADMINS).
 * Conferir o código CAIXA e a titularidade fora do sistema (contrato, CNPJ, contato) antes de aprovar.
 */
export default async function AprovarLotericas({ searchParams }: Props) {
  const sp = await searchParams;
  const ctx = await contexto();
  let lista: Awaited<ReturnType<typeof lojasParaAprovar>> = [];
  let erro: string | null = null;
  try {
    lista = await lojasParaAprovar(ctx?.usuario.email);
  } catch (e) {
    if (!(e instanceof ErroAdmin)) throw e;
    erro = e.message;
  }
  const mensagem = sp.ok === 'aprovada' ? 'Lotérica aprovada. A conta foi avisada.' : sp.ok === 'recusada' ? 'Lotérica recusada. A conta foi avisada com o motivo.' : null;

  return (
    <div className="space-y-5">
      <CabecalhoPagina titulo="Aprovar lotéricas">
        Lotéricas cadastradas nas contas que ainda não valem. Confira o código CAIXA e quem é o titular antes de aprovar: só depois disso a conta vê a Minha lotérica, o site e
        os alertas dessa loja.
      </CabecalhoPagina>
      {!aprovacaoLigada() ? <p className="cartao text-sm text-zinc-500">Sem administradores em RADAR_ADMINS, a aprovação está desligada: toda loja vale assim que é cadastrada.</p> : null}
      {mensagem ? <p className="rounded-md border border-sky-600/40 bg-sky-50 px-3 py-2 text-sm dark:bg-sky-500/10">{mensagem}</p> : null}
      {erro || sp.erro ? <p className="rounded-md border border-rose-500/40 bg-rose-50 px-3 py-2 text-sm text-rose-900 dark:bg-rose-500/10 dark:text-rose-200">{erro ?? sp.erro}</p> : null}
      {erro ? null : lista.length ? (
        <div className="cartao overflow-x-auto p-0">
          <table className="tabela">
            <thead>
              <tr>
                <th>Desde</th>
                <th>Código</th>
                <th>Nome informado</th>
                <th>Conta</th>
                <th>Responsável</th>
                <th>Decisão</th>
              </tr>
            </thead>
            <tbody className="tabular">
              {lista.map((l) => (
                <tr key={`${l.contaId}:${l.codigo}`}>
                  <td>{fmtDataCurta(l.criadoEm)}</td>
                  <td>
                    <a className="link" href={`/estatisticas/lotericas/${encodeURIComponent(l.codigo)}`}>
                      {l.codigo}
                    </a>
                  </td>
                  <td>{l.nome}</td>
                  <td>{l.contaNome}</td>
                  <td>{l.responsavelEmail ?? '—'}</td>
                  <td>
                    <div className="flex flex-wrap items-center gap-2">
                      <form method="post" action="/api/admin/lotericas">
                        <input type="hidden" name="conta" value={l.contaId} />
                        <input type="hidden" name="codigo" value={l.codigo} />
                        <input type="hidden" name="acao" value="aprovar" />
                        <button type="submit" className="botao botao-primario">
                          Aprovar
                        </button>
                      </form>
                      <form method="post" action="/api/admin/lotericas" className="flex items-center gap-2">
                        <input type="hidden" name="conta" value={l.contaId} />
                        <input type="hidden" name="codigo" value={l.codigo} />
                        <input type="hidden" name="acao" value="recusar" />
                        <input name="motivo" required minLength={5} maxLength={200} className="campo w-48" placeholder="motivo da recusa" />
                        <button type="submit" className="botao">
                          Recusar
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="cartao text-sm text-zinc-500">Nenhuma lotérica aguardando aprovação.</p>
      )}
    </div>
  );
}
