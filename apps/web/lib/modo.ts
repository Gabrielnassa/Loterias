/**
 * Modo claro/escuro do painel: html[data-modo="claro"|"escuro"]. A escolha fica só neste navegador
 * (localStorage); sem escolha, vale a do aparelho e acompanha a mudança dele.
 */
export type Modo = 'claro' | 'escuro';
export const CHAVE_MODO = 'radar-modo';

export const CHAVE_VISAO = 'radar-visao';

/** Antes da 1ª pintura: modo claro/escuro e, se escolhido, o modo resumo. */
export const SCRIPT_MODO = `(function(){try{var d=document.documentElement,m=localStorage.getItem('${CHAVE_MODO}'),q=window.matchMedia('(prefers-color-scheme: dark)');if(localStorage.getItem('${CHAVE_VISAO}')==='resumo')d.dataset.visao='resumo';d.dataset.modo=m==='claro'||m==='escuro'?m:(q.matches?'escuro':'claro');if(!m&&q.addEventListener)q.addEventListener('change',function(e){if(!localStorage.getItem('${CHAVE_MODO}'))d.dataset.modo=e.matches?'escuro':'claro'})}catch(e){document.documentElement.dataset.modo='claro'}})();`;
