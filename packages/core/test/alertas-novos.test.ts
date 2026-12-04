import { describe, expect, it } from 'vitest';
import {
  acompanharPagina,
  alertaMudouPagina,
  alertaPremio,
  alertaPremioOficial,
  alertaPrimeiraPosicao,
  alertaZerarForte,
  aparelhoAceita,
  lerPreferencias,
  PREFERENCIAS_PADRAO,
  sinalForteZerar,
} from '../notificacoes/alertas';

const loja = { codigoCaixa: '2894', nome: 'Lotérica Exemplo', cidade: 'São Paulo', uf: 'SP' };
const t = (min: number) => new Date(Date.parse('2026-11-30T15:00:00Z') + min * 60_000);

describe('notificações novas', () => {
  it('mudou de página: 1ª leitura só guarda; no máximo 1 aviso a cada 30 min, comparando com o último aviso', () => {
    const p = (uf: number, brasil = 10, cidade = 3) => ({ cidade, uf, brasil });
    let r = acompanharPagina(undefined, p(4), t(0));
    expect(r.avisar).toBeNull();
    r = acompanharPagina(r.estado, p(5), t(10)); // mudou mas cedo demais (contado desde a 1ª leitura)
    expect(r.avisar).toBeNull();
    r = acompanharPagina(r.estado, p(6), t(31));
    expect(r.avisar).toEqual({ de: p(4), para: p(6) });
    r = acompanharPagina(r.estado, p(6), t(70));
    expect(r.avisar).toBeNull();
    const a = alertaMudouPagina({ loterica: loja, modalidade: 'mega-sena', concurso: 3089, bolaoId: '9', formato: '6J-7D-20C', de: p(4, 12), para: p(2, 9), em: t(80) });
    expect(a).toMatchObject({ categoria: 'pagina', titulo: 'Mega-Sena 3089: seu bolão subiu na vitrine' });
    expect(a.corpo).toContain('no estado subiu da pág. 4 para a 2; no Brasil subiu da pág. 12 para a 9');
  });
  it('1ª posição logo depois de entrar, uma vez por bolão', () => {
    const a = alertaPrimeiraPosicao({ loterica: loja, modalidade: 'quina', concurso: 6900, bolaoId: '7', formato: '1J-7D-10C', posicao: { cidade: 117, uf: 185, brasil: 311 }, em: t(0) });
    expect(a.chave).toBe('posicao:7');
    expect(a.corpo).toContain('117º na cidade (pág. 4), 185º no estado (pág. 7), 311º no Brasil (pág. 11)');
  });
  it('"vai zerar" forte: só nas 6 h finais, com prazo de cadastro e folga no ritmo', () => {
    const fecha = t(120);
    expect(sinalForteZerar({ restantes: 100, vendidasUltimaHora: 100, fechaEm: fecha, agora: t(0) })).toEqual({ forte: true, horas: 1 });
    expect(sinalForteZerar({ restantes: 180, vendidasUltimaHora: 100, fechaEm: fecha, agora: t(0) }).forte).toBe(false); // 1,8 h > 70% de 2 h
    expect(sinalForteZerar({ restantes: 10, vendidasUltimaHora: 100, fechaEm: fecha, agora: t(-120) }).forte).toBe(true); // 4 h antes: dentro das 6 h
    expect(sinalForteZerar({ restantes: 10, vendidasUltimaHora: 100, fechaEm: fecha, agora: t(-300) }).forte).toBe(false); // 7 h antes
    expect(sinalForteZerar({ restantes: 10, vendidasUltimaHora: 100, fechaEm: fecha, agora: t(65) }).forte).toBe(false); // menos de 1 h: sem prazo
    expect(alertaZerarForte({ modalidade: 'lotofacil', concurso: 3790, restantes: 100, horas: 1, fechaEm: fecha, agora: t(0) }).url).toBe('/mercado/vai-zerar');
  });
  it('prêmio: lista oficial e valor mínimo por aparelho', () => {
    const oficial = alertaPremioOficial({ loterica: loja, modalidade: 'mega-sena', concurso: 3088, ganhadores: 2, descricao: '5 acertos', valor: 120_000, em: t(0) });
    expect(oficial).toMatchObject({ categoria: 'premio', valor: 120_000, chave: 'premio-oficial:mega-sena-3088:2894' });
    const bolao = alertaPremio({ loterica: loja, modalidade: 'quina', concurso: 1, bolaoId: '1', faixa: 'Terno', premioTotal: 80, premioLoterica: 0, em: t(0) });
    const prefs = lerPreferencias({ premioMinimo: '1000' });
    expect(prefs.premioMinimo).toBe(1000);
    expect(aparelhoAceita(prefs, oficial)).toBe(true);
    expect(aparelhoAceita(prefs, bolao)).toBe(false);
    expect(aparelhoAceita(PREFERENCIAS_PADRAO, bolao)).toBe(true);
    expect(aparelhoAceita(lerPreferencias({ paginas: false }), { categoria: 'pagina' })).toBe(false);
    expect(lerPreferencias({ premioMinimo: -5 }).premioMinimo).toBe(0);
  });
});

