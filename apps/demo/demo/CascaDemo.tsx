'use client';

import { useEffect, useState, type ComponentProps } from 'react';
import { CascaPainel } from '@/components/moldura/CascaPainel';
import { contexto } from './contexto';
import { prepararDemo } from './preparar';

type Props = Omit<ComponentProps<typeof CascaPainel>, 'lojas'>;
type Lojas = NonNullable<ComponentProps<typeof CascaPainel>['lojas']>;

/**
 * A casca do painel na demonstração, com a loja do menu como no sistema completo: as lojas da conta de exemplo
 * só existem no navegador (montadas depois dos dados simulados), então chegam depois do 1º desenho.
 */
export function CascaDemo(props: Props) {
  const [lojas, setLojas] = useState<Lojas | undefined>(undefined);
  useEffect(() => {
    let vivo = true;
    (async () => {
      await prepararDemo();
      const ctx = await contexto();
      if (!vivo || !ctx) return;
      setLojas({ itens: ctx.lojas.map((l) => ({ codigoCaixa: l.codigo, nome: l.nome })), adicionarHref: '/equipe#lojas' });
    })().catch(() => {});
    return () => {
      vivo = false;
    };
  }, []);
  return <CascaPainel {...props} lojas={lojas} />;
}
