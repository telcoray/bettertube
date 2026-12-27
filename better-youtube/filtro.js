// Logica di scelta, senza dipendenze dalla pagina. Usata da content.js, popup.js e dai test.
const BY = (() => {
  // I limiti valgono ogni FINESTRA video mostrati: scorrendo, un canale può ricomparire.
  const FINESTRA = 42;
  // Se YouTube consiglia pochi canali, con la finestra intera a un certo punto non passerebbe più niente e la pagina
  // finirebbe lì. Se i limiti fermano molti più video di quanti ne passano (oltre due su tre) la finestra si accorcia, fino a questi minimi.
  const PAZIENZA = 8;
  const MINIMO_CANALE = 8;
  const MINIMO_TEMI = 20;
  const MINIMO_VISTE = 1000;

  const PREDEFINITE = {
    attiva: true,
    nascondiShorts: true,
    nascondiVisti: true,
    sogliaVisto: 50, // % di video guardata
    nascondiPocheViste: true, // sotto MINIMO_VISTE
    maxEta: 0, // giorni; 0 = nessun limite
    maxCanale: 1, // 0 = nessun limite
    maxArgomento: 2,
    maxMusica: 20, // % dei video mostrati; 100 = nessun limite, 0 = niente musica
    maxParola: 3,
    perRiga: 0, // 0 = decide YouTube
    titoliOriginali: false, // in homepage; in "New channels" lo sono sempre
    quotaNuovi: 50, // % di video da canali nuovi, mischiati agli altri; 0 = nessuno
    interessi: '', // uno per riga
    argomenti: [
      'Focus & relax: focus music, music for focus, deep focus, focus, concentrazione, concentration, study music, musica per studiare, deep work, lofi, lo fi, binaural, white noise, brown noise, rumore bianco, ambient music, relaxing music, musica rilassante, sleep music, rain sounds',
      'Podcast: podcast',
    ].join('\n'),
  };

  const PAROLE_MUSICA = 'official video, official music video, official audio, video ufficiale, lyrics, lyric video, visualizer, full album, remix, dj set, playlist';

  // Parole troppo comuni per indicare un argomento.
  const COMUNI = new Set(`
    della delle dello degli dell dalla dalle dallo dagli dall nella nelle nello negli nell sulla sulle sullo sugli sull
    alla alle allo agli questo questa questi queste quello quella quelli quelle quel come cosa cose quando dove perche
    sono siamo siete hanno abbiamo avete aveva essere avere fare fatto stato stata stati state anche ancora sempre mai
    piu meno molto molti molte troppo tutto tutti tutta tutte ogni solo senza dopo prima contro verso fino tra con per
    non che chi una uno due tre quattro cinque dieci mio mia miei tuo tua tuoi suo sua suoi loro nostro vostro
    ecco parte puntata episodio anno anni giorno giorni oggi ieri ora adesso volta volte mondo vita vero vera
    nuovo nuova nuovi nuove migliore migliori peggiore grande grandi video ufficiale completo italiano italiana italia
    provo provato devi devo puoi posso vuoi voglio ecco invece mentre quanto quanti quale quali
    this that these those with without from into about after before what when where which while your yours their there
    they them then than have having been being were will would could should does doing done just only more most much
    many some every never ever over under still also very here how why who the and for are you was not all can get got
    make made making best worst new first last next real full official episode part year years days hours minutes
    time world life people thing things like need know want tried trying using
  `.trim().split(/\s+/));

  // Impostazioni salvate + predefinite. Traduce i nomi degli argomenti salvati dalla versione 0.1.
  function completa(salvate) {
    const imp = { ...PREDEFINITE, ...salvate };
    // Fino alla 0.8 i canali nuovi stavano in una sezione, che si poteva spegnere.
    if (imp.mostraNuovi === false && salvate.quotaNuovi === undefined) imp.quotaNuovi = 0;
    delete imp.mostraNuovi;
    delete imp.righeNuovi;
    imp.argomenti = imp.argomenti.replace(/^Focus e relax:/m, 'Focus & relax:').replace(/^Musica:/m, 'Music:');
    // Fino alla 0.4 la musica era un argomento: ora ha un limite suo. Una riga modificata a mano resta.
    imp.argomenti = imp.argomenti.split('\n').filter((r) => r.trim() !== `Music: ${PAROLE_MUSICA}`).join('\n');
    return imp;
  }

  const normalizza = (testo) =>
    (testo || '')
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();

  // "670 visualizzazioni" -> 670, "No views" -> 0. Ritorna null se non è un numero di visualizzazioni
  // o se è abbreviato ("3,5K", "158 mila"), quindi di sicuro non sotto le mille.
  function leggiViste(testo) {
    const t = (testo || '').trim();
    if (/^(nessuna visualizzazione|no views)$/i.test(t)) return 0;
    const m = t.match(/^(\d[\d.,\s]*)(?:visualizzazion[ei]|views?)?$/i);
    return m ? Number(m[1].replace(/\D/g, '')) : null;
  }

  // "3 settimane fa", "4 gg fa", "Streamed 2 days ago" -> età minima in giorni; null se non è una data.
  // YouTube arrotonda per difetto: "1 mese fa" vuol dire tra 30 e 59 giorni.
  const UNITA = [
    [/^(giorn|gg|g$|day|d$)/, 1],
    [/^(settiman|sett|week|wk|w$)/, 7],
    [/^(mes[ei]|month|mo$|mos$)/, 30],
    [/^(ann[oi]|year|yr|y$)/, 365],
    [/^(second|sec|minut|min|or[ae]|hour|hr|h$|m$|s$)/, 0],
  ];
  function leggiEta(testo) {
    const m = (testo || '').toLowerCase().match(/(\d+)\s*([a-z]+)\.?\s+(?:fa|ago)\s*$/);
    const unita = m && UNITA.find(([re]) => re.test(m[2]));
    return unita ? Number(m[1]) * unita[1] : null;
  }

  // Una riga per argomento: "Nome: parola, frase, parola"
  function leggiArgomenti(testo) {
    return (testo || '')
      .split('\n')
      .map((riga) => {
        const i = riga.indexOf(':');
        const nome = (i < 0 ? riga : riga.slice(0, i)).trim();
        const parole = (i < 0 ? riga : riga.slice(i + 1)).split(',').map(normalizza).filter(Boolean);
        return { nome, parole };
      })
      .filter((a) => a.nome && a.parole.length);
  }

  const frasiMusica = PAROLE_MUSICA.split(', ');
  function sembraMusica(titolo) {
    const t = ` ${normalizza(titolo)} `;
    return frasiMusica.some((f) => t.includes(` ${f} `));
  }

  // Col 20% serve un brano ogni 5 video: prima di ognuno devono essercene 4 senza musica.
  // Così la quota è rispettata in ogni punto della pagina, non solo in media.
  function musicaAmmessa(precedenti, massimo) {
    if (massimo >= 100) return true;
    if (massimo <= 0) return false;
    const distanza = Math.ceil(100 / massimo) - 1;
    return precedenti.length >= distanza && !precedenti.slice(precedenti.length - distanza).some(Boolean);
  }

  function paroleChiave(titolo) {
    const parole = normalizza(titolo).split(' ');
    return [...new Set(parole.filter((p) => p.length >= 4 && !/^\d+$/.test(p) && !COMUNI.has(p)))];
  }

  // Crea una funzione da chiamare su ogni scheda, in ordine di pagina:
  // { id, titolo, canale, percentuale, viste, eta, musica, interesse } -> null (mostra) o { tipo, dettaglio } (nascondi).
  // Tiene il conto di ciò che ha lasciato passare. visti: { id: percentuale massima guardata }.
  // `interesse`: trovato cercando un interesse dell'utente, quindi argomento e parole non vanno limitati.
  function creaFiltro(imp, visti = {}, { limitaArgomenti = true } = {}) {
    if (!imp.attiva) return () => null;
    const argomenti = leggiArgomenti(imp.argomenti);
    const conMusica = []; // per ogni video mostrato, se è un brano
    let finestra = FINESTRA;
    let ingorgo = 0; // +1 per ogni video fermato dai limiti, -2 per ogni video passato
    const presenti = new Set(); // id dei video mostrati
    const mostrati = []; // un insieme di chiavi per ogni video mostrato

    // `candidato`: un video dei canali nuovi, di cui si prova se può stare qui. Se non può non conta come fermato.
    return (s, candidato = false) => {
      if (s.id && presenti.has(s.id)) return { tipo: 'doppio', dettaglio: 'already on this page' };

      const percentuale = Math.max(s.percentuale || 0, visti[s.id] || 0);
      if (imp.nascondiVisti && percentuale >= imp.sogliaVisto) {
        return { tipo: 'visto', dettaglio: `already watched (${Math.round(percentuale)}%)` };
      }

      if (imp.nascondiPocheViste && s.viste != null && s.viste < MINIMO_VISTE) {
        return { tipo: 'viste', dettaglio: `under 1K views (${s.viste})` };
      }

      if (imp.maxEta && s.eta != null && s.eta >= imp.maxEta) {
        return { tipo: 'data', dettaglio: `too old (${s.eta < 365 ? `${s.eta}+ days` : `${Math.floor(s.eta / 365)}+ years`})` };
      }

      if (limitaArgomenti && s.musica && !musicaAmmessa(conMusica, imp.maxMusica)) {
        return { tipo: 'musica', dettaglio: imp.maxMusica ? `music: over ${imp.maxMusica}% of videos` : 'music' };
      }

      const chiavi = [];
      const canale = normalizza(s.canale) || (s.canale || '').trim();
      if (canale && imp.maxCanale) {
        chiavi.push({ k: `c:${canale}`, max: imp.maxCanale, tipo: 'canale', dettaglio: `channel: ${s.canale}` });
      }
      if (limitaArgomenti && !s.interesse) {
        if (imp.maxArgomento) {
          const testo = ` ${normalizza(`${s.titolo} ${s.canale || ''}`)} `;
          for (const a of argomenti) {
            if (a.parole.some((p) => testo.includes(` ${p} `))) {
              chiavi.push({ k: `a:${a.nome}`, max: imp.maxArgomento, tipo: 'argomento', dettaglio: `topic: ${a.nome}` });
            }
          }
        }
        if (imp.maxParola) {
          for (const p of paroleChiave(s.titolo)) {
            chiavi.push({ k: `p:${p}`, max: imp.maxParola, tipo: 'argomento', dettaglio: `repeated word: ${p}` });
          }
        }
      }

      const superata = chiavi.find((c) => {
        const minimo = c.tipo === 'canale' ? MINIMO_CANALE : MINIMO_TEMI;
        const recenti = mostrati.slice(-(Math.max(finestra, minimo) - 1));
        return recenti.filter((m) => m.has(c.k)).length >= c.max;
      });
      if (superata) {
        if (!candidato && ++ingorgo > PAZIENZA) finestra = Math.max(MINIMO_CANALE, finestra - 2);
        return { tipo: superata.tipo, dettaglio: superata.dettaglio };
      }
      if (!candidato) ingorgo = Math.max(0, ingorgo - 2);
      if (s.id) presenti.add(s.id);
      conMusica.push(!!s.musica);
      mostrati.push(new Set(chiavi.map((c) => c.k)));
      return null;
    };
  }

  const decidi = (schede, imp, visti, opzioni) => {
    const filtro = creaFiltro(imp, visti, opzioni);
    return schede.map((s) => filtro(s));
  };

  return { FINESTRA, PREDEFINITE, completa, normalizza, leggiViste, leggiEta, leggiArgomenti, sembraMusica, musicaAmmessa, paroleChiave, creaFiltro, decidi };
})();

if (typeof module !== 'undefined') module.exports = BY;
