// Riconosce i video fatti con l'AI dall'etichetta di YouTube ("Creato con l'AI"), che sta solo nella pagina del video.
const SINTETICI = (() => {
  const MASSIMO_SALVATI = 3000;
  const INSIEME = 4; // richieste contemporanee
  const PAUSA = 10 * 60e3; // se YouTube rifiuta le richieste
  // Si chiede solo questa sezione: 1 KB invece di 450.
  const CAMPI = 'engagementPanels/engagementPanelSectionListRenderer/content/structuredDescriptionContentRenderer/items/howThisWasMadeSectionViewModel';
  // La sezione c'è anche per il solo doppiaggio automatico: a distinguerli, in ogni lingua, è la pagina di aiuto collegata.
  const AIUTO_AI = /\/answer\/15447836\b/;

  const noti = new Map(); // id -> true se è fatto con l'AI
  const chiesti = new Set(); // in coda, in corso o falliti: non si richiedono finché la pagina resta aperta
  let coda = [];
  let attive = 0;
  let fermoFino = 0;
  let salvataggio = null;

  // true, false, oppure null se la risposta non è quella attesa.
  const leggi = (dati) => (dati?.engagementPanels ? AIUTO_AI.test(JSON.stringify(dati)) : null);

  function avanti() {
    while (attive < INSIEME && coda.length) {
      const { id, seTrovato } = coda.shift();
      attive++;
      SCOPERTA.api('next', { videoId: id }, CAMPI)
        .then((dati) => {
          const esito = leggi(dati);
          if (esito === null) return;
          noti.set(id, esito);
          clearTimeout(salvataggio);
          salvataggio = setTimeout(salva, 1000);
          if (esito) seTrovato();
        })
        .catch((e) => {
          if (!/^YouTube 4/.test(e?.message)) return;
          // Insistere peggiora le cose: questi video si richiedono dopo la pausa.
          fermoFino = Date.now() + PAUSA;
          for (const x of [id, ...coda.map((c) => c.id)]) chiesti.delete(x);
          coda = [];
        })
        .finally(() => {
          attive--;
          avanti();
        });
    }
  }

  function salva() {
    const sintetici = Object.fromEntries([...noti].slice(-MASSIMO_SALVATI).map(([id, ai]) => [id, ai ? 1 : 0]));
    chrome.storage.local.set({ sintetici }).catch(() => {});
  }

  function controlla(id, seTrovato) {
    if (!id || noti.has(id) || chiesti.has(id) || Date.now() < fermoFino) return;
    chiesti.add(id);
    coda.push({ id, seTrovato });
    avanti();
  }

  function leggiMemoria(sintetici) {
    for (const [id, ai] of Object.entries(sintetici || {})) noti.set(id, !!ai);
  }

  return { controlla, noto: (id) => noti.get(id) === true, leggi, leggiMemoria };
})();

if (typeof module !== 'undefined') module.exports = SINTETICI;
