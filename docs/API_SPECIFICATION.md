# API

Rotas HTTP do `apps/web` (Next.js). Atualizado em 02/12/2026. Todas respondem JSON. As que recebem formulário
(`POST` com `application/x-www-form-urlencoded`) também aceitam JSON, e devolvem JSON quando o pedido traz
`Accept: application/json`; sem isso, redirecionam de volta para a tela com `?ok=` ou `?erro=`.

Segurança comum: sessão por cookie httpOnly (SameSite=Lax); `POST` com `Origin` de outro site = 403; tela fora do
papel = 403, fora do plano = 402, sem sessão = 401. Entrada inválida = 400 com uma mensagem curta.

## API pública versionada (integração externa)

`GET /api/publica/v1/{recurso}` com `Authorization: Bearer rl_…` (chave criada em Equipe; o banco guarda só o
hash), 120 pedidos por minuto por chave.

| Recurso | Parâmetros | Devolve |
| --- | --- | --- |
| `conta` | — | Conta e lojas da chave |
| `raio-x` | `loterica` (código; vazio = a 1ª loja da conta), `semanas` (1–13), `escopo` | Métricas da abertura de qualquer lotérica |
| `ranking` | `uf`, `cidade`, `semanas`, `criterio` (`mais_aberturas`, `mais_rapida`, `mais_pagina1`), `limite` (até 50) | Ranking da abertura |
| `boloes` | `loja`, `dias` | Bolões das lojas da conta (respeita os ocultos do site) |

```yaml
openapi: 3.0.3
info: { title: Radar Lotérico - API pública, version: '1' }
servers: [{ url: https://radar.exemplo.com.br/api/publica/v1 }]
components:
  securitySchemes: { chave: { type: http, scheme: bearer } }
security: [{ chave: [] }]
paths:
  /conta: { get: { summary: Conta e lojas, responses: { '200': { description: ok }, '401': { description: chave inválida } } } }
  /raio-x:
    get:
      summary: Métricas da abertura de uma lotérica
      parameters:
        - { name: loterica, in: query, schema: { type: string } }
        - { name: semanas, in: query, schema: { type: integer, minimum: 1, maximum: 13 } }
        - { name: escopo, in: query, schema: { type: string, enum: [cidade, uf, brasil] } }
      responses: { '200': { description: ok }, '404': { description: lotérica não encontrada } }
  /ranking:
    get:
      summary: Ranking da abertura
      parameters:
        - { name: uf, in: query, schema: { type: string } }
        - { name: cidade, in: query, schema: { type: string } }
        - { name: criterio, in: query, schema: { type: string, enum: [mais_aberturas, mais_rapida, mais_pagina1] } }
        - { name: limite, in: query, schema: { type: integer, minimum: 1, maximum: 50 } }
      responses: { '200': { description: ok } }
  /boloes:
    get:
      summary: Bolões das lojas da conta
      parameters:
        - { name: loja, in: query, schema: { type: string } }
        - { name: dias, in: query, schema: { type: integer } }
      responses: { '200': { description: ok }, '403': { description: loja fora da conta } }
```

## Rotas internas do painel (sessão)

| Rota | Métodos | Para quê |
| --- | --- | --- |
| `/api/auth/{entrar,link,cadastro,convite,senha,trocar-conta,sair}` | POST | Acesso; link mágico de 15 min; senha só depois de confirmar o e-mail |
| `/api/conta` | POST | Dados da pessoa, exclusão da conta (LGPD, digitando EXCLUIR) |
| `/api/equipe` | POST | Convites, papéis, lojas, chaves da API, conta |
| `/api/admin/lotericas` | GET, POST | Fila de aprovação de lotéricas (administradores): `conta`, `codigo`, `acao=aprovar|recusar`, `motivo` |
| `/api/planos`, `/api/webhooks/asaas` | POST | Assinatura (sandbox) e webhook do Asaas (token próprio) |
| `/api/aberturas`, `/api/aberturas/{id}`, `/api/aberturas/{id}/ranking`, `/api/aberturas/ao-vivo` | GET | Raio-X: aberturas, colocação e ao vivo (SSE) |
| `/api/lotericas`, `/api/lotericas/{codigo}/aberturas`, `/api/ranking`, `/api/comparar`, `/api/raio-x/elite` | GET | Busca, ficha, ranking, comparação, Elite e Top (`dia=AAAA-MM-DD` até 45 dias atrás; CSV/Excel com `formato=`) |
| `/api/monitoradas` | POST | Lotéricas acompanhadas |
| `/api/localizacoes` | POST | Localização de uma lotérica na conta (`codigo`, `local` = coordenadas ou link do Maps; `acao=remover`) |
| `/api/mercado`, `/api/mercado/serie`, `/api/mercado/filas`, `/api/mercado/previsao` | GET | Retrato e série da vitrine, filas, previsão de fechamento com backtest |
| `/api/estatisticas/loterias`, `/api/estatisticas/lotericas`, `/api/estatisticas/lotericas/{codigo}`, `/api/mega-da-virada`, `/api/loteca` | GET | Panorama, top 10, ficha da lotérica, Mega da Virada, Loteca |
| `/api/concursos/premio` | POST | Prêmio do próximo concurso enquanto a CAIXA não publica (`modalidade`, `concurso`, `valor`) |
| `/api/minha/boloes`, `/api/minha/financeiro`, `/api/minha/conferencia`, `/api/minha/posicao`, `/api/minha/sugestoes`, `/api/minha/simulador` | GET | Minha lotérica (CSV/Excel com `formato=`) |
| `/api/minha/boloes/{id}/estorno` | POST | `{"estornado": true|false}` (vai para a auditoria) |
| `/api/minha/boloes/{id}/sobra` | POST | Sobra corrigida à mão no bolão encerrado (vai para a auditoria) |
| `/api/minha/site`, `/api/minha/balcao` | POST | Configuração do site, logo, fachada, bolão de balcão (registrado no terminal) |
| `/api/gestao`, `/api/gestao/caixas`, `/api/gestao/dre`, `/api/gestao/fiados` | GET, POST | Gestão da loja física |
| `/api/notificacoes`, `/api/push` | GET, POST | Central de notificações e inscrição de Web Push por aparelho |
| `/api/comunicados` | POST | Mural (enviar, também em multipart com `anexo` PDF/imagem até 5 MB, e avaliar com `valor=util|nao-util|limpar` = quem está logado; publicar/recusar/apagar = administradores) |
| `/api/comunicados/{id}/anexo` | GET | O arquivo anexado (logado; pendente/recusado só administradores; `nosniff`) |
| `/api/artes/{tipo}` | GET | PNG das artes (resultado, bolões, premiado, story, balcão, adesivo, virada…) |
| `/api/calendario`, `/api/simulador` | GET | Calendário de sorteios e simulador de bolões |
| `/api/status` | GET | Saúde do coletor (`?resumo=1` para o indicador do topo) |

## Site público (sem login)

| Rota | Para quê |
| --- | --- |
| `/api/site/{slug}/evento` | Métrica anônima (visita, clique no WhatsApp ou na CAIXA, carrinho), sem IP |
| `/api/site/{slug}/inscricao` | Aviso de bolão novo (Web Push anônimo) |
| `/api/site/{slug}/logo`, `/api/site/{slug}/fachada` | Imagens do site |
| `/api/site/dominio?domain=` | 200 se o domínio próprio está cadastrado (o Caddy só pede certificado assim) |
