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

## Note della cliente

Il sito sta su GitHub Pages. Le note lasciate con «Lascia una nota» arrivano a un container sul proprio computer, attraverso un tunnel https temporaneo (Cloudflare, senza account).

```sh
git clone https://github.com/GianlucaCelante/sara-polo-psicologa.git
cd sara-polo-psicologa
.\collega.ps1      # Windows, da PowerShell
sh collega.sh      # Mac e Linux
```

Lo script accende il container e il tunnel, scrive l'indirizzo del tunnel in `assets/server.json` e lo pubblica. Servono Docker acceso e il permesso di push sul repository.

- **Dopo un riavvio del computer:** lanciare di nuovo lo script, perché l'indirizzo del tunnel cambia. Il link del sito resta lo stesso.
- **A computer spento:** il sito si vede comunque. Le note restano nel browser di chi le scrive e partono quando riapre il sito a computer acceso.
- **Leggere le note:** aggiungere `#note` all'indirizzo di una proposta, per esempio `/proposta-b-in-due/#note`.
- **Copia di sicurezza:** `docker compose exec -T sito node -e "process.stdout.write(require('fs').readFileSync('/dati/note.json'))" > note.json`
- **Spegnere:** `docker compose --profile demo stop`. Le note restano nel volume `sara-polo-note` (si cancellano solo con `docker compose down -v`).
- **Finita la demo:** svuotare l'indirizzo in `assets/server.json`.

Il container serve anche il sito, solo su questo computer: l'indirizzo lo dice `docker compose port sito 8080`. Si può usare da solo con `docker compose up -d --build`, o su un server con `PORTA_ESTERNA=0.0.0.0:8080`.

Non c'è una password: chi conosce l'indirizzo può leggere e scrivere note.
