/**
 * Trilha de auditoria da conta (prompt mestre v2: "auditoria"): quem fez o quê e quando nas ações sensíveis.
 * Guarda só o necessário: nunca senha, token, hash ou chave (removidos em `limparDetalhes`); a pessoa fica pelo
 * id (some se ela for excluída) e o registro vai junto quando a conta é apagada.
 */
export const ACOES_AUDITORIA = {
  'conta-criada': 'criou a conta',
  'login-senha': 'entrou com senha',
  'login-link': 'entrou pelo link do e-mail',
  'senha-trocada': 'trocou a senha',
  'convite-enviado': 'convidou',
  'convite-cancelado': 'cancelou o convite de',
  'membro-alterado': 'mudou o acesso de',
  'membro-removido': 'tirou da conta',
  'loja-salva': 'salvou a lotérica',
  'loja-removida': 'tirou a lotérica',
  'conta-renomeada': 'renomeou a conta para',
  'exclusao-pedida': 'pediu a exclusão da própria conta',
  'loja-aprovada': 'aprovou a lotérica',
  'loja-recusada': 'recusou a lotérica',
  'estorno-marcado': 'marcou estorno no bolão',
  'estorno-desfeito': 'desfez o estorno do bolão',
  'sobra-corrigida': 'corrigiu a sobra do bolão',
} as const;
export type AcaoAuditoria = keyof typeof ACOES_AUDITORIA;

export interface RegistroAuditoria {
  em: Date;
  contaId: string | null;
  usuarioId: string | null;
  acao: AcaoAuditoria;
  alvo: string | null;
  detalhes: Record<string, string | number | boolean | null>;
}

const PROIBIDAS = /senha|token|hash|segredo|secret|chave|key|cartao|cpf|cnpj/i;

/** Tira campos sensíveis, limita a 10 campos e textos a 200 letras; só valores simples. */
export function limparDetalhes(d: Record<string, unknown> | null | undefined): RegistroAuditoria['detalhes'] {
  const out: RegistroAuditoria['detalhes'] = {};
  for (const [k, v] of Object.entries(d ?? {})) {
    if (Object.keys(out).length >= 10) break;
    if (PROIBIDAS.test(k)) continue;
    if (v === null || typeof v === 'number' || typeof v === 'boolean') out[k] = v;
    else if (typeof v === 'string') out[k] = v.slice(0, 200);
  }
  return out;
}

export function ehAcaoAuditoria(a: string): a is AcaoAuditoria {
  return a in ACOES_AUDITORIA;
}

/** "Ana trocou a senha", "Ana convidou bruno@… (colaborador)". */
export function textoAuditoria(r: Pick<RegistroAuditoria, 'acao' | 'alvo' | 'detalhes'>, quem: string): string {
  const extra = Object.entries(r.detalhes)
    .filter(([, v]) => v !== null && v !== '')
    .map(([k, v]) => `${k}: ${typeof v === 'boolean' ? (v ? 'sim' : 'não') : v}`)
    .join(', ');
  return `${quem} ${ACOES_AUDITORIA[r.acao]}${r.alvo ? ` ${r.alvo}` : ''}${extra ? ` (${extra})` : ''}`;
}
