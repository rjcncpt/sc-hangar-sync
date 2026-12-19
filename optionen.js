// SC Hangar Sync - Copyright (c) 2026 rjcncpt (https://rjcncpt.de). MIT License, see LICENSE.
// Popup of the toolbar button: pairing code, connection probe, "send automatically" (off by default).
'use strict';
(function () {
    const t = (key, ...a) => chrome.i18n.getMessage(key, a.map(String)) || key;
    const CODE_RE = /^HANGAR1-[1-9]\d{0,4}-[0-9a-f]{64}$/;
    const $ = (id) => document.getElementById(id);
    for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
    document.documentElement.lang = chrome.i18n.getUILanguage();

    const melde = (text, art) => { $('status').textContent = text; $('status').className = 'status' + (art ? ' ' + art : ''); };

    // Head: paired or not; paired shows the port from the code and the last send.
    async function zeigeZustand() {
        const s = await chrome.storage.local.get(['code', 'letzte', 'fehler', 'auto']);
        const port = (/^HANGAR1-(\d+)-/.exec(s.code || '') || [])[1];
        $('held').className = 'held' + (port ? '' : ' offen');
        $('zustand').textContent = t(port ? 'gekoppelt' : 'nichtGekoppeltKurz');
        $('zustandInfo').textContent = port ? [t('portZeile', port), s.letzte && t('zuletztGesendet', s.letzte.pledges)].filter(Boolean).join(' · ') : t('optionenIntro');
        const fehler = port && s.auto === true && s.fehler;
        $('zustandFehler').hidden = !fehler;
        $('zustandFehler').textContent = fehler ? t('fehler_' + fehler) : '';
    }
    zeigeZustand();

    chrome.storage.local.get(['code', 'auto', 'ort', 'intervall']).then((s) => {
        $('code').value = s.code || '';
        $('auto').checked = s.auto === true;
        $('intervall').value = [1, 6, 24, 168].includes(s.intervall) ? String(s.intervall) : '24';
        $('intervall').disabled = s.auto !== true;
        for (const el of document.getElementsByName('ort')) el.checked = el.value === (s.ort === 'box' ? 'box' : 'icon');
    });

    $('speichern').addEventListener('click', async () => {
        const code = $('code').value.trim();
        if (!CODE_RE.test(code)) return melde(t('fehler_codeForm'), 'fehler');
        await chrome.storage.local.set({ code });
        await chrome.storage.local.remove('fehler'); // new code: try again
        melde(t('gespeichert'), 'ok');
        zeigeZustand();
    });
    $('pruefen').addEventListener('click', async () => {
        const code = $('code').value.trim();
        if (!CODE_RE.test(code)) return melde(t('fehler_codeForm'), 'fehler');
        melde(t('pruefeLaeuft'));
        const r = await chrome.runtime.sendMessage({ art: 'pruefen', code }).catch(() => null);
        if (r && r.ok) melde(t('verbunden'), 'ok');
        else melde(t('fehler_' + ((r && r.fehler) || 'netz')), 'fehler');
    });
    $('trennen').addEventListener('click', async () => {
        await chrome.storage.local.remove(['code', 'zuletzt', 'letzte', 'fehler']);
        $('code').value = '';
        melde(t('getrennt'), 'ok');
        zeigeZustand();
    });
    for (const el of document.getElementsByName('ort')) el.addEventListener('change', () => chrome.storage.local.set({ ort: el.value }));
    $('auto').addEventListener('change', async (e) => {
        $('intervall').disabled = !e.target.checked;
        await chrome.storage.local.set({ auto: e.target.checked });
        zeigeZustand();
    });
    $('intervall').addEventListener('change', (e) => chrome.storage.local.set({ intervall: Number(e.target.value) }));
})();
