# SC Hangar Sync

Browser extension for Chrome, Edge and Firefox. It reads your own Star Citizen hangar on the RSI site
(`robertsspaceindustries.com/account/pledges`) and sends it to a program on your computer (`127.0.0.1`).
Open source (MIT, see `LICENSE`): any program can receive the hangar,
see `PROTOKOLL.md`.

## What it does

- On the RSI page “My Hangar” **Send hangar** appears: behind a button bottom right, or (popup) docked below the box of “Star Citizen: Hangar Extension”. It reads all pledge pages with
  your existing sign-in in this browser and sends one CSV file to the paired program.
- Phones: the box of “Star Citizen: Hangar Extension” no longer covers the page, it sits above the pledge list (`mobil.css`).
- **Send automatically** (popup, off by default): opening the page sends without a click, at most once an hour.
  It also works without an open page: while the browser runs, the paired program is reachable and you are signed in
  at RSI, the extension reads the hangar in the background. Interval (popup): 1 h, 6 h, 24 h (default) or 7 days.
  The program is asked first (every 5 minutes once due), so RSI is not contacted while it is closed.
  After a failure it tries again after an hour; the popup shows the reason.
- Program not reachable: **Save as file** offers the CSV as a download (`sc-hangar-<date>.csv`).
- Only reads. Talks only to `robertsspaceindustries.com` (your pledge pages) and `127.0.0.1`.
  No analytics, no ads, no server, no remote code. Stored in the browser: the pairing code, the
  “automatically” switch and interval, the last error, the panel position and time and pledge count of the last send (`storage.local`).

## Install (unpacked)

- **Chrome/Edge:** `chrome://extensions` (Edge: `edge://extensions`) › Developer mode › “Load unpacked” › this folder.
- **Firefox:** `about:debugging` › This Firefox › “Load Temporary Add-on” › `manifest.json`.

Then in the receiving program turn on direct import, copy the pairing code (`HANGAR1-…`) and paste it into the
extension popup (click the toolbar icon).

## Package

`node paket.js` writes `dist/sc-hangar-sync-<version>.zip` (one package for all three stores).

## Credits

The class names of the RSI pledge page follow the documentation in
[HangarXPLOR](https://github.com/dolkensp/HangarXPLOR) by Peter Dolkens (MIT). No code was taken from it.

---

© 2026 [rjcncpt](https://rjcncpt.de) · MIT License
