# Accende il server delle note su questo computer e dice al sito su GitHub dove trovarlo.
# Si lancia da PowerShell con: .\collega.ps1      (di nuovo dopo ogni riavvio del computer)
Set-Location -LiteralPath $PSScriptRoot
function Controlla($cosa) { if ($LASTEXITCODE -ne 0) { Write-Host "`nNon riuscito: $cosa" -ForegroundColor Red; exit 1 } }

docker info --format '{{.ServerVersion}}' | Out-Null
Controlla 'Docker non risponde. Apri Docker Desktop, aspetta che sia pronto e rilancia.'
git pull --quiet --rebase --autostash
Controlla 'aggiornamento da GitHub (git pull).'
docker compose --profile demo up -d --build
Controlla 'avvio dei container.'

# L'indirizzo si prova davvero, da fuori. curl chiede il nome a un DNS pubblico: quello del computer puo' ricordarsi per un po' che "non esiste"
$curl = (Get-Command curl.exe, curl -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1).Source
function Risponde($u) { ((& $curl -s -m 10 --doh-url https://1.1.1.1/dns-query "$u/api/note") -join '') -like '{"note":*' }
$url = $null
for ($giro = 1; $giro -le 3 -and -not $url; $giro++) {
  if ($giro -gt 1) {
    Write-Host "L'indirizzo non risponde, ne chiedo uno nuovo ($giro di 3)..." -ForegroundColor Yellow
    docker compose --profile demo up -d --force-recreate --no-deps tunnel
    Controlla 'riavvio del tunnel.'
  }
  Write-Host "Aspetto che il tunnel risponda da fuori..."
  $id = docker compose --profile demo ps -a -q tunnel
  $da = docker inspect -f '{{.State.StartedAt}}' $id        # solo da quando e' partito: prima valeva un altro indirizzo
  for ($n = 0; $n -lt 20 -and -not $url; $n++) {
    Start-Sleep -Seconds 3
    $righe = docker compose --profile demo logs --no-log-prefix --since $da tunnel | Out-String
    $nome = [regex]::Matches($righe, 'https://[a-z0-9-]+\.trycloudflare\.com') | ForEach-Object { $_.Value } | Where-Object { $_ -notlike 'https://api.*' } | Select-Object -Last 1
    if ($nome -and (Risponde $nome)) { $url = $nome }
  }
}
if (-not $url) {
  Write-Host "`nIl tunnel non si collega. Queste sono le sue ultime righe:" -ForegroundColor Red
  docker compose --profile demo ps -a
  docker compose --profile demo logs --no-log-prefix --tail 25 tunnel
  Write-Host "Il sito su GitHub non e' stato toccato." -ForegroundColor Red
  exit 1
}

[IO.File]::WriteAllText((Join-Path $PSScriptRoot 'assets/server.json'), "{ `"server`": `"$url`" }`n")
git -c core.safecrlf=false diff --quiet -- assets/server.json
if ($LASTEXITCODE -ne 0) {
  git -c core.safecrlf=false commit --quiet -m 'Indirizzo del server delle note' -- assets/server.json
  Controlla 'registrazione del nuovo indirizzo (git commit).'
}
if ([int](git rev-list --count '@{u}..HEAD') -gt 0) {      # anche se un invio precedente non era riuscito
  git push --quiet
  Controlla 'invio a GitHub (git push). Questo computer deve avere accesso al tuo account GitHub.'
  Write-Host "Collegato: $url (il sito lo usa tra un minuto circa)" -ForegroundColor Green
}
else { Write-Host "Gia' collegato: $url" -ForegroundColor Green }
Write-Host "Link da mandare:  https://gianlucacelante.github.io/sara-polo-psicologa/"
Write-Host "Leggere le note:  https://gianlucacelante.github.io/sara-polo-psicologa/proposta-b-in-due/#note"
exit 0
