# Radar Lotérico no seu computador (uso próprio)

Para usar o Radar só na sua lotérica, **sem pagar hospedagem**. Painel, banco e coletor rodam no seu computador,
com as mesmas imagens prontas do servidor (`ghcr.io/gabrielnassa/radar-*`). O painel só abre nesse computador
(e, se quiser, no seu celular pelo Tailscale, passo 6). Nada fica aberto para a internet.

Testado em 01/12/2026 com o Docker de verdade: subida do zero, dados de demonstração, cadastro e link de acesso,
backup, restauração e o navegador da sessão (noVNC). O `radar.ps1` (Windows) rodou no PowerShell 7 com o Docker.
Num Windows de verdade ainda não foi testado: se algo der errado, mande o print da janela.

## O que precisa

- Computador **seu** com Windows 10 ou 11 de 64 bits (ou Linux, ou Mac com processador Intel), 8 GB de memória
  (16 GB fica folgado) e 20 GB livres no disco. **Nunca** instale nos equipamentos da CAIXA (TFL, computador da
  rede da CAIXA).
- Ligado **o tempo todo**, principalmente na abertura (21:45; domingo 11:45) e durante o dia. Desligado, o coletor
  para e o histórico fica com buraco (a tela Status mostra os buracos).
- Internet no Brasil (a CAIXA recusa acesso de fora do Brasil). Em casa ou na loja tanto faz.

Custo: nada de hospedagem. A conta de luz sobe um pouco: um computador de mesa ligado 24 h gasta, por alto,
R$ 30 a 50 por mês; um notebook, R$ 10 a 20. Se o computador não puder ficar ligado, o VPS KVM 1 da Hostinger
(`deploy/hostinger-vps`) sai por um valor parecido e não depende da sua máquina.

## 1. Instalar o Docker Desktop (uma vez)

1. Baixe em <https://www.docker.com/products/docker-desktop/> (Windows, AMD64) e instale com as opções padrão
   (WSL 2). Reinicie se ele pedir.
2. Abra o Docker Desktop e aceite os termos. O login no Docker é opcional: pode pular.
3. Em **Settings › General**, deixe marcado **Start Docker Desktop when you sign in to your computer**.

Se aparecer erro de virtualização, ative a virtualização (VT-x, AMD-V ou SVM) na BIOS do computador.

## 2. Baixar o kit

Baixe o `radar-no-computador.zip` em <https://github.com/gabrielnassa/Loterias/releases/tag/pacotes> e extraia numa
pasta fixa, por exemplo `C:\Radar` (não deixe na pasta Downloads).

## 3. Iniciar

Dois cliques em **`Radar.bat`** e tecle Enter (opção 1). Na 1ª vez ele cria o `.env` com a senha do banco e baixa as
imagens (uns 2 GB: 5 a 15 minutos). No fim, abre o painel em <http://localhost:3000> com **dados simulados** (o
painel avisa) para você conhecer as telas.

Se o Windows mostrar "O Windows protegeu o computador": **Mais informações › Executar assim mesmo**. O `.bat` só
chama o `radar.ps1`, que você pode abrir no Bloco de Notas para conferir.

O menu do `Radar.bat`:

| Opção | O que faz |
| --- | --- |
| 1 | Sobe tudo e abre o painel (pode usar sempre: se já estiver no ar, só abre) |
| 2 | Abre o último link de acesso (cadastro e "receber link") |
| 3 | Prepara a sessão da CAIXA para os dados reais (passo 5) |
| 4 | Atualiza: backup, baixa a versão nova e sobe |
| 5 | Backup na hora |
| 6 | Volta um backup (pede para digitar RESTAURAR) |
| 7 | Mostra como estão os serviços |
| 8 | Para o Radar (os dados ficam guardados) |

## 4. Criar o seu acesso

1. Abra <http://localhost:3000/cadastro> e informe nome, e-mail, empresa e as lotéricas (uma por linha,
   `código=Nome`).
2. Sem e-mail configurado, o link de confirmação fica no registro do sistema: abra o `Radar.bat` e escolha a
   **opção 2**. O navegador já entra no painel.
3. Em **Conta**, crie uma senha. Nas próximas vezes você entra com e-mail e senha (a sessão dura 30 dias).

A conta serve mesmo sendo só você: notificações no celular, monitoradas e a gestão da loja dependem dela.

## 5. Dados reais da CAIXA

