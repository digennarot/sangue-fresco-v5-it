# Sangue Fresco per Foundry VTT

L'avventura introduttiva di *Vampiri: la Masquerade*, quinta edizione, in italiano e pronta da giocare su Foundry: guida alla storia, regole, sette personaggi, PNG, vittime e Inquisitori con le loro tabelle.

| Requisito | Versione |
|---|---|
| Foundry VTT | 14 (provato con la 14.370) |
| Sistema World of Darkness 5e (`wod5e`) | 5.3.29 o successiva |

## Installazione

Il repository è privato, quindi Foundry non può scaricare il modulo dall'indirizzo del manifest: va copiato a mano. Gli indirizzi in `module.json` funzionano solo con un repository pubblico.

1. Chiudi Foundry.
2. Scarica [sangue-fresco-v5-it-1.0.0.zip](sangue-fresco-v5-it-1.0.0.zip): apri il file su GitHub e premi il pulsante di download.
3. Estrai lo zip nella cartella `Data/modules` di Foundry:

   | Sistema | Cartella predefinita |
   |---|---|
   | Windows | `%LOCALAPPDATA%\FoundryVTT\Data\modules` |
   | macOS | `~/Library/Application Support/FoundryVTT/Data/modules` |
   | Linux | `~/.local/share/FoundryVTT/Data/modules` |

4. Controlla che il file `module.json` si trovi in `Data/modules/sangue-fresco-v5-it/module.json`.
5. Riavvia Foundry.

Non usare «Code > Download ZIP»: crea una cartella con un nome diverso, `sangue-fresco-v5-it-main`, che contiene anche file che a Foundry non servono.

## Importare l'avventura

1. Apri un mondo che usa il sistema World of Darkness 5e, entrando come Gamemaster.
2. Nelle impostazioni di gioco apri «Gestione Moduli», attiva «Sangue Fresco: Starter Set di Vampiri V5 (italiano)» e salva.
3. Nella barra laterale apri «Pacchetti Compendio», poi «Sangue Fresco».
4. Apri l'avventura e premi «Importa Avventura».

Alla fine il mondo contiene 53 schede, 11 diari e 4 tabelle.

## Prima di giocare

Leggi la pagina «Come usare questo modulo» nel diario «Guida alla storia». In breve:

- Assegna a ogni giocatore il permesso di Osservatore sul diario del suo personaggio: vedrà solo la prima pagina.
- Durante la partita sblocca le altre due pagine, quando la storia lo richiede.
- Tieni nascosta la Guida alla storia, che è riservata al Narratore.

## Aggiornamento

Chiudi Foundry, elimina la cartella `Data/modules/sangue-fresco-v5-it` ed estrai il nuovo zip. Se poi reimporti l'avventura, le schede e i diari già presenti tornano allo stato iniziale: a partita iniziata fai prima una copia del mondo.

## Problemi comuni

| Problema | Soluzione |
|---|---|
| Il modulo non compare nell'elenco | Controlla il percorso di `module.json` e riavvia Foundry. |
| Il compendio non si vede | Il mondo deve usare `wod5e` e tu devi essere Gamemaster. |
| Le azioni tirano 0 dadi | Hai una prima copia difettosa del modulo: segui le istruzioni di aggiornamento e reimporta. |

## Rigenerare il compendio

Serve solo a chi vuole modificare i testi. La cartella `build` contiene il testo di partenza (`sorgente.md`), le correzioni e la struttura dei diari (`testo.mjs`) e gli script. Occorrono Node.js, Foundry 14 e wod5e nelle cartelle predefinite di Windows; se Foundry è altrove, indica la sua cartella `resources/app` nella variabile `FOUNDRY_INSTALL`.

- `node build/build.mjs` ricrea `packs/avventura`. Chiudi prima Foundry, se usa questa cartella.
- `node build/verifica.mjs` convalida il pacchetto con le classi di Foundry e i modelli dati di wod5e.
- `node build/anteprima.mjs` scrive i testi in chiaro, per rileggerli.

Lo zip non si aggiorna da solo: dopo una modifica va ricreato.

## Diritti

I testi sono © 2020 Paradox Interactive AB. Il repository è privato e serve solo all'uso personale: non va reso pubblico né ridistribuito.
