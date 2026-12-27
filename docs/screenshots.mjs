// Rigenera le immagini del README: l'estensione vera, su un feed dimostrativo con video e copertine inventati.
// Uso: node docs/screenshots.mjs "<percorso di chrome.exe>"
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const qui = dirname(fileURLToPath(import.meta.url));
const copertine = new Map(); // id -> [emoji, tinta]
const video = (id, titolo, canale, emoji, tinta, viste, data, durata, extra = {}) => {
  copertine.set(id, [emoji, tinta]);
  return { id, titolo, canale, viste, data, durata, tinta, ...extra };
};
const svg = (emoji, tinta) => `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="hsl(${tinta} 65% 62%)"/><stop offset="1" stop-color="hsl(${tinta + 45} 60% 34%)"/></linearGradient></defs><rect width="1280" height="720" fill="url(#g)"/><circle cx="1050" cy="130" r="330" fill="#fff" opacity=".1"/><circle cx="180" cy="690" r="260" fill="#000" opacity=".1"/><text x="640" y="470" font-size="300" text-anchor="middle" font-family="Segoe UI Emoji,Noto Color Emoji,Apple Color Emoji">${emoji}</text></svg>`;
const avatar = (nome, tinta) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72"><rect width="72" height="72" fill="hsl(${tinta} 50% 45%)"/><text x="36" y="49" font-size="36" font-weight="700" text-anchor="middle" fill="#fff" font-family="Arial">${nome[0]}</text></svg>`);

// Quello che consiglierebbe YouTube: brani per concentrarsi, video già visti, sempre gli stessi canali.
const M = { musica: true };
const feed = [
  video('y01', 'Deep focus music for work, 3 hours', 'Calm Desk', '🎧', 250, '4.1M', '2y ago', '3:02:11', M),
  video('y02', 'I built a tiny cabin in the woods', 'North Cabin', '🏕️', 140, '2.3M', '8mo ago', '24:18', { visto: 92 }),
  video('y03', 'Perfect sourdough, step by step', 'Slow Kitchen', '🍞', 30, '640K', '3w ago', '18:05'),
  video('y04', 'Lo-fi study beats to focus', 'Night Library', '🌙', 230, '9.8M', '1y ago', '2:14:40', M),
  video('y05', 'Five pasta sauces you should know', 'Slow Kitchen', '🍝', 12, '810K', '1mo ago', '14:22'),
  video('y06', 'Ambient focus music, no lyrics', 'Soft Static', '🌊', 200, '1.7M', '5mo ago', '4:00:00', M),
  video('y07', 'Crossing the Alps by night train', 'Window Seat', '🚆', 215, '1.2M', '2w ago', '31:47'),
  video('y08', 'The best pizza dough at home', 'Slow Kitchen', '🍕', 5, '1.4M', '6mo ago', '16:30', { visto: 78 }),
  'shorts',
  video('y09', 'Study music for deep concentration', 'Calm Desk', '📚', 265, '3.3M', '9mo ago', '2:48:00', M),
  video('y10', 'My first vlog', 'Tom At Home', '📷', 80, '214', '2d ago', '6:12'),
  video('y11', 'How mechanical watches keep time', 'Tick Works', '⌚', 45, '2.9M', '4mo ago', '21:09'),
  video('y12', 'Rain and piano for focus', 'Soft Static', '🌧️', 210, '5.2M', '1y ago', '3:30:00', M),
  video('y13', 'Repotting every plant I own', 'Leaf Corner', '🪴', 120, '96K', '5d ago', '12:44'),
  video('y14', 'Chess openings explained simply', 'Quiet Knight', '♟️', 280, '720K', '2mo ago', '19:36'),
  video('y15', 'Restoring a rusty road bike', 'Second Gear', '🚲', 330, '1.1M', '3mo ago', '27:51'),
  video('y16', 'Why bridges sing in the wind', 'Load Bearing', '🌉', 190, '3.6M', '7mo ago', '15:28'),
];
// Quello che si trova cercando gli interessi dell'utente.
const trovati = {
  woodworking: [video('n01', 'A dovetail box using only hand tools', 'Bench & Grain', '🪚', 25, '48K views', '2 weeks ago', '22:16'), video('n02', 'Turning a storm-felled oak into a bowl', 'Maple Street Shop', '🪵', 38, '131K views', '1 month ago', '17:03')],
  astronomy: [video('n03', 'What the new telescope saw this month', 'Backyard Orbit', '🔭', 255, '212K views', '4 days ago', '13:58'), video('n04', "Saturn's rings are disappearing", 'Small Blue Dot', '🪐', 290, '87K views', '3 months ago', '20:41')],
  'ancient history': [video('n05', 'A day in a Roman harbour town', 'Clay Tablet', '🏛️', 20, '164K views', '5 months ago', '28:12'), video('n06', 'How the pyramids were surveyed', 'Old Roads', '🏺', 42, '59K views', '2 months ago', '19:25')],
};

