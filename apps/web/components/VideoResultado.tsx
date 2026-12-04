'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ALTURA_VIDEO, desenharVideo, LARGURA_VIDEO, roteiroDoVideo, type DadosVideo } from '@/lib/video';

/** Formatos que o MediaRecorder pode gravar, na ordem de preferência (MP4 é o que Instagram e WhatsApp aceitam). */
const FORMATOS = ['video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
const PAUSA_LACO = 900;

type Estado = { fase: 'previa' } | { fase: 'gravando'; inicio: number } | { fase: 'pronto'; url: string; arquivo: File } | { fase: 'erro'; mensagem: string };

function formatoSuportado(): string | null {
  if (typeof MediaRecorder === 'undefined') return null;
  return FORMATOS.find((f) => MediaRecorder.isTypeSupported(f)) ?? null;
}

/**
 * Vídeo do resultado gerado neste aparelho: a prévia roda em laço no canvas e "Gravar" grava uma passada inteira
 * (o mesmo desenho) com o MediaRecorder. Nada sai do navegador.
 */
export function VideoResultado({ dados, nomeArquivo }: { dados: DadosVideo; nomeArquivo: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const roteiro = useMemo(() => roteiroDoVideo(dados), [dados]);
  const [estado, setEstado] = useState<Estado>({ fase: 'previa' });
  const [segundos, setSegundos] = useState(0);
  const [formato, setFormato] = useState<string | null | undefined>(undefined);
  // o laço lê o início da passada daqui (gravar recomeça do zero sem recriar o laço)
  const passada = useRef({ inicio: 0, gravando: false, aoTerminar: null as null | (() => void) });

  useEffect(() => setFormato(formatoSuportado()), []);

  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    let vivo = true;
    let quadro = 0;
    (async () => {
      // a fonte precisa estar carregada antes do 1º quadro, senão o canvas usa a do sistema
      await Promise.all(['400', '600', '700'].map((p) => document.fonts.load(`${p} 64px "IBM Plex Sans Variable"`))).catch(() => {});
      if (!vivo) return;
      passada.current.inicio = performance.now();
      const laco = (agora: number) => {
        if (!vivo) return;
        let t = agora - passada.current.inicio;
        if (passada.current.gravando) {
          if (t >= roteiro.duracaoMs + 150) {
            passada.current.gravando = false;
            passada.current.aoTerminar?.();
          }
        } else t %= roteiro.duracaoMs + PAUSA_LACO;
        desenharVideo(ctx, dados, roteiro, Math.min(t, roteiro.duracaoMs));
        quadro = requestAnimationFrame(laco);
      };
      quadro = requestAnimationFrame(laco);
    })();
    return () => {
      vivo = false;
      cancelAnimationFrame(quadro);
    };
  }, [dados, roteiro]);

  // contador da gravação
  useEffect(() => {
    if (estado.fase !== 'gravando') return;
    const id = setInterval(() => setSegundos(Math.min(Math.ceil(roteiro.duracaoMs / 1000), Math.floor((performance.now() - estado.inicio) / 1000))), 250);
    return () => clearInterval(id);
  }, [estado, roteiro]);

  // libera o arquivo anterior
  useEffect(() => () => (estado.fase === 'pronto' ? URL.revokeObjectURL(estado.url) : undefined), [estado]);

  function gravar() {
    const c = canvas.current;
    if (!c || !formato || !('captureStream' in c)) {
      setEstado({ fase: 'erro', mensagem: 'Este navegador não grava vídeo. Use o Chrome, o Edge ou o Safari atualizados.' });
      return;
    }
    const stream = c.captureStream(30);
    const rec = new MediaRecorder(stream, { mimeType: formato, videoBitsPerSecond: 8_000_000 });
    const partes: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && partes.push(e.data);
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      const tipo = formato.split(';')[0]!;
      const ext = tipo === 'video/mp4' ? 'mp4' : 'webm';
      const arquivo = new File(partes, `${nomeArquivo}.${ext}`, { type: tipo });
      setEstado({ fase: 'pronto', url: URL.createObjectURL(arquivo), arquivo });
    };
    rec.onerror = () => setEstado({ fase: 'erro', mensagem: 'A gravação falhou. Tente de novo com esta aba aberta na frente.' });
    passada.current.aoTerminar = () => rec.state !== 'inactive' && rec.stop();
    const inicio = performance.now();
    passada.current.inicio = inicio;
    passada.current.gravando = true;
    rec.start(250);
    setSegundos(0);
    setEstado({ fase: 'gravando', inicio });
  }

  async function compartilhar(arquivo: File) {
    try {
      await navigator.share({ files: [arquivo], title: `${dados.nome} ${dados.concurso}` });
    } catch {
      /* cancelado */
    }
  }

  const total = Math.ceil(roteiro.duracaoMs / 1000);
  const podeCompartilhar = estado.fase === 'pronto' && typeof navigator !== 'undefined' && !!navigator.canShare?.({ files: [estado.arquivo] });
  const webm = !!formato && formato.startsWith('video/webm');

  return (
    <div className="flex flex-wrap items-start gap-x-8 gap-y-4">
      <canvas
        ref={canvas}
        width={LARGURA_VIDEO}
        height={ALTURA_VIDEO}
        className="w-[min(100%,270px)] rounded-md border border-zinc-200 bg-[#f7f6f2] dark:border-zinc-800"
        aria-label={`Prévia do vídeo: ${dados.nome} ${dados.concurso}, ${dados.dezenas.join(', ')}`}
      />
      <div className="min-w-0 max-w-md flex-1 basis-64 space-y-3 text-sm">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[13px]">
          <dt className="text-zinc-500">Formato</dt>
          <dd>1080 × 1920 · {total} s · {formato === undefined ? '…' : formato ? (webm ? 'WebM' : 'MP4') : 'sem gravação neste navegador'}</dd>
          <dt className="text-zinc-500">Serve para</dt>
          <dd>status do WhatsApp, stories e reels</dd>
        </dl>
        {estado.fase === 'gravando' ? (
          <p className="tabular-nums" role="status">
            Gravando… {segundos} de {total} s. Deixe esta aba aberta.
          </p>
        ) : null}
        {estado.fase === 'erro' ? <p className="text-rose-700 dark:text-rose-300">{estado.mensagem}</p> : null}
        <div className="flex flex-wrap gap-2">
          {estado.fase === 'pronto' ? (
            <>
              <a className="botao botao-primario" href={estado.url} download={estado.arquivo.name}>
                Baixar vídeo
              </a>
              {podeCompartilhar ? (
                <button type="button" className="botao" onClick={() => compartilhar(estado.arquivo)}>
                  Compartilhar
                </button>
              ) : null}
              <button type="button" className="botao" onClick={gravar}>
                Gravar de novo
              </button>
            </>
          ) : (
            <button type="button" className="botao botao-primario" onClick={gravar} disabled={estado.fase === 'gravando' || formato === null}>
              {estado.fase === 'gravando' ? 'Gravando…' : 'Gravar vídeo'}
            </button>
          )}
        </div>
        {webm ? <p className="text-[12.5px] text-zinc-500">Este navegador grava em WebM. Para postar no Instagram, grave pelo Chrome atualizado ou pelo Safari (MP4).</p> : null}
        <p className="text-[12.5px] text-zinc-500">O vídeo é feito aqui no aparelho; nada é enviado para o servidor.</p>
        {dados.demonstracao ? <p className="text-[12.5px] text-amber-700 dark:text-amber-300">Exemplo com a Mega-Sena 3.088 real: com o coletor ligado, sai o resultado do dia.</p> : null}
      </div>
    </div>
  );
}
