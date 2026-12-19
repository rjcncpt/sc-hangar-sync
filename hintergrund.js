// SC Hangar Sync - Copyright (c) 2026 rjcncpt (https://rjcncpt.de). MIT License, see LICENSE.
// Background: the only place that knows the pairing code and talks to the receiver on 127.0.0.1
// (PROTOKOLL.md). Answers messages of its own content script and popup only. With "send automatically"
// on, it also fetches the hangar by itself (holen.js), but only while the receiver is running.
'use strict';

const CODE_RE = /^HANGAR1-([1-9]\d{0,4})-([0-9a-f]{64})$/;
const STUNDE_MS = 60 * 60 * 1000;
const INTERVALLE = [1, 6, 24, 168]; // hours, popup
const ALARM = 'hangar';
const TAKT_MIN = 5; // how often "due?" is checked; RSI is asked only once per interval

/** "HANGAR1-<port>-<token>" -> { port, token } or null. */
function leseCode(code) {
    const m = CODE_RE.exec(String(code || '').trim());
    if (!m) return null;
    const port = Number(m[1]);
    return port <= 65535 ? { port, token: m[2] } : null;
}

/** POST /hangar; result { ok, pledges } or { ok: false, fehler } (keys of _locales: fehler_<key>). */
async function liefere(code, csv) {
    const k = leseCode(code);
    if (!k) return { ok: false, fehler: 'nichtGekoppelt' };
    let r;
    try {
        r = await fetch('http://127.0.0.1:' + k.port + '/hangar', {
            method: 'POST', cache: 'no-store', credentials: 'omit',
            headers: { Authorization: 'Bearer ' + k.token, 'Content-Type': 'text/csv; charset=utf-8' },
            body: csv,
        });
    } catch (_) { return { ok: false, fehler: 'netz' }; }
    let body = {};
    try { body = await r.json(); } catch (_) { /* no JSON: judged by status */ }
    if (r.status === 200) return { ok: true, pledges: Number.isInteger(body.pledges) ? body.pledges : 0 };
    const fehler = { 400: 'format', 401: 'code', 413: 'gross', 429: 'gesperrt', 503: 'bereit' }[r.status] || 'netz';
    return { ok: false, fehler, status: r.status };
}

/** Stores the result of a send: "letzte" for panel and popup, "fehler" for the popup and the retry. */
async function merke(r) {
    if (!r.ok) return chrome.storage.local.set({ fehler: r.fehler });
    await chrome.storage.local.set({ zuletzt: Date.now(), letzte: { pledges: r.pledges } });
    await chrome.storage.local.remove('fehler');
}

/** Due in the background? After a failure the next try comes after one hour. */
function faellig(s, jetzt) {
    if (s.auto !== true || !leseCode(s.code)) return false;
    const stunden = s.fehler ? 1 : INTERVALLE.includes(s.intervall) ? s.intervall : 24;
    return jetzt - (s.zuletzt || 0) >= stunden * STUNDE_MS;
}

/** { csv } or { fehler }. Chrome's service worker has no DOMParser: an offscreen document reads the pages. */
async function holeCsv() {
    if (!chrome.offscreen) return globalThis.HangarHolen.holeCsv(); // Firefox
    await chrome.offscreen.closeDocument().catch(() => {}); // left over from a stopped worker
    await chrome.offscreen.createDocument({ url: 'offscreen.html', reasons: ['DOM_PARSER'], justification: 'Read the pledge pages' });
    try { return await chrome.runtime.sendMessage({ art: 'holen' }); } finally { await chrome.offscreen.closeDocument(); }
}

async function hole() {
    const s = await chrome.storage.local.get(['code', 'auto', 'intervall', 'zuletzt', 'fehler']);
    if (!faellig(s, Date.now())) return;
    // Probe first: without a running receiver RSI is not asked, the next tick tries again.
    const probe = await liefere(s.code, '');
    if (!probe.ok && probe.status !== 400) {
        if (probe.fehler !== 'netz') await chrome.storage.local.set({ zuletzt: Date.now(), fehler: probe.fehler });
        return;
    }
    // Marked before the run: a crash does not repeat it at every tick.
    await chrome.storage.local.set({ zuletzt: Date.now(), fehler: 'unbekannt' });
    // An extension API call every 20 s keeps the background alive during a long hangar.
    const wach = setInterval(() => chrome.runtime.getPlatformInfo(), 20000);
    try {
        const r = await holeCsv();
        await merke(r && r.csv ? await liefere(s.code, r.csv) : { ok: false, fehler: (r && r.fehler) || 'unbekannt' });
    } finally { clearInterval(wach); }
}

let laufend = null;
const imHintergrund = () => laufend || (laufend = hole().catch(() => {}).finally(() => { laufend = null; }));

chrome.alarms.get(ALARM).then((a) => a || chrome.alarms.create(ALARM, { periodInMinutes: TAKT_MIN }));
chrome.alarms.onAlarm.addListener(imHintergrund);
chrome.runtime.onStartup.addListener(imHintergrund);

async function verarbeite(n) {
    const s = await chrome.storage.local.get(['code', 'auto', 'zuletzt']);
    if (n.art === 'senden') {
        if (typeof n.csv !== 'string') return { ok: false, fehler: 'format' };
        const r = await liefere(s.code, n.csv);
        // "letzte": what the panel still shows after a reload.
        await merke(r);
        return r;
    }
    if (n.art === 'automatisch') {
        const gekoppelt = !!leseCode(s.code);
        const jetzt = gekoppelt && s.auto === true && Date.now() - (s.zuletzt || 0) > STUNDE_MS;
        // Mark the attempt, so a failing receiver is not asked on every page view.
        if (jetzt) await chrome.storage.local.set({ zuletzt: Date.now() });
        return { gekoppelt, jetzt };
    }
    if (n.art === 'pruefen') {
        // Probe: an empty body is refused with 400 only after the code was accepted.
        const r = await liefere(n.code, '');
        if (r.ok || r.status === 400) return { ok: true };
        return r;
    }
    return { ok: false, fehler: 'unbekannt' };
}

chrome.runtime.onMessage.addListener((nachricht, absender, antworte) => {
    if (!absender || absender.id !== chrome.runtime.id || !nachricht || typeof nachricht !== 'object') return false;
    if (nachricht.art === 'holen') return false; // for the offscreen document
    verarbeite(nachricht).then(antworte, () => antworte({ ok: false, fehler: 'unbekannt' }));
    return true;
});
