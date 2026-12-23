# Sangue Fresco per Foundry VTT

Modulo per Foundry VTT 14 e il sistema wod5e (5.3.29 o successivo) con l'avventura introduttiva di *Vampiri: la Masquerade*, quinta edizione, in italiano.

## Installazione

1. Copia questa cartella in `Data/modules/sangue-fresco-v5-it` e riavvia Foundry.
2. Attiva il modulo in un mondo wod5e.
3. Apri il compendio «Sangue Fresco» e importa l'avventura.
4. Leggi la pagina «Come usare questo modulo» nella Guida alla storia.

## Rigenerare il compendio

La cartella `build` contiene il testo di partenza (`sorgente.md`), le correzioni e la struttura dei diari (`testo.mjs`) e gli script. Servono Node.js, Foundry 14 e wod5e installati nelle cartelle predefinite di Windows; se Foundry è altrove, indica la cartella `resources/app` nella variabile `FOUNDRY_INSTALL`.

- `node build/build.mjs` ricrea `packs/avventura`. Chiudi prima Foundry, se usa questa cartella.
- `node build/verifica.mjs` convalida il pacchetto con le classi di Foundry e i modelli dati di wod5e.
- `node build/anteprima.mjs` scrive i testi in chiaro, per rileggerli.

## Diritti

I testi sono © 2020 Paradox Interactive AB. Il repository è privato e serve solo all'uso personale: non va reso pubblico né ridistribuito.
