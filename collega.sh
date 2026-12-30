#!/bin/sh
# Accende il server delle note su questo computer e dice al sito su GitHub dove trovarlo.
# Si lancia con: sh collega.sh      (di nuovo dopo ogni riavvio del computer)
set -e
cd "$(dirname "$0")"

git pull --quiet --rebase --autostash
docker compose --profile demo up -d --build

echo "Aspetto l'indirizzo del tunnel..."
DA=$(docker inspect -f "{{.State.StartedAt}}" "$(docker compose --profile demo ps -q tunnel)")   # solo da quando e' partito: prima valeva un altro indirizzo
URL=""; n=0
while [ -z "$URL" ] && [ $n -lt 45 ]; do
  sleep 2; n=$((n + 1))
  URL=$(docker compose logs --no-log-prefix --since "$DA" tunnel 2>/dev/null | grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' | grep -v '//api\.' | tail -n 1) || true
done
if [ -z "$URL" ]; then echo "Il tunnel non ha dato un indirizzo. Guarda: docker compose logs tunnel"; exit 1; fi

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
