#!/bin/sh
# Accende il server delle note su questo computer e dice al sito su GitHub dove trovarlo.
# Si lancia con: sh collega.sh      (di nuovo dopo ogni riavvio del computer)
set -e
cd "$(dirname "$0")"

git pull --quiet --rebase --autostash
docker compose --profile demo up -d --build

# L'indirizzo si prova davvero, da fuori. curl chiede il nome a un DNS pubblico: quello del computer puo' ricordarsi per un po' che "non esiste"
risponde() { curl -s -m 10 --doh-url https://1.1.1.1/dns-query "$1/api/note" | grep -q '^{"note":'; }
URL=""; GIRO=1
while [ -z "$URL" ] && [ $GIRO -le 3 ]; do
  if [ $GIRO -gt 1 ]; then echo "L'indirizzo non risponde, ne chiedo uno nuovo ($GIRO di 3)..."; docker compose --profile demo up -d --force-recreate --no-deps tunnel; fi
  echo "Aspetto che il tunnel risponda da fuori..."
  DA=$(docker inspect -f "{{.State.StartedAt}}" "$(docker compose --profile demo ps -a -q tunnel)")   # solo da quando e' partito: prima valeva un altro indirizzo
  n=0
  while [ -z "$URL" ] && [ $n -lt 20 ]; do
    sleep 3; n=$((n + 1))
    NOME=$(docker compose --profile demo logs --no-log-prefix --since "$DA" tunnel 2>/dev/null | grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' | grep -v '//api\.' | tail -n 1) || true
    if [ -n "$NOME" ] && risponde "$NOME"; then URL=$NOME; fi
  done
  GIRO=$((GIRO + 1))
done
if [ -z "$URL" ]; then
  echo "Il tunnel non si collega. Queste sono le sue ultime righe:"
  docker compose --profile demo ps -a; docker compose --profile demo logs --no-log-prefix --tail 25 tunnel
  echo "Il sito su GitHub non e' stato toccato."; exit 1
fi

printf '{ "server": "%s" }\n' "$URL" > assets/server.json
git diff --quiet -- assets/server.json || git commit --quiet -m "Indirizzo del server delle note" -- assets/server.json
if [ "$(git rev-list --count '@{u}..HEAD')" -gt 0 ]; then      # anche se un invio precedente non era riuscito
  git push --quiet
  echo "Collegato: $URL (il sito lo usa tra un minuto circa)"
else
  echo "Gia' collegato: $URL"
fi
echo "Link da mandare:  https://gianlucacelante.github.io/sara-polo-psicologa/"
echo "Leggere le note:  https://gianlucacelante.github.io/sara-polo-psicologa/proposta-b-in-due/#note"
