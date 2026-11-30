import Link from 'next/link';
import { FormFiltros, Seletor } from '@/components/FormFiltros';
import { Indisponivel } from '@/components/Indisponivel';
import { Kpi } from '@/components/Kpi';
import { fonteDeDados } from '@/lib/fonte-dados';
import { Contagem } from '@/components/Contagem';
import { DIAS_SEMANA, fmtAtraso, fmtDataCurta, fmtHora, fmtMoeda, fmtPct } from '@/lib/formato';
import { isodowDoDia, diaSP } from '@radar/core';
import { MinhaIndisponivel, posicaoMinha } from '@/lib/minha';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Posição na abertura' };

const COR = { rapido: 'faixa-pag1', medio: 'faixa-pag2-3', lento: 'faixa-pag4+' } as const;
const NOME = { rapido: 'rápido', medio: 'médio', lento: 'lento' } as const;
const fmtPag = (x: number | null) => (x === null ? '—' : x.toFixed(1).replace('.', ','));
const NIVEL: Record<string, [string, string]> = {
  baixa: ['baixa', 'bg-emerald-100 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-200'],
  media: ['média', 'bg-sky-100 text-sky-900 dark:bg-sky-500/15 dark:text-sky-200'],
  alta: ['alta', 'bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-200'],
  'muito-alta': ['muito alta', 'bg-rose-100 text-rose-900 dark:bg-rose-500/15 dark:text-rose-200'],
};

