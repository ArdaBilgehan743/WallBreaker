// rules/scriptlet-rules.js — per-host scriptlet application table.
// Runs in MAIN world at document_start, after scriptlets.js.
//
// Each entry is [scriptletName, ...args]. The "*" key applies on every site.
// Host keys are matched as suffixes, so "forbes.com" also covers
// "www.forbes.com" and any subdomain.

(() => {
  'use strict';
  if (!window._AAK_SCRIPTLETS) return;

  const rules = {
    // ─── Global — neutralize common detection flags everywhere ──────────────
    '*': [
      ['setConstant', 'canRunAds',         'true'],
      ['setConstant', 'canShowAds',        'true'],
      ['setConstant', 'isAdBlockActive',   'false'],
      ['setConstant', 'blockAdBlock',      'noopFunc'],
      ['setConstant', 'fuckAdBlock',       'noopFunc'],
      ['setConstant', 'FuckAdBlock',       'noopFunc'],
      ['setConstant', 'BlockAdBlock',      'noopFunc'],
      ['setConstant', 'sniffAdBlock',      'noopFunc'],
      ['setConstant', 'adBlockEnabled',    'false'],
      ['setConstant', 'adBlockDetected',   'false'],
      ['setConstant', 'adsbygoogle.loaded','true'],
    ],

    // ─── Forbes ─────────────────────────────────────────────────────────────
    'forbes.com': [
      ['abortOnPropertyRead', 'zephr'],
      ['setConstant',         'zephr.outcomes.showAdblockModal', 'false'],
    ],

    // ─── Business Insider (Piano / tinypass) ────────────────────────────────
    'businessinsider.com': [
      ['setConstant', 'tp.pianoIdHelper.isAdBlockerEnabled', 'falseFunc'],
      ['noFetchIf',   'api\\.tinypass\\.com'],
    ],

    // ─── Wired (Zephr) ──────────────────────────────────────────────────────
    'wired.com': [
      ['abortOnPropertyRead', 'zephr'],
      ['setConstant',         'cns.ads.adBlockDetected', 'false'],
    ],

    // ─── YouTube ────────────────────────────────────────────────────────────
    'youtube.com': [
      ['setConstant', 'ytInitialPlayerResponse.playabilityStatus.status', 'OK'],
      ['preventSetTimeout', 'adblock'],
    ],

    // ─── Turkish news outlets — most use a simple isAdBlocked flag ─────────
    'hurriyet.com.tr': [
      ['setConstant', 'isAdBlockActive', 'false'],
      ['setConstant', 'adblockDetected', 'false'],
    ],
    'sozcu.com.tr': [
      ['setConstant', 'adblockDetected', 'false'],
    ],
    'milliyet.com.tr': [
      ['setConstant', 'adblockDetected', 'false'],
    ],
    'sabah.com.tr': [
      ['setConstant', 'adblockDetected', 'false'],
    ],
    'haberturk.com': [
      ['setConstant', 'adblockDetected', 'false'],
    ],
  };

  const run = (entries) => {
    if (!entries) return;
    for (const [name, ...args] of entries) {
      const fn = window._AAK_SCRIPTLETS[name];
      if (typeof fn !== 'function') continue;
      try { fn(...args); }
      catch (e) { /* silent — scriptlets are best-effort */ }
    }
  };

  const host = location.hostname.replace(/^www\./, '');
  run(rules['*']);
  for (const key of Object.keys(rules)) {
    if (key === '*') continue;
    if (host === key || host.endsWith('.' + key)) run(rules[key]);
  }
})();
