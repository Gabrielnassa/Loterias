# Limitações conhecidas

Atualizado em 03/12/2026.

## Dados

- **Sem coleta real até agora.** Tudo o que aparece vem da simulação, e o painel avisa "dados simulados". A coleta
  real liga quando o dono fizer a sessão (opção 3 do `Radar.bat`); recomendação de ler antes os termos que faltam
  (`collector/FEASIBILITY.md`).
- A lista geral da vitrine exige login. Sem a conta dedicada, não há colocação na vitrine, só os bolões das
  lotéricas informadas.
- Fora do Brasil, a CAIXA recusa tudo (portal e resultados): o sistema precisa rodar no Brasil.
- Números de terceiros (vendas, sobras, lucro, colocação, tempo para esgotar) são **estimativas** feitas a partir
  das leituras. O erro depende do intervalo entre elas. Cotas do balcão de terceiros não aparecem na vitrine.
- O portal não informa a hora de inclusão do bolão: a hora de entrada é a da 1ª leitura em que ele aparece.
- A vitrine não diferencia bolão esgotado de bolão retirado.
- A ordem dentro da fila (chegada ou aleatória) e o escopo "resto do Brasil" ainda não foram medidos.
- O formato das apostas no detalhe do bolão para trevos, Time do Coração, Mês da Sorte, Super Sete e Loteca não
  foi visto: sem ele, a faixa fica como aviso, nunca como prêmio chutado.
- O resultado do Super Sete usa uma fixture sintética (a API da CAIXA deu erro 500).

## Produto

- Concorrentes por distância dependem da localização que a conta informa (a vitrine não traz endereço); a distância é em
  linha reta, não pelo trajeto.
- A CAIXA não publica ranking oficial de lotéricas nos concursos especiais (procurado em 03/12/2026). A ficha mostra
  a colocação estimada pelo R$ colocado.
- Titularidade da lotérica: um administrador aprova à mão (`/admin/lotericas`); o sistema não confere sozinho
  com a CAIXA. Sem administrador configurado (uso próprio), não há aprovação.
- Artes saem sob demanda, não são publicadas sozinhas nas redes (a postagem automática exige app aprovado na Meta).
- No uso próprio (`deploy/computador`), o site público da lotérica não fica na internet.

## Técnico

- Estimativas (previsão de sobra, sugestões, médias) calculam com `number`; as regras contábeis usam centavos inteiros.
- O e2e cobre as telas principais e algumas ações; não cobre cobrança (Asaas) nem push no celular.
- O `radar.ps1` do kit do computador foi testado no PowerShell 7 com Docker, ainda não num Windows de verdade.
- Imagens Docker só para Intel/AMD (Mac com processador Apple não testado; servidores ARM precisariam de outra imagem).
