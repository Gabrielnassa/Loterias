import type { ModalidadeSlug } from '../dominio/modalidades';
import { simularBolao, type SimulacaoBolao } from '../simulador/bolao';

/**
 * Bolão de BALCÃO no site: um Bolão CAIXA já registrado no terminal (TFL) da lotérica que não foi para o
 * Marketplace. O site só RESERVA (pedido pelo WhatsApp); a cota só vale depois da confirmação na loja.
 * Bolão montado fora do terminal ("bolão informal") não é aceito: a permissionária só presta os serviços
 * autorizados pela CAIXA. Sai do site 1 h antes do sorteio.
 */
export interface EntradaBolaoBalcao {
  modalidade: ModalidadeSlug;
  concurso: number;
  jogos: number;
  numeros: number;
  cotas: number;
  disponiveis: number;
  sorteioEm: Date;
  /** Quem cadastra declara que o bolão foi registrado no terminal da CAIXA. */
  registradoNoTerminal: boolean;
}

export const ANTECEDENCIA_SAIDA_MS = 60 * 60_000;

export function validarBolaoBalcao(e: EntradaBolaoBalcao, agora: Date): { ok: true; simulacao: SimulacaoBolao } | { ok: false; problemas: string[] } {
  const problemas: string[] = [];
  if (!e.registradoNoTerminal) problemas.push('só bolão registrado no terminal da CAIXA pode ir para o site (bolão informal não)');
  if (!Number.isInteger(e.concurso) || e.concurso <= 0) problemas.push('informe o número do concurso');
  if (!Number.isInteger(e.disponiveis) || e.disponiveis < 0 || e.disponiveis > e.cotas) problemas.push('cotas disponíveis devem ficar entre 0 e o total de cotas');
  if (!(e.sorteioEm instanceof Date) || Number.isNaN(e.sorteioEm.getTime())) problemas.push('informe a data e a hora do sorteio');
  else if (e.sorteioEm.getTime() - agora.getTime() <= ANTECEDENCIA_SAIDA_MS) problemas.push('o sorteio precisa estar a mais de 1 hora (o bolão sai do site 1 h antes)');
  const simulacao = simularBolao({ modalidade: e.modalidade, numeros: e.numeros, jogos: e.jogos, cotas: e.cotas });
  problemas.push(...simulacao.problemas);
  return problemas.length ? { ok: false, problemas } : { ok: true, simulacao };
}

/** Aparece no site? Ativo, com cota livre e até 1 h antes do sorteio. */
export function bolaoBalcaoNoSite(b: { ativo: boolean; disponiveis: number; sorteioEm: Date }, agora: Date): boolean {
  return b.ativo && b.disponiveis > 0 && b.sorteioEm.getTime() - agora.getTime() > ANTECEDENCIA_SAIDA_MS;
}
