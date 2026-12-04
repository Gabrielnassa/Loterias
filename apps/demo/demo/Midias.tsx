import { CompartilharArte } from '@/components/CompartilharArte';
import { VideoResultado } from '@/components/VideoResultado';
import { videoDeDemonstracao } from '@/lib/video';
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
const VIDEO = videoDeDemonstracao({ nome: 'Lotérica Trevo de Ouro', contato: '@exemplo.loterica  ·  São Paulo/SP', frase: null });

/** Mídias na demonstração: as artes foram geradas no build (no sistema completo, sob demanda). */
export default function MidiasDemo() {
  return (
    <div className="space-y-4">
      <p className="cartao text-sm">
        No sistema completo, estas artes são geradas na hora pelo servidor com a marca da sua lotérica (Satori). Aqui, foram geradas no build da
        demonstração, com dados de exemplo.
      </p>
      <section className="cartao space-y-3">
        <div>
          <h2 className="text-lg font-semibold">Vídeo do resultado</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Feito aqui no navegador, como no sistema completo: as dezenas entram uma a uma e a marca da lotérica fica no rodapé.</p>
        </div>
        <VideoResultado dados={VIDEO} nomeArquivo="resultado-mega-sena-3088" />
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
