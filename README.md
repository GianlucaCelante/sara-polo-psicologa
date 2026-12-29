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
