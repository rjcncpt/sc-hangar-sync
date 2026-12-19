// SC Hangar Sync - Copyright (c) 2026 rjcncpt (https://rjcncpt.de). MIT License, see LICENSE.
// Chrome/Edge only: reads the pledge pages for the service worker, which has no DOMParser.
'use strict';
chrome.runtime.onMessage.addListener((nachricht, absender, antworte) => {
    if (!absender || absender.id !== chrome.runtime.id || !nachricht || nachricht.art !== 'holen') return false;
    HangarHolen.holeCsv().then(antworte);
    return true;
});
