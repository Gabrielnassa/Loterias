import { telaDaRota } from '@radar/core';
import type { ContextoSessao } from './contas/sessao';

/** Menu lateral do painel: grupos de telas (o mesmo menu na web e na demonstração). */
export type IconeGrupo = 'painel' | 'loja' | 'radar' | 'mercado' | 'ferramentas' | 'caixa' | 'conta';

export interface ItemMenu {
  href: string;
  titulo: string;
  /** Palavras extras para a busca Ctrl+K. */
  busca?: string;
  /** Só faz sentido com contas ligadas (equipe, plano, gestão...). */
  exigeConta?: boolean;
  /** Fora do plano atual (abre a página de planos). */
  bloqueada?: boolean;
}

export interface GrupoMenu {
  id: string;
  titulo: string;
  icone: IconeGrupo;
  itens: ItemMenu[];
}

export const MENU: GrupoMenu[] = [
  {
    id: 'painel',
    titulo: 'Painel',
    icone: 'painel',
    itens: [
      { href: '/', titulo: 'Início', busca: 'resumo hoje kpi' },
      { href: '/notificacoes', titulo: 'Notificações', busca: 'avisos alertas push', exigeConta: true },
      { href: '/comunicados', titulo: 'Comunicados', busca: 'mural avisos circulares manuais novidades', exigeConta: true },
    ],
  },
  {
    id: 'minha',
    titulo: 'Minha lotérica',
    icone: 'loja',
    itens: [
      { href: '/minha/boloes', titulo: 'Bolões MKP', busca: 'meus bolões franquia break-even estorno' },
      { href: '/minha/financeiro', titulo: 'Financeiro MKP', busca: 'lucro tarifa comissão sobra resultado' },
      { href: '/minha/conferencia', titulo: 'Conferência', busca: 'prêmios resultado rateio' },
      { href: '/minha/posicao', titulo: 'Posição na abertura', busca: 'abriu rápido colocação página' },
      { href: '/minha/sugestoes', titulo: 'Sugestões', busca: 'franquia amanhã formato otimizador' },
      { href: '/minha/simulador', titulo: 'Simulador de posição', busca: 'em que página caio segundo' },
      { href: '/minha/cronometro', titulo: 'Cronômetro', busca: 'contagem regressiva abertura fila pré-montada' },
      { href: '/minha/site', titulo: 'Meu site', busca: 'site público whatsapp tema qr' },
      { href: '/minha/midias', titulo: 'Mídias', busca: 'artes resultado premiado saiu aqui' },
    ],
  },
  {
    id: 'raio-x',
    titulo: 'Raio-X da abertura',
    icone: 'radar',
    itens: [
      { href: '/ranking', titulo: 'Ranking', busca: 'quem mais abriu mais rápida página 1' },
      { href: '/elite', titulo: 'Elite e Top', busca: '7 de 7 noites' },
      { href: '/comparar', titulo: 'Comparar lotéricas', busca: 'concorrentes grade' },
      { href: '/ao-vivo', titulo: 'Ao vivo', busca: 'ordem de chegada abertura agora' },
      { href: '/concorrencia', titulo: 'Concorrência por bairro', busca: 'mapa bairro cidade concorrentes região' },
      { href: '/monitoradas', titulo: 'Monitoradas', busca: 'watchlist concorrentes alerta', exigeConta: true },
    ],
  },
  {
    id: 'mercado',
    titulo: 'Mercado',
    icone: 'mercado',
    itens: [
      { href: '/mercado', titulo: 'Monitoramento', busca: 'vitrine ao vivo previsão retrato ticket' },
      { href: '/mercado/vai-zerar', titulo: 'Vai zerar?', busca: 'previsão sobra fechamento recomendação abrir bolão' },
      { href: '/mercado/vitrine', titulo: 'Bolões abertos', busca: 'vitrine à venda bolões das lotéricas página posição' },
      { href: '/mercado/filas', titulo: 'Filas', busca: 'fila páginas formatos faixas' },
      { href: '/estatisticas', titulo: 'Estatísticas', busca: 'panorama loterias lotéricas top 10 ficha' },
      { href: '/mega-da-virada', titulo: 'Mega da Virada', busca: 'especial virada 31 dezembro 1 janeiro' },
    ],
  },
  {
    id: 'ferramentas',
    titulo: 'Ferramentas',
    icone: 'ferramentas',
    itens: [
      { href: '/calendario', titulo: 'Calendário', busca: 'sorteios do mês' },
      { href: '/simulador', titulo: 'Simulador de bolões', busca: 'custo margem cotas limites' },
      { href: '/loteca', titulo: 'Loteca', busca: 'duplos triplos marcação probabilidade' },
    ],
  },
  {
    id: 'gestao',
    titulo: 'Loja física',
    icone: 'caixa',
    itens: [
      { href: '/gestao/caixas', titulo: 'Caixas e cofre', busca: 'fechamento tfl sangria carro-forte quebra', exigeConta: true },
      { href: '/gestao', titulo: 'Fluxo e despesas', busca: 'fluxo de caixa despesas fixas', exigeConta: true },
      { href: '/gestao/dre', titulo: 'DRE', busca: 'resultado do mês', exigeConta: true },
      { href: '/gestao/fiados', titulo: 'Fiados', busca: 'cobrança clientes', exigeConta: true },
    ],
  },
  {
    id: 'conta',
    titulo: 'Conta',
    icone: 'conta',
    itens: [
      { href: '/equipe', titulo: 'Equipe', busca: 'pessoas convites permissões chave api wordpress', exigeConta: true },
      { href: '/planos', titulo: 'Plano', busca: 'assinatura cobrança pix', exigeConta: true },
      { href: '/conta', titulo: 'Minha conta', busca: 'senha e-mail perfil' },
      { href: '/status', titulo: 'Status do coletor', busca: 'saúde leituras falhas buracos' },
      { href: '/ajuda/curso', titulo: 'Curso', busca: 'aulas aprender módulos passo a passo treinamento' },
      { href: '/ajuda', titulo: 'Ajuda', busca: 'como instalar app notificações vender site mídias etiquetas franquia privacidade dúvidas' },
    ],
  },
];

/**
 * Menu que a pessoa vê: com contas, só as telas liberadas (as fora do plano aparecem com cadeado);
 * sem contas (painel aberto), tudo menos o que exige conta.
 */
export function menuPara(ctx: Pick<ContextoSessao, 'telas' | 'bloqueadas'> | null, todos = false): GrupoMenu[] {
  return MENU.map((g) => ({
    ...g,
    itens: g.itens
      .filter((i) => {
        if (todos) return true;
        if (!ctx) return !i.exigeConta;
        const t = telaDaRota(i.href);
        return !t || ctx.telas.includes(t.id);
      })
      .map((i) => {
        const t = ctx ? telaDaRota(i.href) : null;
        return t && ctx?.bloqueadas?.includes(t.id) ? { ...i, bloqueada: true } : i;
      }),
  })).filter((g) => g.itens.length);
}
