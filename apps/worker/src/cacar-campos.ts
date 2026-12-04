/**
 * Caça de campos no JSON bruto guardado na 1ª sessão real (CAIXA_GUARDAR_BRUTO): lista todas as chaves das rotas de
 * bolões com exemplos e marca as que podem trazer situação (esgotado/retirado/cancelado), cotas impressas, cotas em
 * confirmação e hora de inclusão. Só lê arquivos locais; nada vai para a rede.
 *
 *   pnpm caixa:cacar-campos -- apps/worker/observacoes/bruto
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { cacarCampos } from '@radar/core';

const pasta = resolve(process.argv.slice(2).find((a) => a !== '--') ?? process.env.CAIXA_GUARDAR_BRUTO ?? 'apps/worker/observacoes/bruto');
const arquivos = (() => {
  try {
    return readdirSync(pasta).filter((f) => f.endsWith('.json') && statSync(join(pasta, f)).isFile());
  } catch {
    return [];
  }
})();
if (!arquivos.length) {
  console.error(`Nenhum .json em ${pasta}. Rode o coletor com CAIXA_GUARDAR_BRUTO=${pasta} numa sessão preparada por uma pessoa.`);
  process.exit(1);
}
const porRota = new Map<string, unknown[]>();
for (const f of arquivos) {
  const rota = f.replace(/^.*?Z-/, '').replace(/-\d+\.json$/, '');
  try {
    porRota.set(rota, [...(porRota.get(rota) ?? []), JSON.parse(readFileSync(join(pasta, f), 'utf8'))]);
  } catch {
    console.error(`ignorado (JSON inválido): ${f}`);
  }
}
for (const [rota, docs] of porRota) {
  const campos = cacarCampos(docs);
  const marcados = campos.filter((c) => c.marcas.length);
  console.log(`\n== ${rota.replace(/_/g, '/')} · ${docs.length} respostas · ${campos.length} chaves · ${marcados.length} candidatas`);
  for (const c of marcados) console.log(`  * ${c.caminho} [${c.marcas.join(', ')}] ×${c.vezes} ex.: ${c.exemplos.join(' | ')}`);
  for (const c of campos.filter((x) => !x.marcas.length)) console.log(`    ${c.caminho} ×${c.vezes} ex.: ${c.exemplos.join(' | ')}`);
}
console.log('\nAnote em docs/fonte-caixa.md o que for confirmado (sem nomes de lotéricas nem dados pessoais: o repositório é público).');
