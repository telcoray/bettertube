// Legge le schede della homepage, applica BY.decidi e tiene il registro locale dei video guardati.
(() => {
  const GRIGLIA = 'ytd-browse[page-subtype="home"] ytd-rich-grid-renderer';
  const SCHEDE = `${GRIGLIA} > #contents > ytd-rich-item-renderer`;
  const SEZIONI = `${GRIGLIA} > #contents > ytd-rich-section-renderer`;
  const ISCRIZIONI_URL = '/feed/subscriptions';
  const PREFISSO = 'v:'; // chiavi del registro: "v:<id video>" -> [percentuale, data]
  const MASSIMO_VISTI = 5000;

  let impostazioni = { ...BY.PREDEFINITE };
  const visti = {};
  let nascosti = [];
  let totale = 0;
  let pronto = false;
  let programmato = false;

  // ---- Lettura di una scheda ----

  function leggi(el) {
    if (el.querySelector('ytd-ad-slot-renderer')) return null;
    const link = el.querySelector('a[href^="/watch"]');
    if (!link) return null;
    const url = new URL(link.getAttribute('href'), location.origin);
    const h3 = el.querySelector('h3[title]');
    const titolo = h3?.title || el.querySelector('#video-title, h3')?.textContent.trim();
    if (!titolo) return null;
    const canale =
      el.querySelector('[class*="MetadataViewModelMetadataRow"] [class*="MetadataText"], [class*="metadata-view-model__metadata-row"] [class*="metadata-text"]') ||
      el.querySelector('ytd-channel-name #text');
    const barra = el.querySelector('[class*="WatchedProgressBarSegment"], ytd-thumbnail-overlay-resume-playback-renderer #progress');
    const etichette = [...el.querySelectorAll('yt-thumbnail-badge-view-model')];
    const durata = etichette.find((b) => /^\d+(:\d\d)+$/.test(b.textContent.trim()));
    // Mix e playlist partono da un video, ma non sono quel video. I brani invece hanno la durata,
    // anche quando il link avvia una radio.
    const lista = url.searchParams.get('list');
    const id = lista && !durata ? '' : url.searchParams.get('v');
    // YouTube mette un'icona (la nota) accanto alla durata solo nei brani; le radio hanno liste "RD".
    const musica = !!durata?.querySelector('svg') || !!lista?.startsWith('RD') || BY.sembraMusica(titolo);
    // Il canale è escluso: potrebbe chiamarsi con un numero.
    const dettagli = [...el.querySelectorAll('[class*="MetadataViewModelMetadataText"], [class*="metadata-view-model__metadata-text"], #metadata-line span')]
      .filter((x) => x !== canale)
      .map((x) => x.getAttribute('aria-label') || x.textContent);
    const viste = dettagli.map(BY.leggiViste).find((n) => n !== null);
    const eta = dettagli.map(BY.leggiEta).find((n) => n !== null);
    return { id, titolo, viste, eta, musica, canale: canale?.textContent.trim() || '', percentuale: parseFloat(barra?.style.width) || 0 };
  }

  // Dentro un filtro di YouTube ("Musica", "Giochi"...) l'argomento l'ha scelto l'utente: non va limitato.
  function filtroYoutubeAttivo() {
    const chip = [...document.querySelectorAll(`${GRIGLIA} #header [role="tab"]`)];
    return chip.findIndex((c) => c.getAttribute('aria-selected') === 'true') > 0;
  }

  // ---- Applicazione ----

  function applica() {
    programmato = false;
    if (pronto && location.pathname === ISCRIZIONI_URL) return applicaIscrizioni();
    if (!pronto || location.pathname !== '/') return;
    const coppie = [];
    for (const el of document.querySelectorAll(SCHEDE)) {
      const dati = leggi(el);
      if (dati) coppie.push([el, dati]);
      else el.removeAttribute('data-by-nascosto');
    }
    for (const el of document.querySelectorAll(SEZIONI)) {
      el.toggleAttribute('data-by-abbonati', impostazioni.attiva && impostazioni.nascondiAbbonati && BY.soloAbbonati(el.textContent));
    }
    const filtroYoutube = filtroYoutubeAttivo();
    const scelta = BY.creaFiltro(impostazioni, visti, { limitaArgomenti: !filtroYoutube, sintetico: SINTETICI.noto });
    // L'etichetta AI si chiede solo per i video mostrati: se c'è, la pagina si ridisegna senza.
    const filtro = (dati, candidato) => {
      const esito = scelta(dati, candidato);
      if (!esito && impostazioni.attiva && impostazioni.nascondiAI) SINTETICI.controlla(dati.id, programma);
      return esito;
    };
    const soloNuovi = impostazioni.attiva && impostazioni.quotaNuovi >= 100 && !filtroYoutube;
    // Un filtro unico per i video di YouTube e per quelli dei canali nuovi: i limiti valgono sul totale.
    const nuovi = SCOPERTA.prepara({
      imp: impostazioni,
      visti,
      attiva: impostazioni.attiva && impostazioni.quotaNuovi > 0 && !filtroYoutube,
      // Con soli canali nuovi quelli di YouTube restano nascosti: l'utente non li ha visti, quindi non diventano noti.
      canali: new Set((soloNuovi ? [] : coppie).map(([, d]) => BY.normalizza(d.canale) || d.canale).filter(Boolean)),
      griglia: document.querySelector(`${GRIGLIA} > #contents`),
      ridisegna: applica,
    });
    const perOgnuno = soloNuovi ? 0 : impostazioni.quotaNuovi / (100 - impostazioni.quotaNuovi);
    nascosti = [];
    totale = coppie.length;
    let mostrati = 0;
    for (const [el, dati] of coppie) {
      const esito = soloNuovi ? { tipo: 'nuovi', dettaglio: 'only new channels' } : filtro(dati);
      if (esito) {
        if (el.getAttribute('data-by-nascosto') !== esito.tipo) el.setAttribute('data-by-nascosto', esito.tipo);
        nascosti.push({ ...esito, titolo: dati.titolo, canale: dati.canale });
        continue;
      }
      el.removeAttribute('data-by-nascosto');
      TITOLI.applica(el.querySelector('h3 a'), dati, impostazioni.attiva && impostazioni.titoliOriginali, programma);
      mostrati++;
      nuovi.dopo(el, Math.floor(mostrati * perOgnuno + 1e-9), filtro);
    }
    if (soloNuovi) nuovi.soloNuovi(Math.max(coppie.length, 24), filtro);
    // Finiti i video nuovi la pagina non si allunga più: il segnaposto di YouTube resterebbe in vista, caricando all'infinito.
    document.documentElement.toggleAttribute('data-by-esauriti', soloNuovi && nuovi.mancano());
    nuovi.fine();
  }

  // Nella pagina Iscrizioni non si filtra nessun video: via solo "Più pertinenti", e righe piene sopra le altre sezioni.
  function applicaIscrizioni() {
    const griglia = document.querySelector('ytd-browse[page-subtype="subscriptions"] ytd-rich-grid-renderer > #contents');
    if (!griglia) return;
    for (const el of griglia.querySelectorAll(':scope > ytd-rich-section-renderer')) {
      const titoli = [...el.querySelectorAll('h2, #title, span, yt-formatted-string')].filter((t) => !t.closest('ytd-rich-item-renderer'));
      el.toggleAttribute('data-by-pertinenti', impostazioni.attiva && impostazioni.nascondiPertinenti && titoli.some((t) => BY.titoloPertinenti(t.textContent)));
    }
    SCOPERTA.disponi([], griglia, impostazioni.attiva);
  }

  function programma() {
    if (programmato || !pronto || (location.pathname !== '/' && location.pathname !== ISCRIZIONI_URL)) return;
    programmato = true;
    requestAnimationFrame(applica);
  }

  function aggiornaStile() {
    const mostra = !impostazioni.attiva || !impostazioni.nascondiShorts;
    document.documentElement.setAttribute('data-by-shorts', mostra ? 'mostra' : 'nascondi');
    document.documentElement.toggleAttribute('data-by-senza-finali', impostazioni.attiva && impostazioni.nascondiFinali);
    document.documentElement.toggleAttribute('data-by-senza-consigliati', impostazioni.attiva && impostazioni.nascondiConsigliati);
    document.documentElement.toggleAttribute('data-by-senza-commenti', impostazioni.attiva && impostazioni.nascondiCommenti);
    document.documentElement.toggleAttribute('data-by-senza-shorts-altrove', impostazioni.attiva && impostazioni.nascondiShortsAltrove);
    document.documentElement.toggleAttribute('data-by-iscrizioni-prima', impostazioni.attiva && impostazioni.iscrizioniPrima);
    ISCRIZIONI.imposta(impostazioni.attiva && impostazioni.iscrizioniRecenti);
    document.documentElement.setAttribute('data-by-per-riga', impostazioni.attiva ? impostazioni.perRiga : 0);
  }

  // ---- Registro dei video guardati ----

  const timer = setInterval(() => {
    if (!chrome.runtime?.id) return clearInterval(timer); // estensione ricaricata o rimossa
    if (!pronto || location.pathname !== '/watch') return;
    // L'interruttore del player: YouTube ricorda la scelta, quindi di solito basta una volta.
    if (impostazioni.attiva && impostazioni.spegniAutoplay) document.querySelector('ytd-watch-flexy #movie_player .ytp-autonav-toggle-button[aria-checked="true"]')?.click();
    const id = new URLSearchParams(location.search).get('v');
    const player = document.querySelector('ytd-watch-flexy #movie_player');
    const video = player?.querySelector('video');
    // Durante il cambio di pagina il player può avere ancora il video precedente.
    if (!id || !video || document.querySelector('ytd-watch-flexy')?.getAttribute('video-id') !== id) return;
    if (player.classList.contains('ad-showing') || video.paused && !video.ended) return;
    if (!Number.isFinite(video.duration) || video.duration <= 0) return;
    const percentuale = Math.round((video.currentTime / video.duration) * 100);
    if (percentuale > (visti[id] || 0)) {
      visti[id] = percentuale;
      chrome.storage.local.set({ [PREFISSO + id]: [percentuale, Date.now()] });
    }
  }, 3000);

  // ---- Avvio ----

  chrome.storage.onChanged.addListener((cambi, area) => {
    if (area !== 'local') return;
    for (const [chiave, { newValue }] of Object.entries(cambi)) {
      if (chiave === 'impostazioni') impostazioni = BY.completa(newValue);
      else if (chiave.startsWith(PREFISSO)) {
        if (newValue) visti[chiave.slice(PREFISSO.length)] = newValue[0];
        else delete visti[chiave.slice(PREFISSO.length)];
      }
    }
    SCOPERTA.leggiMemoria(Object.fromEntries(Object.entries(cambi).map(([k, c]) => [k, c.newValue])));
    aggiornaStile();
    applica(); // subito: requestAnimationFrame è fermo nelle schede in secondo piano
  });

  chrome.runtime.onMessage.addListener((msg, _mittente, rispondi) => {
    if (msg !== 'stato') return;
    applica();
    rispondi({ home: location.pathname === '/', totale, nascosti });
  });

  chrome.storage.local.get(null).then((dati) => {
    impostazioni = BY.completa(dati.impostazioni);
    SCOPERTA.leggiMemoria(dati);
    TITOLI.leggiMemoria(dati.titoli);
    SINTETICI.leggiMemoria(dati.sintetici);
    ISCRIZIONI.leggiMemoria(dati.iscrizioni);
    const vociVisti = Object.entries(dati).filter(([k]) => k.startsWith(PREFISSO));
    if (vociVisti.length > MASSIMO_VISTI) {
      vociVisti.sort((a, b) => (a[1]?.[1] || 0) - (b[1]?.[1] || 0));
      chrome.storage.local.remove(vociVisti.splice(0, vociVisti.length - MASSIMO_VISTI).map(([k]) => k)).catch(() => {});
    }
    for (const [chiave, valore] of vociVisti) visti[chiave.slice(PREFISSO.length)] = valore[0];
    pronto = true;
    aggiornaStile();
    new MutationObserver((cambi) => {
      // Quando YouTube cambia la griglia (e toglie le schede che non conosce) si sistema prima che la pagina si ridisegni.
      const nostra = (n) => n.classList?.contains('by-scheda');
      const cambiata = cambi.some((c) => c.target.id === 'contents' && c.target.parentElement?.matches(GRIGLIA)
        && ([...c.addedNodes].some((n) => !nostra(n)) || [...c.removedNodes].some((n) => !nostra(n) || !n.isConnected)));
      if (cambiata && location.pathname === '/') applica();
      else programma();
    }).observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['href', 'aria-selected', 'page-subtype'],
    });
    document.addEventListener('yt-navigate-finish', programma);
    // Cambiando i video per riga cambia anche dove finiscono le righe. YouTube li ricalcola dopo il ridimensionamento.
    let attesaMisura;
    window.addEventListener('resize', () => {
      clearTimeout(attesaMisura);
      attesaMisura = setTimeout(programma, 200);
    });
    programma();
  });
})();
