// rules/cosmetic-data.js — loaded before content.js, assigns rules to window._AAK_RULES
// Kept separate so content.js stays under the 200-line limit.

window._AAK_RULES = [
  // ─── Standard anti-adblock class/id selectors ──────────────────────────────
  { selector: '[class*="adblock-modal"]',        action: 'remove' },
  { selector: '[class*="adblock-wall"]',          action: 'remove' },
  { selector: '[class*="adblock-overlay"]',       action: 'remove' },
  { selector: '[class*="adblock-banner"]',        action: 'remove' },
  { selector: '[class*="adblock-popup"]',         action: 'remove' },
  { selector: '[class*="adblock-message"]',       action: 'remove' },
  { selector: '[id*="adblock-notice"]',           action: 'remove' },
  { selector: '[id*="adblock-modal"]',            action: 'remove' },
  { selector: '[id*="adblock-wall"]',             action: 'remove' },
  { selector: '[class*="ab-notice"]',             action: 'remove' },
  { selector: '[class*="ab-modal"]',              action: 'remove' },
  { selector: '[id*="ab-notice"]',                action: 'remove' },
  { selector: '[class*="anti-adblock"]',          action: 'remove' },
  { selector: '[id*="anti-adblock"]',             action: 'remove' },
  { selector: '[class*="adblocker-detected"]',    action: 'remove' },
  { selector: '[id*="adblocker-detected"]',       action: 'remove' },
  { selector: '[class*="adblock-detected"]',      action: 'remove' },
  { selector: '[id*="adblock-detected"]',         action: 'remove' },
  { selector: '[class*="ad-blocker-detected"]',   action: 'remove' },
  { selector: '[id*="ad-blocker-detected"]',      action: 'remove' },
  { selector: '[class*="blocker-detected"]',      action: 'remove' },
  { selector: '[class*="adblock-gate"]',          action: 'remove' },
  { selector: '[class*="adblock-notice"]',        action: 'remove' },
  { selector: '[id*="adblock-gate"]',             action: 'remove' },
  { selector: '[class*="adblock-pro"]',           action: 'remove' },
  { selector: '#adblock-background',              action: 'remove' },
  { selector: '#adblock-screen',                  action: 'remove' },
  { selector: '[id*="adblock-screen"]',           action: 'remove' },

  // ─── Piano.io / Tinypass ───────────────────────────────────────────────────
  { selector: '[class*="piano-"]',               action: 'remove' },
  { selector: '[id*="piano-"]',                  action: 'remove' },
  { selector: '[class*="tp-modal"]',             action: 'remove' },
  { selector: '[class*="tp-backdrop"]',          action: 'remove' },

  // ─── Sourcepoint ──────────────────────────────────────────────────────────
  { selector: '[class*="sp-message"]',           action: 'remove' },
  { selector: '[id*="sp-message"]',              action: 'remove' },
  { selector: '[class*="sp_message"]',           action: 'remove' },

  // ─── Google Funding Choices ────────────────────────────────────────────────
  { selector: '.fc-ab-root',                     action: 'remove' },
  { selector: '[class*="fc-ab-"]',               action: 'remove' },

  // ─── Paywall / Subscription walls ─────────────────────────────────────────
  { selector: '[class*="paywall"]',              action: 'remove' },
  { selector: '[id*="paywall"]',                 action: 'remove' },
  { selector: '[class*="subscription-wall"]',    action: 'remove' },
  { selector: '[id*="subscription-wall"]',       action: 'remove' },
  { selector: '[class*="metered-wall"]',         action: 'remove' },
  { selector: '[id*="metered-wall"]',            action: 'remove' },

  // ─── Freestar ─────────────────────────────────────────────────────────────
  { selector: '[class*="fre-"]',                 action: 'remove' },

  // ─── Forbes / Zeph ────────────────────────────────────────────────────────
  { selector: '[class*="zeph-ad-block"]',        action: 'remove' },
  { selector: '[class*="zeph-backdrop"]',        action: 'remove' },
  { selector: '[class*="zeph-generic-modal"]',   action: 'remove' },
  { selector: '[class*="zeph-"]',                action: 'remove' },

  // ─── YouTube anti-adblock overlays ───────────────────────────────────────
  { selector: 'tp-yt-paper-dialog',                action: 'remove' },
  { selector: '[class*="ytd-enforcement"]',         action: 'remove' },
  { selector: 'yt-playabilitystatus-renderer',      action: 'remove' },
  { selector: '[id="first-party-ad-container"]',    action: 'remove' },

  // ─── Text-based heuristic removal (English) ───────────────────────────────
  {
    textContains: [
      'adblock detected',
      'ad blocker detected',
      'adblocker detected',
      'please disable your ad blocker',
      'please disable your adblocker',
      'please turn off your ad blocker',
      'turn off adblock',
      'disable adblock',
      'we detected an ad blocker',
      "we've detected an ad blocker",
      "it looks like you're using an ad blocker",
      'you are using an ad blocker',
      'ad blocker is enabled',
      'ad blocker is active',
      'whitelist our site',
      'whitelist this site',
      'we see you\'re using an ad blocker',
      'using an ad blocker',
      'turn off your ad blocker',
      'your ad blocker is on',
      'forbes.com to the safe sites',
      'add forbes.com',
      'video paused',
      'ad blockers are not allowed',
      'ads keep youtube free',
    ],
    action: 'removeAncestor',
    ancestorDepth: 4,
  },

  // ─── Text-based heuristic removal (Turkish) ───────────────────────────────
  {
    textContains: [
      'reklam engelleyici',
      'reklam engelleme',
      'adblocker kullandığınızı',
      'reklam engelleyicinizi',
      'reklamları engellediğinizi',
      'reklam engel',
    ],
    action: 'removeAncestor',
    ancestorDepth: 4,
  },

  // ─── Scroll restoration ───────────────────────────────────────────────────
  { selector: 'body', action: 'unsetOverflow' },
  { selector: 'html', action: 'unsetOverflow' },
];
