import type { Metadata } from 'next';
import { PaginaConheca } from '@/components/conheca/PaginaConheca';

const titulo = 'Radar Lotérico · bolões na página certa, na hora certa';
const descricao =
  'Para lotéricas do Marketplace de Bolões da CAIXA: página e colocação de cada bolão, Raio-X da abertura, previsão de sobra, sugestões de franquia, financeiro, conferência de prêmios, site com WhatsApp e artes prontas.';

export const metadata: Metadata = {
  title: { absolute: titulo },
  description: descricao,
  alternates: { canonical: '/conheca' },
  openGraph: { title: titulo, description: descricao, type: 'website', locale: 'pt_BR', siteName: 'Radar Lotérico' },
  robots: { index: true, follow: true },
};

/** Apresentação pública do produto (quem chega sem sessão em "/" vem para cá). */
export default function Conheca() {
  const demoUrl = process.env.RADAR_DEMO_URL === undefined ? 'https://gabrielnassa.github.io/Loterias/' : process.env.RADAR_DEMO_URL.trim() || null;
  return <PaginaConheca demoUrl={demoUrl} />;
}
