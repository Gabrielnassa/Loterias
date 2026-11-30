import { slugDoDominio } from '@/lib/site-dominio';

export const dynamic = 'force-dynamic';

/**
 * GET /api/site/dominio?domain=bolao.loja.com.br  -> 200 se o domínio é de um site cadastrado, 404 se não.
 * O Caddy pergunta aqui antes de pedir o certificado HTTPS de um domínio próprio (on_demand_tls "ask"):
 * assim ninguém gasta certificados apontando domínios aleatórios para o servidor.
 */
export async function GET(req: Request) {
  const d = new URL(req.url).searchParams.get('domain') ?? '';
  const slug = d ? await slugDoDominio(d) : null;
  return new Response(slug ? 'ok' : 'desconhecido', { status: slug ? 200 : 404, headers: { 'cache-control': 'no-store' } });
}
