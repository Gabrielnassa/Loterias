import { CabecalhoPagina } from '@/components/moldura/CabecalhoPagina';
import Link from 'next/link';
import { CURSO } from '@radar/core';
import { CursoRadar } from '@/components/CursoRadar';

export const metadata = { title: 'Curso' };

/** Curso do Radar: módulos curtos com aulas em passos e atalho para a tela; o progresso fica no navegador. */
export default function Curso() {
  return (
    <div className="space-y-5">
      <CabecalhoPagina titulo="Curso do Radar">
        Aulas curtas, na ordem em que fazem diferença no dia a dia da lotérica. O progresso fica salvo neste aparelho. Dúvida pontual? Veja a{' '}
        <Link className="link" href="/ajuda">
          Ajuda
        </Link>
        .
      </CabecalhoPagina>
      <CursoRadar curso={CURSO} />
    </div>
  );
}
