/**
 * Testes de ponta a ponta (prompt mestre v2: "e2e com Playwright na aplicação"). Um navegador de verdade abre o
 * sistema já no ar (com banco, contas e dados de demonstração), cria a conta pelo cadastro, entra pelo link e
 * percorre as telas principais, conferindo título, ausência de erro no navegador e algumas ações.
 *
 *   E2E_URL=http://localhost:3000 E2E_LINK_CMD="./deploy/computador/radar.sh link" node e2e/fluxos.e2e.cjs
 *
 * E2E_LINK_CMD imprime o último link de acesso (sem SMTP o link vai para o log). Sai com código 1 se algo falhar.
 * O CI roda contra o kit do computador (job teste-computador em imagens.yml). Playwright vem do apps/worker
 * (NODE_PATH=apps/worker/node_modules), ou de onde o `require` achar.
 */
const { chromium } = require('playwright');
const { execSync } = require('node:child_process');

const BASE = (process.env.E2E_URL || 'http://localhost:3000').replace(/\/+$/, '');
const LINK_CMD = process.env.E2E_LINK_CMD || './deploy/computador/radar.sh link';
const LOJA = process.env.E2E_LOJA || '980011';
const EMAIL = `e2e-${Date.now()}@exemplo.com`;

const falhas = [];
const ok = (m) => console.log(`ok   ${m}`);
const falhou = (m) => {
  falhas.push(m);
  console.log(`FALHOU ${m}`);
};

async function tela(p, caminho, o = {}) {
  const erros = [];
  const ouvir = (e) => erros.push(e.message);
  p.on('pageerror', ouvir);
  try {
    const r = await p.goto(BASE + caminho, { waitUntil: 'networkidle', timeout: 90_000 });
    const status = r ? r.status() : 0;
    if (status >= 400) return falhou(`${caminho}: HTTP ${status}`);
    const corpo = await p.textContent('body');
    if (/Application error|Internal Server Error|Unhandled Runtime Error/i.test(corpo || '')) return falhou(`${caminho}: erro na página`);
    const h1 = (await p.locator('h1').first().textContent({ timeout: 5_000 }).catch(() => null))?.trim();
    if (!h1) return falhou(`${caminho}: sem título (h1)`);
    if (o.titulo && !o.titulo.test(h1)) return falhou(`${caminho}: título "${h1}" não bate com ${o.titulo}`);
    for (const t of o.contem || []) if (!(corpo || '').includes(t)) return falhou(`${caminho}: não achei "${t}"`);
    if (erros.length) return falhou(`${caminho}: erro no navegador: ${erros[0]}`);
    ok(`${caminho} (${h1})`);
  } catch (e) {
    falhou(`${caminho}: ${e.message.split('\n')[0]}`);
  } finally {
    p.off('pageerror', ouvir);
  }
}

