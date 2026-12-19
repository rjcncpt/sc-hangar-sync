// SC Hangar Sync - Copyright (c) 2026 rjcncpt (https://rjcncpt.de). MIT License, see LICENSE.
// Reads pledges from the RSI pledge page (/account/pledges) and builds the hangar CSV (PROTOKOLL.md).
// Pure: works on any DOM document (browser DOMParser, tests) and has no browser API.
// Page structure (class names) as documented by HangarXPLOR (dolkensp, MIT): .js-pledge-id,
// .js-pledge-name, .js-pledge-value, .date-col, .js-reclaim, .item > .title + .kind.
'use strict';
(function (wurzel) {
    const SPALTEN = ['Pledge ID', 'Pledge Date', 'Pledge Cost', 'Meltable', 'Giftable', 'Pledge Name', 'Pledge Content', 'Content Type'];

    /** Text of an element, whitespace collapsed; '' if missing. */
    const text = (el) => (el ? String(el.textContent || '').replace(/\s+/g, ' ').trim() : '');
    const wert = (el) => (el ? String(el.value !== undefined ? el.value : el.getAttribute('value') || '').trim() : '');

    // RSI lists some contents (insurance, game packages) without a kind.
    function artOhneKind(titel) {
        if (/insurance/i.test(titel)) return 'Insurance';
        return 'Other';
    }

    /** "$1,250.00 USD" -> "1250.00 USD" (amount and currency the CSV expects). */
    function betrag(roh) {
        const zahl = Number(String(roh).replace(/[^0-9.]/g, ''));
        const waehrung = (/\b([A-Z]{3})\b/.exec(roh) || [])[1] || 'USD';
        return (Number.isFinite(zahl) ? zahl : 0).toFixed(2) + ' ' + waehrung;
    }

    /**
     * Pledges of one page. Returns { pledges, leer } - leer: RSI marks an empty hangar.
     * Throws if the page is not a pledge page (login page, error page, changed layout): never half a hangar.
     */
    function lesePledges(doc) {
        const ids = [...doc.querySelectorAll('.js-pledge-id')];
        if (!ids.length) {
            if (doc.querySelector('.empty-list, .empy-list')) return { pledges: [], leer: true };
            throw new Error('seite');
        }
        const pledges = ids.map((idEl) => {
            // The pledge row holds the hidden inputs and the item list.
            const zeile = idEl.closest('li') || idEl.parentElement;
            const id = wert(idEl);
            const name = wert(zeile.querySelector('.js-pledge-name'));
            if (!id || !name) throw new Error('seite');
            const datum = text(zeile.querySelector('.date-col')).replace(/^created:\s*/i, '');
            const labels = [...zeile.querySelectorAll('.label')].map(text);
            const inhalte = [...zeile.querySelectorAll('.item')].map((item) => {
                const titel = text(item.querySelector('.title'));
                const kind = text(item.querySelector('.kind'));
                return titel ? { name: titel, typ: kind || artOhneKind(titel) } : null;
            }).filter(Boolean);
            // A pledge without visible contents still counts (the CSV needs one row per pledge).
            if (!inhalte.length) inhalte.push({ name, typ: 'Other' });
            return {
                id, datum, kosten: betrag(wert(zeile.querySelector('.js-pledge-value'))), name, inhalte,
                schmelzbar: !!zeile.querySelector('.js-reclaim'),
                verschenkbar: labels.some((l) => /gift/i.test(l)) || !!zeile.querySelector('.js-gift'),
            };
        });
        return { pledges, leer: false };
    }

    /** RFC 4180: every field quoted, quotes doubled. */
    const feld = (v) => '"' + String(v).replace(/"/g, '""') + '"';

    /** One row per content item, columns SPALTEN. */
    function baueCsv(pledges) {
        const zeilen = [SPALTEN.join(',')];
        for (const p of pledges) {
            for (const i of p.inhalte) {
                zeilen.push([p.id, p.datum, p.kosten, p.schmelzbar ? 'yes' : 'no', p.verschenkbar ? 'yes' : 'no', p.name, i.name, i.typ].map(feld).join(','));
            }
        }
        return zeilen.join('\r\n') + '\r\n';
    }

    const api = { SPALTEN, lesePledges, baueCsv, betrag };
    if (typeof module === 'object' && module.exports) module.exports = api;
    else wurzel.HangarLesen = api;
})(globalThis);
