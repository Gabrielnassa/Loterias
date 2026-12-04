import type { MetadataRoute } from 'next';
import { fonteDeDados } from '@/lib/fonte-dados';
import { sitesConhecidos } from '@/lib/site';

export const dynamic = 'force-dynamic';

/** Sitemap com a apresentação do produto e os sites públicos das lotéricas (o painel não é indexado). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.RADAR_SITE_URL?.replace(/\/$/, '') ?? 'http://localhost:3000';
  const sites = await sitesConhecidos(fonteDeDados());
  return [
    { url: `${base}/conheca`, changeFrequency: 'weekly', priority: 1 },
    ...sites.filter((s) => s.publicado).flatMap((s) => [
      { url: `${base}/${s.slug}`, changeFrequency: 'hourly' as const, priority: 0.8 },
      { url: `${base}/${s.slug}/premios`, changeFrequency: 'daily' as const, priority: 0.5 },
    ]),
  ];
}
