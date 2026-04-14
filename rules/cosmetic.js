// rules/cosmetic.js — Rule definitions for the Anti-Adblock Killer engine
// Each rule is processed by content.js in order.
//
// Action types:
//   'remove'          — querySelector all matching elements and remove them
//   'removeAncestor'  — find elements by text content, walk up ancestorDepth levels, remove
//   'unsetOverflow'   — reset overflow CSS on matched element (restores scroll)

const rules = [
  // ─── Selector-based removal ────────────────────────────────────────────────
  // Standard anti-adblock class/id patterns seen across many sites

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

  // ─── High z-index heuristic ────────────────────────────────────────────────
  // Overlays are commonly placed at extreme z-index values via inline style.
  // Handled separately in content.js via computed style check (not a selector here).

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
      'we\'ve detected an ad blocker',
      'it looks like you\'re using an ad blocker',
      'you are using an ad blocker',
      'ad blocker is enabled',
      'ad blocker is active',
      'whitelist our site',
      'whitelist this site',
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

  // ─── Scroll restoration ────────────────────────────────────────────────────
  // Anti-adblock walls often lock scroll by setting overflow: hidden on body/html.
  // These rules restore normal scroll behavior after overlay removal.

  { selector: 'body', action: 'unsetOverflow' },
  { selector: 'html', action: 'unsetOverflow' },
];
