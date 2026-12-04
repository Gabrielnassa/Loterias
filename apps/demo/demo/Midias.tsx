'use client';

import { useState } from 'react';
import { CompartilharArte } from '@/components/CompartilharArte';
import { VideoResultado } from '@/components/VideoResultado';
import { bolaoDaViradaDeExemplo, videoDeDemonstracao, videoSaiuAqui, videoVirada } from '@/lib/video';
import { BASE } from './preparar';

const ARTES: [string, string, string][] = [
  ['resultado', 'Resultado do sorteio', 'Com a marca da lotérica, logo depois do sorteio'],
  ['boloes', 'Bolões disponíveis', 'Os bolões à venda, com o valor da cota'],
  ['premiado', 'Bolão premiado', 'O maior prêmio dos bolões da lotérica'],
  ['saiu-aqui', 'Saiu aqui!', 'Para comemorar o prêmio na lotérica'],
  ['adesivo', 'Adesivo "Bolões aqui"', 'Com o QR code do site: para a vitrine e o balcão'],
  ['amanha', 'Corre amanhã', 'Os sorteios de amanhã (com o prêmio estimado, no sistema completo)'],
  ['balcao', 'Bolão de balcão', 'Gerada com os dados que o dono digita (3 estilos no sistema completo)'],
  ['story', 'Story de um bolão', '1080 x 1920: loteria, jogos, cota e cotas que restam'],
];

/** A lotérica de exemplo da demonstração (a mesma das artes geradas no build). */
const MARCA = { nome: 'Lotérica Trevo de Ouro', contato: '@exemplo.loterica  ·  São Paulo/SP', frase: null };
const VIDEOS = [
  ['Resultado', videoDeDemonstracao(MARCA), 'resultado-mega-sena-3088'],
  ['Saiu aqui!', videoSaiuAqui({ modalidade: 'mega-sena', concurso: 3088, descricao: 'Quadra', valor: 730.43 }, MARCA, true), 'saiu-aqui'],
  ['Maior bolão da Virada', videoVirada(bolaoDaViradaDeExemplo(), { ano: 2026, dias: 27 }, MARCA, true), 'maior-bolao-da-virada'],
] as const;

/** Mídias na demonstração: as artes foram geradas no build (no sistema completo, sob demanda). */
export default function MidiasDemo() {
  const [video, setVideo] = useState(0);
  return (
    <div className="space-y-4">
      <p className="cartao text-sm">
        No sistema completo, estas artes são geradas na hora pelo servidor com a marca da sua lotérica (Satori). Aqui, foram geradas no build da
        demonstração, com dados de exemplo.
      </p>
      <section className="cartao space-y-3">
        <div>
          <h2 className="text-lg font-semibold">Vídeos</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Feitos aqui no navegador, como no sistema completo: resultado, "Saiu aqui!" e o maior bolão da Virada, com a marca da lotérica no rodapé.</p>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Escolher o vídeo">
          {VIDEOS.map(([nome], i) => (
            <button key={nome} type="button" className={`botao ${i === video ? 'botao-primario' : ''}`} aria-pressed={i === video} onClick={() => setVideo(i)}>
              {nome}
            </button>
          ))}
        </div>
        <VideoResultado key={video} dados={VIDEOS[video]![1]} nomeArquivo={VIDEOS[video]![2]} />
      </section>
      <div className="grid gap-4 md:grid-cols-2">
        {ARTES.map(([tipo, titulo, desc]) => (
          <figure key={tipo} className="cartao space-y-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${BASE}/artes/${tipo}.png`} alt={titulo} width={540} height={tipo === 'story' ? 960 : 540} className={`h-auto w-full rounded-lg ${tipo === 'story' ? 'mx-auto max-w-xs' : ''}`} loading="lazy" />
            <figcaption className="flex items-center justify-between gap-2">
              <span>
                <strong>{titulo}</strong>
                <span className="block text-xs text-zinc-500">{desc}</span>
              </span>
              <span className="flex shrink-0 gap-2">
                <CompartilharArte url={`${BASE}/artes/${tipo}.png`} nome={`arte-${tipo}`} />
                <a className="botao" href={`${BASE}/artes/${tipo}.png`} download={`arte-${tipo}.png`}>
                  Baixar
                </a>
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
