# BetterTube

A lightweight, dependency-free Chrome extension (Manifest V3) that cleans up the YouTube homepage: hides Shorts and already-watched videos, limits repetitive channels, topics, and music, restores original video titles, and mixes in videos from channels you haven't seen yet.

## Features

- **Hide clutter**:
  - **Shorts**: hidden via CSS at `document_start` with no flash.
  - **Watched videos**: tracks watch progress locally in the browser and hides videos above a configurable threshold (default `50%`).
  - **Low-view videos**: optionally hides videos under 1K views.
  - **Age limit**: optionally hides videos older than 2 weeks, 1 month, or 3 months.
- **Anti-repetition limits** (rolling window of 42 visible videos, with automatic stall protection):
  - Max videos per **channel**, **topic** (customizable keyword rules), and **repeated title word**.
  - **Music cap**: enforces a maximum share of music videos throughout the feed (not just on average).
  - Automatically relaxes topic limits when you select a YouTube category chip (e.g. *Music*, *Gaming*).
- **Discover new channels**:
  - Mixes videos from channels you aren't subscribed to and haven't watched into the homepage grid (`0%`, `25%`, `50%`, or `75%`).
  - Uses your custom list of interests and related videos from your watch history, with one-click dismiss (`✕`) per channel.
- **Layout & original titles**:
  - Custom videos per row (`3`–`7` or automatic).
  - Optional original (untranslated) video titles.

## Privacy

- Requires only the `storage` permission.
- Zero external servers, zero telemetry: settings and the watch log stay strictly in `chrome.storage.local`.
- Discovery and title lookups run with `credentials: 'omit'` so they never pollute your YouTube history or recommendations.

## Installation

1. Clone or download this repository.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select the `better-youtube` folder.

After editing any file: click the reload icon on BetterTube in `chrome://extensions`, then refresh YouTube.

> Note: Chrome ties extension storage (settings and watch log) to the folder path. Moving the folder creates a new extension ID.

## Tests

Requires Node.js, Git Bash, and Chrome. Tests run in isolated temporary Chrome profiles.

```bash
mkdir -p /tmp/bettertube && bash test/run.sh "$(cygpath -m /tmp/bettertube)"
```

> The `vero` test sends ~80 live requests to YouTube; running it repeatedly in a short time may trigger temporary `403` responses.

## License

[MIT](LICENSE)
