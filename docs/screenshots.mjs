// Rigenera le immagini del README: l'estensione vera, su un feed dimostrativo con video e copertine inventati.
// Uso: node docs/screenshots.mjs "<percorso di chrome.exe>"
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { risposta, trovati } from './demo.mjs';

const qui = dirname(fileURLToPath(import.meta.url));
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
  const pannello = await apri(564, 400, 2);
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

  // Fine di un video: prima e dopo, negli ultimi secondi e a video finito.
  const player = await apri(640, 360, 2);
  await send('Fetch.enable', { patterns: [{ urlPattern: 'https://www.youtube.com/*' }, { urlPattern: 'https://i.ytimg.com/*' }] }, player);
  const finali = [];
  for (const parte of ['', '&finito']) {
    await send('Page.navigate', { url: `https://www.youtube.com/watch?v=y15${parte}` }, player); await send('Page.bringToFront', {}, player); await sleep(700);
    for (const nascondiFinali of [false, true]) { await imposta({ nascondiFinali }); await sleep(400); finali.push(await foto(player)); }
  }
  await imposta({ nascondiFinali: false });
  const confronto = await apri(1400, 868, 1);
  await js(confronto, `document.body.style.cssText='margin:0;overflow:hidden;padding:24px 40px;display:grid;grid-template-columns:640px 640px;gap:10px 40px;font:600 20px Arial;color:#0f0f0f;background:linear-gradient(135deg,#d9f3e8,#8fcdb6)';document.body.innerHTML=${JSON.stringify(['Last seconds: before', 'Last seconds: after', 'Video ended: before', 'Video ended: after'].reduce((r, t, i) => { r[Math.floor(i / 2)][0] += `<div>${t}</div>`; r[Math.floor(i / 2)][1] += `<img src="data:image/png;base64,${finali[i]}" style="width:640px;height:360px;border-radius:14px;margin-bottom:12px">`; return r; }, [['', ''], ['', '']]).flat().join(''))}`);
  await sleep(500); await foto(confronto, 'end.png');

  // Menu laterale, prima e dopo.
  const laterale = await apri(240, 464, 2);
  await send('Fetch.enable', { patterns: [{ urlPattern: 'https://www.youtube.com/*' }] }, laterale);
  const menu = [];
  for (const attiva of [false, true]) {
    await imposta({ attiva }); await send('Page.navigate', { url: 'https://www.youtube.com/demo-menu' }, laterale); await send('Page.bringToFront', {}, laterale); await sleep(1500);
    menu.push(await foto(laterale));
  }
  console.log(await js(laterale, `[...document.querySelectorAll('a')].sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top).map(e=>e.textContent).join(', ')`));
  const fianco = await apri(600, 560, 2);
  await js(fianco, `document.body.style.cssText='margin:0;overflow:hidden;padding:24px 40px;display:grid;grid-template-columns:240px 240px;gap:10px 40px;font:600 16px Arial;color:#0f0f0f;background:linear-gradient(135deg,#d9f3e8,#8fcdb6)';document.body.innerHTML='<div>Before</div><div>After</div>'+${JSON.stringify(menu.map((d) => `<img src="data:image/png;base64,${d}" style="width:240px;height:464px;border-radius:14px;box-shadow:0 8px 30px #0003">`).join(''))}`);
  await sleep(500); await foto(fianco, 'menu.png');

  // Pannello chiaro e scuro uno sopra l'altro, senza la parte che scorre.
  const lati = [];
  for (const tema of ['light', 'dark']) {
    await send('Page.bringToFront', {}, pannello);
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: tema }] }, pannello);
    await send('Page.reload', {}, pannello); await sleep(600);
    while (!await js(pannello, `document.readyState==='complete'&&document.styleSheets.length>0`)) await sleep(100);
    const [w, h] = await js(pannello, `[document.body.offsetWidth, document.documentElement.scrollHeight]`);
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: false }, pannello); await sleep(300);
    lati.push([await foto(pannello), w, h]);
  }
  const [, w, h] = lati[0];
  const insieme = await apri(w + 80, h * 2 + 120, 2);
  await js(insieme, `document.body.style.cssText='margin:0;display:flex;flex-direction:column;gap:40px;padding:40px;background:linear-gradient(135deg,#d9f3e8,#8fcdb6)';document.body.innerHTML=${JSON.stringify(lati.map(([d]) => `<img src="data:image/png;base64,${d}" style="width:${w}px;height:${h}px;border-radius:14px;box-shadow:0 8px 30px #0004">`).join(''))}`);
  await sleep(500); await foto(insieme, 'popup.png');
} catch (e) { process.exitCode = 1; console.error(e); }
p.kill(); process.exit();
