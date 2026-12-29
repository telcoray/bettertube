<p align="center"><img src="better-youtube/icons/logo.svg" width="96" alt=""></p>
<h1 align="center">BetterTube</h1>
<p align="center">A small Chrome extension that makes YouTube worth scrolling again.</p>

YouTube's homepage keeps showing videos you have already watched, the same few channels, Shorts, and hours of focus music because you played it once. BetterTube hides the repeats and fills half of the page with channels you don't know yet.

It also puts your subscriptions first: they move to the top of the side menu, with the channels that just published before the others. On the rest of YouTube it can hide Shorts, suggestions and comments, and turn off autoplay.

![Turning BetterTube on: Shorts, AI-generated and watched videos and repeats disappear, new channels fill the gaps, and one of them is dismissed with ✕](docs/demo.gif)

<sub>The real extension running on a demo page with made-up videos. The switch at the top right is part of the demo: yours is in the settings panel. Recorded with <a href="https://github.com/telcoray/CrispCapture">CrispCapture</a>.</sub>

<details>
<summary>Before and after, as still images</summary>

| Before | After |
| --- | --- |
| ![Homepage with Shorts, watched videos, an AI-generated video, repeated channels and lots of focus music](docs/before.png) | ![Same homepage with BetterTube: no Shorts, no watched or AI-generated videos, one video per channel, and new channels mixed in](docs/after.png) |

With **Hide suggestions at video end** turned on, the player stays clean when a video ends:

![The end of a video in a demo player, before and after: the creator's cards and the grid of suggestions disappear](docs/end.png)

</details>

## Features

### Homepage

**Hide**
- Shorts
- Rows of videos reserved for paying channel members
- Videos under 1K views
- Videos made with AI: the ones YouTube labels as *Made with AI*, or whose title says so
- Videos you have already watched, from 10% to 90% of the video (default 50%). You can keep music you have already played
- Videos older than 3 months, 1 month or 2 weeks (off by default)

**Limit repeats**, counted over 42 videos in a row
- Same channel: 1 by default
- Same topic: 2 by default. Topics are lists of words: click **Edit** next to the setting to change them
- Same word in the title: 3 by default
- Music: at most 20% of videos by default, at every point of the page and not just on average

If YouTube only recommends a handful of channels, the channel, topic and word limits loosen by themselves, so the page doesn't end after a few rows. Inside a YouTube category such as *Music* or *Gaming*, topic, word and music limits are off.

**New channels**
- Mixes in videos from channels you don't follow and haven't watched: none, 25%, 50% (default), 75% or 100% of the page
- Finds them from the interests you write down and from videos related to your history
- They look like any other video. Hover one and click ✕ to stop seeing that channel

**Display**
- 3 to 7 videos per row, also on the subscriptions page
- Original titles instead of YouTube's automatic translations (off by default)
- No half-empty rows: YouTube's sections wait for the row above them to fill up

### Rest of YouTube

<img src="docs/menu.png" width="450" alt="Side menu before and after: Subscriptions moves right below Home with the channels that published most recently first, and Shorts moves to the bottom">

**Side menu**
- Subscriptions right below Home, and Shorts at the bottom
- Channels sorted by latest video instead of A to Z. Channels with no recent video stay in alphabetical order after the others

**Subscriptions page**
- Hides the *Most relevant* row at the top. No video is filtered out

**Video page**, all off by default
- Hide suggestions next to the video. Playlists and live chat stay
- Hide suggestions inside the player when a video ends: the creator's cards in the last seconds and YouTube's grid afterwards
- Hide comments
- Turn off autoplay in YouTube's player. YouTube remembers it, so turning this option off doesn't switch autoplay back on

**Search, subscriptions and side menu**
- Hide Shorts (off by default). Channel pages keep them

## Settings

Click the extension icon to change anything. The **Homepage** and **Rest of YouTube** tabs follow the list above. **Activity** shows what was hidden and why, the watch log and the channels you dismissed. The panel follows your light or dark theme.

<p align="center"><img src="docs/popup.png" width="560" alt="BetterTube settings panel in light and dark theme"></p>

## Installation

BetterTube is not on the Chrome Web Store, so you load it by hand:

1. Download `BetterTube-x.y.z.zip` from the [latest release](https://github.com/telcoray/bettertube/releases/latest) and extract it in a folder you won't move.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the extracted `BetterTube` folder. If you cloned the repository instead, choose `better-youtube`.
4. Open the YouTube homepage. New channels show up after a few seconds.

To update, replace the files in the same folder with those from the new release, click the reload icon on BetterTube in `chrome://extensions`, then refresh YouTube.

> Chrome ties settings and the watch log to the folder's location. If you move the folder, you start from scratch.

## Privacy

BetterTube has no server and no analytics. Its only extension permission is `storage`, and it only runs on `www.youtube.com`.

- **What it reads:** the homepage, the progress of the video you are watching and, to know which channels are new to you, your YouTube subscriptions and history pages. To sort channels in the side menu, it also reads your subscriptions feed. Those pages are requested with your YouTube session, as if you opened them yourself.
- **What it sends:** searches for your interests, and the IDs of videos to get related videos, original titles and the *Made with AI* label (one small request per video shown, only once). These requests go only to YouTube, without your account's cookies, so they don't end up in your history. YouTube still sees your IP address.
- **What it stores:** settings, watch log, date of the latest video of the channels you follow, found videos and channels, original titles and which videos are made with AI, in this browser only. You can clear the watch log from the panel.

## Limitations

- View counts, ages, members-only rows and the *Most relevant* row are recognized when YouTube is in English or Italian. In other languages the related filters may do nothing.
- The *Made with AI* label depends on creators declaring it or YouTube detecting it, so some AI videos stay. The label is checked after a video appears, so an AI video can show for a moment before it is hidden.
- YouTube changes its page often, and any change can break the extension until it is updated.
- The ⋮ menu is missing on videos added by BetterTube.
- With new channels at 100%, the page ends when BetterTube runs out of new videos, and starts again when it finds more.
- After many requests in a short time YouTube may refuse new ones for a while. The rest keeps working.

## Development

Plain JavaScript and CSS, no build step. Code comments and names are in Italian.

| File in `better-youtube/` | What it does |
| --- | --- |
| `filtro.js` | Default settings and the rules that decide what to hide |
| `content.js` | Reads the homepage, applies the rules, keeps the watch log |
| `scoperta.js` | Finds videos from new channels and mixes them in |
| `titoli.js` | Looks up original titles |
| `sintetici.js` | Checks which videos YouTube labels as made with AI |
| `iscrizioni.js`, `iscrizioni-pagina.js` | Sort the channels under Subscriptions in the side menu |
| `home.css` | Styles for the homepage, the side menu, the subscriptions and video pages, and hidden Shorts |
| `popup.*` | Settings panel |

The tests need Node.js, Git Bash and Chrome in its default Windows location. They use temporary Chrome profiles, never yours:

```bash
mkdir -p /tmp/bettertube && bash test/run.sh "$(cygpath -m /tmp/bettertube)"
```

Some parts open real YouTube pages, and `vero` sends about 80 requests to YouTube. Run too often, it gets `403` responses for a while.

To regenerate the images in this README (the GIF needs a [CrispCapture](https://github.com/telcoray/CrispCapture) folder, ready to use):

```bash
node docs/screenshots.mjs "/c/Program Files/Google/Chrome/Application/chrome.exe"
node docs/gif.mjs ../CrispCapture
```

## License

[MIT](LICENSE). BetterTube is an independent project, not affiliated with or endorsed by YouTube or Google.
