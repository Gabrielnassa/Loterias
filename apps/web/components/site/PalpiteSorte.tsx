'use client';

import { useEffect, useRef, useState } from 'react';
import { palpite, type ModalidadeSlug } from '@radar/core';

/**
 * Palpite da sorte: o visitante escolhe a loteria e raspa o cartão para ver números aleatórios. É só uma
 * brincadeira para escolher números: não aumenta a chance de ganhar.
 */
export function PalpiteSorte({ opcoes }: { opcoes: [ModalidadeSlug, string][] }) {
  const [modalidade, setModalidade] = useState<ModalidadeSlug>(opcoes[0]?.[0] ?? 'mega-sena');
  const [numeros, setNumeros] = useState<number[]>([]);
  const [raspado, setRaspado] = useState(false);
  const tela = useRef<HTMLCanvasElement>(null);
  const desenhando = useRef(false);

  const novo = () => {
    setNumeros(palpite(modalidade));
    setRaspado(false);
  };
  useEffect(novo, [modalidade]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const c = tela.current;
    if (!c || raspado) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    c.width = c.offsetWidth;
    c.height = c.offsetHeight;
    ctx.globalCompositeOperation = 'source-over';
    const g = ctx.createLinearGradient(0, 0, c.width, c.height);
    g.addColorStop(0, '#9ca3af');
    g.addColorStop(1, '#d1d5db');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#374151';
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Raspe aqui com o dedo ou o mouse', c.width / 2, c.height / 2 + 5);
  }, [numeros, raspado]);

  const raspar = (x: number, y: number) => {
    const c = tela.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const r = c.getBoundingClientRect();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x - r.left, y - r.top, 22, 0, Math.PI * 2);
    ctx.fill();
  };
  const conferirRaspado = () => {
    const c = tela.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx || !c.width) return;
    const px = ctx.getImageData(0, 0, c.width, c.height).data;
    let transparentes = 0;
    for (let i = 3; i < px.length; i += 4 * 16) if (px[i] === 0) transparentes++;
    if (transparentes / (px.length / (4 * 16)) > 0.45) setRaspado(true);
  };

  return (
    <div className="space-y-3">
      <label className="flex items-center gap-2 text-sm">
        <span className="site-suave">Loteria</span>
        <select className="site-campo" value={modalidade} onChange={(e) => setModalidade(e.target.value as ModalidadeSlug)}>
          {opcoes.map(([m, nome]) => (
            <option key={m} value={m}>
              {nome}
            </option>
          ))}
        </select>
      </label>
      <div className="relative overflow-hidden rounded-xl" style={{ minHeight: 96 }}>
        <div className="site-cartao flex min-h-24 flex-wrap items-center justify-center gap-2 p-4">
          {numeros.map((n) => (
            <span key={n} className="inline-flex size-10 items-center justify-center rounded-full text-sm font-bold" style={{ background: 'var(--s-destaque)', color: 'var(--s-destaque-texto)' }}>
              {String(n).padStart(2, '0')}
            </span>
          ))}
        </div>
        {!raspado ? (
          <canvas
            ref={tela}
            className="absolute inset-0 size-full cursor-pointer touch-none rounded-xl"
            onPointerDown={(e) => {
              desenhando.current = true;
              raspar(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => desenhando.current && raspar(e.clientX, e.clientY)}
            onPointerUp={() => {
              desenhando.current = false;
              conferirRaspado();
            }}
            onPointerLeave={() => {
              desenhando.current = false;
              conferirRaspado();
            }}
            aria-label="Cartão para raspar e ver o palpite"
          />
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <button type="button" className="site-botao-linha" onClick={novo}>
          Outro palpite
        </button>
        {!raspado ? (
          <button type="button" className="site-suave underline" onClick={() => setRaspado(true)}>
            mostrar sem raspar
          </button>
        ) : null}
      </div>
      <p className="site-suave text-xs">Números aleatórios, só para ajudar a escolher. Nenhum palpite aumenta a chance de ganhar.</p>
    </div>
  );
}
