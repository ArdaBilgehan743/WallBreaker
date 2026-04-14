// rules/sites/index.js — per-site selector and phrase rules
// Loaded before content.js. content.js reads window._AAK_SITE_RULES at runtime.
// Each key is a hostname suffix (matches 'foo.com' and 'sub.foo.com').

window._AAK_SITE_RULES = {
  // ─── International ─────────────────────────────────────────────────────────
  'forbes.com': {
    selectors: ['[class*="zeph-"]', '[class*="zeph-backdrop"]', '[class*="zeph-ad-block"]'],
    textPhrases: ["we see you're using an ad blocker"],
  },
  'wired.com': {
    selectors: ['[class*="paywall"]', '[class*="PaywallBarWrapper"]', '[class*="journey-unit"]'],
    textPhrases: ['ad blocker', 'subscribe to continue'],
  },
  'tomsguide.com': {
    selectors: ['[class*="adblock"]', '[class*="ab-notice"]', '[id*="adblock"]'],
    textPhrases: ['ad blocker detected', 'disable your ad blocker'],
  },
  'theatlantic.com': {
    selectors: ['[class*="paywall"]', '[class*="c-metered-message"]', '[class*="c-paywall"]'],
    textPhrases: ['ad blocker', 'please subscribe'],
  },
  'businessinsider.com': {
    selectors: ['[class*="piano-"]', '[class*="tp-modal"]', '[class*="tp-backdrop"]'],
    textPhrases: ['ad blocker'],
  },
  'youtube.com': {
    selectors: ['tp-yt-paper-dialog', '[class*="ytd-enforcement"]', 'yt-playabilitystatus-renderer'],
    textPhrases: ['ad blockers are not allowed', 'video paused'],
  },

  // ─── Turkish news ──────────────────────────────────────────────────────────
  'haberturk.com': {
    selectors: ['[class*="adblock-overlay"]', '[class*="adblock"]', '[id*="adblock"]'],
    textPhrases: ['reklam engelleyici'],
  },
  'hurriyet.com.tr': {
    selectors: ['[class*="adblock"]', '[id*="adblock"]', '[class*="ab-notice"]'],
    textPhrases: ['reklam engelleyici', 'lütfen reklam engelleyici'],
  },
  'sozcu.com.tr': {
    selectors: ['[class*="adblock"]', '[id*="adblock"]'],
    textPhrases: ['reklam engelleyici', 'reklamsız'],
  },
  'milliyet.com.tr': {
    selectors: ['[class*="adblock"]', '[id*="adblock"]'],
    textPhrases: ['reklam engelleyici'],
  },
  'sabah.com.tr': {
    selectors: ['[class*="adblock"]', '[id*="adblock"]'],
    textPhrases: ['reklam engelleyici'],
  },
  'aksam.com.tr': {
    selectors: ['[class*="adblock"]', '[id*="adblock"]'],
    textPhrases: ['reklam engelleyici'],
  },
  'posta.com.tr': {
    selectors: ['[class*="adblock"]', '[id*="adblock"]'],
    textPhrases: ['reklam engelleyici'],
  },
};
