// Carica l'estensione vera in un browser temporaneo e le serve una finta homepage su youtube.com.
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';

const exe = process.argv[2], ext = resolve(process.argv[3]), parte = process.argv[4], out = process.argv[5];
const card = (id, t, c, pct, viste = '75 Mln', data = '') => `<ytd-rich-item-renderer class="ytdRichItemRendererHost" id="${id}"><yt-lockup-view-model><a href="/watch?v=${id}" class="ytLockupViewModelContentImage">img${pct ? `<div class="ytThumbnailOverlayProgressBarHostWatchedProgressBar"><div class="ytThumbnailOverlayProgressBarHostWatchedProgressBarSegment" style="width:${pct}%"></div></div>` : ''}</a><h3 title="${t}"><a href="/watch?v=${id}"><span>${t}</span></a></h3><yt-content-metadata-view-model><div class="ytContentMetadataViewModelMetadataRow"><span class="ytAttributedStringHost ytContentMetadataViewModelMetadataText">${c}</span></div><div class="ytContentMetadataViewModelMetadataRow"><span class="ytContentMetadataViewModelMetadataText">${viste}</span>${data && `<span class="ytContentMetadataViewModelMetadataText" aria-label="${data}">x</span>`}</div></yt-content-metadata-view-model></yt-lockup-view-model></ytd-rich-item-renderer>`;
const shorts = `<ytd-rich-section-renderer id="shelf"><ytd-rich-shelf-renderer><ytd-rich-item-renderer><a href="/shorts/abc">s</a></ytd-rich-item-renderer></ytd-rich-shelf-renderer></ytd-rich-section-renderer>`;
const home = `<!doctype html><html lang=it><meta charset=utf-8><style>ytd-rich-grid-renderer{display:flex;flex-direction:column}#contents{display:flex;flex-wrap:wrap}ytd-rich-item-renderer{width:calc(100%/var(--ytd-rich-grid-items-per-row) - 16px)}</style><body><ytd-browse page-subtype="home"><ytd-rich-grid-renderer style="--ytd-rich-grid-items-per-row: 3"><div id="header"><button role="tab" aria-selected="true">Tutti</button><button role="tab" aria-selected="false" id="chip2">Musica</button></div><div id="contents">${[
  card('a1', 'Ricetta carbonara', 'Cuoco'), card('a2', 'Ricetta amatriciana', 'Cuoco'),
  card('b1', 'Storia di Roma', 'Storico', 80), card('b2', 'Viaggio in Giappone', 'Viaggi', 20),
  card('f1', 'Deep Focus 3 ore', 'M1'), card('f2', 'Lo-Fi beats', 'M2'), card('f3', 'Study Music notte', 'M3'),
  shorts, card('z1', 'Scacchi per tutti', 'Scacchista')].join('')}</div></ytd-rich-grid-renderer></ytd-browse></body>`;
