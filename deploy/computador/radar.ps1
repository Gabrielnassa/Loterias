# Radar Lotérico no seu computador (Windows 10/11 com o Docker Desktop). Dê dois cliques em Radar.bat:
# aparece um menu. Também aceita a ação direto: Radar.bat iniciar | link | sessao | atualizar | backup |
# restaurar ARQUIVO | estado | parar. Passo a passo: LEIAME.md.
# Compatível com o Windows PowerShell 5.1 (o que já vem no Windows): sem ??, sem &&, arquivos pelo .NET.
param([string]$Acao = '', [string]$Arquivo = '')

$ErrorActionPreference = 'Continue'
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch { }
$Pasta = $PSScriptRoot
Set-Location -LiteralPath $Pasta
$ArqEnv = Join-Path $Pasta '.env'

function Dc {
  & docker compose @args
  if ($LASTEXITCODE -ne 0) { throw "O comando 'docker compose $($args -join ' ')' falhou (código $LASTEXITCODE)." }
}

function VerificarDocker {
  if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    throw 'Docker não encontrado. Instale o Docker Desktop (docker.com/products/docker-desktop), abra uma vez e tente de novo.'
  }
  & docker info *> $null
  if ($LASTEXITCODE -ne 0) {
    throw 'O Docker Desktop não está aberto. Abra o Docker Desktop, espere aparecer "Engine running" e tente de novo.'
  }
}

function ValorEnv([string]$Chave) {
  if (-not (Test-Path -LiteralPath $ArqEnv)) { return '' }
  $valor = ''
  foreach ($l in [IO.File]::ReadAllLines($ArqEnv)) {
    if ($l.StartsWith("$Chave=")) { $valor = $l.Substring($Chave.Length + 1).Trim() }
  }
  return $valor
}

function DefinirEnv([string]$Chave, [string]$Valor) {
  $saida = New-Object System.Collections.Generic.List[string]
  $achou = $false
  foreach ($l in [IO.File]::ReadAllLines($ArqEnv)) {
    if ($l.StartsWith("$Chave=")) { $saida.Add("$Chave=$Valor"); $achou = $true } else { $saida.Add($l) }
  }
  if (-not $achou) { $saida.Add("$Chave=$Valor") }
  # UTF-8 sem BOM e fim de linha LF (o Docker lê assim)
  [IO.File]::WriteAllText($ArqEnv, (($saida -join "`n") + "`n"))
}

function Aleatorio([int]$Bytes) {
  $b = New-Object byte[] $Bytes
  [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b)
  return (-join ($b | ForEach-Object { $_.ToString('x2') }))
}

function CriarEnv {
  if (Test-Path -LiteralPath $ArqEnv) { return }
  [IO.File]::WriteAllText($ArqEnv, [IO.File]::ReadAllText((Join-Path $Pasta '.env.exemplo')))
  DefinirEnv 'POSTGRES_PASSWORD' (Aleatorio 18)
  Write-Host 'Arquivo .env criado (senha do banco gerada; ela fica só neste computador).'
}

function Porta {
  $p = ValorEnv 'RADAR_PORTA'
  if ($p) { return $p }
  return '3000'
}

function Abrir([string]$Url) {
  if ($env:RADAR_SEM_NAVEGADOR) { return }
  try { Start-Process $Url } catch { Write-Host "Abra no navegador: $Url" }
}

function Responde([string]$Url) {
  try {
    $r = Invoke-WebRequest -UseBasicParsing -Uri $Url -TimeoutSec 5
    return ($r.StatusCode -eq 200)
  } catch { return $false }
}

function EsperarPainel {
  $url = "http://127.0.0.1:$(Porta)/entrar"
  Write-Host -NoNewline 'Esperando o painel responder'
  for ($i = 0; $i -lt 72; $i++) {
    if (Responde $url) { Write-Host ' ok'; return }
    Write-Host -NoNewline '.'
    Start-Sleep -Seconds 5
  }
  Write-Host ''
  & docker compose ps -a
  throw 'O painel não respondeu em 6 minutos. Veja o motivo com: docker compose logs web migrate'
}

