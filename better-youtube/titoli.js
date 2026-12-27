// Titoli nella lingua originale: YouTube li traduce, ma il suo servizio "oembed" restituisce quello scritto dall'autore.
const TITOLI = (() => {
  const MASSIMO_SALVATI = 1500;
  const INSIEME = 8; // richieste contemporanee
  const noti = new Map(); // id -> titolo; null se non si trova
  const inCorso = new Map();
  const coda = [];
  let attive = 0;
  let salvataggio = null;

  // Senza credenziali, come per le ricerche: non tocca l'account.
  async function chiedi(id) {
    const opzioni = { credentials: 'omit', signal: AbortSignal.timeout(5000) };
    const video = encodeURIComponent(`https://www.youtube.com/watch?v=${id}`);
    try {
      const r = await fetch(`/oembed?format=json&url=${video}`, opzioni);
      if (r.ok) return (await r.json()).title || null;
    } catch {
      // si prova sotto
    }
    // Se l'autore vieta l'incorporamento, oembed rifiuta.
    try {
      return (await SCOPERTA.api('player', { videoId: id })).videoDetails?.title || null;
    } catch {
      return null;
    }
  }

  function avanti() {
    while (attive < INSIEME && coda.length) {
      const { id, fine } = coda.shift();
      attive++;
      chiedi(id).then((titolo) => {
        attive--;
        noti.set(id, titolo);
        inCorso.delete(id);
        fine(titolo);
        clearTimeout(salvataggio);
        salvataggio = setTimeout(salva, 1000);
        avanti();
      });
    }
  }

  function salva() {
    const titoli = Object.fromEntries([...noti].filter(([, t]) => t).slice(-MASSIMO_SALVATI));
    chrome.storage.local.set({ titoli }).catch(() => {});
  }

  function cerca(id) {
    if (noti.has(id)) return Promise.resolve(noti.get(id));
    if (!inCorso.has(id)) {
      inCorso.set(id, new Promise((fine) => coda.push({ id, fine })));
      avanti();
    }
    return inCorso.get(id);
  }

  // Non tocca il testo di YouTube: lo copre via CSS con quello nell'attributo (vedi home.css).
  function applica(link, dati, attivo, quandoArriva) {
    if (!link) return;
    const id = dati?.id;
    if (attivo && id && !noti.has(id) && !inCorso.has(id)) cerca(id).then(quandoArriva);
    const originale = attivo && id ? noti.get(id) : null;
    if (originale && originale !== dati.titolo) {
      if (link.getAttribute('data-by-titolo') !== originale) link.setAttribute('data-by-titolo', originale);
    } else link.removeAttribute('data-by-titolo');
  }

  function leggiMemoria(titoli) {
    for (const [id, t] of Object.entries(titoli || {})) noti.set(id, t);
  }

  return { cerca, applica, leggiMemoria };
})();