const wav = Buffer.alloc(44 + 80000, 128); // 10 secondi di silenzio, 8 kHz 8 bit
wav.write('RIFF', 0); wav.writeUInt32LE(80036, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(8000, 24); wav.writeUInt32LE(8000, 28); wav.writeUInt16LE(1, 32); wav.writeUInt16LE(8, 34); wav.write('data', 36); wav.writeUInt32LE(80000, 40);
const watch = (id) => `<!doctype html><body><ytd-watch-flexy video-id="${id}"><div id="movie_player"><video muted autoplay src="data:audio/wav;base64,${wav.toString('base64')}"></video></div></ytd-watch-flexy><script>const v=document.querySelector('video');v.onloadedmetadata=()=>{v.currentTime=4}</script></body>`;

// Dati finti per la sezione "New channels"
const uc = (x) => 'UC' + x.padEnd(22, '0');
const ric = (id, titolo, canale, { durata = '12:00', data = '2 mesi fa', viste = '40.603 visualizzazioni', ch = uc(id) } = {}) => ({ videoRenderer: { videoId: id, title: { runs: [{ text: titolo }] }, ownerText: { runs: [{ text: canale, navigationEndpoint: { browseEndpoint: { browseId: ch } } }] }, lengthText: { simpleText: durata }, viewCountText: { simpleText: viste }, ownerBadges: [{ metadataBadgeRenderer: { style: 'BADGE_STYLE_TYPE_VERIFIED' } }], shortViewCountText: { simpleText: '40K' }, publishedTimeText: { simpleText: data } } });
const lock = (id, titolo, canale, pct, musica) => ({ lockupViewModel: { contentId: id, contentType: 'LOCKUP_CONTENT_TYPE_VIDEO', contentImage: { thumbnailViewModel: { overlays: [{ thumbnailBottomOverlayViewModel: { badges: [{ thumbnailBadgeViewModel: { text: '22:26', icon: musica ? { sources: [{ clientResource: { imageName: 'MUSIC' } }] } : undefined } }], progressBar: pct ? { thumbnailOverlayProgressBarViewModel: { startPercent: pct } } : undefined } }] } }, metadata: { lockupMetadataViewModel: { title: { content: titolo }, metadata: { contentMetadataViewModel: { metadataRows: [{ metadataParts: [{ text: { content: canale } }] }, { metadataParts: [{ text: { content: '158K' }, accessibilityLabel: '158 mila visualizzazioni' }] }] } } } } } });
const pag = (o) => `<html><script>var ytInitialData = ${JSON.stringify(o)};</script></html>`;
const chiamate = [], etichette = []; let feed = [], finti = 0, scorta = Infinity;
const veri = ['vero', 'griglia', 'blocco', 'rotella', 'cento'].includes(parte);
const cronologia = veri ? [['HPW3ZLW9ptQ', 'Nightcrawler', 'Gabriel', 1], ['e1G86lhKL18', 'Avoid', 'Lil Peep', 1], ['LiXIoqGXfh8', 'Timeless', 'The Weeknd', 1], ['RtqDDgEmxf4', 'Sippin', 'TRILLPHONK', 1], ['9OdHivIj2gM', 'Chat', 'Streamer'], ['hUYP14z7zOQ', 'Videogiochi', 'MrBeast'], ['DZ1jyoKirY4', 'Bambina', 'Lollo Reactions'], ['HoCQm6SBQ88', 'Video 57', 'Fish Over Chicks Woodworking']] : [['h1', 'Visto', 'CanaleCronologia'], ['h2', 'Visto', 'Cronaca'], ['m1', 'Brano', 'Cantante A', 1], ['m2', 'Brano', 'Cantante B', 1], ['m3', 'Brano', 'Cantante C', 1]];
function finta(u, corpo) {
  if (u.pathname === '/feed/channels') return pag({ a: [{ channelRenderer: { channelId: uc('iscritto') } }] });
  if (u.pathname === '/feed/subscriptions') { chiamate.push(['feed']); return pag({ a: feed }); }
  if (u.pathname === '/feed/history') return pag({ a: cronologia.map(([i, t, c, m]) => lock(i, t, c, 90, m)) });
  if (u.pathname === '/oembed') { const v = new URL(u.searchParams.get('url')).searchParams.get('v'); return ['ok2', 'z1'].includes(v) ? '' : JSON.stringify({ title: v === 'a1' ? 'Ricetta carbonara' : 'Orig ' + v }); }
  if (u.pathname === '/youtubei/v1/player') return JSON.stringify(corpo.videoId === 'ok2' ? { videoDetails: { title: 'Dal player ok2' } } : {});
  if (u.searchParams.has('fields')) { etichette.push(corpo.videoId); const aiuto = { b2: 15447836, ok1: 15447836, a1: 15569972 }[corpo.videoId]; return JSON.stringify({ engagementPanels: [aiuto ? { howThisWasMadeSectionViewModel: { url: `//support.google.com/youtube/answer/${aiuto}?hl=it` } } : {}] }); }
  if (u.pathname.startsWith('/youtubei/v1/')) chiamate.push([u.pathname.split('/').pop(), corpo.query || corpo.videoId]);
  // Sulla griglia vera i video nuovi sono finti, per non tempestare YouTube di richieste a ogni prova.
  if (veri && parte !== 'vero' && /\/(search|next)$/.test(u.pathname)) return JSON.stringify(Array.from({ length: finti < scorta ? 20 : 0 }, () => { const x = 'nv' + ++finti; return ric(x, 'Titolo di prova ' + x, 'Canale ' + x); }));
  if (u.pathname === '/youtubei/v1/search') return JSON.stringify([
    ric('s1', 'Scacchi iscritto', 'Iscritto', { ch: uc('iscritto') }), ric('s2', 'Scacchi home', 'Viaggi'), ric('s3', 'Breve', 'Corto', { durata: '0:40' }),
    ric('s4', 'Nessuno', 'Vuoto', { viste: '12 visualizzazioni' }), ric('s5', 'Dalla cronologia', 'CanaleCronologia'),
    ric('s6', 'Collaborazione', 'Ospite e Viaggi'), ric('ok1', 'Aperture', 'Nuovo Uno'), ric('ok2', 'Finali', 'Nuovo Due', { data: '5 giorni fa' }), ric('dup', 'Altro', 'Nuovo Due')]);
  if (u.pathname === '/youtubei/v1/next') return JSON.stringify([lock('ok3', 'Correlato', 'Nuovo Tre'), lock('h1', 'Visto', 'Altro nome'), ...[1, 2, 3, 4].map((i) => lock(corpo.videoId + 'mu' + i, 'Titolo' + 'abcd'[i - 1] + corpo.videoId, 'Artista ' + corpo.videoId + i, 0, true)), ...[1, 2, 3].map((i) => lock('fo' + i, 'Deep focus ' + i, 'Focus ' + i))]);
  return '';
}

const p = spawn(exe, ['--headless=new', '--remote-debugging-pipe', '--enable-unsafe-extension-debugging', '--no-first-run', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'by-'))}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
let n = 0, buf = ''; const wait = new Map(); const errors = [];
p.stdio[4].on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\0')) >= 0) { const m = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1); if (m.id) { const [ok, ko] = wait.get(m.id); m.error ? ko(new Error(m.error.message)) : ok(m.result); } else ev(m); } });
const send = (method, params = {}, sessionId) => new Promise((ok, ko) => { wait.set(++n, [ok, ko]); p.stdio[3].write(JSON.stringify({ id: n, method, params, sessionId }) + '\0'); });
// YouTube comprime alcune sue richieste: non sono JSON e qui non servono.
const leggiCorpo = (testo) => { try { return JSON.parse(testo || '{}'); } catch { return {}; } };
function ev(m) {
  if (process.env.RETE && m.method === 'Network.responseReceived' && /youtubei|oembed|feed\//.test(m.params.response.url)) console.log(Math.round(performance.now()), m.params.response.status, m.params.response.url.replace('https://www.youtube.com', '').slice(0, 70));
  if (process.env.RETE && m.method === 'Network.loadingFailed') console.log(Math.round(performance.now()), 'fallita', m.params.errorText);
  if (process.env.RETE && m.method === 'Runtime.consoleAPICalled' && m.params.args.some((x) => /BetterTube/.test(x.value))) console.log('console', m.params.args.map((x) => x.value || x.description).join(' '));
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  if (m.method === 'Fetch.requestPaused') { const u = new URL(m.params.request.url); if (parte === 'vero' && /^\/(youtubei\/|oembed)/.test(u.pathname)) { chiamate.push(u.pathname); return send('Fetch.continueRequest', { requestId: m.params.requestId }, m.sessionId); } const b = u.pathname === '/' ? home : u.pathname === '/watch' ? watch(u.searchParams.get('finto') || u.searchParams.get('v')) : finta(u, leggiCorpo(m.params.request.postData)); send('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value: 'text/html' }], body: Buffer.from(b).toString('base64') }, m.sessionId); }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const open = async () => { const { targetId } = await send('Target.createTarget', { url: 'about:blank' }); const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }); await send('Runtime.enable', {}, sessionId); await send('Page.enable', {}, sessionId); return sessionId; };
const ev1 = async (s, expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, s); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; };
const visibili = (s) => ev1(s, `[...document.querySelectorAll('#contents > *:not(article)')].filter(e=>getComputedStyle(e).display!=='none').map(e=>e.id).join(' ')`);
let code = 0;
try {
  const { id } = await send('Extensions.loadUnpacked', { path: ext });
  const s = await open();
  await send('Fetch.enable', { patterns: [{ urlPattern: 'https://www.youtube.com/*' }] }, s);
  const go = async (u) => { await send('Page.navigate', { url: u }, s); await sleep(300); };
  const check = async (nome, atteso) => { for (let i = 0; i < 30 && await visibili(s) !== atteso; i++) await sleep(100); await sleep(150); assert.equal(await visibili(s), atteso, nome); console.log('ok', nome); };
  const imposta = (dove, x) => ev1(dove, `chrome.storage.local.get('impostazioni').then(d=>chrome.storage.local.set({impostazioni:{...d.impostazioni,...${JSON.stringify(x)}}}))`);
  const pannello = async () => { const x = await open(); await send('Page.navigate', { url: `chrome-extension://${id}/popup.html` }, x); await sleep(400); return x; };
  if (['filtri', 'registro', 'pannello'].includes(parte)) { await imposta(await pannello(), { quotaNuovi: 0, nascondiAI: false }); await send('Page.bringToFront', {}, s); }
  if (parte === 'filtri') {
  await go('https://www.youtube.com/');
  await check('visti, Shorts, canale, argomento', 'a1 b2 f1 f2 z1');
  await ev1(s, `document.getElementById('chip2').setAttribute('aria-selected','true');document.querySelector('[role=tab]').setAttribute('aria-selected','false')`); await sleep(200);
  await check('filtro YouTube: argomento non limitato', 'a1 b2 f1 f2 f3 z1');
  await go('https://www.youtube.com/');
  await ev1(s, `document.querySelector('#contents').insertAdjacentHTML('beforeend', ${JSON.stringify(card('n1', 'Pasta al forno', 'Cuoco') + card('n2', 'Astronomia base', 'Stelle'))})`); await sleep(200);
  await check('schede caricate scorrendo', 'a1 b2 f1 f2 z1 n2');
  const extra = [['v1', '670'], ['v2', '999 visualizzazioni'], ['v3', '1.000 visualizzazioni'], ['v4', '3,5K'], ['v5', '158 mila visualizzazioni'], ['v6', 'Nessuna visualizzazione'], ['v7', '12 spettatori']];
  const nota = (id, i, link = '') => card(id, 'brano' + 'abcdefghijklmnopqrst'[i] + 'zz', 'Band ' + id).replaceAll('v=' + id + '"', 'v=' + id + link + '"').replace('>img', '>img<yt-thumbnail-badge-view-model><svg></svg>3:20</yt-thumbnail-badge-view-model>');
  const tante = Array.from({ length: 20 }, (_, i) => nota('m' + i, i, i % 2 ? '&list=RDx&start_radio=1' : '') + (i % 2 ? card('t' + i, 'tema' + 'abcdefghijklmnopqrst'[i] + 'qq', 'Autore ' + i) : '')).join('') + Array.from({ length: 20 }, (_, i) => card('u' + i, 'altro' + 'abcdefghijklmnopqrst'[i] + 'kk', 'Persona ' + i) + nota('q' + i, i)).join('');
  await ev1(s, `document.querySelector('#contents').innerHTML = ${JSON.stringify(tante)}`); await sleep(600);
  const vis = (await visibili(s)).split(' '); const brani = vis.map((x) => /^[mq]/.test(x));
  brani.forEach((_, i) => assert.ok(brani.slice(0, i + 1).filter(Boolean).length <= 0.2 * (i + 1), 'quota superata al video ' + (i + 1)));
  assert.equal(vis.length - brani.filter(Boolean).length, 30); assert.ok(brani.filter(Boolean).length >= 6);
  console.log(`ok musica in homepage: ${brani.filter(Boolean).length} brani su ${vis.length}, mai oltre il 20%`);
  await go('https://www.youtube.com/'); await ev1(s, `document.querySelector('#contents').insertAdjacentHTML('beforeend', ${JSON.stringify(card('n1', 'Pasta al forno', 'Cuoco') + card('n2', 'Astronomia base', 'Stelle'))})`);
  await ev1(s, `document.querySelector('#contents').insertAdjacentHTML('beforeend', ${JSON.stringify(extra.map(([i, v], n) => card(i, 'xyz' + n, n === 3 ? '883' : 'Canale ' + i, 0, v)).join(''))})`);
  await check('sotto 1K visualizzazioni', 'a1 b2 f1 f2 z1 n2 v3 v4 v5 v7');

  }
  const attendi = async (js, ms = 8000) => { for (let i = 0; i < ms / 100; i++) { const v = await ev1(s, js); if (v) return v; await sleep(100); } throw new Error('tempo scaduto: ' + js + ' | ' + await ev1(s, `[...document.querySelectorAll('.by-scheda')].map(e=>e.innerText).join(' / ')`)); };
  const nuovi = `[...document.querySelectorAll('.by-scheda .by-canale')].map(e=>e.textContent).sort().join(', ')`;
  // y = video di YouTube, n = canale nuovo, m = canale nuovo con un brano
  const sequenza = () => ev1(s, `[...document.querySelectorAll('#contents > *')].filter(e=>e.matches('article,ytd-rich-item-renderer')&&getComputedStyle(e).display!=='none').sort((a,b)=>getComputedStyle(a).order-getComputedStyle(b).order).map(e=>e.tagName!=='ARTICLE'?'y':/Artista/.test(e.innerText)?'m':'n').join('')`);
  const quota = (seq, max) => [...seq].forEach((_, i) => assert.ok(seq.slice(0, i + 1).replace(/[^m]/g, '').length <= max * (i + 1), 'troppa musica: ' + seq));
  if (parte === 'ai') {
  // b2 e ok1 hanno l'etichetta AI, a1 solo quella del doppiaggio automatico, t1 lo dice nel titolo.
  const pop = await pannello(); await imposta(pop, { quotaNuovi: 0 });
  await go('https://www.youtube.com/'); await send('Page.bringToFront', {}, s);
  await check('etichetta AI nascosta, doppiaggio automatico no', 'a1 f1 f2 z1');
  await ev1(s, `document.querySelector('#contents').insertAdjacentHTML('beforeend', ${JSON.stringify(card('t1', 'Un gatto astronauta (AI-Generated)', 'Gatti') + card('t2', 'Omaggio ai film muti', 'Cinema'))})`);
  await check('titolo che lo dichiara', 'a1 f1 f2 z1 t2');
  assert.equal(etichette.length, new Set(etichette).size); assert.ok(!etichette.includes('t1'));
  await sleep(1300); const finora = etichette.length; await go('https://www.youtube.com/'); await check('dopo il ricaricamento', 'a1 f1 f2 z1'); assert.equal(etichette.length, finora); console.log('ok ogni video chiesto una volta sola:', finora);
  await imposta(pop, { nascondiAI: false }); await check('filtro spento', 'a1 b2 f1 f2 z1');
  // I canali nuovi escono in ordine casuale: servono posti per tutti, altrimenti ok1 può non essere mai scelto.
  await ev1(s, `document.querySelector('#contents').insertAdjacentHTML('beforeend', ${JSON.stringify(Array.from({ length: 12 }, (_, i) => card('w' + i, 'posto' + 'abcdefghijkl'[i] + 'xx', 'Autore ' + i)).join(''))})`);
  await imposta(pop, { nascondiAI: true, quotaNuovi: 50, interessi: 'scacchi' }); for (let i = 0; i < 80 && !etichette.includes('ok1'); i++) await sleep(100); await attendi(`/Nuovo/.test(${nuovi})&&!/Nuovo Uno/.test(${nuovi})`); await sleep(500);
  assert.doesNotMatch(await ev1(s, nuovi), /Nuovo Uno/); assert.ok(etichette.includes('ok1')); console.log('ok anche nei canali nuovi:', await ev1(s, nuovi));
  }
  if (parte === 'nuovi') {
  const pop = await pannello(); await imposta(pop, { interessi: 'scacchi', nascondiAI: false });
  await go('https://www.youtube.com/'); await send('Page.bringToFront', {}, s);
  await attendi(nuovi); await sleep(1500);
  const seq = await sequenza(); assert.match(seq, /^(y[nm])+y?$/); quota(seq, 0.2); console.log('ok metà e metà, alternati:', seq);
  const primi = await ev1(s, nuovi); assert.doesNotMatch(primi, /Iscritto|Viaggi|Corto|Vuoto|CanaleCronologia|Ospite/); console.log('ok solo canali nuovi:', primi);
  const focus = await ev1(s, `[...document.querySelectorAll('#contents > *')].filter(e=>getComputedStyle(e).display!=='none'&&/^(f\\d)$|Focus \\d/.test(e.id||e.querySelector('.by-canale')?.textContent)).length`); assert.ok(focus <= 2); console.log('ok "focus" limitato sul totale:', focus);
  assert.deepEqual([...new Set(chiamate.map((c) => c[0]))].sort(), ['next', 'search']);
  const finora = chiamate.length; assert.ok(finora <= 12, 'troppe richieste: ' + finora);
  await sleep(1500); assert.equal(chiamate.length, finora); await go('https://www.youtube.com/'); await attendi(nuovi); await sleep(700); assert.equal(chiamate.length, finora); console.log('ok nessuna richiesta a vuoto:', finora);
  const titoli = await ev1(s, `[...document.querySelectorAll('.by-titolo')].map(e=>e.textContent).join('|')`);
  assert.ok(titoli.split('|').every((t) => /^(Orig|Dal player) /.test(t)), titoli); console.log('ok titoli originali nei canali nuovi');
  // YouTube toglie le schede estranee quando carica altri video
  await ev1(s, `(()=>{const c=document.querySelector('#contents');c.querySelectorAll('article').forEach(a=>a.remove());window.subito=0;queueMicrotask(()=>{window.subito=c.querySelectorAll('article').length});c.insertAdjacentHTML('beforeend',${JSON.stringify(card('n2', 'Astronomia base', 'Stelle'))})})()`);
  await sleep(400); assert.match(await sequenza(), /^(y[nm])+y*$/); assert.ok(await ev1(s, 'window.subito') > 0); console.log('ok rimesse subito quando YouTube le toglie');
  await go('https://www.youtube.com/'); await attendi(nuovi); await sleep(300);
  const prima = await ev1(s, `[...document.querySelectorAll('.by-canale')].map(e=>e.textContent)`);
  await ev1(s, `document.querySelectorAll('.by-togli')[1].click()`); await sleep(400);
  const dopo = await ev1(s, `[...document.querySelectorAll('.by-canale')].map(e=>e.textContent)`);
  assert.ok(!dopo.includes(prima[1])); assert.equal(dopo[0], prima[0]); console.log('ok canale rifiutato sparisce, il primo resta fermo');
  await imposta(pop, { titoliOriginali: true, quotaNuovi: 0 }); await sleep(700); assert.equal(await sequenza(), 'yyyyy');
  const inHome = () => ev1(s, `[...document.querySelectorAll('#contents h3 a')].filter(a=>a.offsetParent).map(a=>a.dataset.byTitolo?getComputedStyle(a,'::after').content.replaceAll('"','')+(getComputedStyle(a.firstChild).display==='none'?'':'!'):a.textContent).join('|')`);
  assert.equal(await inHome(), 'Ricetta carbonara|Orig b2|Orig f1|Orig f2|Scacchi per tutti'); console.log('ok quota zero e titoli originali in homepage');
  await imposta(pop, { titoliOriginali: false }); await sleep(300); assert.doesNotMatch(await inHome(), /Orig/); await check('filtri homepage intatti', 'a1 b2 f1 f2 z1');
  await ev1(s, `document.querySelector('#contents').insertAdjacentHTML('beforeend',${JSON.stringify(card('a1', 'Ricetta carbonara', 'Cuoco').replace('id="a1"', 'id="copia"'))})`); await sleep(300);
  assert.doesNotMatch(await visibili(s), /copia/); console.log('ok video già presente in pagina nascosto'); await ev1(s, `document.getElementById('copia').remove()`);
  // 12 canali in tutto: la pagina non deve fermarsi quando sono stati usati tutti
  const pochi = Array.from({ length: 150 }, (_, i) => card('k' + i, 'zz' + i, 'Solito ' + (i * 5 + (i % 7)) % 12)).join('');
  await ev1(s, `(()=>{const c=document.querySelector('#contents');window.prima=c.innerHTML;c.innerHTML=${JSON.stringify(pochi)}})()`); await sleep(500);
  const canali = await ev1(s, `[...document.querySelectorAll('#contents > ytd-rich-item-renderer')].filter(e=>getComputedStyle(e).display!=='none').map(e=>e.querySelector('[class*=MetadataText]').textContent)`);
  const fermate = (await visibili(s)).split(' ').map((x) => Number(x.slice(1))); // il criterio: nessun tratto vuoto lungo, fino in fondo
  const vuoto = Math.max(...fermate.map((x, i) => (fermate[i + 1] ?? 150) - x)); assert.ok(vuoto <= 30, 'tratto vuoto di ' + vuoto); canali.forEach((c, i) => assert.ok(!canali.slice(Math.max(0, i - 6), i).includes(c), 'canale ripetuto troppo vicino'));
  console.log('ok con soli 12 canali la pagina continua:', canali.length, 'video su 150, tratto vuoto più lungo', vuoto);
  await ev1(s, `document.querySelector('#contents').innerHTML=window.prima`); await sleep(300);
  await imposta(pop, { quotaNuovi: 25 }); await sleep(400); assert.match(await sequenza(), /^yyy[nm]yy$|^yyy[nm]y$/); console.log('ok quota 25%');
  await imposta(pop, { quotaNuovi: 50, maxEta: 30 }); await sleep(2500); await attendi(`${nuovi}==='Nuovo Due'||!${nuovi}`); console.log('ok limite di età anche nei canali nuovi');
  await imposta(pop, { maxEta: 0, nascondiPocheViste: false }); await sleep(2500); await attendi(nuovi);
  await ev1(s, `document.getElementById('chip2').setAttribute('aria-selected','true');document.querySelector('[role=tab]').setAttribute('aria-selected','false')`);
  await attendi(`!document.querySelector('.by-scheda')`); console.log('ok niente canali nuovi dentro i filtri di YouTube');
  await imposta(pop, { quotaNuovi: 100 });
  await go('https://www.youtube.com/'); await attendi(nuovi); await sleep(500); assert.match(await sequenza(), /^[nm]+$/); await ev1(pop, `chrome.storage.local.remove('canaliHome')`); await sleep(500);
  assert.deepEqual(await ev1(pop, `chrome.storage.local.get('canaliHome').then(d=>Object.keys(d.canaliHome||{}))`), []); console.log('ok quota 100%: solo canali nuovi, quelli nascosti non diventano noti');
  }
  if (parte === 'vero') {
  const pop = await pannello(); await imposta(pop, { interessi: 'falegnameria\nstoria romana\nastronomia', perRiga: 5 });
  await send('Emulation.setDeviceMetricsOverride', { width: 1775, height: 1000, deviceScaleFactor: 1, mobile: false }, s);
  await go('https://www.youtube.com/'); await send('Page.bringToFront', {}, s);
  await ev1(s, `document.querySelector('#contents').insertAdjacentHTML('beforeend', ${JSON.stringify(Array.from({ length: 14 }, (_, i) => card('w' + i, 'video' + 'abcdefghijklmn'[i] + 'xx', 'Autore ' + i)).join(''))})`);
  await attendi(`document.querySelectorAll('.by-scheda').length>=15`, 20000); await sleep(2500);
  console.log(await sequenza(), chiamate.length, 'richieste vere\n' + await ev1(s, `[...document.querySelectorAll('.by-scheda')].map(e=>[e.querySelector('.by-titolo'),e.querySelector('.by-canale'),e.querySelector('.by-viste'),e.querySelector('.by-data')].map(x=>x?.textContent).join(' | ')+(e.querySelector('.by-spunta')?' ✓':'')+(e.querySelector('.by-avatar img')?.naturalWidth?'':' SENZA ICONA')).join('\\n')`));
  }
  if (['griglia', 'blocco', 'rotella', 'cento'].includes(parte)) {
  // La griglia vera di YouTube (pagina di un canale), con una copia dell'estensione puntata lì.
  const pop = await pannello(); await imposta(pop, { interessi: 'falegnameria\nstoria romana', maxCanale: 0, maxArgomento: 0, maxParola: 0, maxMusica: 100, perRiga: 4, ...(parte === 'blocco' ? { maxEta: 14, quotaNuovi: 0 } : parte === 'cento' ? { quotaNuovi: 100 } : {}), ...JSON.parse(process.env.IMP || '{}') });
  if (process.env.RETE) await send('Network.enable', {}, s);
  await send('Fetch.enable', { patterns: ['youtubei/v1/search', 'youtubei/v1/next', 'oembed', 'feed/history', 'feed/channels'].map((x) => ({ urlPattern: `https://www.youtube.com/${x}*` })) }, s); await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false }, s);
  await send('Page.navigate', { url: 'https://www.youtube.com/watch?v=jNQXAC9IVRw' }, s); await send('Page.bringToFront', {}, s);
  await attendi(`(()=>{const b=[...document.querySelectorAll('ytd-consent-bump-v2-lightbox button, tp-yt-paper-dialog button')].find(b=>/Rifiuta tutto|Reject all/.test(b.innerText));b?.click();return !!b||document.querySelectorAll('yt-lockup-view-model').length>5&&!document.querySelector('ytd-consent-bump-v2-lightbox')})()`, 15000); await sleep(1500);
  await send('Page.navigate', { url: 'https://www.youtube.com/@MrBeast/videos' }, s);
  if (parte === 'rotella') {
  // Scorre con la rotella come una persona e annota ogni salto all'indietro, blocco o fotogramma lento.
  await attendi(`document.querySelectorAll('ytd-rich-item-renderer h3 a').length>20`, 20000); if (!/attiva|quota/.test(process.env.IMP)) await attendi(`document.querySelectorAll('.by-scheda').length>5`, 15000);
  await ev1(s, `(()=>{const w=window.R={salti:[],lenti:[],storia:[]};let y=scrollY,t=performance.now();const g=document.querySelector('ytd-rich-grid-renderer > #contents');(function f(){const n=performance.now();if(n-t>250)w.lenti.push(Math.round(n-t));if(scrollY<y-5)w.salti.push(Math.round(y)+'>'+Math.round(scrollY));y=scrollY;t=n;requestAnimationFrame(f)})();w.righe=[];w.zero=[];new MutationObserver(l=>{for(const c of l){if(c.target.tagName==='ARTICLE'&&w.zero.length<12)w.zero.push(Math.round(performance.now())+' '+c.attributeName+': '+c.oldValue+' -> '+c.target.getAttribute(c.attributeName))}}).observe(g,{subtree:true,attributes:true,attributeOldValue:true});setInterval(()=>{const z=[...g.querySelectorAll('.by-scheda')].find(e=>!e.offsetHeight);if(z&&!w.es){w.es=z.cloneNode(false).outerHTML+' display:'+getComputedStyle(z).display+' genitore:'+z.parentElement.id+' cv:'+getComputedStyle(z).contentVisibility}},50);window.foto=()=>{const m={};for(const e of g.children){const r=e.getBoundingClientRect();const k=(e.tagName==='ARTICLE'?'n':e.tagName==='YTD-RICH-ITEM-RENDERER'?'y':e.tagName.toLowerCase())+Math.round(r.width)+'x'+Math.round(r.height)+(e.style.order?'':' SENZA ORDINE')+(e.dataset.byNascosto?' '+e.dataset.byNascosto:'')+(e.tagName==='YTD-RICH-ITEM-RENDERER'&&!e.querySelector('h3 a')?' vuota':'');m[k]=(m[k]||0)+1}return g.clientHeight+' '+JSON.stringify(m)};let ah=0;new ResizeObserver(()=>{const h=g.clientHeight;if(h<ah-200)w.righe.push(Math.round(performance.now())+' '+ah+'>'+h+' '+foto());ah=h}).observe(g);setInterval(()=>w.storia.push([Math.round(scrollY),document.documentElement.scrollHeight,g.querySelectorAll(':scope > ytd-rich-item-renderer').length,g.querySelectorAll('.by-scheda').length,g.querySelectorAll('ytd-continuation-item-renderer').length,(i=>i.length-new Set(i).size)([...g.querySelectorAll(':scope > ytd-rich-item-renderer h3 a')].map(a=>a.href))].join('/')),1500)})()`);
  for (const fine = Date.now() + 15000; Date.now() < fine;) { send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 800, y: 500, deltaX: 0, deltaY: 240 }, s).catch(() => {}); await sleep(80); }
  await sleep(1500); console.log('alla fine', await ev1(s, 'foto()'), '\nesempio nascosta:', await ev1(s, `window.R.es+' | '+window.R.zero.join('\\n')`), '\nrestringimenti:\n' + (await ev1(s, 'window.R.righe')).join('\n'));
  const r = await ev1(s, 'window.R'); console.log('posizione/altezza/YouTube/nostre/continua/doppi:\n' + r.storia.join('\n')); console.log('salti indietro:', r.salti.join(' ') || 'nessuno', '| fotogrammi lenti (ms):', r.lenti.join(' ') || 'nessuno', '| applica (ms, max):', await ev1(s, `Math.round(Math.max(0,...performance.getEntriesByName('by').map(e=>e.duration)))+' su '+performance.getEntriesByName('by').length`));
  assert.ok(r.storia.every((x) => Number(x.split('/')[4]) <= 1), 'segnaposto di YouTube lasciati indietro');
  const dati = await ev1(s, `[document.querySelector('ytd-rich-grid-renderer').data?.contents?.filter(c=>c.richItemRenderer).length,document.querySelectorAll('ytd-rich-grid-renderer > #contents > ytd-rich-item-renderer').length]`); console.log('video nei dati di YouTube / in pagina:', dati);
  assert.ok(r.salti.every((x) => { const [a, b] = x.split('>'); return a - b < 300; }), 'la pagina salta indietro'); assert.equal(r.righe.length, 0, 'la griglia si accorcia');
  } else if (parte === 'cento') {
  // Solo canali nuovi: YouTube carica finché ce ne sono, poi si ferma.
  await attendi(`document.querySelectorAll('.by-scheda').length>5`, 20000);
  const conta = () => ev1(s, `['ytd-rich-grid-renderer > #contents > ytd-rich-item-renderer','.by-scheda','ytd-rich-item-renderer:not([data-by-nascosto]) h3'].map(x=>document.querySelectorAll(x).length)`);
  const scorri = async (volte) => { for (let i = 0; i < volte; i++) { await ev1(s, `window.scrollTo(0, document.documentElement.scrollHeight)`); await sleep(1000); } };
  const inizio = await conta(); await scorri(6); const pieno = await conta(); console.log('YouTube/nostre/YouTube visibili:', inizio, pieno);
  assert.ok(pieno[0] > inizio[0] && pieno[1] > inizio[1], 'con altri video nuovi la pagina deve continuare');
  scorta = 0; await scorri(8); const fermo = await conta(); await sleep(5000); const poi = await conta(); console.log('finiti i video nuovi:', fermo, poi);
  assert.equal(poi[0], fermo[0], 'YouTube carica all\'infinito'); assert.equal(poi[2], 0); assert.ok(poi[1] >= pieno[1]);
  } else if (parte === 'blocco') {
  // Quasi tutti i video sono vecchi, quindi nascosti: YouTube deve continuare a caricarne.
  await attendi(`document.querySelectorAll('ytd-rich-item-renderer h3 a').length>20`, 20000);
  const n = []; for (let i = 0; i < 7; i++) { await ev1(s, `window.scrollTo(0, document.documentElement.scrollHeight)`); await sleep(1500); n.push(await ev1(s, `document.querySelectorAll('ytd-rich-grid-renderer > #contents > ytd-rich-item-renderer').length+'/'+document.querySelectorAll('ytd-rich-item-renderer:not([data-by-nascosto]) h3').length`)); }
  console.log('caricati/visibili ogni 1,5 s:', n.join('  ')); assert.ok(parseInt(n.at(-1)) > parseInt(n[0]) + 100, 'YouTube smette di caricare');
  } else {
  await attendi(`document.querySelectorAll('.by-scheda').length>5`, 20000); await sleep(1500);
  const conta = () => ev1(s, `(()=>{const c=[...document.querySelectorAll('ytd-rich-grid-renderer > #contents > ytd-rich-item-renderer')];const i=c.filter(e=>!e.dataset.byNascosto).map(e=>e.querySelector('a[href*="watch"]')?.href);const pieni=i.filter(Boolean);return [c.length,pieni.length-new Set(pieni).size,document.querySelectorAll('.by-scheda').length,scrollY,'vuote '+(i.length-pieni.length)]})()`);
  console.log('all\'inizio', await sequenza(), await conta());
  for (let giro = 1; giro <= 2; giro++) {
    const [n0] = await conta();
    for (let i = 0; i < 14 && (await conta())[0] === n0; i++) { await ev1(s, `window.scrollTo(0, document.documentElement.scrollHeight)`); await sleep(500); }
    await sleep(2500); const c = await conta(); const q = await sequenza(); console.log('dopo lo scorrimento', giro, q.replace(/(yn){4,}/g, (m) => `(yn)x${m.length / 2}`), c);
    assert.ok(c[0] > n0, 'YouTube non ha caricato altri video'); assert.equal(c[1], 0, 'video doppi'); assert.ok(q.startsWith('ynynynyn'));
  }
  await ev1(s, `window.scrollTo(0, 400)`); await sleep(1500);
  const mis = await ev1(s, `(()=>{const y=document.querySelector('ytd-rich-grid-renderer > #contents > ytd-rich-item-renderer'),n=document.querySelector('.by-scheda');const r=e=>e.getBoundingClientRect();return [r(y).width,r(n).width,r(y).top,r(n).top,r(y.querySelector('h3')).top,r(n.querySelector('.by-titolo')).top].map(Math.round)})()`);
  console.log('larghezza, alto, titolo (YouTube, nostra):', mis); assert.equal(mis[0], mis[1]); assert.equal(mis[2], mis[3]); assert.ok(Math.abs(mis[4] - mis[5]) <= 2);
  }
  }
  if (veri) {
  if (parte === 'vero') {
  const croci = () => ev1(s, `[...document.querySelectorAll('.by-togli')].map(e=>getComputedStyle(e).opacity).join('')`);
  assert.match(await croci(), /^0+$/);
  const [mx, my] = await ev1(s, `(()=>{const r=document.querySelectorAll('.by-scheda')[1].getBoundingClientRect();return [r.x+60,r.y+60]})()`);
  for (let i = 0; i < 10 && /^0+$/.test(await croci()); i++) { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: mx + i, y: my }, s); await sleep(400); }
  assert.match(await croci(), /^010+$/); console.log('ok la ✕ compare solo sul video sotto il mouse');
  }
  const shot = await send('Page.captureScreenshot', { format: 'png' }, s); writeFileSync(out, Buffer.from(shot.data, 'base64'));
  }
  if (parte === 'altrove') {
  const pop = await pannello(); await imposta(pop, { quotaNuovi: 0, nascondiAI: false });
  const inPagina = (html) => ev1(s, `document.body.insertAdjacentHTML('beforeend', ${JSON.stringify(html)})`);
  const viste = () => ev1(s, `[...document.querySelectorAll('[data-t]')].filter(e=>e.offsetHeight).map(e=>e.dataset.t).join(' ')`);
  const prova = async (nome, url, html, opzione, tutte, resto) => {
    await go(url); await send('Page.bringToFront', {}, s); await inPagina(html); assert.equal(await viste(), tutte, nome + ': spento');
    await imposta(pop, { [opzione]: true }); await sleep(300); assert.equal(await viste(), resto, nome);
    await imposta(pop, { attiva: false }); await sleep(300); assert.equal(await viste(), tutte, nome + ': estensione spenta');
    await imposta(pop, { attiva: true, [opzione]: false }); console.log('ok', nome);
  };
  const sh = '<a href="/shorts/abc">s</a>', vi = '<a href="/watch?v=a">v</a>';
  const guida = `<ytd-guide-entry-renderer><a title="Shorts" data-t="menu">S</a></ytd-guide-entry-renderer><ytd-mini-guide-entry-renderer><a title="Shorts" data-t="mini">S</a></ytd-mini-guide-entry-renderer><ytd-guide-entry-renderer><a title="Home" data-t="casa">H</a></ytd-guide-entry-renderer>`;
  await prova('Shorts nella ricerca e nel menu', 'https://www.youtube.com/results?search_query=x', guida + `<ytd-search><grid-shelf-view-model><p data-t="fila">${sh}</p></grid-shelf-view-model><ytd-video-renderer><p data-t="corto">${sh}</p></ytd-video-renderer><ytd-video-renderer><p data-t="video">${vi}</p></ytd-video-renderer></ytd-search>`, 'nascondiShortsAltrove', 'menu mini casa fila corto video', 'casa video');
  await prova('Shorts nelle iscrizioni, non nei canali', 'https://www.youtube.com/feed/subscriptions', `<ytd-browse page-subtype="subscriptions"><ytd-rich-section-renderer><p data-t="fila">${sh}</p></ytd-rich-section-renderer><ytd-rich-item-renderer><p data-t="video">${vi}</p></ytd-rich-item-renderer></ytd-browse><ytd-browse page-subtype="channels"><ytd-rich-item-renderer><p data-t="canale">${sh}</p></ytd-rich-item-renderer></ytd-browse>`, 'nascondiShortsAltrove', 'fila video canale', 'video canale');
  // Come nel menu vero: con l'accesso Iscrizioni è una sezione che si apre, nel menu stretto le voci non hanno il titolo.
  const voce = (t, h, x = '') => `<ytd-guide-entry-renderer style="display:block"><a title="${t}"${h ? ` href="${h}"` : ''} data-v="${t}">${t}</a>${x}</ytd-guide-entry-renderer>`;
  const gruppo = (t, h, dentro) => `<ytd-guide-collapsible-section-entry-renderer style="display:block"><div id="header">${voce(t, h)}</div><div id="section-items">${dentro}</div></ytd-guide-collapsible-section-entry-renderer>`;
  const stretta = (t, h) => `<ytd-mini-guide-entry-renderer style="display:block"><a href="${h}" data-v="${t}">${t}</a></ytd-mini-guide-entry-renderer>`;
  await go('https://www.youtube.com/results?search_query=x');
  await inPagina(`<div id="largo"><ytd-guide-section-renderer style="display:block"><div id="items">${voce('Home', '/') + voce('Shorts') + gruppo('Tu', '/feed/you', '') + gruppo('Iscrizioni', '/feed/subscriptions', '') + gruppo('Altro', '', '')}</div></ytd-guide-section-renderer></div><div id="stretto"><ytd-mini-guide-renderer style="display:block"><div id="items">${stretta('Home', '/') + stretta('Shorts', '/shorts/') + stretta('Iscrizioni', '/feed/subscriptions') + stretta('Altro', '#')}</div></ytd-mini-guide-renderer></div>`);
  const menu = (x) => ev1(s, `[...document.querySelectorAll('#${x} [data-v]')].filter(e=>e.offsetHeight).sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top).map(e=>e.dataset.v).join(' ')`);
  assert.equal(await menu('largo'), 'Home Iscrizioni Tu Altro Shorts'); assert.equal(await menu('stretto'), 'Home Iscrizioni Altro Shorts');
  await imposta(pop, { nascondiShortsAltrove: true }); await sleep(300); assert.equal(await menu('largo'), 'Home Iscrizioni Tu Altro'); assert.equal(await menu('stretto'), 'Home Iscrizioni Altro');
  await imposta(pop, { nascondiShortsAltrove: false, iscrizioniPrima: false }); await sleep(300); assert.equal(await menu('largo'), 'Home Shorts Tu Iscrizioni Altro'); assert.equal(await menu('stretto'), 'Home Shorts Iscrizioni Altro');
  await imposta(pop, { iscrizioniPrima: true }); console.log('ok menu laterale: Iscrizioni sotto Home, Shorts in fondo');
  const lato = `<ytd-watch-flexy><div id="secondary"><ytd-playlist-panel-renderer><p data-t="playlist">p</p></ytd-playlist-panel-renderer><div id="related"><p data-t="consigliati">c</p></div></div><ytd-comments><p data-t="commenti">c</p></ytd-comments></ytd-watch-flexy>`;
  await prova('consigliati accanto al video', 'https://www.youtube.com/watch?v=a1', lato, 'nascondiConsigliati', 'playlist consigliati commenti', 'playlist commenti');
  await prova('commenti', 'https://www.youtube.com/watch?v=a1', lato, 'nascondiCommenti', 'playlist consigliati commenti', 'playlist consigliati');
  await go('https://www.youtube.com/watch?v=a1');
  await ev1(s, `(()=>{document.querySelector('#movie_player').insertAdjacentHTML('beforeend','<div class="ytp-autonav-toggle-button" aria-checked="true"></div>');window.clic=0;const b=document.querySelector('.ytp-autonav-toggle-button');b.onclick=()=>{clic++;b.setAttribute('aria-checked',b.getAttribute('aria-checked')!=='true')}})()`);
  const auto = () => ev1(s, `clic+' '+document.querySelector('.ytp-autonav-toggle-button').getAttribute('aria-checked')`);
  await sleep(3500); assert.equal(await auto(), '0 true'); await imposta(pop, { spegniAutoplay: true }); await sleep(7000); assert.equal(await auto(), '1 false'); console.log('ok autoplay spento una volta sola');
  }
  if (parte === 'menu') {
  const pop = await pannello(); await imposta(pop, { quotaNuovi: 0, nascondiAI: false });
  const nel = (id, canale, data, viste) => ric('v' + id + data.replace(/\W/g, ''), 'Video', canale, { ch: uc(id), data, viste });
  feed = [nel('delta', 'Delta', '1 giorno fa'), nel('golf', 'Golf', '2 giorni fa'), nel('beta', 'Beta', '3 ore fa'), nel('beta', 'Beta', '1 mese fa'), nel('zeta', 'Zeta', '20 minuti fa'), nel('alfa', 'Alfa', '')];
  // Elementi finti con i dati nella forma di quelli veri: YouTube disegna le voci a partire da `data`.
  const crea = `(()=>{const voce=(n,id,url)=>({guideEntryRenderer:{formattedTitle:{simpleText:n},navigationEndpoint:{browseEndpoint:{browseId:id}}}});const c=(n)=>voce(n,'UC'+n.toLowerCase().padEnd(22,'0'));
    const el=document.createElement('ytd-guide-collapsible-section-entry-renderer');el.data={headerEntry:voce('Iscrizioni','FEsubscriptions'),sectionItems:[...['Alfa','Beta','Charlie'].map(c),{guideCollapsibleEntryRenderer:{expandableItems:[...['Delta','Echo','Golf','Zeta'].map(c),voce('Tutte','FEchannels')]}}]};
    const altro=document.createElement('ytd-guide-collapsible-section-entry-renderer');altro.data={headerEntry:voce('Altro','X'),sectionItems:['Zeta','Alfa'].map(c)};document.body.append(el,altro);window.menu=el;window.altro=altro})()`;
  const canali = (x = 'menu') => ev1(s, `${x}.data.sectionItems.flatMap(v=>v.guideCollapsibleEntryRenderer?['|',...v.guideCollapsibleEntryRenderer.expandableItems]:[v]).map(v=>v.guideEntryRenderer?.formattedTitle.simpleText||v).join(' ')`);
  const attesi = async (nome, atteso) => { for (let i = 0; i < 30 && await canali() !== atteso; i++) await sleep(100); assert.equal(await canali(), atteso, nome); console.log('ok', nome); };
  await go('https://www.youtube.com/'); await sleep(500); assert.equal(chiamate.filter((c) => c[0] === 'feed').length, 0);
  await ev1(s, crea);
  await attesi('canali dal video più recente, senza data in ordine alfabetico', 'Zeta Beta Delta | Golf Alfa Charlie Echo Tutte');
  assert.equal(await canali('altro'), 'Zeta Alfa'); console.log('ok le altre sezioni non cambiano');
  await go('https://www.youtube.com/'); await ev1(s, crea); await attesi('dopo il ricaricamento', 'Zeta Beta Delta | Golf Alfa Charlie Echo Tutte');
  await sleep(500); assert.equal(chiamate.filter((c) => c[0] === 'feed').length, 1); console.log('ok pagina Iscrizioni letta una volta sola');
  await imposta(pop, { iscrizioniRecenti: false }); await attesi('opzione spenta: ordine di YouTube', 'Alfa Beta Charlie | Delta Echo Golf Zeta Tutte');
  await imposta(pop, { iscrizioniRecenti: true }); await attesi('riaccesa', 'Zeta Beta Delta | Golf Alfa Charlie Echo Tutte');
  // Un video nuovo, e uno già visto la cui età ora è arrotondata in modo diverso.
  await ev1(pop, `chrome.storage.local.get('iscrizioni').then(d=>chrome.storage.local.set({iscrizioni:{...d.iscrizioni,quando:0}}))`);
  feed = [nel('echo', 'Echo', '5 minuti fa'), nel('delta', 'Delta', '1 giorno fa')];
  await go('https://www.youtube.com/'); await ev1(s, crea); await attesi('nuovo video: il canale sale, gli altri tengono la data', 'Echo Zeta Beta | Delta Golf Alfa Charlie Tutte');
  // Le schede del nuovo aspetto, con le righe divise in modi diversi e titoli che sembrano date.
  const riga = (id, canale, righe) => ({ lockupViewModel: { contentId: 'w' + id, contentType: 'LOCKUP_CONTENT_TYPE_VIDEO', metadata: { lockupMetadataViewModel: { title: { content: 'Com’era 1 minuto fa' }, image: { x: { browseId: uc(id) } }, metadata: { contentMetadataViewModel: { metadataRows: righe.map((r) => ({ metadataParts: r.map((t) => ({ text: { content: t } })) })) } } } } } });
  feed = [riga('charlie', 'Charlie', [['Charlie', '95K', '4 h fa']]), riga('alfa', 'Alfa', [['Alfa'], ['12K'], ['2 h fa']]), riga('golf', 'Golf', [['Golf'], ['1.204 spettatori']]), riga('beta', 'Beta', [['Beta'], ['Programmato per il 30/12/26']])];
  await ev1(pop, `chrome.storage.local.set({iscrizioni:{quando:Date.now(),ultimi:{}}})`);
  await go('https://www.youtube.com/'); await ev1(s, crea); await attesi('nuovo aspetto delle schede, e lettura senza date ripetuta', 'Golf Alfa Charlie | Beta Delta Echo Zeta Tutte');
  }
  if (parte === 'iscrizioni') {
  const pop = await pannello(); await imposta(pop, { perRiga: 4 });
  await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 900, deviceScaleFactor: 1, mobile: false }, s);
  await go('https://www.youtube.com/feed/subscriptions'); await send('Page.bringToFront', {}, s);
  const fila = (id, titolo, dentro) => `<ytd-rich-section-renderer id="${id}"><ytd-rich-shelf-renderer><h2><span id="title">${titolo}</span></h2>${dentro}</ytd-rich-shelf-renderer></ytd-rich-section-renderer>`;
  const video = (a, b) => Array.from({ length: b - a }, (_, i) => card('i' + (a + i), 'Iscrizione ' + (a + i), 'Stesso canale', 90, '12 visualizzazioni')).join('');
  // YouTube conta 3 video per riga: dopo 6 mette gli Shorts, che con 4 per riga lascerebbero due posti vuoti.
  const html = `<style>#contents{display:flex;flex-wrap:wrap}#contents>ytd-rich-item-renderer{box-sizing:border-box;width:calc(100% / var(--ytd-rich-grid-items-per-row) - 16px);margin:0 8px}#contents>ytd-rich-section-renderer{width:100%}</style><ytd-browse page-subtype="subscriptions"><ytd-rich-grid-renderer style="display:block;--ytd-rich-grid-items-per-row:3;--ytd-rich-grid-item-margin:16px"><div id="contents">${fila('pertinenti', 'Più pertinenti', card('p1', 'Uno', 'A')) + video(0, 6) + fila('corti', 'Shorts', '<ytd-rich-item-renderer><a href="/shorts/abc">Più pertinenti</a></ytd-rich-item-renderer>') + video(6, 14)}</div></ytd-rich-grid-renderer></ytd-browse>`;
  await ev1(s, `document.body.innerHTML=${JSON.stringify(html)}`); await sleep(500);
  const righe = () => ev1(s, `(()=>{const r=new Map();for(const e of document.querySelectorAll('#contents > *')){if(!e.checkVisibility())continue;const y=Math.round(e.getBoundingClientRect().top);r.set(y,(r.get(y)||'')+(e.id==='pertinenti'?'P':e.id==='corti'?'S':'v'))}return [...r].sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join(' ')})()`);
  const attese = async (nome, atteso) => { for (let i = 0; i < 20 && await righe() !== atteso; i++) await sleep(100); assert.equal(await righe(), atteso, nome); console.log('ok', nome + ':', atteso); };
  await attese('4 per riga, via "Più pertinenti", Shorts sotto una riga piena, nessun video filtrato', 'vvvv vvvv S vvvv vv');
  await imposta(pop, { nascondiPertinenti: false }); await attese('opzione spenta', 'P vvvv vvvv S vvvv vv');
  await imposta(pop, { nascondiPertinenti: true, perRiga: 0 }); await attese('video per riga automatici', 'vvv vvv S vvv vvv vv');
  await imposta(pop, { attiva: false }); await attese('estensione spenta: pagina di YouTube', 'P vvv vvv S vvv vvv vv');
  }
  if (parte === 'righe') {
  const pop = await pannello(); await imposta(pop, { quotaNuovi: 0, nascondiAI: false, maxParola: 0, perRiga: 4 });
  await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 900, deviceScaleFactor: 1, mobile: false }, s);
  await go('https://www.youtube.com/'); await send('Page.bringToFront', {}, s);
  const sezione = (id, testo) => `<ytd-rich-section-renderer id="${id}"><h2>${id}</h2><ytd-rich-item-renderer>${testo}</ytd-rich-item-renderer></ytd-rich-section-renderer>`;
  const video = (a, b) => Array.from({ length: b - a }, (_, i) => card('r' + (a + i), 'riga' + 'abcdefghijklmnopqrstuvwxyz'[a + i] + 'xx', 'Riga ' + (a + i), a + i === 1 || a + i === 2 ? 90 : 0)).join('');
  // r1 e r2 sono già visti: la prima riga da 4 resterebbe con due posti vuoti.
  const pagina = video(0, 4) + sezione('abbonati', 'Riservato agli abbonati') + video(4, 8) + sezione('members', 'Members only') + sezione('notizie', 'Ultime notizie') + video(8, 24) + '<ytd-continuation-item-renderer id="altri">...</ytd-continuation-item-renderer>';
  await ev1(s, `document.head.insertAdjacentHTML('beforeend','<style>#contents{display:flex;flex-wrap:wrap}#contents>ytd-rich-item-renderer{width:calc(25% - 16px);margin:0 8px}#contents>ytd-rich-section-renderer,#contents>ytd-continuation-item-renderer{width:100%}</style>');document.querySelector('#contents').innerHTML=${JSON.stringify(pagina)}`); await sleep(500);
  // Le righe come si vedono: posizione vera degli elementi, video per riga; S = sezione.
  const righe = () => ev1(s, `(()=>{const r=new Map();for(const e of document.querySelectorAll('#contents > :is(ytd-rich-item-renderer,ytd-rich-section-renderer,article)')){if(!e.checkVisibility())continue;const y=Math.round(e.getBoundingClientRect().top);r.set(y,(r.get(y)||'')+(e.matches('ytd-rich-section-renderer')?'S':'v'))}return [...r].sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join(' ')})()`);
  const piene = (x) => assert.match(x, /^(vvvv )+S( vvvv)+( v{1,3})?$/, x);
  assert.equal(await ev1(s, `['abbonati','members','notizie'].filter(i=>document.getElementById(i).checkVisibility()).join()`), 'notizie'); console.log('ok righe per abbonati nascoste, le altre sezioni no');
  piene(await righe()); console.log('ok nessun posto vuoto:', await righe());
  for (const quotaNuovi of [50, 75, 100]) {
    await imposta(pop, { quotaNuovi, interessi: 'scacchi' }); await attendi(nuovi); await sleep(1800);
    const r = await righe(); if (quotaNuovi < 100) piene(r); else assert.doesNotMatch(r, /\bv{1,3} S v/, r); console.log(`ok con ${quotaNuovi}% di canali nuovi:`, r);
  }
  await imposta(pop, { quotaNuovi: 0, nascondiAbbonati: false }); await sleep(500);
  assert.ok(await ev1(s, `document.getElementById('abbonati').checkVisibility()`)); assert.doesNotMatch(await righe(), /\bv{1,3} S/); console.log('ok opzione spenta: righe visibili, sempre piene', await righe());
  await imposta(pop, { attiva: false }); await sleep(500);
  assert.equal(await ev1(s, `[...document.querySelectorAll('#contents > *')].filter(e=>e.style.order||e.matches('[data-by-abbonati]')).length`), 0); console.log('ok estensione spenta: ordine di YouTube');
  }
  if (parte === 'registro') {
  await go('https://www.youtube.com/watch?v=a1&finto=altro'); await sleep(3500);
  await go('https://www.youtube.com/');
  await check('lettore ancora sul video precedente: non registra', 'a1 b2 f1 f2 z1');
  await go('https://www.youtube.com/watch?v=z1');
  await ev1(s, `document.querySelector('ytd-watch-flexy').insertAdjacentHTML('beforeend','<div class="html5-video-player"><div class="ytp-ce-element">scheda</div><div class="ytp-fullscreen-grid">griglia</div><div class="ytp-chrome-bottom">comandi</div></div>')`);
  const nelPlayer = async (finito) => { await ev1(s, `document.querySelector('.html5-video-player').classList.toggle('ended-mode',${finito})`); await sleep(300); return ev1(s, `[...document.querySelectorAll('.html5-video-player > *')].filter(e=>e.offsetHeight).map(e=>e.textContent).join(' ')`); };
  const imp = await pannello(); assert.equal(await nelPlayer(true), 'scheda griglia comandi');
  await imposta(imp, { nascondiFinali: true }); assert.equal(await nelPlayer(false), 'griglia comandi'); assert.equal(await nelPlayer(true), 'comandi');
  await imposta(imp, { attiva: false }); assert.equal(await nelPlayer(true), 'scheda griglia comandi'); await imposta(imp, { attiva: true, nascondiFinali: false }); console.log('ok suggerimenti a fine video');
  await send('Page.bringToFront', {}, s); await sleep(3500);
  await go('https://www.youtube.com/');
  await check('video guardato per oltre metà entra nel registro', 'a1 b2 f1 f2');

  }
  if (parte === 'pannello') {
  await go('https://www.youtube.com/');
  const pop = await open();
  await send('Emulation.setDeviceMetricsOverride', { width: 340, height: 600, deviceScaleFactor: 2, mobile: false }, pop);
  await send('Page.navigate', { url: `chrome-extension://${id}/popup.html` }, pop); await sleep(500);
  await ev1(pop, `chrome.storage.local.set({'v:z1':[60,1]}).then(mostraConteggio)`);
  assert.equal(await ev1(pop, `document.getElementById('conteggio').textContent`), 'Videos recorded: 1.');
  const set = async (sel, js) => { await ev1(pop, `{const c=document.querySelector('[data-imp=${sel}]');${js};c.dispatchEvent(new Event('change'))}`); await sleep(500); };
  await set('maxCanale', 'c.value="0"'); await check('pannello: canale senza limite', 'a1 a2 b2 f1 f2');
  await ev1(s, `document.querySelector('#contents').insertAdjacentHTML('beforeend', ${JSON.stringify(card('p1', 'Raro', 'Piccolo', 0, '12 views'))})`);
  await set('nascondiPocheViste', 'c.checked=false'); await check('pannello: poche visualizzazioni visibili', 'a1 a2 b2 f1 f2 p1');
  await set('nascondiPocheViste', 'c.checked=true'); await check('pannello: poche visualizzazioni nascoste', 'a1 a2 b2 f1 f2');
  await ev1(s, `document.getElementById('p1').remove()`);
  const date = [['d1', '13 giorni fa'], ['d2', '2 settimane fa'], ['d3', '4 settimane fa'], ['d4', '1 mese fa'], ['d5', 'Streamed 2 months ago'], ['d6', '3 mesi fa'], ['d7', '1 anno fa'], ['d8', '18 ore fa'], ['d9', '']];
  await ev1(s, `window.prima=document.querySelector('#contents').innerHTML;document.querySelector('#contents').innerHTML=${JSON.stringify(date.map(([i, d], n) => card(i, 'data' + 'abcdefghi'[n] + 'xx', 'Data ' + i, 0, '75 Mln', d)).join(''))}`);
  await set('maxEta', 'c.value="90"'); await check('ultimi 3 mesi', 'd1 d2 d3 d4 d5 d8 d9');
  await set('maxEta', 'c.value="30"'); await check('ultimo mese', 'd1 d2 d3 d8 d9');
  await set('maxEta', 'c.value="14"'); await check('ultime 2 settimane', 'd1 d8 d9');
  await set('maxEta', 'c.value="0"'); await check('qualsiasi data', 'd1 d2 d3 d4 d5 d6 d7 d8 d9');
  await ev1(s, `document.querySelector('#contents').innerHTML=window.prima`);
  await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 900, deviceScaleFactor: 1, mobile: false }, s);
  const colonne = () => ev1(s, `getComputedStyle(document.querySelector('ytd-rich-grid-renderer')).getPropertyValue('--ytd-rich-grid-items-per-row').trim()`);
  assert.equal(await colonne(), '3'); await set('perRiga', 'c.value="6"'); assert.equal(await colonne(), '6'); console.log('ok 6 per riga');
  await send('Emulation.setDeviceMetricsOverride', { width: 900, height: 900, deviceScaleFactor: 1, mobile: false }, s); await sleep(300); assert.equal(await colonne(), '3'); console.log('ok finestra stretta: torna il valore di YouTube');
  await set('perRiga', 'c.value="0"');
  await set('nascondiShorts', 'c.checked=false'); await check('pannello: Shorts visibili', 'a1 a2 b2 f1 f2 shelf');
  await set('attiva', 'c.checked=false'); await check('pannello: tutto spento', 'a1 a2 b1 b2 f1 f2 f3 shelf z1');
  await set('attiva', 'c.checked=true');
  const msg = await ev1(pop, `chrome.tabs.query({}).then(async t=>{for(const x of t){const r=await chrome.tabs.sendMessage(x.id,'stato').catch(()=>null);if(r?.home)return r}})`);
  assert.deepEqual(msg.nascosti.map((x) => x.dettaglio.replace(/ \(\d+%\)/, '')), ['already watched', 'topic: Focus & relax', 'already watched']); console.log('ok motivi nel pannello');
  // Ogni impostazione ha il suo comando, una volta sola (interessi e temi hanno una casella di testo).
  assert.deepEqual(await ev1(pop, `[...document.querySelectorAll('[data-imp]')].map(e=>e.dataset.imp).concat('interessi','argomenti').sort()`), await ev1(pop, `Object.keys(BY.PREDEFINITE).sort()`)); console.log('ok ogni impostazione è nel pannello');
  await ev1(pop, `chrome.storage.local.remove('impostazioni')`); await send('Page.bringToFront', {}, pop);
  for (const tema of ['light', 'dark']) {
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: tema }] }, pop); await send('Page.reload', {}, pop); await sleep(500);
    await send('Emulation.setDeviceMetricsOverride', { width: 564, height: 600, deviceScaleFactor: 1.5, mobile: false }, pop); await sleep(200);
    assert.ok(await ev1(pop, `document.documentElement.scrollWidth<=564`), 'il pannello esce in larghezza');
    assert.ok(await ev1(pop, `document.documentElement.scrollHeight<=600`), 'per vedere tutte le opzioni bisogna scorrere');
    const foto = async (n) => writeFileSync(out.replace('.png', `-${tema}${n}.png`), Buffer.from((await send('Page.captureScreenshot', { format: 'png' }, pop)).data, 'base64'));
    await foto('');
    for (const x of ['altrove', 'attivita', 'home']) {
      await ev1(pop, `document.getElementById('s-${x}').click()`);
      assert.equal(await ev1(pop, `[...document.querySelectorAll('[role=tabpanel]')].filter(e=>getComputedStyle(e).visibility==='visible').map(e=>e.id).join()`), x);
      assert.ok(await ev1(pop, `document.documentElement.scrollHeight<=600`), 'la scheda ' + x + ' allunga il pannello'); if (x !== 'home') await foto('-' + x);
    }
    await ev1(pop, `document.getElementById('apri-argomenti').click()`); await sleep(200); assert.ok(await ev1(pop, `document.getElementById('argomenti').checkVisibility()&&document.documentElement.scrollHeight<=600`)); await foto('-temi');
    await ev1(pop, `document.querySelector('dialog button').click()`); await sleep(200); assert.ok(!await ev1(pop, `document.getElementById('argomenti').checkVisibility()`));
    const [x, y] = await ev1(pop, `(()=>{const r=document.querySelector('[data-imp=${tema === 'light' ? 'maxEta' : 'maxMusica'}]').getBoundingClientRect();return [r.x+20,r.y+10]})()`);
    for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }, pop);
    await sleep(300); await foto('-aperto');
  }
  }
  assert.deepEqual(errors, []); console.log('ok nessun errore JavaScript');
} catch (e) { code = 1; console.error(e.message, errors); }
p.kill(); process.exit(code);
