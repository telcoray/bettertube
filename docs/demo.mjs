// Feed dimostrativo usato dalle immagini del README: video, canali e copertine sono inventati.
const copertine = new Map(); // id -> [emoji, tinta]
const video = (id, titolo, canale, emoji, tinta, viste, data, durata, extra = {}) => {
  copertine.set(id, [emoji, tinta]);
  return { id, titolo, canale, viste, data, durata, tinta, ...extra };
};
// Le GIF hanno pochi colori: per loro le copertine sono a tinta unita.
const svgPiatto = (emoji, tinta) => `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="1280" height="720" fill="hsl(${tinta} 45% 62%)"/><text x="640" y="470" font-size="300" text-anchor="middle" font-family="Segoe UI Emoji,Noto Color Emoji,Apple Color Emoji">${emoji}</text></svg>`;
const svg = (emoji, tinta) => `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="hsl(${tinta} 65% 62%)"/><stop offset="1" stop-color="hsl(${tinta + 45} 60% 34%)"/></linearGradient></defs><rect width="1280" height="720" fill="url(#g)"/><circle cx="1050" cy="130" r="330" fill="#fff" opacity=".1"/><circle cx="180" cy="690" r="260" fill="#000" opacity=".1"/><text x="640" y="470" font-size="300" text-anchor="middle" font-family="Segoe UI Emoji,Noto Color Emoji,Apple Color Emoji">${emoji}</text></svg>`;
const avatar = (nome, tinta) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72"><rect width="72" height="72" fill="hsl(${tinta} 50% 45%)"/><text x="36" y="49" font-size="36" font-weight="700" text-anchor="middle" fill="#fff" font-family="Arial">${nome[0]}</text></svg>`);

