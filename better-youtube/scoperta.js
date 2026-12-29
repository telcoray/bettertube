// Cerca video di canali che l'utente non conosce e li mischia a quelli della homepage.
// Fonti: ricerche sugli interessi scelti e correlati dei video guardati.
const SCOPERTA = (() => {
  const ORE = 3600e3;
  const DURATA_CACHE = 6 * ORE;
  const DURATA_FEED = 10 * 60e3;
  const PAUSA = 10 * 60e3; // se non si trova niente di nuovo
  const PAUSA_ERRORE = 30e3; // se YouTube non ha risposto
  const SCORTA = 20; // sotto questo numero di video pronti se ne cercano altri
  const MEMORIA_PROPOSTI = 14 * 24 * ORE; // un canale già proposto torna dopo due settimane
  const MEMORIA_HOME = 60 * 24 * ORE;
  const FONTI = 8; // richieste per ogni aggiornamento, metà ricerche e metà correlati
  const PER_FONTE = 9;

  // ---- Lettura dei dati di YouTube (funzioni pure, usate anche dai test) ----

  function* oggetti(o) {
    if (!o || typeof o !== 'object') return;
    yield o;
    for (const v of Object.values(o)) yield* oggetti(v);
  }

  const secondi = (t) => (/^\d+(:\d\d)+$/.test(t || '') ? t.split(':').reduce((tot, n) => tot * 60 + Number(n), 0) : 0);

  function cerca(o, prova) {
    for (const x of oggetti(o)) {
      const r = prova(x);
      if (r) return r;
    }
    return undefined;
  }

  // Come nelle schede di YouTube: "1 giorno fa" -> "1 g fa", "2 months ago" -> "2mo ago".
  const ABBREVIA = [
    [/giorni/, 'gg'], [/giorno/, 'g'], [/settiman[ae]/, 'sett.'], [/or[ae]/, 'h'], [/minut[oi]/, 'min'],
    [/ years?/, 'y'], [/ months?/, 'mo'], [/ weeks?/, 'w'], [/ days?/, 'd'], [/ hours?/, 'h'], [/ minutes?/, 'm'],
  ];
  function dataBreve(t) {
    const regola = ABBREVIA.find(([re]) => re.test(t || ''));
    return regola ? t.replace(...regola) : t || '';
  }

  function daRicerca(v) {
    const autore = v.ownerText?.runs?.[0] || v.shortBylineText?.runs?.[0] || v.longBylineText?.runs?.[0];
    return {
      id: v.videoId,
      titolo: (v.title?.runs || []).map((r) => r.text).join('') || v.title?.simpleText || '',
      canale: autore?.text || '',
      idCanale: autore?.navigationEndpoint?.browseEndpoint?.browseId || '',
      durata: v.lengthText?.simpleText || '',
      avatar: v.channelThumbnailSupportedRenderers?.channelThumbnailWithLinkRenderer?.thumbnail?.thumbnails?.at(-1)?.url || '',
      verificato: (v.ownerBadges || []).some((b) => /VERIFIED/.test(b.metadataBadgeRenderer?.style)),
      visteBrevi: (v.shortViewCountText?.simpleText || '').replace(/\s*(di )?(visualizzazion[ei]|views?)$/i, ''),
      data: dataBreve(v.publishedTimeText?.simpleText),
      musica: !!cerca([v.badges, v.ownerBadges, v.thumbnailOverlays], (x) => x.iconType === 'MUSIC') || BY.sembraMusica(v.title?.runs?.[0]?.text),
      eta: BY.leggiEta(v.publishedTimeText?.simpleText),
      viste: BY.leggiViste(v.viewCountText?.simpleText),
      percentuale: cerca(v.thumbnailOverlays, (x) => x.percentDurationWatched) || 0,
    };
  }

  function daScheda(l) {
    const meta = l.metadata?.lockupMetadataViewModel;
    const righe = (meta?.metadata?.contentMetadataViewModel?.metadataRows || []).map((r) => r.metadataParts || []);
    const testi = (righe[1] || []).map((p) => p.text?.content || '');
    const data = testi.find((t) => BY.leggiEta(t) !== null) || '';
    return {
      id: l.contentId,
      titolo: meta?.title?.content || '',
      canale: righe[0]?.[0]?.text?.content?.trim() || '',
      idCanale: cerca(meta, (x) => typeof x.browseId === 'string' && x.browseId.startsWith('UC') && x.browseId) || '',
      durata: cerca(l.contentImage, (x) => secondi(x.text) && x.text) || '',
      avatar: cerca(meta?.image, (x) => x.avatarViewModel?.image?.sources?.at(-1)?.url) || '',
      verificato: !!cerca(righe[0], (x) => x.imageName === 'CHECK_CIRCLE_FILLED'),
      visteBrevi: testi.find((t) => t && t !== data) || '',
      data,
      musica: !!cerca(l.contentImage, (x) => x.imageName === 'MUSIC') || BY.sembraMusica(meta?.title?.content),
      eta: (righe[1] || []).map((p) => BY.leggiEta(p.accessibilityLabel || p.text?.content)).find((n) => n !== null) ?? null,
      viste: (righe[1] || []).map((p) => BY.leggiViste(p.accessibilityLabel || p.text?.content)).find((n) => n !== null) ?? null,
      percentuale: cerca(l.contentImage, (x) => x.startPercent) || 0,
    };
  }

  function estraiVideo(dati) {
    const trovati = new Map();
    for (const o of oggetti(dati)) {
      const v = o.videoRenderer || o.compactVideoRenderer;
      const l = o.lockupViewModel;
      const video = v ? daRicerca(v) : l?.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO' ? daScheda(l) : null;
      if (video?.id && video.titolo && video.canale && !trovati.has(video.id)) trovati.set(video.id, video);
    }
    return [...trovati.values()];
  }

  function datiIniziali(html) {
    const m = html.match(/ytInitialData\s*=\s*(\{.+?\});\s*<\/script>/s);
    try {
      return m ? JSON.parse(m[1]) : null;
    } catch {
      return null;
    }
  }

  const leggiInteressi = (testo) => [...new Set((testo || '').split(/[\n,]/).map((r) => r.trim()).filter(Boolean))];

  // Le collaborazioni arrivano come "Canale A e Canale B": basta che uno sia noto.
  const nomi = (canale) => [canale, ...canale.split(/,|\s(?:e|and|&|x)\s/i)].map((n) => BY.normalizza(n) || n.trim()).filter(Boolean);

  // Se cambia, i suggerimenti salvati vanno cercati di nuovo.
  const firmaDi = (imp) => [...leggiInteressi(imp.interessi), `poche viste: ${!imp.nascondiPocheViste}`, `musica: ${imp.maxMusica}`, `età: ${imp.maxEta}`, 'v3'].join('|');

  function mescola(lista) {
    const l = [...lista];
    for (let i = l.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [l[i], l[j]] = [l[j], l[i]];
    }
    return l;
  }

  // liste: [{ video: [...], correlati: bool }]. noti: nomi normalizzati e id dei canali conosciuti.
  function scegli(liste, { imp, visti, noti, videoNoti }) {
    const usati = new Set();
    const opzioni = { ...imp, attiva: true, nascondiVisti: true, maxCanale: 1, maxMusica: 100 };
    // Se le date si leggono, un video senza data (di solito un brano) non è garantito come recente.
    const dateLeggibili = liste.some(({ video }) => video.some((v) => v.eta !== null));
    const buone = liste.map(({ video, correlati }) => {
      const nuovi = video.filter(
        (v) =>
          secondi(v.durata) >= 120 &&
          !(imp.maxEta && dateLeggibili && v.eta === null) &&
          !videoNoti.has(v.id) &&
          !noti.has(v.idCanale) &&
          !nomi(v.canale).some((n) => noti.has(n)),
      );
      const esiti = BY.decidi(nuovi, opzioni, visti, { limitaArgomenti: false });
      const buoni = nuovi.filter((_, i) => !esiti[i]).map((v) => ({ ...v, interesse: !correlati }));
      return { correlati, video: mescola(buoni.slice(0, PER_FONTE * 2)) };
    });
    // Negli interessi l'argomento è voluto; nei correlati valgono i limiti della homepage, contati su tutte le fonti insieme.
    const daCorrelati = [];
    const entroLimiti = (v) => BY.decidi([...daCorrelati, v], opzioni, visti).at(-1) === null;
    // Un video per fonte a turno, così nessun argomento occupa tutta la sezione.
    // La quota di musica invece vale per tutti, interessi compresi.
    const scelti = [];
    const quotaMusica = (v) => !v.musica || BY.musicaAmmessa(scelti.map((x) => x.musica), imp.maxMusica);
    for (let giro = 0; giro < PER_FONTE; giro++) {
      for (const { correlati, video } of buone) {
        const v = video.find((x) => !usati.has(BY.normalizza(x.canale) || x.canale) && quotaMusica(x) && (!correlati || entroLimiti(x)));
        if (!v) continue;
        if (correlati) daCorrelati.push(v);
        usati.add(BY.normalizza(v.canale) || v.canale);
        scelti.push(v);
      }
    }
    return scelti;
  }

  // ---- Richieste ----

  const testoPagina = (re) => {
    for (const s of document.scripts) {
      const m = s.textContent.match(re);
      if (m) return m[1];
    }
    return undefined;
  };

  // Senza credenziali: non finisce nella cronologia e non influenza i consigli dell'account.
  // `campi`: la sola parte della risposta che serve.
  async function api(punto, corpo, campi) {
    const client = {
      clientName: 'WEB',
      clientVersion: testoPagina(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/) || '2.20261222.00.00',
      hl: (document.documentElement.lang || 'en').split('-')[0],
      gl: testoPagina(/"GL":"([A-Z]{2})"/),
    };
    const r = await fetch(`/youtubei/v1/${punto}?prettyPrint=false${campi ? `&fields=${encodeURIComponent(campi)}` : ''}`, {
      method: 'POST',
      credentials: 'omit',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ context: { client }, ...corpo }),
    });
    if (!r.ok) throw new Error(`YouTube ${r.status}`);
    return r.json();
  }

  // Pagine dell'utente, solo lettura: servono a sapere quali canali conosce già.
  const pagina = (percorso) => fetch(percorso, { credentials: 'same-origin' }).then((r) => (r.ok ? r.text() : '')).catch(() => '');

  // ---- Stato ----

  let cache = null; // { quando, firma, video, esaurito: fino a quando non cercare altri video }
  let feedCache = null; // { quando, idCanali, guardati }
  let ignorati = [];
  let proposti = {}; // canale -> quando è comparso sullo schermo
  let canaliHome = {};
  let inCorso = false;
  let attesa = null;
  let salvataggio = null;
  let ctx = null;
  let iniziato = false;
  const nodi = new Map(); // id video -> scheda

  const recenti = (mappa, durata) => Object.fromEntries(Object.entries(mappa).filter(([, t]) => Date.now() - t < durata));
  const nomeCanale = (v) => BY.normalizza(v.canale) || v.canale;

  // Sostituisce i video trovati, oppure ne aggiunge altri quando stanno per finire.
  async function carica(aggiungi) {
    if (inCorso) return;
    inCorso = true;
    const { imp, visti } = ctx;
    const firma = firmaDi(imp);
    const presenti = aggiungi ? cache.video : [];
    let video = [];
    let errori = true;
    try {
      if (!feedCache || Date.now() - feedCache.quando > DURATA_FEED) {
        const [iscrizioni, cronologia] = await Promise.all([pagina('/feed/channels'), pagina('/feed/history')]);
        const guardati = estraiVideo(datiIniziali(cronologia));
        const idCanali = `${iscrizioni} ${cronologia}`.match(/UC[\w-]{22}/g) || [];
        feedCache = { quando: iscrizioni || cronologia ? Date.now() : 0, idCanali, guardati };
      }
      const { idCanali, guardati } = feedCache;
      const conosciuti = [
        ...idCanali,
        ...guardati.map(nomeCanale),
        ...Object.keys(canaliHome),
        ...presenti.map(nomeCanale),
        ...ignorati,
      ];

      // Punti di partenza: video guardati davvero, uno per canale.
      const finiti = guardati.slice(0, 60).filter((v) => v.percentuale >= 30);
      const base = finiti.length >= FONTI ? finiti : guardati.slice(0, 60);
      const unoPerCanale = [...new Map(mescola(base).map((v) => [nomeCanale(v), v])).values()];
      // Da un brano arrivano quasi solo brani: se la musica è limitata, al massimo uno come partenza.
      const brani = unoPerCanale.filter((v) => v.musica);
      const perCanale = (imp.maxMusica < 100 ? [...unoPerCanale.filter((v) => !v.musica), ...brani.slice(0, imp.maxMusica ? 1 : 0)] : unoPerCanale).map((v) => v.id);
      const locali = Object.keys(visti).filter((id) => visti[id] >= imp.sogliaVisto);
      const interessi = mescola(leggiInteressi(imp.interessi)).slice(0, FONTI / 2);
      const semi = (perCanale.length ? perCanale : mescola(locali)).slice(0, FONTI - interessi.length);

      const esiti = await Promise.allSettled([
        ...interessi.map(async (query) => {
          const [MESE, ANNO, SEMPRE] = ['EgQIBBAB', 'EgQIBRAB', 'EgIQAQ=='];
          // Il più vicino al limite scelto; dove ce n'è più d'uno si alterna a caso, per variare.
          const periodi = !imp.maxEta ? [ANNO, SEMPRE] : imp.maxEta > 30 ? [MESE, ANNO] : [MESE];
          const params = mescola(periodi)[0];
          return { video: estraiVideo(await api('search', { query, params })), correlati: false };
        }),
        ...semi.map(async (videoId) => ({ video: estraiVideo(await api('next', { videoId })), correlati: true })),
      ]);
      const liste = esiti.filter((e) => e.status === 'fulfilled').map((e) => e.value);
      // Se è YouTube a rifiutare (403, 429) insistere peggiora le cose: vale la pausa lunga.
      errori = esiti.some((e) => e.status === 'rejected' && !/^YouTube 4/.test(e.reason?.message));
      const videoNoti = new Set([...guardati, ...presenti].map((v) => v.id));
      const prova = (altri) => scegli(liste, { imp, visti, noti: new Set([...conosciuti, ...altri]), videoNoti });
      video = prova(Object.keys(recenti(proposti, MEMORIA_PROPOSTI)));
      // Finiti i canali mai proposti, meglio riproporne qualcuno che lasciare solo i consigli di YouTube.
      if (video.length < SCORTA && !aggiungi) video = prova([]);
    } catch (e) {
      console.warn('BetterTube:', e);
    }
    cache = {
      quando: aggiungi ? cache.quando : Date.now(),
      firma,
      video: [...presenti, ...video],
      esaurito: video.length ? 0 : Date.now() + (errori ? PAUSA_ERRORE : PAUSA),
    };
    inCorso = false;
    salva({ scoperta: cache });
    ctx.ridisegna();
  }

  const salva = (dati) => chrome.storage.local.set(dati).catch(() => {});

  function ignora(v) {
    ignorati = [...new Set([...ignorati, nomeCanale(v)])];
    // L'ultimo della lista prende il suo posto, così gli altri video non si spostano.
    const lista = cache.video;
    const i = lista.findIndex((x) => x.id === v.id);
    const ultimo = lista.pop();
    if (i >= 0 && i < lista.length) lista[i] = ultimo;
    salva({ ignorati, scoperta: cache });
    ctx.ridisegna();
  }

  // Segna come proposti solo i canali davvero comparsi sullo schermo.
  const osservatore = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((voci) => {
    for (const { isIntersecting, target } of voci) {
      if (!isIntersecting) continue;
      osservatore.unobserve(target);
      proposti[target.dataset.canale] = Date.now();
      clearTimeout(salvataggio);
      salvataggio = setTimeout(() => {
        proposti = recenti(proposti, MEMORIA_PROPOSTI);
        salva({ proposti });
      }, 1000);
    }
  }, { threshold: 0.5 });

  // ---- Interfaccia ----

  function crea(tag, classe, testo) {
    const el = document.createElement(tag);
    if (classe) el.className = classe;
    if (testo) el.textContent = testo;
    return el;
  }

  function scheda(v) {
    const el = crea('article', 'by-scheda');
    const foto = crea('a', 'by-foto');
    foto.href = `/watch?v=${v.id}`;
    foto.tabIndex = -1;
    const img = crea('img');
    // La copertina ufficiale: quella nei risultati a volte è un fotogramma. Se manca in grande, YouTube
    // risponde con un segnaposto largo 120 pixel.
    const piccola = () => {
      img.onload = img.onerror = null;
      img.src = `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`;
    };
    img.onerror = piccola;
    img.onload = () => img.naturalWidth <= 120 && piccola();
    img.src = `https://i.ytimg.com/vi/${v.id}/hq720.jpg`;
    img.alt = '';
    img.loading = 'lazy';
    foto.append(img, crea('span', 'by-durata', v.durata));
    const titolo = crea('a', 'by-titolo', v.titolo);
    titolo.href = foto.href;
    titolo.title = v.titolo;
    if (typeof TITOLI !== 'undefined') {
      TITOLI.cerca(v.id).then((t) => {
        if (!t || t === v.titolo) return;
        v.titolo = t;
        titolo.textContent = t;
        titolo.title = t;
      });
    }
    const linkCanale = (classe, testo) => {
      const el = crea(v.idCanale ? 'a' : 'span', classe, testo);
      if (v.idCanale) el.href = `/channel/${v.idCanale}`;
      return el;
    };
    const avatar = linkCanale('by-avatar');
    if (v.avatar) avatar.append(Object.assign(crea('img'), { src: v.avatar, alt: '', loading: 'lazy' }));
    if (v.idCanale) avatar.tabIndex = -1;
    const meta = crea('div', 'by-meta');
    const autore = crea('span', 'by-gruppo');
    autore.append(linkCanale('by-canale', v.canale));
    if (v.verificato) autore.append(icona('by-spunta', 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1.6 14.6-4.3-4.3 1.5-1.5 2.8 2.8 6-6 1.5 1.5-7.5 7.5Z'));
    const numeri = crea('span', 'by-gruppo');
    if (v.visteBrevi) numeri.append(icona('by-play', 'M6 4.2v15.6L19.5 12 6 4.2Z'), crea('span', 'by-viste', v.visteBrevi));
    if (v.data) numeri.append(crea('span', 'by-data', v.data));
    meta.append(autore, numeri);
    const testi = crea('div', 'by-testi');
    testi.append(titolo, meta);
    const riga = crea('div', 'by-riga');
    riga.append(avatar, testi);
    const togli = crea('button', 'by-togli', '✕');
    togli.title = `Don't suggest ${v.canale}`;
    togli.setAttribute('aria-label', togli.title);
    togli.addEventListener('click', () => ignora(v));
    el.append(foto, riga, togli);
    el.dataset.canale = nomeCanale(v);
    osservatore?.observe(el);
    return el;
  }

  function icona(classe, tracciato) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', classe);
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', tracciato);
    svg.append(path);
    return svg;
  }

  // YouTube aggiorna la griglia contando i suoi elementi: schede estranee in mezzo gli fanno sbagliare i conti,
  // lascia indietro i segnaposto di caricamento e lo scorrimento si blocca. Perciò le nostre stanno tutte in fondo
  // e solo `order` le fa comparire al loro posto: a parità di `order` viene prima il video di YouTube.
  // Le sezioni di YouTube (Shorts, notizie...) occupano una riga intera: YouTube le mette dove finisce una riga, ma tra
  // video nascosti e aggiunti lì la riga può essere a metà. Aspettano che si riempia, così non restano posti vuoti.
  function disponi(posti, griglia, attiva) {
    const figli = griglia ? [...griglia.children].filter((el) => !el.classList.contains('by-scheda')) : [];
    const sezioni = new Set(attiva ? figli.filter((el) => el.matches('ytd-rich-section-renderer') && el.checkVisibility()) : []);
    if (!griglia || (!posti.length && !sezioni.size)) {
      // Solo questa griglia: homepage e Iscrizioni restano entrambe nella pagina.
      for (const g of griglia ? [griglia].filter((x) => x.hasAttribute('data-by-mix')) : document.querySelectorAll('[data-by-mix]')) {
        g.removeAttribute('data-by-mix');
        for (const el of g.children) el.style.order = '';
      }
      return;
    }
    griglia.setAttribute('data-by-mix', '');

    // Tre valori di `order` per ogni elemento di YouTube: lui con i video nuovi che lo seguono, le sezioni che
    // aspettavano la fine della riga, i video nuovi rimasti dopo di loro.
    const ordini = new Map(figli.map((el, i) => [el, (i + 1) * 3]));
    const gruppi = new Map(); // `order` -> schede nostre
    posti.forEach(([nodo, el], i) => {
      const ordine = el ? ordini.get(el) : (i + 1) * 3;
      ordini.set(nodo, ordine);
      gruppi.set(ordine, [...(gruppi.get(ordine) || []), nodo]);
    });
    if (sezioni.size) {
      const perRiga = parseInt(getComputedStyle(griglia).getPropertyValue('--ytd-rich-grid-items-per-row'), 10) || 1;
      const visibili = new Set(figli.filter((el) => el.matches('ytd-rich-item-renderer') && el.checkVisibility()));
      const ultimo = Math.max(figli.length, posti.length);
      let inAttesa = [];
      let quanti = 0;
      for (let i = 0; i < ultimo; i++) {
        const ordine = (i + 1) * 3;
        if (sezioni.has(figli[i]) && quanti % perRiga) inAttesa.push(figli[i]);
        let spezzato = false;
        for (const nodo of [...(visibili.has(figli[i]) ? [figli[i]] : []), ...(gruppi.get(ordine) || [])]) {
          if (spezzato) ordini.set(nodo, ordine + 2);
          if (++quanti % perRiga || !inAttesa.length) continue;
          for (const el of inAttesa) ordini.set(el, ordine + 1);
          inAttesa = [];
          spezzato = true;
        }
      }
      // Righe finite prima di riempirsi: in fondo, ma sopra il segnaposto che carica altri video.
      const segnaposto = figli.find((el) => el.matches('ytd-continuation-item-renderer'));
      for (const el of inAttesa) ordini.set(el, segnaposto ? ordini.get(segnaposto) - 1 : ultimo * 3 + 1);
    }

    for (const el of figli) {
      const ordine = String(ordini.get(el));
      if (el.style.order !== ordine) el.style.order = ordine;
    }
    let seguente = null;
    for (const [nodo] of posti.toReversed()) {
      const ordine = String(ordini.get(nodo));
      if (nodo.style.order !== ordine) nodo.style.order = ordine;
      if (nodo.parentElement !== griglia || nodo.nextElementSibling !== seguente) griglia.insertBefore(nodo, seguente);
      seguente = nodo;
    }
  }

  // Chiamata da content.js a ogni cambiamento della homepage. `dopo` va chiamata per ogni video di YouTube mostrato,
  // con quanti video nuovi devono esserci fino a quel punto; `fine` toglie le schede rimaste senza posto.
  function prepara(contesto) {
    ctx = contesto;
    const { imp, visti, attiva, canali } = ctx;

    const sconosciuti = [...canali].filter((c) => !canaliHome[c]);
    if (sconosciuti.length) {
      canaliHome = recenti(canaliHome, MEMORIA_HOME);
      for (const c of sconosciuti) canaliHome[c] = Date.now();
      salva({ canaliHome });
    }

    if (!iniziato) {
      iniziato = true;
      // A ogni visita prima i video mai comparsi, poi gli altri. Quelli vecchi si cercano da capo.
      if (cache && Date.now() - cache.quando > DURATA_CACHE) cache = null;
      const giaProposto = (v) => !!proposti[nomeCanale(v)];
      if (cache) cache.video = [...cache.video.filter((v) => !giaProposto(v)), ...cache.video.filter(giaProposto)];
    }

    const pronti = attiva && cache
      ? cache.video.filter((v) => !ignorati.includes(nomeCanale(v)) && (!(imp.nascondiVisti && !(imp.tieniMusicaVista && v.musica)) || (visti[v.id] || 0) < imp.sogliaVisto) && !nomi(v.canale).some((n) => canali.has(n)))
      : [];
    const usati = new Set();
    const posti = []; // [scheda, video di YouTube che la precede o null]
    let mancano = false;

    function aggiungiFinoA(el, dovuti, filtro) {
      while (attiva && usati.size < dovuti) {
        const v = pronti.find((x) => !usati.has(x.id) && filtro(x, true) === null);
        if (!v) {
          mancano = true;
          return;
        }
        usati.add(v.id);
        if (!nodi.has(v.id)) nodi.set(v.id, scheda(v));
        posti.push([nodi.get(v.id), el]);
      }
    }

    return {
      dopo: aggiungiFinoA,
      soloNuovi(quanti, filtro) { aggiungiFinoA(null, quanti, filtro); },
      mancano: () => mancano,
      fine() {
        for (const [id, nodo] of nodi) {
          if (usati.has(id)) continue;
          nodo.remove();
          nodi.delete(id);
        }
        disponi(posti, posti[0]?.[1]?.parentElement || ctx.griglia, imp.attiva);
        clearTimeout(attesa);
        if (!attiva || inCorso) return;
        if (!cache) carica(false);
        else if (cache.firma !== firmaDi(imp)) attesa = setTimeout(carica, 1500, false); // l'utente sta scrivendo
        else if ((mancano || pronti.length - usati.size < SCORTA) && Date.now() > (cache.esaurito || 0)) carica(true);
      },
    };
  }

  function leggiMemoria(dati) {
    // Dopo l'avvio ogni scheda del browser tiene i suoi video, altrimenti cambierebbero sotto gli occhi.
    if ('scoperta' in dati && !iniziato) cache = dati.scoperta || null;
    if ('ignorati' in dati) ignorati = dati.ignorati || [];
    if ('proposti' in dati) proposti = dati.proposti || {};
    if ('canaliHome' in dati) canaliHome = dati.canaliHome || {};
  }

  return { prepara, disponi, leggiMemoria, api, pagina, estraiVideo, datiIniziali, leggiInteressi, scegli, secondi };
})();

if (typeof module !== 'undefined') module.exports = SCOPERTA;