Antes de ligar, leia os termos do Loterias Online (<https://www.loteriasonline.caixa.gov.br/silce-web/#/termo-de-uso>)
e os do Marketplace no portal Conexão Parceiros. Ligar a leitura da vitrine é decisão sua; os pontos a pensar estão
em `docs/collector/FEASIBILITY.md`, no repositório.

1. `Radar.bat` › **opção 3**. Abre uma aba com um navegador que roda dentro do Radar (<http://localhost:6080>).
2. Nessa aba, **você mesmo** responde a pergunta de idade e, para a lista completa da vitrine, faz o login com uma
   conta **dedicada** ao Radar (crie uma conta da CAIXA só para isso; nunca use a conta pessoal de alguém).
3. Abra a área de bolões, confira que a lista aparece, volte à janela do `Radar.bat` e tecle Enter.
4. Responda se fez login com a conta dedicada:
   - **s**: lista completa da vitrine (`FONTE=caixa-navegador`);
   - **n**: sem login, a CAIXA só mostra o link público de cada lotérica. Informe os códigos que quer acompanhar
     (a sua e as vizinhas) e o Radar lê só esses (`FONTE=caixa-links`).
5. O Radar sobe de novo e apaga os dados simulados sozinho. Acompanhe a coleta em <http://localhost:3000/status>.

Quando a sessão expirar (a tela Status e os alertas avisam), repita a opção 3. O Radar nunca responde a pergunta
de idade nem faz login sozinho, lê em ritmo baixo e para se a CAIXA bloquear.

## 6. No celular (opcional, grátis): Tailscale

O painel só abre no próprio computador. Para ver no celular sem abrir nada para a internet:

1. Crie uma conta em <https://tailscale.com> (grátis para uso pessoal) e instale o Tailscale no computador e no
   celular, entrando na mesma conta.
2. No computador, abra o PowerShell e rode:

   ```bash
   tailscale serve --bg 3000
   ```

3. Ele mostra um endereço `https://NOME-DO-COMPUTADOR.xxxx.ts.net`. Abra no celular: só os seus aparelhos acessam.
4. Ponha esse endereço em `RADAR_SITE_URL` no `.env` (Bloco de Notas) e use a opção 1 de novo. No celular,
   instale como app e ligue as notificações (Notificações › Ligar).

## 7. Backup

- Todo dia ao meio-dia sai um backup na pasta `backups` (guarda 14 dias). Com o computador desligado nessa hora,
  ele faz assim que ligar.
- Copie a pasta `backups` de vez em quando para um pen drive ou para a nuvem: se o disco do computador quebrar,
  é a única cópia.
- Opção 5 faz um na hora; opção 6 volta um deles.

## Dia a dia

- Ligou o computador, o Docker Desktop abre sozinho e o Radar volta sozinho. Depois de uma atualização do Windows,
  o Docker só abre quando você entrar na sua conta do Windows.
- Deixe o computador sem suspender: **Configurações › Sistema › Energia › Suspender: Nunca** (na tomada). No
  notebook, configure "fechar a tampa: não fazer nada".
- Vai trocar de computador ou mudar para um VPS? Faça um backup (opção 5), leve o arquivo para a pasta `backups`
  do novo e use a opção 6 lá.
- Para apagar tudo, inclusive o banco: `docker compose down -v` nesta pasta.

## Linux e Mac (Intel)

O `radar.sh` tem as mesmas ações:

```bash
./radar.sh
```

```bash
./radar.sh link
```

Também: `sessao`, `atualizar`, `backup`, `restaurar backups/ARQUIVO.dump`, `estado` e `parar`. Mac com
processador Apple (M1 em diante) não foi testado: as imagens são para Intel/AMD.

## O que muda em relação ao servidor

- O site público da lotérica e o domínio próprio não ficam na internet (os clientes não acessam). As telas do
  painel, as artes, as etiquetas e o simulador funcionam igual.
- Sem e-mail: os links de acesso saem pela opção 2 (ou configure o SMTP no `.env`, como no VPS).
- Planos e cobrança ficam desligados: tudo liberado.

## Arquivos

| Arquivo | Para quê |
| --- | --- |
| `Radar.bat` | Dois cliques: menu (chama o `radar.ps1`) |
| `radar.ps1` | As ações no Windows (PowerShell 5.1 em diante) |
| `radar.sh` | As mesmas ações no Linux e no Mac |
| `docker-compose.yaml` | Postgres, Redis, migrate, coletor, painel (só em 127.0.0.1:3000) e backup diário em `./backups` |
| `.env.exemplo` | Configurações comentadas; vira `.env` (com a senha do banco) na 1ª vez. O `.env` não sai deste computador |
| `sessao-navegador.sh` | Roda dentro do coletor na opção 3: navegador numa tela virtual, visto pelo noVNC |
