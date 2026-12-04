# Modelo de dados

PostgreSQL 16. A fonte da verdade é o SQL versionado em `packages/db/migrations/NNNN_*.sql` (27 migrações em
02/12/2026); `packages/db/schema.ts` é o espelho Drizzle e o teste de integração confere que os dois batem. Datas em
UTC (`timestamptz`); dinheiro em `numeric` (nunca float); regras de calendário no fuso de São Paulo, na aplicação.

## Vitrine (coleta)

| Tabela | Para quê | Chaves e notas |
| --- | --- | --- |
| `modalidades` | As 10 loterias (slug, nome, cor, horários) | `slug` único |
| `lotericas` | Lotéricas vistas na vitrine (código CAIXA, nome, cidade, UF, bairro) | `codigo_caixa` único; `lat`/`lng` reservados |
| `concursos` | Concurso por loteria: abertura (T0), fechamento, prêmio estimado (`premio_estimado` oficial e `premio_informado` à mão até o oficial), especial, origem (`fonte`, `seed`, `simulacao`) | único (`modalidade_id`, `numero`); `abre_em_origem`/`abre_em_previsto` (0003) |
| `regras_abertura` | Tabela editável que prevê o T0 de cada concurso | prioridade + ativo |
| `boloes` | Cada bolão: formato, cotas, valor (sem tarifa), fila observada e calculada, colocação na entrada (observada e calculada), status, sobra, estorno | `id_caixa` único (idempotência); `cotas_digitais` = internet (o resto é balcão); `sobra_corrigida` (0021) |
| `bolao_jogos` | Dezenas de cada jogo do bolão | (`bolao_id`, `ordem`) |
| `snapshots_bolao` | Estado do bolão a cada leitura (só quando muda + keyframe a cada 10 min) | **particionada por dia** em `coletado_em`; partições criadas 8 dias à frente e apagadas depois de 90 dias |
| `eventos_bolao` | `bolao_novo`, `venda`, `devolucao`, `esgotou`, `encerrou`, `estorno` com hora e quantidade | `inferido` marca o que foi deduzido |
| `coletas` | Cada leitura (tipo, modo, páginas, itens, erro, estratégia, desvio do relógio) | base do painel de saúde (`/status`) |
| `mercado_minuto` | Agregado por minuto, concurso, UF e Brasil (`BR`) | — |
| `aberturas`, `abertura_participacoes` | Janela de cada abertura e o 1º bolão de cada lotérica nela (atraso, colocação nos 3 escopos, volume da 1ª hora, resultado) | gravadas no fim da janela (T0 + 60 min) e refeitas no encerramento |
| `franquia_diaria` | Reservada (a franquia é calculada dos bolões) | — |
| `resultados`, `rateios` | Resultado oficial de cada concurso, com o JSON bruto (sem bytes nulos) e as faixas | trevos, time, mês e Loteca (0005) |

## Contas e segurança

| Tabela | Para quê | Notas |
| --- | --- | --- |
| `usuarios` | Pessoa (e-mail, nome, hash da senha scrypt, e-mail confirmado, exclusão pedida) | senha nunca em claro |
| `contas` | Empresa (multi-tenant) | código de indicação (0017) |
| `conta_lojas` | Lotéricas da conta (código, nome, franquia própria) e a **aprovação** (`verificada_em` = aprovada, `recusada_em`, `recusa_motivo`, `decidida_por`) | (`conta_id`, `loterica_codigo`) |
| `membros` | Pessoa na conta: papel (responsável, sócio, colaborador), telas e lojas liberadas | 1 responsável por conta |
| `convites`, `tokens_login`, `sessoes` | Convites (7 dias), links de acesso (15 min, uso único) e sessões (30 dias) | o banco guarda só o SHA-256 dos tokens |
| `chaves_api` | Chaves da API pública por conta | só o hash |
| `auditoria` | Trilha de ações sensíveis (0027) | sai com a conta; a pessoa vira null se for excluída; sem senha/token/documentos |
| `conta_localizacoes` | Onde fica cada lotérica, informado pela conta (concorrentes por distância) | só daquela conta |

## Alertas, planos, gestão e site

| Tabela | Para quê |
| --- | --- |
| `monitoradas`, `aparelhos`, `notificacoes` | Lotéricas acompanhadas, inscrições de Web Push (preferências por aparelho) e a central de notificações |
| `assinaturas`, `cobrancas`, `webhooks_asaas` | Planos e cobrança (Asaas sandbox); evento do webhook gravado uma vez |
| `indicacoes` | Quem indicou quem (1 mês de recompensa) |
| `gestao_registros` | Gestão da loja física (caixas, cofre, despesas, fiados) em jsonb por tipo |
| `sites`, `site_eventos`, `site_inscricoes` | Site público da lotérica, métricas com id anônimo e avisos de bolão novo (push anônimo) |
| `boloes_balcao` | Reserva de bolão registrado no terminal, mostrado no site |
| `comunicados` | Mural manual moderado por administradores; anexo opcional (`anexo` bytea, `anexo_tipo` PDF/PNG/JPEG/WebP conferido pela assinatura, `anexo_nome`, `anexo_tamanho` até 5 MB; migração 0029) |
| `comunicado_avaliacoes` | "Foi útil?": uma avaliação por pessoa e comunicado (útil ou não; trocar e desfazer) (0028) | sai com a pessoa e com o comunicado |
| `config_sistema` | Chaves geradas pelo `migrate` (VAPID) |

## Retenção e idempotência

- Snapshots brutos: 90 dias (partições diárias). O resto (bolões, eventos, aberturas, agregados) fica.
- Reprocessar a mesma leitura não duplica: bolão único por `id_caixa`, eventos saem da diferença com o estado
  guardado, ausência só vira "esgotou" depois de 2 leituras completas sem o bolão.
- Dados fictícios (`origem` = `seed` ou `simulacao`) são apagados sozinhos quando a coleta real liga.
- Detalhes das decisões: [`DECISIONS.md`](DECISIONS.md) (D4, D5).
