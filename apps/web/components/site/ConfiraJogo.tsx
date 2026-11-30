'use client';

import { useState } from 'react';
import { conferirJogoVisitante, type ModalidadeSlug } from '@radar/core';

interface Resultado {
  modalidade: ModalidadeSlug;
  nome: string;
  concurso: number;
  data: string;
  dezenas: number[];
}

/** Confira seu jogo: o visitante digita os números e vê os acertos no último resultado da loteria. */
export function ConfiraJogo({ resultados, slug }: { resultados: Resultado[]; slug: string }) {
  const [i, setI] = useState(0);
  const [texto, setTexto] = useState('');
  const [saida, setSaida] = useState<ReturnType<typeof conferirJogoVisitante> | null>(null);
  const r = resultados[i];
  if (!r) return null;
  const acertos = saida && 'acertos' in saida ? new Set(saida.acertos) : new Set<number>();
  const [a, m, d] = r.data.split('-');
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-sm">
          <span className="site-suave">Loteria</span>
          <select
            className="site-campo"
            value={i}
            onChange={(e) => {
              setI(Number(e.target.value));
              setSaida(null);
            }}
          >
            {resultados.map((x, j) => (
              <option key={x.modalidade} value={j}>
                {x.nome} {x.concurso}
              </option>
            ))}
          </select>
        </label>
        <span className="site-suave pb-1.5 text-xs">
          sorteio de {d}/{m}/{a}
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5" aria-label="Números sorteados">
        {r.dezenas.map((n) => (
          <span key={n} className={`inline-flex size-9 items-center justify-center rounded-full border text-sm font-bold ${acertos.has(n) ? '' : 'site-suave'}`} style={acertos.has(n) ? { background: 'var(--s-destaque)', color: 'var(--s-destaque-texto)', borderColor: 'var(--s-destaque)' } : { borderColor: 'var(--s-borda)' }}>
            {String(n).padStart(2, '0')}
          </span>
        ))}
      </div>
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setSaida(conferirJogoVisitante(r.modalidade, r.dezenas, texto));
        }}
      >
        <input className="site-campo min-w-0 flex-1" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Seus números, separados por espaço ou vírgula" inputMode="numeric" aria-label="Seus números" />
        <button type="submit" className="site-botao">
          Conferir
        </button>
      </form>
      {saida ? (
        'erro' in saida ? (
          <p className="text-sm" role="alert">
            {saida.erro}.
          </p>
        ) : (
          <p className="text-sm" role="status">
            {saida.quantidade === 0 ? 'Nenhum acerto desta vez.' : `${saida.quantidade} ${saida.quantidade === 1 ? 'acerto' : 'acertos'}`}
            {saida.faixa ? <strong> · faixa premiada: {saida.faixa}!</strong> : saida.quantidade ? ' (não premiado na aposta simples)' : ''}{' '}
            <a className="underline" href={`/${slug}?loteria=${r.modalidade}#boloes`}>
              Ver bolões do próximo concurso
            </a>
          </p>
        )
      ) : null}
      <p className="site-suave text-xs">Conferência simples, só para consulta. O resultado e os prêmios oficiais estão em loterias.caixa.gov.br.</p>
    </div>
  );
}
