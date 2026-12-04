import { CabecalhoPagina } from '@/components/moldura/CabecalhoPagina';
import { capacidadeDaVarredura, saudeDoColetor, type SaudeColetor } from '@radar/core';
import { AtualizarSozinho } from '@/components/AtualizarSozinho';
import { Kpi } from '@/components/Kpi';
import { fonteDeDados } from '@/lib/fonte-dados';
import { fmtDataCurta, fmtHora, fmtInt, fmtPct, NOME_MODALIDADE } from '@/lib/formato';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Status do coletor' };

const ESTADO: Record<SaudeColetor['estado'], { titulo: string; texto: string; cor: string }> = {
  ok: { titulo: 'Em dia', texto: 'O coletor está lendo a vitrine normalmente.', cor: 'text-sky-700 dark:text-sky-400' },
  atrasado: { titulo: 'Atrasado', texto: 'Mais de 5 minutos sem leitura nova: os números do painel podem estar velhos.', cor: 'text-amber-700 dark:text-amber-300' },
  parado: { titulo: 'Parado', texto: 'Mais de 30 minutos sem leitura. Veja os erros abaixo e o log do serviço worker (sessão da CAIXA expirada? bloqueio?).', cor: 'text-rose-700 dark:text-rose-300' },
  'sem-leituras': { titulo: 'Sem leituras', texto: 'O coletor ainda não registrou nenhuma leitura. Ele está no ar?', cor: 'text-rose-700 dark:text-rose-300' },
};

function idade(s: number | null) {
  if (s === null) return '—';
  if (s < 60) return `${s} s`;
  if (s < 3600) return `${Math.floor(s / 60)} min`;
  return `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min`;
}

const ms = (v: number | null) => (v === null ? '—' : v < 1000 ? `${Math.round(v)} ms` : `${(v / 1000).toFixed(1).replace('.', ',')} s`);

/** Leituras por hora: barra cheia = abertura (5 s), clara = modo normal; hora sem leitura fica hachurada. */
function GraficoHoras({ s }: { s: SaudeColetor }) {
  const max = Math.max(1, ...s.porHora.map((h) => h.leituras + h.erros));
  const L = 24;
  const largura = s.porHora.length * L;
  const A = 120;
  return (
    <svg viewBox={`0 0 ${largura} ${A + 22}`} className="h-auto w-full" role="img" aria-label="Leituras por hora nas últimas 24 horas">
      <defs>
        <pattern id="hachura" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="5" className="stroke-zinc-300 dark:stroke-zinc-700" strokeWidth="1.5" />
        </pattern>
      </defs>
      {s.porHora.map((h, i) => {
        const x = i * L + 3;
        const w = L - 6;
        const total = h.leituras + h.erros;
        const hNormal = ((h.leituras - h.abertura) / max) * A;
        const hAbertura = (h.abertura / max) * A;
        const hErro = (h.erros / max) * A;
        const horaSP = fmtHora(h.inicio).slice(0, 2);
        return (
          <g key={h.inicio.toISOString()}>
            <title>{`${fmtDataCurta(h.inicio)} ${horaSP}h: ${h.leituras} leituras (${h.abertura} na abertura), ${h.erros} erros`}</title>
            {total === 0 ? <rect x={x} y={4} width={w} height={A - 4} fill="url(#hachura)" rx="2" /> : null}
            <rect x={x} y={A - hNormal} width={w} height={hNormal} rx="2" className="fill-zinc-300 dark:fill-zinc-700" />
            <rect x={x} y={A - hNormal - hAbertura} width={w} height={hAbertura} rx="2" className="fill-sky-600 dark:fill-sky-400" />
            {h.erros ? <rect x={x} y={A - hNormal - hAbertura - hErro} width={w} height={Math.max(2, hErro)} rx="1" className="fill-rose-500" /> : null}
            {i % 3 === 0 ? (
              <text x={x + w / 2} y={A + 16} textAnchor="middle" className="fill-zinc-500 font-mono text-[9px]">
                {horaSP}h
              </text>
            ) : null}
          </g>
        );
      })}
      <line x1="0" x2={largura} y1={A + 0.5} y2={A + 0.5} className="stroke-zinc-300 dark:stroke-zinc-700" />
    </svg>
  );
}

