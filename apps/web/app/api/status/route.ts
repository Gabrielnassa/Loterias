import { saudeDoColetor } from '@radar/core';
import { fonteDeDados } from '@/lib/fonte-dados';

export const dynamic = 'force-dynamic';

/**
 * GET /api/status            saúde do coletor nas últimas 24 h (leituras, erros, buracos, por hora)
 * GET /api/status?resumo=1   só a última leitura (o indicador do topo confere a cada 30 s)
 */
export async function GET(req: Request) {
  const fonte = fonteDeDados();
  const resumo = new URL(req.url).searchParams.get('resumo');
  const semCache = { 'cache-control': 'no-store' };
  if (resumo) {
    const u = await fonte.ultimaLeitura();
    return Response.json({ coletor: u.coletor, ultimaLeitura: u.em ? u.em.toISOString() : null }, { headers: semCache });
  }
  const agora = new Date();
  const coletas = await fonte.coletas(new Date(agora.getTime() - 24 * 3_600_000));
  if (!coletas) return Response.json({ coletor: false, mensagem: 'simulação: não há coletor' }, { headers: semCache });
  return Response.json({ coletor: true, ...saudeDoColetor(coletas, agora) }, { headers: semCache });
}
