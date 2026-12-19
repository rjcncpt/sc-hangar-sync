<p align="center">
  <img src="icons/icon-128.png" width="96" height="96" alt="SC Hangar Sync icon">
</p>

<h1 align="center">SC Hangar Sync</h1>

<p align="center">
  Send your Star Citizen hangar from the RSI website to a program on your own computer.<br>
  Browser extension for <b>Chrome</b>, <b>Edge</b> and <b>Firefox</b>.
</p>

<p align="center">
  <a href="https://github.com/rjcncpt/sc-hangar-sync/releases/latest"><img src="https://img.shields.io/github/v/release/rjcncpt/sc-hangar-sync?label=download" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT License"></a>
  <img src="https://img.shields.io/badge/Chrome%20%C2%B7%20Edge%20%C2%B7%20Firefox-supported-success" alt="Chrome, Edge, Firefox">
</p>

---

The extension reads your own hangar on the RSI site
(`robertsspaceindustries.com/account/pledges`) and sends it to a program on your computer (`127.0.0.1`).
It is open source (MIT): any program can receive the hangar, the format is described in [`PROTOKOLL.md`](PROTOKOLL.md).

<p align="center">
  <img src="https://www.sc-deutsch-launcher.de/img/screenshots/hangar-sync.png" alt="SC Hangar Sync on the RSI page “My Hangar”">
</p>

## Features

- **Send hangar** – on the RSI page “My Hangar” a button appears bottom right, or (popup) docked below the box of
  “Star Citizen: Hangar Extension”. It reads all pledge pages with your existing sign-in in this browser and sends
  one CSV file to the paired program.
- **Send automatically** (popup, off by default) – opening the page sends without a click, at most once an hour.
  It also works without an open page: while the browser runs, the paired program is reachable and you are signed in
  at RSI, the extension reads the hangar in the background.
  - Interval: 1 h, 6 h, 24 h (default) or 7 days.
  - The program is asked first (every 5 minutes once due), so RSI is not contacted while it is closed.
  - After a failure it tries again after an hour; the popup shows the reason.
- **Save as file** – if the program is not reachable, the CSV is offered as a download (`sc-hangar-<date>.csv`).
- **Phones** – the box of “Star Citizen: Hangar Extension” no longer covers the page, it sits above the pledge list (`mobil.css`).

## Privacy

> [!NOTE]
> The extension **only reads**. It talks only to `robertsspaceindustries.com` (your pledge pages) and `127.0.0.1`.
> No analytics, no ads, no server, no remote code.

Stored in the browser (`storage.local`): the pairing code, the “automatically” switch and interval, the last error,
the panel position, and the time and pledge count of the last send.

## Install

Download the ZIP from the [latest release](https://github.com/rjcncpt/sc-hangar-sync/releases/latest) and extract it
to a permanent folder. Do not delete the folder: the browser loads the extension from there.

<details open>
<summary><b>Chrome</b></summary>

1. Enter `chrome://extensions` in the address bar.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and select the extracted folder.

</details>

<details open>
<summary><b>Edge</b></summary>

1. Enter `edge://extensions` in the address bar.
2. Turn on **Developer mode** (left side).
3. Click **Load unpacked** and select the extracted folder.

</details>

<details open>
<summary><b>Firefox</b></summary>

1. Enter `about:debugging#/runtime/this-firefox` in the address bar.
2. Click **Load Temporary Add-on…** and select `manifest.json` in the extracted folder.

> [!IMPORTANT]
> Firefox removes temporary add-ons when it closes: load it again after every restart.

</details>

### Pair with the program

1. In the receiving program, turn on direct import.
2. Copy the pairing code (`HANGAR1-…`).
3. Click the extension icon in the toolbar and paste the code into the popup.

### Update

Extract the new ZIP into the same folder, then click **Reload** on the extension in Chrome/Edge
(Firefox: load it again).

## Build

```sh
node paket.js
```

Writes `dist/sc-hangar-sync-<version>.zip`, one package for all three browsers.

## Credits

Works alongside the [Star Citizen Hangar Extension](https://chromewebstore.google.com/detail/star-citizen-hangar-exten/jeoidbfcbdplammndhpflojejmpkjcfm) by **AlyxOne** (MIT License).

The class names of the RSI pledge page follow the documentation in
[HangarXPLOR](https://github.com/dolkensp/HangarXPLOR) by Peter Dolkens (MIT). No code was taken from it.

---

<p align="center">© 2026 <a href="https://rjcncpt.de">rjcncpt</a> · <a href="LICENSE">MIT License</a></p>
