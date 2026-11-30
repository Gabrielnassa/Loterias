export function AvisoDados({ simulado }: { simulado: boolean }) {
  return (
    <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-[12.5px] leading-snug text-amber-900 sm:px-6 lg:px-8 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-100">
      {simulado ? (
        <>
          <strong className="font-semibold">Dados simulados</strong> (lotéricas fictícias, mesmas regras do coletor) até o coletor ler a vitrine real da CAIXA.{' '}
        </>
      ) : null}
      Vendas, sobras, horários e colocações são <strong className="font-semibold">estimativas</strong> pela vitrine pública, não dados oficiais da CAIXA.
    </div>
  );
}