const scheda = (v) => `<ytd-rich-item-renderer><yt-lockup-view-model><a href="/watch?v=${v.id}" class="ytLockupViewModelContentImage foto"><img src="https://i.ytimg.com/vi/${v.id}/hq720.jpg"><yt-thumbnail-badge-view-model>${v.musica ? '<svg viewBox="0 0 24 24"><path d="M9 4v10.3A3.5 3.5 0 1 0 11 17.500V8h7V4z"/></svg>' : ''}${v.durata}</yt-thumbnail-badge-view-model>${v.visto ? `<div class="barra"><div class="ytThumbnailOverlayProgressBarHostWatchedProgressBarSegment" style="width:${v.visto}%"></div></div>` : ''}</a><div class="riga"><img class="tondo" src="${avatar(v.canale, v.tinta)}"><div><h3 title="${v.titolo}"><a href="/watch?v=${v.id}"><span>${v.titolo}</span></a></h3><div class="meta"><div class="ytContentMetadataViewModelMetadataRow"><span class="ytContentMetadataViewModelMetadataText">${v.canale}</span></div><svg class="play" viewBox="0 0 24 24"><path d="M6 4.200v15.600L19.500 12 6 4.200Z"/></svg><div class="ytContentMetadataViewModelMetadataRow"><span class="ytContentMetadataViewModelMetadataText">${v.viste}</span> &nbsp;<span class="ytContentMetadataViewModelMetadataText">${v.data}</span></div></div></div></div></yt-lockup-view-model></ytd-rich-item-renderer>`;
const shorts = `<ytd-rich-section-renderer><h2>Shorts</h2><ytd-rich-shelf-renderer is-shorts>${[['🐈', 320], ['🛹', 60], ['🍜', 10], ['🤹', 170], ['🦜', 100], ['🎈', 350], ['🏄', 195]].map(([e, t]) => `<a href="/shorts/x" style="background:linear-gradient(135deg,hsl(${t} 65% 62%),hsl(${t + 45} 60% 34%))">${e}</a>`).join('')}</ytd-rich-shelf-renderer></ytd-rich-section-renderer>`;
const home = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Demo feed</title><style>
body{margin:0;background:#fff;color:#0f0f0f;font:14px/20px Roboto,Arial,sans-serif}a{color:inherit;text-decoration:none}
nav{display:flex;align-items:center;justify-content:center;height:56px}nav b{position:absolute;left:32px;font-size:18px}nav i{width:520px;height:38px;border:1px solid #ccc;border-radius:20px;line-height:38px;padding-left:18px;color:#888;font-style:normal}
ytd-rich-grid-renderer{display:flex;flex-direction:column;padding:0 24px;--ytd-rich-grid-items-per-row:4;--ytd-rich-grid-item-margin:16px;--ytd-rich-grid-row-margin:32px}
#header{display:flex;gap:12px;padding:8px 8px 24px}#header button{border:0;border-radius:8px;padding:0 12px;height:32px;font:500 14px Roboto,Arial;background:#f2f2f2}#header [aria-selected=true]{background:#0f0f0f;color:#fff}
#contents{display:flex;flex-wrap:wrap}ytd-rich-item-renderer{box-sizing:border-box;width:calc(100%/var(--ytd-rich-grid-items-per-row) - 16px);margin:0 8px 32px}
.foto{display:block;position:relative;aspect-ratio:16/9;border-radius:12px;overflow:hidden}.foto img{width:100%;height:100%;object-fit:cover;display:block}
yt-thumbnail-badge-view-model{position:absolute;right:8px;bottom:8px;padding:1px 4px;border-radius:4px;background:#0009;color:#fff;font-size:12px;line-height:18px;font-weight:500;display:flex;gap:3px}yt-thumbnail-badge-view-model svg{width:12px;fill:#fff}
.barra{position:absolute;left:0;right:0;bottom:0;height:4px;background:#fff8}.barra div{height:100%;background:#f03}
.riga{display:flex;gap:12px;padding-top:12px}.tondo{width:32px;height:32px;border-radius:50%}h3{margin:0 32px 0 0;font-size:16px;line-height:22px;font-weight:500}
.meta{display:flex;flex-wrap:wrap;align-items:center;column-gap:5px;margin-top:3px;color:#606060}.play{width:12px;margin-left:4px;fill:none;stroke:currentColor;stroke-width:2}
ytd-rich-section-renderer{width:100%;margin:0 8px 32px}h2{font-size:20px;margin:0 0 16px}ytd-rich-shelf-renderer{display:flex;gap:16px}ytd-rich-shelf-renderer a{flex:1;aspect-ratio:9/14;border-radius:12px;display:grid;place-items:center;font-size:72px}
</style><nav><b>▦ Demo feed</b><i>Search</i></nav><ytd-browse page-subtype="home"><ytd-rich-grid-renderer><div id="header">${['All', 'Music', 'Cooking', 'Travel', 'Science', 'Recently uploaded'].map((c, i) => `<button role="tab" aria-selected="${!i}">${c}</button>`).join('')}</div><div id="contents">${feed.map((v) => v === 'shorts' ? shorts : scheda(v)).join('')}</div></ytd-rich-grid-renderer></ytd-browse></html>`;
const ricerca = (v) => ({ videoRenderer: { videoId: v.id, title: { runs: [{ text: v.titolo }] }, ownerText: { runs: [{ text: v.canale, navigationEndpoint: { browseEndpoint: { browseId: 'UC' + v.id.padEnd(22, '0') } } }] }, lengthText: { simpleText: v.durata }, viewCountText: { simpleText: v.viste.replace('K', ',000') }, shortViewCountText: { simpleText: v.viste }, publishedTimeText: { simpleText: v.data }, channelThumbnailSupportedRenderers: { channelThumbnailWithLinkRenderer: { thumbnail: { thumbnails: [{ url: avatar(v.canale, v.tinta) }] } } } } });

function risposta(u, corpo) {
  if (u.hostname === 'i.ytimg.com') return ['image/svg+xml', svg(...(copertine.get(u.pathname.split('/')[2]) || ['🎬', 0]))];
  if (u.pathname === '/') return ['text/html', home];
  if (u.pathname === '/youtubei/v1/search') return ['application/json', JSON.stringify((trovati[JSON.parse(corpo).query] || []).map(ricerca))];
  return [u.pathname.startsWith('/youtubei') ? 'application/json' : 'text/html', u.pathname.startsWith('/youtubei') ? '{}' : ''];
}

const p = spawn(process.argv[2], ['--headless=new', '--remote-debugging-pipe', '--enable-unsafe-extension-debugging', '--no-first-run', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'by-'))}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
let n = 0, buf = ''; const attese = new Map();
const send = (method, params = {}, sessionId) => new Promise((ok, ko) => { attese.set(++n, [ok, ko]); p.stdio[3].write(JSON.stringify({ id: n, method, params, sessionId }) + '\0'); });
p.stdio[4].on('data', (d) => {
  buf += d;
  for (let i; (i = buf.indexOf('\0')) >= 0;) {
    const m = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1);
    if (m.id) { const [ok, ko] = attese.get(m.id); m.error ? ko(new Error(m.error.message)) : ok(m.result); }
    else if (m.method === 'Fetch.requestPaused') {
      const [tipo, corpo] = risposta(new URL(m.params.request.url), m.params.request.postData);
      send('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value: tipo + '; charset=utf-8' }], body: Buffer.from(corpo).toString('base64') }, m.sessionId);
    }
  }
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const js = async (s, expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, s); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; };
const apri = async (larghezza, altezza, scala) => { const { targetId } = await send('Target.createTarget', { url: 'about:blank' }); const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }); await send('Page.enable', {}, sessionId); await send('Emulation.setDeviceMetricsOverride', { width: larghezza, height: altezza, deviceScaleFactor: scala, mobile: false }, sessionId); return sessionId; };
const foto = async (s, nome) => { const { data } = await send('Page.captureScreenshot', { format: 'png' }, s); if (nome) writeFileSync(join(qui, nome), Buffer.from(data, 'base64')); return data; };

try {
  const { id } = await send('Extensions.loadUnpacked', { path: resolve(qui, '../better-youtube') });
  const pannello = await apri(400, 900, 2);
  await send('Page.navigate', { url: `chrome-extension://${id}/popup.html` }, pannello); await sleep(500);
  const imposta = (x) => js(pannello, `chrome.storage.local.get('impostazioni').then(d=>chrome.storage.local.set({impostazioni:{...d.impostazioni,...${JSON.stringify(x)}}}))`);

  await imposta({ attiva: false, interessi: Object.keys(trovati).join('\n') });
  const s = await apri(1440, 1010, 1);
  await send('Fetch.enable', { patterns: [{ urlPattern: 'https://www.youtube.com/*' }, { urlPattern: 'https://i.ytimg.com/*' }] }, s);
  await send('Page.navigate', { url: 'https://www.youtube.com/' }, s); await send('Page.bringToFront', {}, s); await sleep(1500);
  await foto(s, 'before.png');
  await imposta({ attiva: true }); await sleep(3000);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 500, y: 200 }, s); await sleep(500);
  await foto(s, 'after.png');
  console.log(await js(s, `[...document.querySelectorAll('.by-scheda')].map(e=>e.innerText.replace(/\\n+/g,' | ')).join('\\n')`));

  // Pannello chiaro e scuro affiancati, senza la parte che scorre.
  const lati = [];
  for (const tema of ['light', 'dark']) {
    await send('Page.bringToFront', {}, pannello);
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: tema }] }, pannello);
    await send('Page.reload', {}, pannello); await sleep(600);
    const [w, h] = await js(pannello, `[document.body.offsetWidth, document.documentElement.scrollHeight]`);
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: false }, pannello); await sleep(300);
    lati.push([await foto(pannello), w, h]);
  }
  const [, w, h] = lati[0];
  const insieme = await apri(w * 2 + 120, h + 80, 2);
  await js(insieme, `document.body.style.cssText='margin:0;display:flex;gap:40px;padding:40px;background:linear-gradient(135deg,#d9f3e8,#8fcdb6)';document.body.innerHTML=${JSON.stringify(lati.map(([d]) => `<img src="data:image/png;base64,${d}" style="width:${w}px;height:${h}px;border-radius:14px;box-shadow:0 8px 30px #0004">`).join(''))}`);
  await sleep(500); await foto(insieme, 'popup.png');
} catch (e) { process.exitCode = 1; console.error(e); }
p.kill(); process.exit();
