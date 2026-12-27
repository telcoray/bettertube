// Registra docs/demo.gif con CrispCapture (https://github.com/telcoray/CrispCapture): l'estensione vera sul feed dimostrativo.
// Uso: node docs/gif.mjs "<cartella di CrispCapture, dopo npm install>"
import { copyFileSync, mkdtempSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { risposta, trovati } from './demo.mjs';

const qui = dirname(fileURLToPath(import.meta.url));
const crisp = resolve(process.argv[2]);
const { captureVideo } = await import(pathToFileURL(join(crisp, 'src/capture.mjs')));
const { chromium } = createRequire(join(crisp, 'src/capture.mjs'))('playwright-core');

// CrispCapture non carica estensioni: aggiunge a Chrome quello che serve per farlo da qui.
const avvia = chromium.launchPersistentContext.bind(chromium);
chromium.launchPersistentContext = (profilo, o) => avvia(profilo, { ...o, args: [...o.args, '--enable-unsafe-extension-debugging'], ignoreDefaultArgs: ['--disable-extensions'] });

const LOGO = 'data:image/svg+xml,' + encodeURIComponent(readFileSync(join(qui, '../better-youtube/icons/logo.svg'), 'utf8'));
let imposta;

async function enter(page) {
  const ctx = page.context();
  const cdp = await ctx.browser().newBrowserCDPSession();
  const { id } = await cdp.send('Extensions.loadUnpacked', { path: resolve(qui, '../better-youtube') });
  await ctx.route(/^https:\/\/(www\.youtube|i\.ytimg)\.com\//, (r) => {
    const [tipo, corpo] = risposta(new URL(r.request().url()), r.request().postData(), true);
    return r.fulfill({ contentType: tipo + '; charset=utf-8', body: corpo });
  });
  const pannello = await ctx.newPage();
  await pannello.goto(`chrome-extension://${id}/popup.html`);
  imposta = (x) => pannello.evaluate(async (nuove) => {
    const { impostazioni } = await chrome.storage.local.get('impostazioni');
    await chrome.storage.local.set({ impostazioni: { ...impostazioni, ...nuove } });
  }, x);
  await imposta({ interessi: Object.keys(trovati).join('\n') });
  await page.bringToFront();
  await page.goto('https://www.youtube.com/');
  await page.waitForFunction(() => document.querySelectorAll('.by-scheda').length >= 6);
  await page.waitForTimeout(1500);
  // I video nuovi sono pronti: si riparte dal feed originale, con un interruttore che nella pagina vera non c'è.
  await imposta({ attiva: false });
  await page.exposeFunction('accendi', () => imposta({ attiva: true }));
  await page.evaluate((logo) => {
    document.documentElement.style.scrollbarWidth = 'none';
    document.querySelector('nav').insertAdjacentHTML('beforeend', `<style>#leva{position:absolute;right:32px;top:8px;display:flex;align-items:center;gap:10px;height:40px;padding:0 12px;border:0;border-radius:20px;background:#eef6f2;font:600 15px Arial;color:#0f0f0f}#leva span{width:36px;height:20px;border-radius:10px;background:#9aa8a2;position:relative}#leva span::after{content:"";position:absolute;width:14px;height:14px;left:3px;top:3px;border-radius:50%;background:#fff}#leva.on span{background:#0f7b5a}#leva.on span::after{left:19px}</style><button id="leva"><img src="${logo}" width="26">BetterTube<span></span></button>`);
    const leva = document.getElementById('leva');
    leva.onclick = () => { leva.className = 'on'; window.accendi(); };
    // Con la pagina ferma Chrome non ridisegna, e nella registrazione le copertine appena arrivate restano grigie:
    // un punto invisibile che si muove sempre lo tiene sveglio.
    document.body.insertAdjacentHTML('beforeend', '<style>@keyframes sveglio{to{transform:translateX(9px)}}</style><i style="position:fixed;left:0;bottom:0;width:1px;height:1px;background:#fff;animation:sveglio 1s linear infinite"></i>');
  }, LOGO);
  await page.waitForTimeout(800);
}

const scenes = {
  demo: async (page, h) => {
    await page.waitForTimeout(1800);
    await h.click('#leva', { pauseMs: 2200 });
    const foto = await page.locator('.by-scheda').first().boundingBox();
    await h.moveTo(foto.x + foto.width / 2, foto.y + 90, 800);
    await page.waitForTimeout(700);
    await h.click('.by-scheda .by-togli', { pauseMs: 700 });
    await h.rest();
    await page.waitForTimeout(1800);
  },
};

const outDir = mkdtempSync(join(tmpdir(), 'by-gif-'));
await captureVideo({ sceneName: 'demo', scenesMod: { enter, scenes }, outDir, width: 1200, height: 675, scale: 1.6, gif: true, colorScheme: 'light', profile: mkdtempSync(join(tmpdir(), 'by-')) });
copyFileSync(join(outDir, 'demo.gif'), join(qui, 'demo.gif'));