(async () => {
  const navegador = await chromium.launch();
  const ctx = await navegador.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage();

  // 0. sem conta: a raiz mostra a apresentação, que cabe no celular
  await p.goto(`${BASE}/`, { waitUntil: 'networkidle', timeout: 90_000 });
  if (!/\/conheca\/?$/.test(new URL(p.url()).pathname)) falhou(`sem conta, "/" foi para ${p.url()} (esperava /conheca)`);
  else ok('sem conta, "/" leva à apresentação');
  await tela(p, '/conheca', { titulo: /vitrine de bolões/, contem: ['Criar conta grátis', 'Planos e preços'] });
  {
    const anon = await navegador.newContext({ viewport: { width: 390, height: 844 } });
    const pa = await anon.newPage();
    await pa.goto(`${BASE}/conheca`, { waitUntil: 'networkidle' });
    const larg = await pa.evaluate(() => document.documentElement.scrollWidth);
    if (larg > 390 + 2) falhou(`/conheca no celular: a página tem ${larg}px de largura (tela de 390)`);
    else ok('/conheca no celular sem rolagem lateral');
    await anon.close();
  }

  // 1. cadastro e entrada pelo link (como uma pessoa faria)
  await p.goto(`${BASE}/cadastro`, { waitUntil: 'networkidle' });
  await p.fill('input[name=nome]', 'Pessoa E2E');
  await p.fill('input[name=email]', EMAIL);
  await p.fill('input[name=empresa]', 'Lotérica E2E');
  await p.fill('textarea[name=lojas]', `${LOJA}=Loja E2E`);
  await Promise.all([p.waitForURL(/\/entrar/, { timeout: 30_000 }), p.click('button[type=submit]')]);
  ok('cadastro enviado');
  const saida = execSync(LINK_CMD, { env: { ...process.env, RADAR_SEM_NAVEGADOR: '1' } }).toString();
  const link = saida.match(/https?:\/\/\S+\/api\/auth\/link\S*/g)?.at(-1);
  if (!link) {
    falhou('link de acesso não apareceu no log');
    await navegador.close();
    process.exit(1);
  }
  await p.goto(link.replace(/^https?:\/\/[^/]+/, BASE), { waitUntil: 'networkidle' });
  if (/\/entrar/.test(p.url())) falhou(`o link não entrou (parou em ${p.url()})`);
  else ok('entrou pelo link do e-mail');

  // 2. telas principais
  await tela(p, '/', { contem: ['Dados simulados'] });
  await tela(p, '/minha/boloes', { titulo: /Loja E2E|Minha|Bolões/ });
  const detalhe = await p.locator('a[title="Ver o detalhe do bolão"]').first().getAttribute('href').catch(() => null);
  if (detalhe) await tela(p, `/minha/boloes${detalhe}`, { contem: ['Break-even', 'Cota com tarifa'] });
  else falhou('/minha/boloes: nenhum bolão para abrir o detalhe');
  await tela(p, '/minha/financeiro');
  await tela(p, '/minha/conferencia');
  await tela(p, '/minha/posicao');
  await tela(p, '/minha/sugestoes');
  await tela(p, '/minha/midias');
  await tela(p, '/minha/site');
  await tela(p, '/mercado');
  await tela(p, '/mercado/vai-zerar', { contem: ['Como o veredito é decidido'] });
  await tela(p, '/mercado/filas');
  await tela(p, '/estatisticas', { titulo: /Estatísticas/ });
  await tela(p, '/ranking');
  await tela(p, '/elite');
  await tela(p, '/concorrencia');
  await tela(p, `/lotericas/${LOJA}`);
  await tela(p, '/simulador');
  await tela(p, '/calendario');
  await tela(p, '/notificacoes');
  await tela(p, '/ajuda');
  await tela(p, '/conta', { contem: [EMAIL] });

  // 3. ações: localização da loja (concorrentes por distância) e a trilha de auditoria
  await p.goto(`${BASE}/concorrencia/raio`, { waitUntil: 'networkidle' });
  await p.fill('form[action="/api/localizacoes"] input[name=codigo]', LOJA);
  await p.fill('form[action="/api/localizacoes"] input[name=local]', '-23.5874, -46.6087');
  await Promise.all([p.waitForURL(/ok=salva/, { timeout: 30_000 }), p.click('form[action="/api/localizacoes"] button[type=submit]')]).then(
    () => ok('localização salva em /concorrencia/raio'),
    () => falhou('/concorrencia/raio: não salvou a localização'),
  );
  await tela(p, '/equipe', { contem: ['Atividade da conta', 'entrou pelo link do e-mail'] });

  // 4. celular: nada passa da largura da tela
  const cel = await navegador.newContext({ viewport: { width: 390, height: 844 }, storageState: await ctx.storageState() });
  const pc = await cel.newPage();
  for (const c of ['/', '/minha/boloes', '/mercado/vai-zerar']) {
    await pc.goto(BASE + c, { waitUntil: 'networkidle' });
    const larg = await pc.evaluate(() => document.documentElement.scrollWidth);
    if (larg > 390 + 2) falhou(`${c} no celular: a página tem ${larg}px de largura (tela de 390)`);
    else ok(`${c} no celular sem rolagem lateral`);
  }

  await navegador.close();
  console.log(`\n${falhas.length ? `${falhas.length} falha(s)` : 'tudo certo'}`);
  process.exit(falhas.length ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