function Iniciar {
  VerificarDocker
  New-Item -ItemType Directory -Force -Path (Join-Path $Pasta 'backups') | Out-Null
  CriarEnv
  Write-Host 'Subindo o Radar (na 1ª vez baixa as imagens: alguns minutos)...'
  Dc up -d
  EsperarPainel
  $url = "http://localhost:$(Porta)"
  Write-Host ''
  Write-Host "Radar no ar: $url" -ForegroundColor Green
  Write-Host "1ª vez? Crie o seu acesso em $url/cadastro e depois use a opção 2 (link de acesso)."
  Abrir "$url/"
}

function Link {
  VerificarDocker
  $log = (& docker compose logs --no-color web 2>$null) -join "`n"
  $achados = [regex]::Matches($log, 'https?://\S*/api/auth/link\S*')
  if ($achados.Count -eq 0) {
    throw "Nenhum link no log ainda. Faça o cadastro em http://localhost:$(Porta)/cadastro (ou peça ""receber link"" em /entrar) e tente de novo."
  }
  $l = $achados[$achados.Count - 1].Value
  Write-Host 'Último link de acesso (vale 15 minutos e uma vez só):'
  Write-Host $l
  Abrir $l
}

function Sessao {
  VerificarDocker
  CriarEnv
  Write-Host ''
  Write-Host 'Preparar a sessão da CAIXA (dados reais)' -ForegroundColor Cyan
  Write-Host '- Um navegador vai abrir numa aba (http://localhost:6080). É lá que VOCÊ responde a pergunta de idade e,'
  Write-Host '  se for usar a lista completa, faz o login com a conta DEDICADA ao Radar (nunca a conta pessoal de alguém).'
  Write-Host '- Depois abra a área de bolões, confira que a lista aparece e volte a ESTA janela para teclar Enter.'
  Write-Host '- O Radar nunca responde a pergunta de idade nem faz login sozinho.'
  $senha = Aleatorio 4
  $url = "http://localhost:6080/vnc.html?autoconnect=1&resize=scale&password=$senha"
  if (-not $env:RADAR_SEM_NAVEGADOR) {
    # abre a aba quando o navegador virtual estiver pronto
    Start-Job -ArgumentList $url -ScriptBlock {
      param($u)
      for ($i = 0; $i -lt 150; $i++) {
        try { Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:6080/vnc.html' -TimeoutSec 3 | Out-Null; Start-Process $u; return } catch { Start-Sleep -Seconds 2 }
      }
    } | Out-Null
  }
  Write-Host "Se a aba não abrir sozinha, abra: $url"
  # o script vai em base64 numa variável (sem aspas na linha de comando) e roda com o terminal ligado ao Enter
  $b64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes((Join-Path $Pasta 'sessao-navegador.sh')))
  Dc run --rm --no-deps -p 127.0.0.1:6080:6080 --user root -e "SENHA_VNC=$senha" -e "SCRIPT_B64=$b64" worker bash -c 'printf %s $SCRIPT_B64 | base64 -d | tr -d ''\r'' > /tmp/sessao.sh; bash /tmp/sessao.sh'
  Write-Host ''
  $r = Read-Host 'Você fez login com uma conta DEDICADA ao Radar (não a conta pessoal de ninguém)? [s/N]'
  if ($r -match '^[sS]') {
    DefinirEnv 'FONTE' 'caixa-navegador'
    DefinirEnv 'CAIXA_CONTA_DEDICADA' 'true'
    Write-Host 'Ok: lista completa da vitrine (FONTE=caixa-navegador).'
  } else {
    Write-Host 'Sem login a CAIXA só mostra o link público de cada lotérica.'
    $codigos = (Read-Host 'Códigos das lotéricas para acompanhar (a sua e as vizinhas, separados por vírgula; vazio = cancelar)') -replace '[^0-9,]', ''
    if (-not $codigos) { Write-Host 'Nada mudou: o Radar continua com os dados simulados.'; return }
    DefinirEnv 'FONTE' 'caixa-links'
    DefinirEnv 'CAIXA_CONTA_DEDICADA' 'false'
    DefinirEnv 'CAIXA_LOTERICAS' $codigos
    Write-Host "Ok: links públicos das lotéricas $codigos (FONTE=caixa-links)."
  }
  Write-Host 'Subindo de novo (os dados simulados são apagados sozinhos)...'
  Dc up -d
  Write-Host "Pronto. Acompanhe a coleta em http://localhost:$(Porta)/status" -ForegroundColor Green
}

function Backup {
  VerificarDocker
  Dc exec -T backup sh -c 'arq=/backups/radar-$(date -u +%Y%m%d-%H%M%S).dump; pg_dump -Fc -f $arq && echo backup gravado: backups/$(basename $arq)'
}