export default async function Status() {
  const fonte = fonteDeDados();
  const agora = new Date();
  const coletas = await fonte.coletas(new Date(agora.getTime() - 24 * 3_600_000));
  if (!coletas) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl">Status do coletor</h1>
        <section className="cartao max-w-2xl space-y-2 text-sm">
          <p className="font-semibold">Modo simulação: não há coletor lendo a vitrine.</p>
          <p className="text-zinc-600 dark:text-zinc-400">
            Os números do painel vêm do histórico simulado. Com o sistema completo no ar (banco + worker), esta tela mostra a última leitura da vitrine, as leituras por hora, os buracos sem dados e os erros do
            coletor, e o topo do painel avisa quando passar de 5 minutos sem leitura nova.
          </p>
        </section>
      </div>
    );
  }
  const s = saudeDoColetor(coletas, agora);
  const e = ESTADO[s.estado];
  // o modo normal acompanha o intervalo pedido? (COLETA_VARREDURA_NORMAL_MIN; ~1 min para ler o Brasil inteiro)
  const intervaloNormalMin = Number(process.env.COLETA_VARREDURA_NORMAL_MIN) || 5;
  const cap = capacidadeDaVarredura(coletas, agora, { intervaloMs: intervaloNormalMin * 60_000 });
  const escopoNormal = process.env.CAIXA_ESCOPOS_NORMAL || process.env.CAIXA_ESCOPOS || 'cidade';
  return (
    <div className="space-y-6">
      <CabecalhoPagina titulo="Status do coletor">
        Últimas {s.janelaH} horas da tabela de leituras · <AtualizarSozinho segundos={30} />
      </CabecalhoPagina>

      <section className="cartao flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
        <div className="min-w-0 flex-1">
          <p className={`text-xl font-semibold ${e.cor}`}>{e.titulo}</p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{e.texto}</p>
        </div>
        <dl className="text-sm">
          <dt className="rotulo">Última leitura</dt>
          <dd className="mt-0.5 tabular">
            {s.ultimaLeitura ? (
              <>
                <strong>{`${fmtDataCurta(s.ultimaLeitura)} ${fmtHora(s.ultimaLeitura)}`}</strong> <span className="text-zinc-500 dark:text-zinc-400">· há {idade(s.idadeS)}</span>
              </>
            ) : (
              'nenhuma'
            )}
          </dd>
        </dl>
      </section>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi rotulo="Leituras (24 h)" valor={fmtInt(s.leituras)} detalhe={Object.entries(s.porTipo).map(([t, n]) => `${t} ${fmtInt(n)}`).join(' · ') || '—'} />
        <Kpi rotulo="Erros (24 h)" valor={fmtInt(s.erros)} detalhe={`taxa ${fmtPct(s.taxaErro, 1)}`} />
        <Kpi rotulo="Duração de uma leitura" valor={ms(s.duracaoMedianaMs)} detalhe={`mediana · P90 ${ms(s.duracaoP90Ms)}`} />
        <Kpi rotulo="Buracos de mais de 5 min" valor={fmtInt(s.buracos.length)} detalhe={s.buracos.length ? `maior: ${Math.max(...s.buracos.map((b) => b.min))} min` : 'nenhum'} />
      </div>

      <section className="cartao space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold">Leituras por hora</h2>
          <p className="flex flex-wrap gap-3 text-xs text-zinc-500">
            <span className="flex items-center gap-1">
              <span className="inline-block size-2.5 rounded-sm bg-sky-600 dark:bg-sky-400" /> abertura (5 s)
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block size-2.5 rounded-sm bg-zinc-300 dark:bg-zinc-700" /> normal
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block size-2.5 rounded-sm bg-rose-500" /> erros
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block size-2.5 rounded-sm border border-zinc-300 dark:border-zinc-700" /> sem dados
            </span>
          </p>
        </div>
        {s.leituras + s.erros ? <GraficoHoras s={s} /> : <p className="py-6 text-sm text-zinc-500 dark:text-zinc-400">Nenhuma leitura nas últimas {s.janelaH} horas.</p>}
      </section>
      {cap.leituras ? (
        <section className="cartao space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-semibold">Varredura completa do modo normal</h2>
            <span className={`selo ${cap.acompanha ? 'faixa-pag1' : 'faixa-pag2-3'}`}>{cap.acompanha ? 'acompanha o intervalo' : 'mais lenta que o intervalo'}</span>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Kpi rotulo="Leituras completas (24 h)" valor={fmtInt(cap.leituras)} detalhe={`escopo: ${escopoNormal}`} />
            <Kpi rotulo="Duração mediana" valor={`${String(cap.duracaoMedianaS ?? '—').replace('.', ',')} s`} detalhe={`P90 ${String(cap.duracaoP90S ?? '—').replace('.', ',')} s`} />
            <Kpi rotulo="Páginas por leitura" valor={cap.paginasMediana === null ? '—' : fmtInt(cap.paginasMediana)} detalhe="mediana" />
            <Kpi rotulo="Páginas por minuto" valor={cap.paginasPorMinuto === null ? '—' : String(cap.paginasPorMinuto).replace('.', ',')} detalhe={`intervalo pedido: ${intervaloNormalMin} min`} />
          </div>
          <p className="text-xs text-zinc-500">
            Para ler o Brasil inteiro fora da abertura, ligue <code className="codigo">CAIXA_ESCOPOS_NORMAL=brasil</code> e diminua <code className="codigo">COLETA_VARREDURA_NORMAL_MIN</code> aos
            poucos. Se o P90 passar do intervalo, as leituras atrasam umas às outras: aumente o intervalo ou volte o escopo. A abertura continua no escopo curto.
          </p>
        </section>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="cartao">
          <h2 className="mb-2 font-semibold">Buracos (sem leitura por mais de 5 min)</h2>
          {s.buracos.length ? (
            <div className="overflow-x-auto">
            <table className="tabela">
              <thead>
                <tr>
                  <th>De</th>
                  <th>Até</th>
                  <th className="text-right">Duração</th>
                </tr>
              </thead>
              <tbody>
                {s.buracos.slice(0, 15).map((b) => (
                  <tr key={b.de.toISOString()}>
                    <td className="tabular">
                      {fmtDataCurta(b.de)} {fmtHora(b.de)}
                    </td>
                    <td className="tabular">{b.aberto ? <strong className="text-amber-700 dark:text-amber-300">agora</strong> : `${fmtDataCurta(b.ate)} ${fmtHora(b.ate)}`}</td>
                    <td className="tabular text-right">{b.min} min</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          ) : (
            <p className="text-sm text-zinc-500">Nenhum nas últimas 24 horas.</p>
          )}
        </section>
        <section className="cartao">
          <h2 className="mb-2 font-semibold">Últimos erros</h2>
          {s.ultimosErros.length ? (
            <ul className="divide-y divide-zinc-100 text-sm dark:divide-zinc-800">
              {s.ultimosErros.map((x) => (
                <li key={`${x.em.toISOString()}${x.tipo}`} className="py-2">
                  <div className="flex justify-between gap-2 text-xs text-zinc-500">
                    <span>
                      {x.tipo}
                      {x.modalidade ? ` · ${NOME_MODALIDADE[x.modalidade] ?? x.modalidade}` : ''}
                    </span>
                    <span className="tabular">
                      {fmtDataCurta(x.em)} {fmtHora(x.em)}
                    </span>
                  </div>
                  <p className="mt-0.5 break-words font-mono text-xs">{x.erro.slice(0, 300)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-zinc-500">Nenhum erro nas últimas 24 horas.</p>
          )}
        </section>
      </div>
    </div>
  );
}
