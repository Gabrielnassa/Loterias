import { FRANQUIA_FIM, FRANQUIA_INICIO } from '../dominio/constantes';
import { noDiaSP } from '../tempo/fuso';
import { deCentavos, emCentavos } from '../util/estatistica';

/**
 * Franquia diária: teto em R$ (valor sem tarifa) que a lotérica pode subir por dia.
 * Franquia usada = soma do valor sem tarifa das cotas COLOCADAS NA INTERNET dos bolões inseridos entre 05:00 e
 * 23:00 (SP). Janela adotada: [05:00:00, 23:00:00) — fim exclusivo.
 * Regras do dono: estornado não conta (22/11/2026); cotas impressas no balcão não entram (prompt v2, aplicado em
 * 02/12/2026): só `cotasDigitais` contam quando o bolão separa internet e balcão.
 */
export interface BolaoParaFranquia {
  inseridoEm: Date;
  cotasTotal: number;
  /** Cotas oferecidas na internet (o resto foi impresso no balcão). Sem a informação, todas contam. */
  cotasDigitais?: number | null;
  valorCotaBase: number;
  estornado?: boolean;
}

export function janelaFranquia(dia: string): { inicio: Date; fim: Date } {
  return {
    inicio: noDiaSP(dia, FRANQUIA_INICIO.hora, FRANQUIA_INICIO.minuto),
    fim: noDiaSP(dia, FRANQUIA_FIM.hora, FRANQUIA_FIM.minuto),
  };
}

/** Regras CONFIRMADAS pelo dono: estornado não conta (22/11/2026); balcão não entra (02/12/2026). */
export function franquiaUsada(boloes: readonly BolaoParaFranquia[], dia: string): number {
  const { inicio, fim } = janelaFranquia(dia);
  let total = 0;
  for (const b of boloes) {
    const t = b.inseridoEm.getTime();
    if (t < inicio.getTime() || t >= fim.getTime()) continue;
    if (b.estornado) continue;
    const naInternet = b.cotasDigitais === null || b.cotasDigitais === undefined ? b.cotasTotal : Math.min(b.cotasTotal, Math.max(0, b.cotasDigitais));
    total += naInternet * emCentavos(b.valorCotaBase); // centavos inteiros
  }
  return deCentavos(total);
}

export function franquiaDisponivel(limite: number, usado: number): number {
  return deCentavos(Math.max(0, emCentavos(limite) - emCentavos(usado)));
}