function Restaurar([string]$Arq) {
  VerificarDocker
  $pastaBackups = Join-Path $Pasta 'backups'
  if (-not $Arq) {
    $lista = @(Get-ChildItem -LiteralPath $pastaBackups -Filter 'radar-*.dump' -ErrorAction SilentlyContinue | Sort-Object Name -Descending | Select-Object -First 10)
    if ($lista.Count -eq 0) { throw 'Nenhum backup na pasta backups.' }
    for ($i = 0; $i -lt $lista.Count; $i++) { Write-Host ("  {0}. {1}" -f ($i + 1), $lista[$i].Name) }
    $n = Read-Host 'Número do backup'
    if (-not ($n -match '^\d+$') -or [int]$n -lt 1 -or [int]$n -gt $lista.Count) { Write-Host 'cancelado'; return }
    $Arq = $lista[[int]$n - 1].Name
  }
  $Arq = Split-Path -Leaf $Arq
  if (-not (Test-Path -LiteralPath (Join-Path $pastaBackups $Arq))) { throw "Não achei backups\$Arq (o arquivo precisa estar na pasta backups)." }
  $ok = Read-Host "Isso SUBSTITUI os dados atuais pelos de $Arq. Digite RESTAURAR para continuar"
  if ($ok -ne 'RESTAURAR') { Write-Host 'cancelado'; return }
  Dc stop web worker
  # recria o banco vazio (o --clean do pg_restore não lida com as partições de snapshots_bolao)
  Dc exec -T postgres psql -U radar -d postgres -v ON_ERROR_STOP=1 -c 'drop database if exists radar with (force)' -c 'create database radar owner radar'
  Dc exec -T backup pg_restore -d radar --no-owner --exit-on-error "/backups/$Arq"
  Dc up -d
  Write-Host "Restaurado de $Arq" -ForegroundColor Green
}

function Atualizar {
  VerificarDocker
  CriarEnv
  Write-Host 'Backup antes de atualizar...'
  try { Backup } catch { Write-Host '(sem backup agora: o Radar ainda não estava no ar)' }
  Dc pull
  Dc up -d
  & docker image prune -f *> $null
  EsperarPainel
  Write-Host 'Atualizado.' -ForegroundColor Green
}

function Menu {
  Write-Host ''
  Write-Host 'Radar Lotérico' -ForegroundColor Cyan
  Write-Host '  1. Iniciar e abrir o painel'
  Write-Host '  2. Abrir o link de acesso (1º acesso ou "receber link")'
  Write-Host '  3. Preparar a sessão da CAIXA (dados reais)'
  Write-Host '  4. Atualizar para a versão nova'
  Write-Host '  5. Fazer backup agora'
  Write-Host '  6. Restaurar um backup'
  Write-Host '  7. Ver como estão os serviços'
  Write-Host '  8. Parar o Radar'
  $op = Read-Host 'Escolha (Enter = 1)'
  switch ($op) {
    '' { return 'iniciar' }
    '1' { return 'iniciar' }
    '2' { return 'link' }
    '3' { return 'sessao' }
    '4' { return 'atualizar' }
    '5' { return 'backup' }
    '6' { return 'restaurar' }
    '7' { return 'estado' }
    '8' { return 'parar' }
    default { return 'nada' }
  }
}

$doMenu = -not $Acao
if ($doMenu) { $Acao = Menu }
$falhou = $false
try {
  switch ($Acao) {
    'iniciar' { Iniciar }
    'link' { Link }
    'sessao' { Sessao }
    'atualizar' { Atualizar }
    'backup' { Backup }
    'restaurar' { Restaurar $Arquivo }
    'estado' { VerificarDocker; & docker compose ps -a }
    'parar' { VerificarDocker; Dc stop; Write-Host 'Parado. Para voltar, abra o Radar.bat de novo.' }
    'nada' { Write-Host 'Nada feito.' }
    default { Write-Host "Ação desconhecida: $Acao (use iniciar, link, sessao, atualizar, backup, restaurar, estado ou parar)"; $falhou = $true }
  }
} catch {
  Write-Host ''
  Write-Host $_.Exception.Message -ForegroundColor Red
  $falhou = $true
}
if ($doMenu -or $falhou) { [void](Read-Host 'Tecle Enter para fechar') }
if ($falhou) { exit 1 }
