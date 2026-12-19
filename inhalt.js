// SC Hangar Sync - Copyright (c) 2026 rjcncpt (https://rjcncpt.de). MIT License, see LICENSE.
// Content script on the RSI pledge page: a panel with "Send hangar". Reads all pledge pages
// with the user's own session (same origin), builds the CSV (lesen.js) and hands it to the background,
// which sends it to the receiver on 127.0.0.1. Nothing happens without a click, unless the user turned
// on "send automatically" in the options (at most once an hour).
'use strict';
(function () {
    const L = globalThis.HangarLesen;
    const t = (key, ...a) => chrome.i18n.getMessage(key, a.map(String)) || key;
    let laeuft = false;
    let letzteCsv = null;

    // Locale prefix of the current address ("/en/account/pledges" -> "/en").
    const praefix = (/^(\/[a-z]{2}(?:-[A-Z]{2})?)?\/account\/pledges/.exec(location.pathname) || [])[1] || '';

    // ── Panel (Shadow DOM: the RSI styles stay outside) ──
    // Two places (popup): "icon" = pill bottom right that opens a card, "box" = strip docked under the box of
    // "Star Citizen: Hangar Extension"; as long as that box is not there, the pill is used.
    const ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28.3 20" aria-hidden="true"><path fill-rule="evenodd" d="M10.2,7.9l-.9-1.2c0-.1-.1-.2-.3-.3-.3-.2-.7,0-.9.3-.1.2-.1.5,0,.7l1.8,3.9-6.8,2c-.1,0-.2,0-.3.2-.3.3-.3.7,0,.9.2.2.4.2.6.2l6.5-1.1c.5,1.6,2.3,3.3,4.4,3.3s3.9-1.7,4.4-3.3l6.5,1.1c.2,0,.5,0,.6-.2.3-.3.2-.7,0-.9,0,0-.2-.1-.3-.2l-6.9-2,1.8-3.9c.1-.2.1-.4,0-.7-.2-.3-.6-.4-.9-.3-.1,0-.2.1-.3.3l-.9,1.2h-8ZM10.7,8.6l1,1.3c.7-.4,1.6-.6,2.6-.6s1.8.2,2.6.6l1-1.3h-7ZM16.7,12.6c0,.2-.2.8-.8,1.4-.5.5-1.2.8-1.8.8s-1.2-.3-1.8-.8c-.6-.6-.8-1.2-.8-1.4s0-.4.5-.7c.5-.3,1.2-.6,2-.6s1.6.3,2,.6c.5.3.5.6.5.7Z"/><path d="M23.4,15.2c-.3.5-.1,1.1.3,1.4.5.3,1.1.1,1.4-.3.3-.5.1-1.1-.3-1.4-.5-.3-1.1-.1-1.4.3Z"/><path d="M4.7,16.5c.5-.3.6-.9.3-1.4-.3-.5-.9-.6-1.4-.3-.5.3-.6.9-.3,1.4.3.5.9.6,1.4.3Z"/><path fill-rule="evenodd" d="M.1,5.3c0-.8.5-1.5,1.2-1.8l3.3-1.4c6.1-2.6,13-2.6,19.1,0l3.3,1.4c.7.3,1.2,1,1.2,1.8v14.7H.1V5.3ZM26.2,5.3v12.7H2.1V5.3l3.3-1.4c5.6-2.4,11.9-2.4,17.5,0l3.3,1.4Z"/></svg>';
    const symbol = () => document.importNode(new DOMParser().parseFromString(ICON, 'image/svg+xml').documentElement, true);
    const neu = (tag, klasse, text) => {
        const e = document.createElement(tag);
        if (klasse) e.className = klasse;
        if (text) e.textContent = text;
        if (tag === 'button') e.type = 'button';
        return e;
    };
    const wirt = neu('div');
    const schatten = wirt.attachShadow({ mode: 'closed' });
    const stil = neu('style');
    stil.textContent = ':host{all:initial;display:block}[hidden]{display:none!important}' +
        '.wrap{font:13px/1.45 Roboto,"Segoe UI",sans-serif;color:#fff;text-align:left}' +
        '.karte{background:#0a0e23;border:1px solid #223060;border-radius:10px;padding:10px 12px;box-shadow:0 6px 24px #000a}' +
        '.titel{font:600 15px Rajdhani,"Segoe UI",sans-serif}.status{margin:4px 0 0;font-size:12px;color:#e8eeff}' +
        '.status:empty{display:none}.status.fehler{color:#f87171}.status.ok{color:#22c55e}' +
        'svg{width:26px;height:19px;flex:none;fill:currentColor}' +
        'button{font:500 13px Roboto,"Segoe UI",sans-serif;cursor:pointer;border:0;border-radius:10px;height:32px;padding:0 14px;background:#1e3fa8;color:#fff}' +
        'button:hover{background:#2855c8}button.zweit{background:#ffffff14}button:disabled{opacity:.6;cursor:default}' +
        'button:focus-visible{outline:2px solid #4f8ef7;outline-offset:2px}' +
        '.icon{position:fixed;right:16px;bottom:16px;z-index:2147483646}' +
        '.icon .karte{position:absolute;right:0;bottom:50px;width:240px;box-sizing:border-box}.icon .karte>svg{display:none}' +
        '.icon .karte button{width:100%;margin-top:8px}' +
        '.pille{display:flex;align-items:center;gap:7px;float:right;height:40px;padding:0 16px;border-radius:20px;border:1px solid #223060;box-shadow:0 4px 16px #000a}' +
        '.box .karte{display:flex;flex-wrap:wrap;gap:8px;align-items:center;border-radius:0 0 10px 10px}' +
        '.box .status.hinweis{display:none}.box .karte>svg{color:#4f8ef7}.box .text{flex:1;min-width:105px}.box button{padding:0 10px}.box .pille{display:none}';
    const wrap = neu('div', 'wrap icon');
    const karte = neu('div', 'karte');
    karte.setAttribute('role', 'region');
    karte.setAttribute('aria-label', 'SC Hangar Sync');
    karte.hidden = true;
    const text = neu('div', 'text');
    const status = neu('p', 'status');
    status.setAttribute('aria-live', 'polite');
    text.append(neu('div', 'titel', 'SC Hangar Sync'), status);
    const senden = neu('button', '', t('senden'));
    const datei = neu('button', 'zweit', t('dateiSpeichern'));
    datei.hidden = true;
    karte.append(symbol(), text, senden, datei);
    const pille = neu('button', 'pille');
    pille.append(symbol(), 'Sync');
    pille.setAttribute('aria-label', 'SC Hangar Sync');
    wrap.append(karte, pille);
    schatten.append(stil, wrap);

    let ort = 'icon';
    let offen = false;
    function platziere() {
        const knopf = ort === 'box' && document.querySelector('.js-download-csv');
        const box = knopf && knopf.closest('.content-block1');
        if (box && box.nextElementSibling !== wirt) box.after(wirt);
        else if (!box && wirt.parentNode !== document.documentElement) document.documentElement.appendChild(wirt);
        wrap.className = 'wrap ' + (box ? 'box' : 'icon');
        karte.hidden = !box && !offen;
        pille.setAttribute('aria-expanded', String(offen));
    }
    const oeffne = (an) => { offen = an; platziere(); };
    pille.addEventListener('click', () => oeffne(!offen));
    wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape' && offen) { oeffne(false); pille.focus(); } });
    // Phones: the fixed box of the other extension (.js-bulk-ui) covers the page. mobil.css puts it into the
    // flow; it is appended at the end of #billing, so move it above the pledge list.
    const schmal = matchMedia('(max-width: 767px)');
    function rueckeBox() {
        if (!schmal.matches) return;
        const box = document.querySelector('.js-bulk-ui');
        const liste = document.querySelector('.js-pledge-id')?.closest('ul');
        if (box && liste && box.nextElementSibling !== liste) liste.before(box);
    }
    schmal.addEventListener('change', rueckeBox);
    platziere();
    rueckeBox();
    // The other extension builds its box late and may rebuild it.
    new MutationObserver(() => { rueckeBox(); if (ort === 'box') platziere(); }).observe(document.body, { childList: true, subtree: true });
    chrome.storage.local.get('ort').then((s) => { ort = s.ort === 'box' ? 'box' : 'icon'; platziere(); });
    chrome.storage.onChanged.addListener((a) => { if (a.ort) { ort = a.ort.newValue === 'box' ? 'box' : 'icon'; platziere(); } });

    const melde = (text, art) => { status.textContent = text; status.className = 'status' + (art ? ' ' + art : ''); };

    // Last successful send, stays visible after a reload.
    const gesendet = (pledges) => melde(t('gesendet', pledges), 'ok');
    chrome.storage.local.get('letzte').then((s) => { if (s.letzte && !status.textContent) gesendet(s.letzte.pledges); });

    function speichereDatei() {
        if (!letzteCsv) return;
        const d = new Date();
        const tag = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        const url = URL.createObjectURL(new Blob([letzteCsv], { type: 'text/csv' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = 'sc-hangar-' + tag + '.csv';
        schatten.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        melde(t('dateiGespeichert'), 'ok');
    }

    async function lauf() {
        if (laeuft) return;
        laeuft = true;
        senden.disabled = true;
        datei.hidden = true;
        try {
            const pledges = await HangarHolen.sammle(praefix, (nr, anzahl) => melde(t('statusSeite', nr, anzahl)));
            letzteCsv = L.baueCsv(pledges);
            melde(t('statusSenden', pledges.length));
            const r = await chrome.runtime.sendMessage({ art: 'senden', csv: letzteCsv });
            if (r && r.ok) gesendet(r.pledges);
            else {
                melde(t('fehler_' + ((r && r.fehler) || 'netz')), 'fehler');
                datei.hidden = false;
            }
        } catch (err) {
            melde(t('fehler_' + HangarHolen.art(err)), 'fehler');
        } finally {
            laeuft = false;
            senden.disabled = false;
        }
    }

    senden.addEventListener('click', lauf);
    datei.addEventListener('click', speichereDatei);

    // Automatically: only when turned on in the options and paired; the background keeps the hour limit.
    chrome.runtime.sendMessage({ art: 'automatisch' }).then((r) => {
        if (r && r.gekoppelt === false) melde(t('nichtGekoppelt'), 'hinweis'); // shown in the card only, not in the strip
        if (r && r.jetzt) { oeffne(true); lauf(); }
    }).catch(() => {});
})();