describe('abas da central', () => {
  it('cada categoria na sua aba; todas = tudo', async () => {
    const { naAba, lerAbaCentral } = await import('../notificacoes/alertas');
    const lista = ['venda', 'pagina', 'resultado', 'premio', 'encerramento', 'sistema', 'monitorada-abertura', 'outra'].map((categoria) => ({ categoria }));
    expect(naAba(lista, 'todas')).toHaveLength(8);
    expect(naAba(lista, 'vendas').map((n) => n.categoria)).toEqual(['venda', 'pagina']);
    expect(naAba(lista, 'resultados').map((n) => n.categoria)).toEqual(['resultado', 'premio']);
    expect(naAba(lista, 'encerrados').map((n) => n.categoria)).toEqual(['encerramento']);
    expect(naAba(lista, 'avisos').map((n) => n.categoria)).toEqual(['sistema', 'monitorada-abertura']);
    expect(lerAbaCentral('x')).toBe('todas');
  });
});

describe('aviso de página configurável por aparelho', () => {
  it('filtra por escopo e direção; a 1ª posição passa sempre', async () => {
    const { alertaMudouPagina, aparelhoAceita, lerPreferencias } = await import('../notificacoes/alertas');
    const loterica = { codigoCaixa: '100', nome: 'Loja Teste', cidade: 'São Paulo', uf: 'SP' } as never;
    const base = { loterica, modalidade: 'mega-sena' as const, concurso: 3100, bolaoId: 'b1', formato: '6J-6D-10C', em: new Date('2026-12-04T15:00:00Z') };
    // só no Brasil e caindo
    const caiuBrasil = alertaMudouPagina({ ...base, de: { cidade: 1, uf: 2, brasil: 5 }, para: { cidade: 1, uf: 2, brasil: 7 } });
    expect(caiuBrasil.mudancas).toEqual([{ escopo: 'brasil', subiu: false }]);
    const padrao = lerPreferencias({});
    expect(padrao.paginaEscopos).toEqual(['cidade', 'uf', 'brasil']);
    expect(padrao.paginaDirecao).toBe('ambos');
    expect(aparelhoAceita(padrao, caiuBrasil)).toBe(true);
    expect(aparelhoAceita(lerPreferencias({ paginaEscopos: ['cidade', 'uf'] }), caiuBrasil)).toBe(false);
    expect(aparelhoAceita(lerPreferencias({ paginaDirecao: 'subir' }), caiuBrasil)).toBe(false);
    expect(aparelhoAceita(lerPreferencias({ paginaDirecao: 'cair', paginaEscopos: ['brasil'] }), caiuBrasil)).toBe(true);
    // lista vazia ou inválida volta ao padrão; direção inválida = ambos
    expect(lerPreferencias({ paginaEscopos: ['lua'], paginaDirecao: 'x' })).toMatchObject({ paginaEscopos: ['cidade', 'uf', 'brasil'], paginaDirecao: 'ambos' });
    // 1ª posição (sem mudanças) passa com a categoria ligada; desligada não
    expect(aparelhoAceita(lerPreferencias({ paginaDirecao: 'subir', paginaEscopos: ['cidade'] }), { categoria: 'pagina' })).toBe(true);
    expect(aparelhoAceita(lerPreferencias({ paginas: false }), caiuBrasil)).toBe(false);
  });
});