// Quello che consiglierebbe YouTube: brani per concentrarsi, video già visti o fatti con l'AI, sempre gli stessi canali.
const M = { musica: true };
const feed = [
  video('y01', 'Deep focus music for work, 3 hours', 'Calm Desk', '🎧', 250, '4.1M', '2y ago', '3:02:11', M),
  video('y02', 'I built a tiny cabin in the woods', 'North Cabin', '🏕️', 140, '2.3M', '8mo ago', '24:18', { visto: 92 }),
  video('y03', 'Perfect sourdough, step by step', 'Slow Kitchen', '🍞', 30, '640K', '3w ago', '18:05'),
  video('y04', 'Lo-fi study beats to focus', 'Night Library', '🌙', 230, '9.8M', '1y ago', '2:14:40', M),
  video('y05', 'Five pasta sauces you should know', 'Slow Kitchen', '🍝', 12, '810K', '1mo ago', '14:22'),
  video('y06', 'Dragon over the city (AI-generated)', 'Dream Render', '🐉', 160, '1.7M', '5d ago', '8:03'),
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
export const trovati = {
  woodworking: [video('n01', 'A dovetail box using only hand tools', 'Bench & Grain', '🪚', 25, '48K views', '2 weeks ago', '22:16'), video('n02', 'Turning a storm-felled oak into a bowl', 'Maple Street Shop', '🪵', 38, '131K views', '1 month ago', '17:03'), video('n07', 'Sharpening a plane in ten minutes', 'Second Cut', '🔨', 205, '73K views', '3 weeks ago', '10:32')],
  astronomy: [video('n03', 'What the new telescope saw this month', 'Backyard Orbit', '🔭', 255, '212K views', '4 days ago', '13:58'), video('n04', "Saturn's rings are disappearing", 'Small Blue Dot', '🪐', 290, '87K views', '3 months ago', '20:41'), video('n08', 'Reading the night sky without an app', 'Dark Hill', '✨', 235, '39K views', '6 days ago', '16:20')],
  'ancient history': [video('n05', 'A day in a Roman harbour town', 'Clay Tablet', '🏛️', 20, '164K views', '5 months ago', '28:12'), video('n06', 'How the pyramids were surveyed', 'Old Roads', '🏺', 42, '59K views', '2 months ago', '19:25'), video('n09', 'What sailors ate two thousand years ago', 'Salt Route', '⛵', 185, '118K views', '1 month ago', '23:07')],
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

// Il player a fine video: le schede dell'autore negli ultimi secondi, poi la griglia di YouTube.
const finale = (finito) => {
  const [a, b, c] = ['y11', 'y16', 'y07'].map((id) => feed.find((v) => v.id === id));
  const foto = (v) => `<img src="https://i.ytimg.com/vi/${v.id}/hq720.jpg">`;
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>Demo player</title><style>
body{margin:0;overflow:hidden;font:500 13px/17px Roboto,Arial,sans-serif;color:#fff}.html5-video-player{position:relative;width:640px;height:360px;background:#000;overflow:hidden}img{width:100%;height:100%;object-fit:cover;display:block}
.html5-video-player>img{position:absolute;inset:0}.ended-mode>img{display:none}
.ytp-ce-element{position:absolute;overflow:hidden;border-radius:10px;border:1px solid #fff8;width:200px;height:112px;right:24px}.ytp-ce-element span{position:absolute;inset:0;padding:7px 9px;background:linear-gradient(#000b,#0000 60%)}
.ytp-ce-channel{width:92px;height:92px;border-radius:50%;left:40px;top:50px;background:hsl(330 50% 45%);display:grid;place-items:center;font-size:44px}
.ytp-fullscreen-grid{position:absolute;inset:92px 20px auto;display:flex;gap:12px}.ytp-fullscreen-grid div{flex:1}.ytp-fullscreen-grid img{height:auto;aspect-ratio:16/9;border-radius:8px;margin-bottom:7px}
.ytp-chrome-bottom{position:absolute;left:12px;right:12px;bottom:0;height:40px;border-top:3px solid #ffffff4d;display:flex;align-items:center;gap:14px;font-size:12px}.ytp-chrome-bottom i{position:absolute;left:0;top:-3px;height:3px;background:#f03;width:${finito ? 100 : 97}%}.ytp-chrome-bottom svg{width:22px;fill:#fff}
</style><div class="html5-video-player ${finito ? 'ended-mode' : ''}">${foto({ id: 'y15' })}${finito
    ? `<div class="ytp-fullscreen-grid">${[a, b, c].map((v) => `<div>${foto(v)}${v.titolo}</div>`).join('')}</div>`
    : `<div class="ytp-ce-element ytp-ce-channel">S</div><div class="ytp-ce-element" style="top:38px">${foto(a)}<span>${a.titolo}</span></div><div class="ytp-ce-element" style="top:170px">${foto(b)}<span>${b.titolo}</span></div>`}
<div class="ytp-chrome-bottom"><i></i><svg viewBox="0 0 24 24"><path d="${finito ? 'M12 5V1L6 6l6 5V7a5.500 5.500 0 1 1-5.500 5.500h-2A7.500 7.500 0 1 0 12 5Z' : 'M6 5h4v14H6zM14 5h4v14h-4z'}"/></svg>${finito ? '27:51' : '27:02'} / 27:51</div></div></html>`;
};

// Il menu laterale: come in YouTube, le voci si disegnano a partire da `data`, che l'estensione riordina.
const seguiti = [['Backyard Orbit', 255, '5 hours ago'], ['Bench & Grain', 25, '2 weeks ago'], ['Clay Tablet', 20, '5 months ago'], ['Leaf Corner', 120, '2 days ago'], ['Night Library', 230], ['Quiet Knight', 280, '2 months ago'], ['Slow Kitchen', 30, '2 hours ago'], ['Tick Works', 45, '1 day ago'], ['Window Seat', 215, '20 minutes ago']];
const idCanale = (nome) => 'UC' + nome.replace(/\W/g, '').padEnd(22, '0');
const iscrizioni = `<script>var ytInitialData = ${JSON.stringify({ video: seguiti.filter(([, , data]) => data).map(([nome, , data], i) => ({ videoRenderer: { videoId: 'm' + i, title: { runs: [{ text: 'Video' }] }, ownerText: { runs: [{ text: nome, navigationEndpoint: { browseEndpoint: { browseId: idCanale(nome) } } }] }, publishedTimeText: { simpleText: data } } })) })};</script>`;
const icone = { Home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', Shorts: 'M10 8.500v7l5.500-3.500zM5 4h14v16H5z', Subscriptions: 'M4 9h16v11H4zM6 6h12M8 3h8M10.500 12v5l4-2.500z', You: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 16-5 16 0', More: 'M5 12h.01M12 12h.01M19 12h.01' };
const icona = (nome) => `<svg viewBox="0 0 24 24"><path d="${icone[nome]}"/></svg>`;
const freccia = (su) => `<svg class="freccia" viewBox="0 0 24 24"><path d="${su ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'}"/></svg>`;
const voceMenu = (nome, href, coda = '') => `<ytd-guide-entry-renderer><a title="${nome}"${href ? ` href="${href}"` : ''}>${icona(nome)}${nome}${coda}</a></ytd-guide-entry-renderer>`;
const menu = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Demo menu</title><style>
body{margin:0;padding:12px;width:240px;box-sizing:border-box;background:#fff;color:#0f0f0f;font:14px/20px Roboto,Arial,sans-serif}
ytd-guide-entry-renderer,ytd-guide-collapsible-section-entry-renderer,ytd-guide-section-renderer{display:block}
a{display:flex;align-items:center;gap:20px;height:40px;padding:0 12px;border-radius:10px;color:inherit;text-decoration:none}a[title=Home]{background:#f2f2f2;font-weight:500}
svg{width:24px;fill:none;stroke:currentColor;stroke-width:1.700;stroke-linejoin:round;stroke-linecap:round}a[title=More] svg:first-child{stroke-width:3}.freccia{margin-left:auto;width:20px}
#section-items{margin-left:14px;border-left:1px solid #ddd}#section-items a{gap:14px}#section-items img{width:24px;height:24px;border-radius:50%}
</style><ytd-guide-section-renderer><div id="items">${voceMenu('Home', '/') + voceMenu('Shorts') + voceMenu('You', '/feed/you', freccia())}${voceMenu('More', '', freccia())}</div></ytd-guide-section-renderer><script>
const el=document.createElement('ytd-guide-collapsible-section-entry-renderer'),avatar=${JSON.stringify(Object.fromEntries(seguiti.map(([nome, tinta]) => [nome, avatar(nome, tinta)])))};
const voce=(nome,id)=>({guideEntryRenderer:{formattedTitle:{simpleText:nome},navigationEndpoint:{browseEndpoint:{browseId:id}}}});let dati;
Object.defineProperty(el,'data',{get:()=>dati,set(d){dati=d;el.innerHTML=${JSON.stringify(voceMenu('Subscriptions', '/feed/subscriptions', freccia(true)))}+'<div id="section-items">'+d.sectionItems.map(v=>v.guideEntryRenderer?.formattedTitle.simpleText).filter(Boolean).map(n=>'<a><img src="'+avatar[n]+'">'+n.replace('&','&amp;')+'</a>').join('')+'<a>'+${JSON.stringify(freccia())}.replace('class="freccia"','')+'Show more</a></div>'}});
const canali=${JSON.stringify(seguiti.map(([nome]) => [nome, idCanale(nome)]))}.map(c=>voce(...c));
el.data={headerEntry:voce('Subscriptions','FEsubscriptions'),sectionItems:[...canali.slice(0,5),{guideCollapsibleEntryRenderer:{expandableItems:canali.slice(5)}}]};
document.querySelector('#items').lastElementChild.before(el);
</script></html>`;

// Risponde al posto di YouTube: [tipo, contenuto].
export function risposta(u, corpo, piatte = false) {
  if (u.hostname === 'i.ytimg.com') return ['image/svg+xml', (piatte ? svgPiatto : svg)(...(copertine.get(u.pathname.split('/')[2]) || ['🎬', 0]))];
  if (u.pathname === '/') return ['text/html', home];
  if (u.pathname === '/demo-menu') return ['text/html', menu];
  if (u.pathname === '/feed/subscriptions') return ['text/html', iscrizioni];
  if (u.pathname === '/watch') return ['text/html', finale(u.searchParams.has('finito'))];
  if (u.pathname === '/youtubei/v1/search') return ['application/json', JSON.stringify((trovati[JSON.parse(corpo).query] || []).map(ricerca))];
  return [u.pathname.startsWith('/youtubei') ? 'application/json' : 'text/html', u.pathname.startsWith('/youtubei') ? '{}' : ''];
}
