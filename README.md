# Sito vetrina per la Dott.ssa Sara Polo, psicologa

Tre proposte grafiche da mostrare alla cliente. Sito statico: HTML e CSS, poche righe di JavaScript, nessun build.
Si pubblica da `main` con GitHub Pages.

```
index.html               pagina di scelta, da mostrare alla cliente
proposta-1-la-stanza/    uno studio in 3D, con la luce che cambia (mattina, pomeriggio, sera)
proposta-2-due-forme/    rosa e giallo sovrapposti, forme che si ricompongono per ogni area
proposta-3-pianura/      paesaggio di pianura, la nebbia si alza scorrendo
anteprime/               miniature per la pagina di scelta
assets/                  font auto-ospitati (licenza OFL) e favicon
```

## Immagini

Le immagini delle proposte 1 e 3 sono originali, modellate e renderizzate in Blender: nessuna foto di stock.
Sono illustrative e non mostrano lo studio reale. In `sorgenti/` ci sono gli script che le generano.

## Segnaposto da completare

Nel codice hanno la classe `manca`, `ritratto` o `studio`, oppure stanno in `.citazione`:

- ritratto di Sara e foto dello studio
- citazione, con autore e opera
- durata e costo di un incontro, giorni e orari, incontri online
- partita IVA e informativa privacy

## Prima di andare online con la versione scelta

- togliere `noindex` dalla pagina e `Disallow` da `robots.txt`
- completare i segnaposto
- aggiungere canonical, Open Graph e dati strutturati con il dominio definitivo
- far rileggere i testi alla dottoressa: la responsabilità deontologica della pubblicità è sua

## Prova in locale

    npx serve .
