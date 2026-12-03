import type { Metadata } from 'next';
import { PaginaConheca } from '@/components/conheca/PaginaConheca';

export const metadata: Metadata = { title: 'Conheça o Radar' };

/** A apresentação do produto, com os atalhos apontando para as telas da própria demonstração. */
export default function Conheca() {
  return <PaginaConheca demo />;
}
