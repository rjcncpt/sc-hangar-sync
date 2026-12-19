// SC Hangar Sync - Copyright (c) 2026 rjcncpt (https://rjcncpt.de). MIT License, see LICENSE.
// Packs the extension into one ZIP for the Chrome Web Store, Edge Add-ons and Firefox AMO.
// Node only (zlib), no dependencies:  node paket.js [target folder]
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const WURZEL = __dirname;
// Only what the browser loads; docs and this script stay out.
const DATEIEN = ['manifest.json', 'lesen.js', 'holen.js', 'inhalt.js', 'offscreen.html', 'offscreen.js', 'mobil.css', 'hintergrund.js', 'optionen.html', 'optionen.css', 'optionen.js', 'LICENSE'];
const ORDNER = ['_locales', 'icons'];

function alle() {
    const liste = [...DATEIEN];
    const lauf = (rel) => {
        for (const n of fs.readdirSync(path.join(WURZEL, rel)).sort()) {
            const r = rel + '/' + n;
            if (fs.statSync(path.join(WURZEL, r)).isDirectory()) lauf(r); else liste.push(r);
        }
    };
    ORDNER.forEach(lauf);
    return liste;
}

/** Minimal ZIP (deflate, no extra fields), enough for the stores. */
function zip(eintraege) {
    const lokal = [];
    const zentral = [];
    let versatz = 0;
    for (const { name, daten } of eintraege) {
        const n = Buffer.from(name, 'utf8');
        const gepackt = zlib.deflateRawSync(daten);
        const crc = zlib.crc32(daten);
        const kopf = Buffer.alloc(30);
        kopf.writeUInt32LE(0x04034b50, 0); kopf.writeUInt16LE(20, 4); kopf.writeUInt16LE(0x0800, 6); kopf.writeUInt16LE(8, 8);
        kopf.writeUInt32LE(0x00210000, 10); // fixed date 1980-01-01: same input, same ZIP
        kopf.writeUInt32LE(crc, 14); kopf.writeUInt32LE(gepackt.length, 18); kopf.writeUInt32LE(daten.length, 22); kopf.writeUInt16LE(n.length, 26);
        lokal.push(kopf, n, gepackt);
        const z = Buffer.alloc(46);
        z.writeUInt32LE(0x02014b50, 0); z.writeUInt16LE(20, 4); z.writeUInt16LE(20, 6); z.writeUInt16LE(0x0800, 8); z.writeUInt16LE(8, 10);
        z.writeUInt32LE(0x00210000, 12); z.writeUInt32LE(crc, 16); z.writeUInt32LE(gepackt.length, 20); z.writeUInt32LE(daten.length, 24);
        z.writeUInt16LE(n.length, 28); z.writeUInt32LE(versatz, 42);
        zentral.push(z, n);
        versatz += 30 + n.length + gepackt.length;
    }
    const zg = Buffer.concat(zentral);
    const ende = Buffer.alloc(22);
    ende.writeUInt32LE(0x06054b50, 0); ende.writeUInt16LE(eintraege.length, 8); ende.writeUInt16LE(eintraege.length, 10);
    ende.writeUInt32LE(zg.length, 12); ende.writeUInt32LE(versatz, 16);
    return Buffer.concat([...lokal, zg, ende]);
}

function packe(ziel) {
    const version = JSON.parse(fs.readFileSync(path.join(WURZEL, 'manifest.json'), 'utf8')).version;
    const datei = path.join(ziel, 'sc-hangar-sync-' + version + '.zip');
    fs.mkdirSync(ziel, { recursive: true });
    fs.writeFileSync(datei, zip(alle().map((name) => ({ name, daten: fs.readFileSync(path.join(WURZEL, name)) }))));
    return datei;
}

if (require.main === module) console.log(packe(path.resolve(process.argv[2] || path.join(WURZEL, 'dist'))));
module.exports = { packe, alle };
