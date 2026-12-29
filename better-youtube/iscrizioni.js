// Quando è uscito l'ultimo video dei canali seguiti, letto dalla pagina "Iscrizioni" dell'utente.
// L'ordine lo cambia iscrizioni-pagina.js: qui i dati del menu di YouTube non si vedono.
const ISCRIZIONI = (() => {
  const DURATA = 10 * 60e3;
  const MASSIMO = 1000;
  let attiva = false;
  let quando = 0; // ultima lettura della pagina
  let ultimi = {}; // id del canale, o nome se manca -> [id video, data]
  let inCorso = false;

  // Le scritte di una scheda, titolo escluso. Le righe cambiano da pagina a pagina e da un aspetto all'altro di YouTube:
  // la data si cerca dappertutto invece che in un posto preciso.
  function scritte(o, titolo) {
    if (typeof o === 'string') return o.length < 80 && !(titolo && o.includes(titolo)) ? [o] : [];
    return o && typeof o === 'object' ? Object.values(o).flatMap((v) => scritte(v, titolo)) : [];
  }

  // Minuti dalla pubblicazione, 0 se è in diretta; null se non è ancora uscito o non si sa.
  function minuti(testi) {
    for (const t of testi) {
      const [frase, n, unita] = t.toLowerCase().match(/(\d+)\s*([a-z]+)\.?\s+(?:fa|ago)(?![a-z])/) || [];
      const giorni = BY.leggiEta(frase);
      if (giorni === null) continue;
      if (giorni) return giorni * 1440;
      return /^(or[ae]|hour|hr|h$)/.test(unita) ? n * 60 : /^(second|sec|s$)/.test(unita) ? 0 : Number(n);
    }
    return testi.some((t) => /\d.*(spettator|watching)/i.test(t)) ? 0 : null;
  }

  // Tutte le schede della pagina, ognuna con la sua età in minuti.
  function leggi(o, trovati = []) {
    if (!o || typeof o !== 'object') return trovati;
    const scheda = o.lockupViewModel || o.videoRenderer || o.gridVideoRenderer;
    if (!scheda) {
      for (const v of Object.values(o)) leggi(v, trovati);
      return trovati;
    }
    const [v] = SCOPERTA.estraiVideo(o.gridVideoRenderer ? { videoRenderer: scheda } : o);
    if (v) {
      const testi = scritte(scheda.metadata || scheda, v.titolo);
      trovati.push({ ...v, testi, minuti: minuti(testi) });
    }
    return trovati;
  }

  // YouTube arrotonda ("1 giorno fa" può voler dire 47 ore): dello stesso video vale la stima più vecchia, la più precisa.
  // I canali che non sono nella pagina tengono la data già nota.
  function aggiorna(noti, video, adesso) {
    const trovati = {};
    video.forEach((v, i) => {
      if (v.minuti === null) return;
      const data = adesso - v.minuti * 60e3 - i; // a parità di data vale l'ordine della pagina
      const chiave = v.idCanale || v.canale;
      if (!trovati[chiave] || data > trovati[chiave][1]) trovati[chiave] = [v.id, data];
    });
    for (const [chiave, voce] of Object.entries(trovati)) {
      if (noti[chiave]?.[0] === voce[0]) voce[1] = Math.min(voce[1], noti[chiave][1]);
    }
    return Object.fromEntries(Object.entries({ ...noti, ...trovati }).sort((a, b) => b[1][1] - a[1][1]).slice(0, MASSIMO));
  }

  function invia() {
    const date = attiva ? Object.fromEntries(Object.entries(ultimi).map(([k, [, data]]) => [k, data])) : null;
    document.dispatchEvent(new CustomEvent('bettertube-iscrizioni', { detail: JSON.stringify(date) }));
  }

  async function controlla() {
    if (!attiva || inCorso || Date.now() - quando < DURATA || !chrome.runtime?.id) return;
    inCorso = true;
    quando = Date.now(); // anche se va male: si riprova dopo DURATA
    try {
      const video = leggi(SCOPERTA.datiIniziali(await SCOPERTA.pagina('/feed/subscriptions')));
      if (video.some((v) => v.minuti !== null)) {
        ultimi = aggiorna(ultimi, video, Date.now());
        chrome.storage.local.set({ iscrizioni: { quando, ultimi } }).catch(() => {});
        invia();
      } else {
        // Nessuna data riconosciuta: resta qualche scheda d'esempio, solo in questo browser, per capire com'è cambiata la pagina.
        chrome.storage.local.set({ iscrizioni: { quando, ultimi, campione: video.slice(0, 3) } }).catch(() => {});
      }
    } finally {
      inCorso = false;
    }
  }
  document.addEventListener('bettertube-menu', controlla);

  function imposta(valore) {
    if (valore === attiva) return;
    attiva = valore;
    invia();
  }

  function leggiMemoria(dati) {
    // Senza date la lettura non è servita: si riprova subito.
    if (Object.keys(dati?.ultimi || {}).length) ({ quando, ultimi } = dati);
  }

  return { imposta, leggiMemoria };
})();
