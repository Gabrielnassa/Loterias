import { responder } from '@/lib/api-minha';
import { COLUNAS_CONFERENCIA } from '@/lib/exportar-minha';
import { fonteDeDados } from '@/lib/fonte-dados';
import { conferenciaMkp } from '@/lib/minha';
import { lerPeriodo } from '@radar/core';

export const dynamic = 'force-dynamic';

/**
 * GET /api/minha/conferencia?periodo=30|este-mes|mes-passado|este-ano|tudo&formato=json|csv|xlsx — prêmios conferidos
 * com o resultado oficial, pela data do sorteio. `dias=N` (1 a 365) continua aceito.
 */
export async function GET(req: Request) {
  const s = new URL(req.url).searchParams;
  const opcoes = s.get('periodo') ? { periodo: lerPeriodo(s.get('periodo')) } : { dias: Math.min(365, Math.max(1, Number(s.get('dias')) || 30)) };
  return responder(req, () => conferenciaMkp(fonteDeDados(), { ...opcoes, loja: s.get('loja') }), { nome: 'conferencia-mkp', aba: 'Conferência', colunas: COLUNAS_CONFERENCIA });
}
