# CMDTRIS

CMDTRIS è un gioco di blocchi per terminale scritto in Node.js. Non richiede dipendenze, non usa la rete e non salva punteggi o altri dati.

## Requisiti

- Node.js 18 o successivo
- Un terminale interattivo (per gli effetti sonori, la campanella del terminale deve essere abilitata)

## Installazione e avvio

Clona il repository e avvia il gioco:

```sh
git clone https://github.com/fabrizioortis/cmdtris.git
cd cmdtris
node cmdtris.js
```

Non serve eseguire `npm install`: CMDTRIS usa solo moduli inclusi in Node.js.

## Comandi

| Tasto | Azione |
| --- | --- |
| `←` / `A` | Sposta a sinistra |
| `→` / `D` | Sposta a destra |
| `↓` / `S` | Discesa rapida |
| `↑` / `W` / `X` | Ruota il pezzo |
| `Z` | Ruota nella direzione opposta |
| `Spazio` | Caduta immediata |
| `P` | Pausa o riprendi |
| `M` | Attiva o disattiva gli effetti sonori |
| `R` | Nuova partita dopo il game over |
| `Q` | Esci |

## Punteggio e livelli

Il livello aumenta ogni 10 righe completate e la velocità di caduta cresce a ogni livello. Le righe completate assegnano, per livello, 40 punti (1 riga), 100 (2), 300 (3) o 1.200 (4 righe, “Tetris”). La discesa rapida e la caduta immediata assegnano punti aggiuntivi.

CMDTRIS riproduce solo effetti sonori tramite la campanella del terminale; `M` li disattiva o riattiva. Le cancellazioni da una a tre righe hanno una sequenza di due, tre o quattro impulsi; un Tetris di 4 righe attiva una sequenza più ricca e un lampeggio della griglia. Non c'è musica di sottofondo.

## Test

```sh
node --test
```
