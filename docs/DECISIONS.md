# Decisões

Decisões de arquitetura e de produto, com data e motivo. As regras de negócio com status ficam em
[`BUSINESS_RULES.md`](BUSINESS_RULES.md).

## D1. Manter a arquitetura atual em vez de NestJS + Prisma (02/12/2026)

O prompt mestre v2 propõe `apps/api` (NestJS), `apps/collector`, `packages/domain`, `packages/database`
(Prisma), `packages/ui` e `packages/config`. O sistema já existia com outra divisão, testada e no CI:

| Prompt v2 | Equivalente que fica |
| --- | --- |
| `apps/api` (NestJS, REST, OpenAPI) | Rotas de API do Next.js em `apps/web/app/api` + API pública versionada em `/api/publica/v1` |
| `apps/collector` | `apps/worker` (relógio NTP, agendador ao segundo, BullMQ) |
| `packages/domain` | `packages/core` (funções puras, 444 testes) |
| `packages/database` (Prisma) | `packages/db`: SQL versionado em `migrations/` (fonte da verdade, com partições e funções) + espelho Drizzle |
| `packages/ui`, `packages/config` | Componentes em `apps/web/components` (reaproveitados pela demo); `tsconfig.base.json` |

Motivo: trocar de framework reescreveria código testado sem ganho para a operação. O Prisma também lida mal
com tabelas particionadas e funções SQL, que o coletor usa. A separação que importa para o prompt já existe: o
coletor é um processo próprio, as regras são puras e testadas, e o banco tem migrações versionadas.
Pendente (G15): gerar o `API_SPECIFICATION.md` com OpenAPI das rotas.

## D2. Hash de senha: scrypt em vez de Argon2id (02/12/2026)

`apps/web/lib/contas/senha.ts` usa o scrypt nativo do Node com N=2^17, r=8, p=1 e sal de 16 bytes (o custo que
o OWASP recomenda; ~0,3 s e ~130 MB por hash). Até 02/12/2026 era N=2^14: esses hashes continuam valendo e são
regravados com o custo novo no próximo login com senha (`precisaRegravar`). O Argon2id exigiria um módulo nativo a
mais nas imagens; o formato `scrypt$N$r$p$...` permite trocar depois do mesmo jeito.

## D3. Dinheiro (02/12/2026)

O banco guarda `numeric` (nunca float). As regras financeiras (`regras/financeiro.ts` e `regras/franquia.ts`:
tarifa, comissão, sobra, lucro, recebido, break-even, soma de resultados e franquia) calculam em **centavos
inteiros** por dentro: valores viram centavos na entrada (`emCentavos`), taxas viram milionésimos e o produto é
inteiro (`taxaSobreCentavos`, truncar ou arredondar), e só a saída volta para reais (`deCentavos`). As telas e o
banco não mudaram. Estimativas estatísticas (previsão, sugestões, médias) continuam em `number`: não são valores
contábeis.

## D4. Retenção e agregação dos snapshots

- `snapshots_bolao`: particionada por dia (`coletado_em`), com partições criadas 8 dias à frente. As partições com
  mais de 90 dias são apagadas pelo worker (`removerParticoesAntigas`).
- O que sobrevive ao bruto: `boloes` (entrada, colocação na entrada, fila, estado final), `eventos_bolao`
  (venda, esgotou, encerrou, estorno, devolução), `aberturas` e `abertura_participacoes`, `mercado_minuto`
  (agregado por minuto, por concurso, UF e Brasil) e `coletas` (cada leitura).
- O prompt sugere minuto a minuto por 7 dias e hora a hora depois. Fica como proposta: compactar o
  `mercado_minuto` com mais de 7 dias em hora cheia, quando o volume real justificar. Medir depois de 7 dias de
  coleta real.

## D5. Idempotência da coleta

Bolão único por `id_caixa`; resultado único por concurso. Cada leitura vira uma linha em `coletas`. Os eventos
saem da diferença entre o estado guardado e a leitura nova (`aplicarLeitura`), então reprocessar a mesma leitura
não gera venda nova. A ausência só vira "esgotou" depois de 2 leituras completas seguidas sem o bolão.

## D6. Multi-tenant

Desde a Fase 6: conta → lotéricas → pessoas com papéis (responsável, sócio, colaborador), permissões checadas no
servidor (middleware + `classificarRota`) e isolamento por conta e por loja nas consultas. Uso próprio é só um
caso com uma conta (`deploy/computador`, planos livres).

## D7. Coleta (21/11/2026, dono do produto)

Conta da CAIXA **dedicada** ao sistema, com login feito por uma pessoa. Sem conta, só os links públicos das
lotéricas informadas. O parâmetro `q` cifrado pelo site nunca é reproduzido nem decifrado. A pergunta de idade e
os termos nunca são respondidos pelo robô.

## D8. Hospedagem

Servidor no Brasil, porque a CAIXA bloqueia fora do país. Dois caminhos documentados: VPS da Hostinger
(`deploy/hostinger-vps`, Docker Compose, Caddy com HTTPS, backup diário com restauração testada) ou o computador
do dono para uso próprio (`deploy/computador`). Sem hospedagem compartilhada nem WordPress para o sistema: o
WordPress só mostra dados pelo plugin.

Decisão do dono em 03/12/2026: **por enquanto, só a demonstração no GitHub Pages** (nada instalado), até consolidar a
marca; depois, o VPS da Hostinger no Brasil. A demonstração roda no navegador com dados simulados refeitos todo dia
(`pages.yml`, 06:17 em São Paulo); os servidores do GitHub ficam fora do Brasil, então dados reais da CAIXA, e-mail,
push e cobrança só chegam com o VPS. O GitHub desliga agendamentos de repositório público depois de 60 dias sem
commits: se a demonstração parar de se atualizar, reativar em Actions.

## D9. Gestão da loja física

O prompt v2 deixa caixa, TFL, contas a pagar e conciliação fora do escopo inicial. Esse módulo já tinha sido pedido
e construído antes (`/gestao`, fase 6.4). Ele fica como está, sem crescer sem pedido.
