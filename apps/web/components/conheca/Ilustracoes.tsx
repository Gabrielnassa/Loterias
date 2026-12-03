/**
 * Ilustrações da apresentação (/conheca), desenhadas em HTML para ficarem nítidas em qualquer tela.
 * Os números são um exemplo fixo e coerente (página = teto(posição / 30)); nenhuma lotérica real.
 */

const PAGINAS = 24;
// até que página vai cada fila nesse exemplo (1ª fila nas págs. 1 a 9, 2ª nas 10 a 15...)
const FIM_DAS_FILAS = [9, 15, 19, 24];
const COR_FILA = ['bg-sky-700 dark:bg-sky-400', 'bg-sky-500 dark:bg-sky-500', 'bg-sky-300 dark:bg-sky-700', 'bg-zinc-300 dark:bg-zinc-700'];
const MEUS = [
  { pagina: 3, texto: 'seu 1º bolão' },
  { pagina: 12, texto: 'seu 2º bolão' },
];

export function VitrineIlustrada() {
  const fila = (p: number) => FIM_DAS_FILAS.findIndex((f) => p <= f);
  return (
    <figure className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-flutuante dark:border-zinc-800 dark:bg-zinc-900">
      <figcaption className="flex items-center justify-between gap-3 border-b border-zinc-200 px-4 py-2.5 text-[12.5px] text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
        <span className="truncate">Mega-Sena · vitrine do estado · 30 bolões por página</span>
        <span className="shrink-0">exemplo</span>
      </figcaption>
      <div className="px-4 pt-5 pb-5 sm:px-6">
        {/* marcadores dos seus bolões */}
        <div className="relative h-11 text-[12px]">
          {MEUS.map((m) => (
            <span
              key={m.pagina}
              className="absolute bottom-0 flex -translate-x-1/2 flex-col items-center whitespace-nowrap font-medium text-zinc-900 dark:text-zinc-100"
              style={{ left: `${((m.pagina - 0.5) / PAGINAS) * 100}%` }}
            >
              {m.texto}
              <span className="text-zinc-500 dark:text-zinc-400">pág. {m.pagina}</span>
              <span aria-hidden className="mt-0.5 h-2 w-px bg-zinc-900 dark:bg-zinc-100" />
            </span>
          ))}
        </div>
        {/* páginas */}
        <div className="relative">
          <div className="flex gap-[3px]" role="img" aria-label={`${PAGINAS} páginas da vitrine; a 1ª fila vai até a página 9; seus bolões estão nas páginas 3 e 12`}>
            {Array.from({ length: PAGINAS }, (_, i) => i + 1).map((p) => {
              const meu = MEUS.some((m) => m.pagina === p);
              return (
                <span
                  key={p}
                  className={`h-10 min-w-0 flex-1 rounded-[3px] ${COR_FILA[fila(p)]} ${meu ? 'ring-2 ring-zinc-900 ring-offset-2 ring-offset-white dark:ring-white dark:ring-offset-zinc-900' : ''}`}
                />
              );
            })}
          </div>
          {/* zona quente: páginas 1 e 2 */}
          <span
            aria-hidden
            className="pointer-events-none absolute -bottom-2.5 left-0 h-1 rounded-full bg-ocre-claro"
            style={{ width: `calc(${(2 / PAGINAS) * 100}% - 3px)` }}
          />
        </div>
        <div className="mt-4 flex justify-between text-[11.5px] text-zinc-500 tabular-nums dark:text-zinc-400">
          <span>pág. 1</span>
          <span>pág. {PAGINAS}</span>
        </div>
        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[12.5px] text-zinc-600 dark:text-zinc-400">
          <li className="flex items-center gap-1.5">
            <span aria-hidden className="inline-block h-1 w-3 rounded-full bg-ocre-claro" />
            zona quente
          </li>
          {['1ª fila', '2ª fila', '3ª fila', '4ª em diante'].map((t, i) => (
            <li key={t} className="flex items-center gap-1.5">
              <span aria-hidden className={`inline-block size-2.5 rounded-sm ${COR_FILA[i]}`} />
              {t}
            </li>
          ))}
        </ul>

        <dl className="mt-6 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-zinc-200 bg-zinc-200 dark:border-zinc-800 dark:bg-zinc-800">
          {[
            { e: 'Cidade', pos: 41 },
            { e: 'Estado', pos: 74 },
            { e: 'Brasil', pos: 311 },
          ].map((x) => (
            <div key={x.e} className="bg-white px-3 py-3 dark:bg-zinc-900">
              <dt className="text-[12px] text-zinc-500 dark:text-zinc-400">{x.e}</dt>
              <dd className="mt-0.5 text-[18px] leading-tight font-semibold tabular-nums">
                {x.pos}º <span className="text-[13px] font-normal text-zinc-500 dark:text-zinc-400">· pág. {Math.ceil(x.pos / 30)}</span>
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 rounded-lg bg-sky-50 px-3 py-2.5 text-[13.5px] text-sky-900 dark:bg-sky-950/60 dark:text-sky-100">
          Entrando até 21:45:12 nas últimas 8 quintas, o seu 1º bolão caiu na página 2 do estado em 6 de 8 aberturas.
        </p>
      </div>
    </figure>
  );
}

const CHEGADA = [
  { hora: '21:45:04', nome: 'Concorrente A', pos: 1 },
  { hora: '21:45:06', nome: 'Concorrente B', pos: 2 },
  { hora: '21:45:09', nome: 'Concorrente C', pos: 3 },
  { hora: '21:45:13', nome: 'Concorrente D', pos: 4 },
  { hora: '21:45:16', nome: 'Concorrente E', pos: 5 },
  { hora: '21:45:20', nome: 'Sua lotérica', pos: 6, sua: true },
  { hora: '21:45:31', nome: 'Concorrente F', pos: 7 },
];

export function ChegadaIlustrada() {
  return (
    <figure className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-flutuante dark:border-zinc-800 dark:bg-zinc-900">
      <figcaption className="flex items-center justify-between gap-3 border-b border-zinc-200 px-4 py-2.5 text-[12.5px] text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
        <span className="flex min-w-0 items-center gap-2">
          <span aria-hidden className="inline-block size-2 shrink-0 rounded-full bg-emerald-500" />
          <span className="truncate">Ao vivo · abertura das 21:45 · sua cidade</span>
        </span>
        <span className="shrink-0">exemplo</span>
      </figcaption>
      <ol className="divide-y divide-zinc-100 text-[14px] dark:divide-zinc-800">
        {CHEGADA.map((c) => (
          <li
            key={c.pos}
            className={`grid grid-cols-[2.25rem_1fr_auto] items-center gap-3 px-4 py-2.5 ${c.sua ? 'bg-amber-50 shadow-[inset_3px_0_0_var(--color-ocre-claro)] dark:bg-amber-950/40' : ''}`}
          >
            <span className="text-zinc-500 tabular-nums dark:text-zinc-400">{c.pos}º</span>
            <span className={`truncate ${c.sua ? 'font-semibold' : ''}`}>{c.nome}</span>
            <span className="text-right tabular-nums">
              {c.hora}
              <span className="ml-2 text-[12.5px] text-zinc-500 dark:text-zinc-400">+{Number(c.hora.slice(-2))} s</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="border-t border-zinc-200 px-4 py-3 text-[13.5px] text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
        A Concorrente B chegou antes de você em <span className="font-semibold text-zinc-900 dark:text-zinc-100">6 das últimas 7 noites</span>, com atraso mediano de 7 s.
      </p>
    </figure>
  );
}
