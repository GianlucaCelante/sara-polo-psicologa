# Sito vetrina per la Dott.ssa Sara Polo, psicologa

Proposte grafiche da mostrare alla cliente. Sito statico: HTML, CSS e poche righe di JavaScript, nessun build.
Si pubblica da `main` con GitHub Pages.

```
index.html               pagina di scelta, da mostrare alla cliente
proposta-a-la-soglia/    lo studio visto attraverso soglie colorate, che si attraversano scorrendo
proposta-b-in-due/       due forme, due persone: la distanza tra loro racconta il percorso
proposta-c-fogli/        la carta si apre scorrendo, poi i fogli scivolano uno sull'altro
archivio/                pagina con le prime sei proposte
proposta-1 ... 6         le prime sei, tenute come riferimento
anteprime/               miniature per le pagine di scelta
assets/                  font auto-ospitati (licenza OFL) e favicon
sorgenti/                script Blender e Python che generano le immagini
```

Rami di salvataggio: `prime-tre-proposte`, `prime-sei-proposte`, `abc-prima-versione`.

## Immagini

Sono originali, modellate e renderizzate in Blender: nessuna foto di stock. Sono illustrative e non mostrano lo studio reale.

## Segnaposto da completare

Nel codice hanno la classe `manca`, `ritratto`, `foto` o `studio`:

- ritratto di Sara e foto dello studio
- orari e costi
- partita IVA e informativa privacy
- citazione: e' la frase grande della home, nel blocco `.citazione`; la grandezza si adatta da sola alla lunghezza

## Prima di andare online con la versione scelta

- togliere `noindex` dalla pagina e `Disallow` da `robots.txt`
- completare i segnaposto
- aggiungere canonical, Open Graph e dati strutturati con il dominio definitivo
- far rileggere i testi alla dottoressa: la responsabilita' deontologica della pubblicita' e' sua

## Prova in locale

    npx serve .

## Sito e note in un container

Un solo container serve le tre proposte e conserva le note lasciate con «Lascia una nota».

```sh
git clone https://github.com/GianlucaCelante/sara-polo-psicologa.git
cd sara-polo-psicologa
docker compose --profile demo up -d --build
docker compose logs tunnel
```

Nel secondo comando compare un indirizzo https che finisce con `trycloudflare.com`: è quello da mandare. Vale finché il computer è acceso e i container girano; se il tunnel riparte, l'indirizzo cambia. Su questo computer il sito è anche su http://localhost:8080.

- **Spegnere tutto:** `docker compose --profile demo stop`. Le note restano.
- **Su un server:** `PORTA_ESTERNA=0.0.0.0:8080 docker compose up -d --build`, dietro un indirizzo https.

- **Leggere le note:** aprire una proposta aggiungendo `#note` all'indirizzo, per esempio `/proposta-b-in-due/#note`.
- **Copia di sicurezza:** `docker compose exec -T sito node -e "process.stdout.write(require('fs').readFileSync('/dati/note.json'))" > note.json`
- **Aggiornare:** `git pull && docker compose up -d --build`. Il tunnel non si ferma e l'indirizzo resta lo stesso. Le note stanno nel volume `sara-polo-note` e non si perdono (si cancellano solo con `docker compose down -v`).
- **Pagine su GitHub e note sul server:** scrivere l'indirizzo https del server in `SERVER`, all'inizio di `assets/note.js`.

Chi conosce l'indirizzo può leggere e scrivere note: non c'è un accesso con password.
