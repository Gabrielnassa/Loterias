import { fmtMoeda } from '@/lib/formato';

/**
 * Prêmio estimado de um concurso com a origem: oficial da CAIXA, informado à mão (vale até o oficial sair) ou
 * "atualizado" quando o oficial substituiu um valor informado. Com `editar`, abre o formulário de informar/corrigir.
 */
export function PremioEditavel({
  modalidade,
  concurso,
  valor,
  origem,
  atualizado = false,
  editar,
  voltar,
}: {
  modalidade: string;
  concurso: number;
  valor: number | null;
  origem: 'caixa' | 'informado' | null;
  atualizado?: boolean;
  editar: boolean;
  voltar: string;
}) {
  return (
    <>
      {valor ? fmtMoeda(valor) : '—'}
      {origem === 'informado' ? (
        <span className="ml-1 text-xs text-zinc-500" title="Informado no sistema; vale até a CAIXA publicar o estimado">
          (informado)
        </span>
      ) : atualizado ? (
        <span className="ml-1 text-xs text-sky-700 dark:text-sky-300" title="Havia um valor informado à mão; a CAIXA publicou o estimado e ele passou a valer">
          (atualizado pela CAIXA)
        </span>
      ) : null}
      {editar && origem !== 'caixa' ? (
        <details className="mt-1 text-left text-xs">
          <summary className="cursor-pointer text-zinc-500">{origem === 'informado' ? 'corrigir' : 'informar'}</summary>
          <form method="post" action="/api/concursos/premio" className="mt-1 flex gap-1">
            <input type="hidden" name="modalidade" value={modalidade} />
            <input type="hidden" name="concurso" value={concurso} />
            <input type="hidden" name="voltar" value={voltar} />
            <input name="valor" className="campo h-8 w-32" placeholder="3,5 milhões" aria-label="Prêmio estimado" />
            <button type="submit" className="botao h-8">
              OK
            </button>
          </form>
        </details>
      ) : null}
    </>
  );
}
