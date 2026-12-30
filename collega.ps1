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

Write-Host "Aspetto l'indirizzo del tunnel..."
$id = docker compose --profile demo ps -q tunnel
$da = docker inspect -f '{{.State.StartedAt}}' $id          # solo da quando e' partito: prima valeva un altro indirizzo
$url = $null
for ($n = 0; $n -lt 45 -and -not $url; $n++) {
  Start-Sleep -Seconds 2
  $righe = docker compose logs --no-log-prefix --since $da tunnel | Out-String
  $url = [regex]::Matches($righe, 'https://[a-z0-9-]+\.trycloudflare\.com') | ForEach-Object { $_.Value } | Where-Object { $_ -notlike 'https://api.*' } | Select-Object -Last 1
}
if (-not $url) { Write-Host "Il tunnel non ha dato un indirizzo. Guarda: docker compose logs tunnel" -ForegroundColor Red; exit 1 }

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
