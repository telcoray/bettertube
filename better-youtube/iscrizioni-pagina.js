// Gira nella pagina, non nell'ambiente isolato dell'estensione: solo da qui si leggono i dati del menu di YouTube.
// Riordina i canali dentro "Iscrizioni" e lascia che sia YouTube a disegnarli. Le date arrivano da iscrizioni.js.
(() => {
  const SEZIONE = 'ytd-guide-collapsible-section-entry-renderer';
  let ultimi = null; // id o nome del canale -> quando è uscito l'ultimo video; null = ordine di YouTube
  const originali = new WeakMap(); // dati riordinati -> dati di YouTube

  const canale = (voce) => {
    const id = voce.guideEntryRenderer?.navigationEndpoint?.browseEndpoint?.browseId;
    return id?.startsWith('UC') ? id : null;
  };
  const nome = (voce) => {
    const t = voce.guideEntryRenderer.formattedTitle;
    return (t?.simpleText || t?.runs?.map((r) => r.text).join('') || '').trim();
  };

  // I canali si scambiano di posto tra loro, anche con quelli sotto "Mostra altro"; le altre voci restano dove sono.
  function riordina(voci) {
    const tutte = voci.flatMap((v) => v.guideCollapsibleEntryRenderer?.expandableItems || [v]);
    const quando = (v) => ultimi[canale(v)] || ultimi[nome(v)] || 0;
    const canali = tutte.filter(canale).sort((a, b) => quando(b) - quando(a));
    const prossima = (v) => (canale(v) ? canali.shift() : v);
    return voci.map((v) => {
      const altre = v.guideCollapsibleEntryRenderer;
      return altre ? { ...v, guideCollapsibleEntryRenderer: { ...altre, expandableItems: (altre.expandableItems || []).map(prossima) } } : prossima(v);
    });
  }

  const ordine = (dati) => dati.sectionItems.flatMap((v) => v.guideCollapsibleEntryRenderer?.expandableItems || [v]).map(canale).join();

  function applica() {
    let trovata = false;
    for (const el of document.querySelectorAll(SEZIONE)) {
      const dati = el.data;
      if (!dati?.sectionItems || dati.headerEntry?.guideEntryRenderer?.navigationEndpoint?.browseEndpoint?.browseId !== 'FEsubscriptions') continue;
      trovata = true;
      const base = originali.get(dati) || dati;
      const nuovi = ultimi ? { ...base, sectionItems: riordina(base.sectionItems) } : base;
      if (ordine(nuovi) === ordine(dati)) continue;
      if (ultimi) originali.set(nuovi, base);
      // La sezione resta aperta o chiusa com'è adesso.
      const bottone = el.querySelector('#expander-collapser-button');
      const aperta = bottone?.getAttribute('aria-expanded');
      // Cambiando i dati con "Mostra altro" aperto, YouTube lascerebbe vuoto l'elenco sotto: si chiude e si riapre.
      const altri = () => el.querySelector('ytd-guide-collapsible-entry-renderer');
      const estesi = altri()?.hasAttribute('expanded');
      if (estesi) altri().querySelector('#collapser-item a')?.click();
      el.data = nuovi;
      if (estesi) altri()?.querySelector('#expander-item a')?.click();
      if (aperta && bottone.getAttribute('aria-expanded') !== aperta) bottone.click();
    }
    // iscrizioni.js cerca le date solo se il menu c'è, e solo se sono vecchie.
    if (trovata) document.dispatchEvent(new CustomEvent('bettertube-menu'));
  }

  document.addEventListener('bettertube-iscrizioni', (e) => {
    ultimi = JSON.parse(e.detail);
    applica();
  });
  document.addEventListener('yt-navigate-finish', applica);
  // YouTube crea il menu la prima volta che si apre.
  new MutationObserver((cambi) => {
    if (cambi.some((c) => [...c.addedNodes].some((n) => n.localName === SEZIONE || n.localName === 'ytd-guide-renderer'))) applica();
  }).observe(document, { childList: true, subtree: true });
})();
