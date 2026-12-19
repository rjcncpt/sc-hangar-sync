// SC Hangar Sync - Copyright (c) 2026 rjcncpt (https://rjcncpt.de). MIT License, see LICENSE.
// Reads all pledge pages with the user's own RSI session. Used by the content script (on the pledge page),
// the offscreen document (Chrome, Edge) and the background (Firefox).
'use strict';
(function (wurzel) {
    const SEITE = 'https://robertsspaceindustries.com';
    const MAX_SEITEN = 200;
    const VERSUCHE = 3;
    const PAUSE_MS = 4000;
    const pause = (ms) => new Promise((r) => setTimeout(r, ms));

    async function holeSeite(url) {
        for (let versuch = 1; versuch <= VERSUCHE; versuch++) {
            const r = await fetch(url, { credentials: 'include', cache: 'no-store', headers: { Accept: 'text/html' } });
            if (r.ok) return new DOMParser().parseFromString(await r.text(), 'text/html');
            if ((r.status === 429 || r.status === 503) && versuch < VERSUCHE) { await pause(PAUSE_MS * versuch); continue; }
            throw new Error('http');
        }
        throw new Error('http');
    }

    /** All pages until a page brings no new pledge id (RSI repeats the last page). */
    async function sammle(praefix, melde) {
        const gesehen = new Set();
        const alle = [];
        for (let nr = 1; nr <= MAX_SEITEN; nr++) {
            melde(nr, alle.length);
            const { pledges, leer } = wurzel.HangarLesen.lesePledges(await holeSeite(SEITE + praefix + '/account/pledges?page=' + nr));
            if (leer && nr === 1) throw new Error('leer');
            const neu = pledges.filter((p) => !gesehen.has(p.id));
            if (!neu.length) break;
            for (const p of neu) { gesehen.add(p.id); alle.push(p); }
        }
        return alle;
    }

    /** Key of _locales (fehler_<art>) for an error of sammle. */
    const art = (err) => (['seite', 'leer', 'http'].includes(err && err.message) ? err.message : 'unbekannt');

    /** Without a page: { csv } or { fehler }. "/en": the address without language may drop "?page=". */
    async function holeCsv() {
        try { return { csv: wurzel.HangarLesen.baueCsv(await sammle('/en', () => {})) }; } catch (err) { return { fehler: art(err) }; }
    }

    wurzel.HangarHolen = { sammle, holeCsv, art };
})(globalThis);