export default async function PosicaoNaAbertura({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const dias = Number(sp.dias) || 30;
  let d;
  try {
    d = await posicaoMinha(fonteDeDados(), { dias, loja: sp.loja ?? null });
  } catch (e) {
    if (e instanceof MinhaIndisponivel) return <Indisponivel mensagem={e.message} />;
    throw e;
  }
  const r = d.resumo;
  const primeiroIsodow = d.calendario[0]?.isodow ?? 1;
  const p = d.planejamento;
  const dowProxima = isodowDoDia(diaSP(d.proxima.t0));
  const concProxima = d.concorrencia.find((c) => c.isodow === dowProxima);
  return (
    <div className="space-y-6">
      <section className="cartao">
        <FormFiltros>
          <input type="hidden" name="loja" value={d.loterica.codigoCaixa} />
          <Seletor nome="dias" rotulo="Período" valor={String(d.dias)} opcoes={[['7', '7 dias'], ['30', '30 dias'], ['90', '90 dias']]} />
        </FormFiltros>
      </section>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi rotulo="Aberturas em que entrou" valor={`${r.minhas}/${r.aberturas}`} />
        <Kpi rotulo="Na pág. 1 da UF" valor={fmtPct(r.pctPagina1Uf)} />
        <Kpi rotulo="Página média na UF" valor={fmtPag(r.paginaMediaUf)} detalhe={`outras lotéricas da UF: ${fmtPag(r.paginaMediaUfOutras)}`} />
        <Kpi rotulo="Abriu rápido?" valor={`${r.rapidas} rápidas`} detalhe={`${r.medias} médias · ${r.lentas} lentas`} />
      </div>
      <section className="cartao space-y-2 border-sky-600/40 dark:border-[#b8ef3d]/30">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold">
            Próxima abertura: {DIAS_SEMANA[dowProxima - 1]} {fmtDataCurta(d.proxima.t0)} às {fmtHora(d.proxima.t0).slice(0, 5)}
          </h2>
          <span className="text-sm">
            {d.proxima.emAndamento ? 'em andamento' : <Contagem alvo={d.proxima.t0.toISOString()} rotulo="faltam" />}
          </span>
        </div>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Concorrência nesse dia na sua UF:{' '}
          {concProxima?.nivel ? (
            <span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${NIVEL[concProxima.nivel]![1]}`}>{NIVEL[concProxima.nivel]![0]}</span>
          ) : (
            'sem histórico'
          )}
          {concProxima?.mediaLotericas ? ` (em média ${String(concProxima.mediaLotericas).replace('.', ',')} lotéricas entram)` : ''}
          {p.paginaTipica ? ` · sua página típica na UF: ${p.paginaTipica}` : ''}. O horário é o padrão (feriados e concursos especiais mudam).
        </p>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="cartao space-y-3">
          <h2 className="font-semibold">Planejamento da abertura (30 dias)</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="rotulo">Página típica na UF</div>
              <div className="visor text-2xl font-semibold">{p.paginaTipica ?? '—'}</div>
              <div className="text-xs text-zinc-500">mediana do seu 1º bolão · {p.aberturas} aberturas</div>
            </div>
            <div>
              <div className="rotulo">Atraso mediano</div>
              <div className="visor text-2xl font-semibold">{fmtAtraso(p.atrasoMedianoS)}</div>
              <div className="text-xs text-zinc-500">depois do horário de abertura</div>
            </div>
            <div>
              <div className="rotulo">Modo seguro</div>
              <div className="visor text-2xl font-semibold">{p.seguro ? fmtMoeda(p.seguro.valor) : '—'}</div>
              <div className="text-xs text-zinc-500">{p.seguro ? `${fmtPct(p.seguro.pctFranquia)} da franquia de ${fmtMoeda(d.franquiaLimite)}` : 'sem histórico com resultado'}</div>
            </div>
            <div>
              <div className="rotulo">Modo arriscado</div>
              <div className="visor text-2xl font-semibold">{p.arriscado ? fmtMoeda(p.arriscado.valor) : '—'}</div>
              <div className="text-xs text-zinc-500">{p.arriscado ? `${fmtPct(p.arriscado.pctFranquia)} da franquia` : ''}</div>
            </div>
          </div>
          <p className="text-xs text-zinc-500">
            Quanto colocar na 1ª hora da abertura. Seguro = o valor típico das aberturas que venderam ao menos 80%; arriscado = o mais alto que ainda vendeu ao menos 60%.
            {p.base === 'uf' ? ' Você tem poucas aberturas com resultado: a conta usa as lotéricas da sua UF.' : ''} A franquia da abertura conta no dia (janela até 23h). Estimativa, não garantia.
          </p>
        </section>
        <section className="cartao space-y-2">
          <h2 className="font-semibold">Concorrência por dia da semana (8 semanas, UF)</h2>
          <table className="tabela">
            <thead>
              <tr>
                <th>Dia</th>
                <th className="text-right">Aberturas</th>
                <th className="text-right">Lotéricas por abertura</th>
                <th>Concorrência</th>
              </tr>
            </thead>
            <tbody className="tabular">
              {d.concorrencia.map((c) => (
                <tr key={c.isodow} className={c.isodow === dowProxima ? 'font-semibold' : undefined}>
                  <td>{DIAS_SEMANA[c.isodow - 1]}</td>
                  <td className="text-right">{c.aberturas}</td>
                  <td className="text-right">{c.mediaLotericas === null ? '—' : String(c.mediaLotericas).replace('.', ',')}</td>
                  <td>{c.nivel ? <span className={`rounded px-1.5 py-0.5 text-xs ${NIVEL[c.nivel]![1]}`}>{NIVEL[c.nivel]![0]}</span> : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs text-zinc-500">Comparado com a média dos dias: abaixo de 75% = baixa, até 100% = média, até 125% = alta, acima = muito alta.</p>
        </section>
      </div>

      <section className="cartao overflow-x-auto">
        <h2 className="mb-2 font-semibold">Por dia da semana</h2>
        <table className="tabela min-w-[640px]">
          <thead>
            <tr><th>Dia</th><th className="text-right">Aberturas</th><th className="text-right">Você entrou</th><th className="text-right">Pág. 1 (UF)</th><th className="text-right">Sua pág. média</th><th className="text-right">Outras (UF)</th><th className="text-right">Atraso mediano</th></tr>
          </thead>
          <tbody className="tabular">
            {d.porDiaSemana.map((x) => (
              <tr key={x.isodow}>
                <td>{DIAS_SEMANA[x.isodow - 1]}</td>
                <td className="text-right">{x.aberturas}</td>
                <td className="text-right">{x.minhas}</td>
                <td className="text-right">{fmtPct(x.pctPagina1Uf)}</td>
                <td className="text-right">{fmtPag(x.paginaMediaUf)}</td>
                <td className="text-right">{fmtPag(x.paginaMediaUfOutras)}</td>
                <td className="text-right">{fmtAtraso(x.atrasoMedianoS)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="cartao">
        <h2 className="mb-2 font-semibold">Abriu rápido? (rápido até 1 min, médio até 2 min, lento depois)</h2>
        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {DIAS_SEMANA.map((x) => (
            <div key={x} className="rotulo">{x}</div>
          ))}
          {Array.from({ length: primeiroIsodow - 1 }, (_, i) => <div key={`v${i}`} />)}
          {d.calendario.map((c) => (
            <div key={c.dia}>
              {c.participou ? (
                <Link href={`/aberturas/${c.aberturaId}`} className={`${COR[c.velocidade!]} tabular block rounded-md px-1 py-1.5`} title={`${c.hora} · ${fmtAtraso(c.atrasoS)} · ${c.posUf}º na UF`}>
                  <span className="block font-semibold">{fmtDataCurta(c.dia)}</span>
                  <span className="block">{NOME[c.velocidade!]} · p{c.paginaUf}</span>
                </Link>
              ) : (
                <span className={`block rounded-md px-1 py-1.5 ${c.houveAbertura ? 'bg-zinc-100 text-zinc-400 dark:bg-zinc-800/60' : 'text-zinc-300 dark:text-zinc-700'}`}>
                  <span className="block">{fmtDataCurta(c.dia)}</span>
                  <span className="block">{c.houveAbertura ? 'não abriu' : '·'}</span>
                </span>
              )}
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-zinc-500">Só o 1º bolão da 1ª hora conta; quem entrou mais de 30 min depois de T0 não participou.</p>
      </section>
    </div>
  );
}
