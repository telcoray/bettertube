const $ = (id) => document.getElementById(id);
const controlli = [...document.querySelectorAll('[data-imp]')];
let impostazioni;

const chiaviRegistro = async () => Object.keys(await chrome.storage.local.get(null)).filter((k) => k.startsWith('v:'));

function salva(modifica) {
  Object.assign(impostazioni, modifica);
  document.body.classList.toggle('spento', !impostazioni.attiva);
  return chrome.storage.local.set({ impostazioni });
}

async function mostraNascosti() {
  const [scheda] = await chrome.tabs.query({ active: true, currentWindow: true });
  // Fuori da YouTube, o in una scheda aperta prima dell'installazione, non risponde nessuno.
  const stato = scheda ? await chrome.tabs.sendMessage(scheda.id, 'stato').catch(() => null) : null;
  $('nascosti').replaceChildren();
  if (!stato?.home) {
    $('riepilogo').textContent = 'Hidden videos';
    $('nascosti').append(Object.assign(document.createElement('li'), { textContent: 'Open or reload the YouTube homepage to see them.' }));
    return;
  }
  $('riepilogo').textContent = `Hidden videos: ${stato.nascosti.length} of ${stato.totale}`;
  for (const n of stato.nascosti) {
    const li = document.createElement('li');
    const motivo = document.createElement('small');
    motivo.textContent = n.dettaglio;
    li.append(n.titolo, motivo);
    $('nascosti').append(li);
  }
}

async function mostraConteggio() {
  $('conteggio').textContent = `Videos recorded: ${(await chiaviRegistro()).length}.`;
}

(async () => {
  $('finestra').textContent = BY.FINESTRA;
  $('nome').textContent = chrome.runtime.getManifest().name;
  impostazioni = BY.completa((await chrome.storage.local.get('impostazioni')).impostazioni);
  document.body.classList.toggle('spento', !impostazioni.attiva);

  for (const c of controlli) {
    const nome = c.dataset.imp;
    const casella = c.type === 'checkbox';
    if (casella) c.checked = impostazioni[nome];
    else c.value = impostazioni[nome];
    c.addEventListener('change', async () => {
      await salva({ [nome]: casella ? c.checked : Number(c.value) });
      setTimeout(mostraNascosti, 200);
    });
  }

  $('argomenti').value = impostazioni.argomenti;
  $('argomenti').addEventListener('input', () => salva({ argomenti: $('argomenti').value }));

  $('interessi').value = impostazioni.interessi;
  $('interessi').addEventListener('input', () => salva({ interessi: $('interessi').value }));

  const { ignorati = [] } = await chrome.storage.local.get('ignorati');
  const mostraIgnorati = (quanti) => {
    $('ignorati').textContent = quanti ? `Channels you dismissed with ✕: ${quanti}.` : 'None. Click ✕ on a new channel to stop seeing it.';
    $('riammetti').hidden = !quanti;
  };
  mostraIgnorati(ignorati.length);
  $('riammetti').addEventListener('click', async () => {
    await chrome.storage.local.remove('ignorati');
    mostraIgnorati(0);
  });

  $('apri-argomenti').addEventListener('click', () => $('finestra-argomenti').showModal());

  const schede = [...document.querySelectorAll('[role="tab"]')];
  const mostra = (scelta) => {
    for (const s of schede) {
      s.setAttribute('aria-selected', s === scelta);
      s.tabIndex = s === scelta ? 0 : -1;
      $(s.getAttribute('aria-controls')).hidden = s !== scelta;
    }
  };
  schede.forEach((s, i) => {
    s.addEventListener('click', () => mostra(s));
    s.addEventListener('keydown', (e) => {
      const passo = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!passo) return;
      const altra = schede.at((i + passo) % schede.length);
      mostra(altra);
      altra.focus();
    });
  });

  let attesaSvuota = null;
  $('svuota').addEventListener('click', async () => {
    const btn = $('svuota');
    if (!attesaSvuota) {
      btn.textContent = 'Click again to clear';
      attesaSvuota = setTimeout(() => {
        attesaSvuota = null;
        btn.textContent = 'Clear log';
      }, 4000);
      return;
    }
    clearTimeout(attesaSvuota);
    attesaSvuota = null;
    btn.textContent = 'Clear log';
    await chrome.storage.local.remove(await chiaviRegistro());
    mostraConteggio();
  });

  mostraConteggio();
  mostraNascosti();
})();
