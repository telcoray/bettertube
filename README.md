# BetterTube

Estensione Chrome personale che migliora la homepage di YouTube: nasconde Shorts e video già visti, limita canali, argomenti e musica ripetuti, e mischia video di canali nuovi.

## Installazione

1. Apri `chrome://extensions` e attiva la **Modalità sviluppatore**.
2. Clicca **Carica estensione non pacchettizzata** e scegli la cartella `better-youtube`.

Dopo ogni modifica: freccia circolare su BetterTube, poi ricarica YouTube.

Impostazioni e registro dei video visti restano nel browser e sono legati alla posizione della cartella: se la sposti, Chrome la considera un'estensione nuova.

## Prove

Servono Node, Git Bash e Chrome. Usano un profilo temporaneo, non il tuo.

    mkdir -p /tmp/bettertube && bash test/run.sh "$(cygpath -m /tmp/bettertube)"

La parte `vero` manda circa 80 richieste a YouTube: ripetuta troppo spesso, YouTube risponde 403 per un po'.
