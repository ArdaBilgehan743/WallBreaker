// content.js — runs at document_idle (DOM ready), isolated world
// Reads rules from window._AAK_RULES + window._AAK_SITE_RULES (set by earlier scripts).

(() => {
  'use strict';

  // ─── Helpers ──────────────────────────────────────────────────────────────

  const walkUp = (el, depth) => {
    let current = el;
    for (let i = 0; i < depth; i++) {
      if (!current.parentElement || current.parentElement === document.body) break;
      current = current.parentElement;
    }
    return current;
  };

  const hasHighZIndex = (el) => {
    const z = parseInt(window.getComputedStyle(el).zIndex, 10);
    return !isNaN(z) && z >= 999;
  };

  // Cookie/consent/GDPR/KVKK banners must NOT be removed — only ad-block walls.
  const CONSENT_CLASS_PATTERNS = [
    'cookie', 'consent', 'gdpr', 'kvkk', 'privacy', 'cmp', 'onetrust',
    'cookiebot', 'trustarc', 'didomi', 'quantcast', 'sp_veil', 'sourcepoint',
    'osano', 'iubenda', 'usercentrics',
  ];
  const CONSENT_TEXT_HINTS = [
    'cookie', 'çerez', 'consent', 'privacy policy', 'gizlilik',
    'accept all', 'tümünü kabul', 'kişisel verileri', 'kvkk', 'gdpr',
  ];
  const isConsentBanner = (el) => {
    const id  = (el.id || '').toLowerCase();
    const cls = (typeof el.className === 'string' ? el.className : '').toLowerCase();
    if (CONSENT_CLASS_PATTERNS.some((p) => id.includes(p) || cls.includes(p))) return true;
    const txt = (el.textContent || '').toLowerCase().slice(0, 400);
    if (!txt) return false;
    // Require at least 2 distinct consent cues to avoid matching pages that merely mention cookies
    let hits = 0;
    for (const hint of CONSENT_TEXT_HINTS) {
      if (txt.includes(hint)) { hits++; if (hits >= 2) return true; }
    }
    return false;
  };

  // Shadow DOM-aware querySelector — traverses up to 3 levels deep.
  // Procedural selectors (e.g. :has-text, :upward) are dispatched to the
  // procedural evaluator (loaded from rules/procedural.js before content.js).
  const querySelectorAllDeep = (selector, root = document, depth = 0) => {
    const proc = window._AAK_PROCEDURAL;
    if (proc && proc.isProcedural(selector)) {
      return proc.query(selector);
    }
    if (depth > 3) return [];
    let results = [];
    try { results = [...root.querySelectorAll(selector)]; } catch (_) {}
    root.querySelectorAll('*').forEach((el) => {
      if (el.shadowRoot) {
        results.push(...querySelectorAllDeep(selector, el.shadowRoot, depth + 1));
      }
    });
    return results;
  };

  // Current hostname, used for per-rule except[] filtering.
  const CURRENT_HOST = location.hostname.replace(/^www\./, '');
  const ruleAppliesHere = (rule) => {
    if (!rule.except || !Array.isArray(rule.except)) return true;
    return !rule.except.some((h) => CURRENT_HOST === h || CURRENT_HOST.endsWith('.' + h));
  };

  // Match current hostname against per-site rule keys (supports suffix matching)
  const getSiteRules = () => {
    const siteRules = window._AAK_SITE_RULES || {};
    const host = location.hostname.replace(/^www\./, '');
    for (const key of Object.keys(siteRules)) {
      if (host === key || host.endsWith('.' + key)) return siteRules[key];
    }
    return null;
  };

  // ─── removeOverlays ───────────────────────────────────────────────────────
  const removeOverlays = (rules) => {
    let removed = 0;

    // Merge per-site rules on top of global rules
    const siteRules = getSiteRules();
    const allRules = [...rules];
    if (siteRules) {
      if (siteRules.selectors) {
        siteRules.selectors.forEach((sel) =>
          allRules.unshift({ selector: sel, action: 'remove' })
        );
      }
      if (siteRules.textPhrases) {
        allRules.unshift({
          textContains: siteRules.textPhrases,
          action: 'removeAncestor',
          ancestorDepth: 4,
        });
      }
    }

    allRules.forEach((rule) => {
      if (!ruleAppliesHere(rule)) return;

      // ── Selector-based removal (shadow DOM aware + procedural) ────────────
      if (rule.action === 'remove' && rule.selector) {
        querySelectorAllDeep(rule.selector).forEach((el) => {
          if (isConsentBanner(el)) return;
          console.log(`[AAK] removed by selector: ${rule.selector}`);
          el.remove();
          removed++;
        });
        return;
      }

      // ── Overflow restoration ──────────────────────────────────────────────
      if (rule.action === 'unsetOverflow' && rule.selector) {
        document.querySelectorAll(rule.selector).forEach((el) => {
          const computed = window.getComputedStyle(el);
          if (computed.overflow !== 'hidden' && computed.overflowY !== 'hidden') return;
          el.style.setProperty('overflow',   'auto', 'important');
          el.style.setProperty('overflow-y', 'auto', 'important');
          el.style.setProperty('overflow-x', 'auto', 'important');
          console.log(`[AAK] overflow restored on <${el.tagName.toLowerCase()}>`);
        });
        return;
      }

      // ── Text-based ancestor removal ───────────────────────────────────────
      if (rule.action === 'removeAncestor' && rule.textContains) {
        const phrases = rule.textContains;
        const depth   = rule.ancestorDepth || 3;
        document.querySelectorAll('p, span, h1, h2, h3, h4, div, section, aside').forEach((el) => {
          if (el.children.length > 5) return;
          const text = (el.textContent || '').toLowerCase().trim();
          if (!text) return;
          const matched = phrases.some((p) => text.includes(p.toLowerCase()));
          if (!matched) return;
          const ancestor = walkUp(el, depth);
          if (!ancestor || ancestor === document.body) return;
          const pos = window.getComputedStyle(ancestor).position;
          if (hasHighZIndex(ancestor) || pos === 'fixed' || pos === 'absolute') {
            if (isConsentBanner(ancestor)) return;
            console.log(`[AAK] removed by text heuristic: "${text.slice(0, 50)}…"`);
            ancestor.remove();
            removed++;
          }
        });
      }
    });

    if (removed > 0) {
      try { chrome.runtime.sendMessage({ type: 'wallRemoved', count: removed }); } catch (_) {}
    }
    return removed;
  };

  // ─── restoreScroll ────────────────────────────────────────────────────────
  const restoreScroll = () => {
    [document.body, document.documentElement].forEach((el) => {
      if (!el) return;
      el.style.setProperty('overflow',   'auto', 'important');
      el.style.setProperty('overflow-y', 'auto', 'important');
      el.style.setProperty('overflow-x', 'auto', 'important');
    });
  };

  // ─── sweepHighZIndexOverlays ──────────────────────────────────────────────
  const sweepHighZIndexOverlays = () => {
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    document.querySelectorAll('div, section, aside').forEach((el) => {
      if (!hasHighZIndex(el)) return;
      const rect = el.getBoundingClientRect();
      if (rect.width < vw * 0.4 || rect.height < vh * 0.4) return;
      const pos = window.getComputedStyle(el).position;
      if (pos !== 'fixed' && pos !== 'absolute') return;
      if (isConsentBanner(el)) return;
      console.log('[AAK] removed high z-index overlay:', el.className || el.id);
      el.remove();
    });
  };

  // ─── injectBlockingStyles ─────────────────────────────────────────────────
  const injectBlockingStyles = () => {
    if (document.getElementById('aak-styles')) return;
    const style = document.createElement('style');
    style.id = 'aak-styles';
    style.textContent = `
      [class*="zeph-ad-block"],[class*="zeph-backdrop"],[class*="zeph-generic-modal"],[class*="zeph-"],
      [class*="adblock-modal"],[class*="adblock-wall"],[class*="adblock-overlay"],[class*="adblock-banner"],
      [class*="adblock-popup"],[class*="adblock-message"],[class*="adblock-detected"],[class*="adblock-gate"],
      [class*="adblock-notice"],[class*="adblock-pro"],[id*="adblock-modal"],[id*="adblock-wall"],
      [id*="adblock-notice"],[id*="adblock-gate"],[id*="adblock-detected"],#adblock-background,#adblock-screen,
      [class*="ab-notice"],[class*="ab-modal"],[class*="anti-adblock"],[id*="anti-adblock"],
      [class*="adblocker-detected"],[class*="ad-blocker-detected"],[class*="blocker-detected"],
      [class*="piano-"],[id*="piano-"],[class*="tp-modal"],[class*="tp-backdrop"],
      [class*="sp-message"],[id*="sp-message"],.fc-ab-root,[class*="fc-ab-"],
      [class*="paywall"],[id*="paywall"],[class*="subscription-wall"],[class*="metered-wall"],
      [class*="fre-"],tp-yt-paper-dialog,[class*="ytd-enforcement"],yt-playabilitystatus-renderer {
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
        pointer-events: none !important;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
    console.log('[AAK] blocking styles injected');
  };

  // ─── observeDOMChanges ────────────────────────────────────────────────────
  const observeDOMChanges = (rules) => {
    let debounce = null;
    const observer = new MutationObserver(() => {
      clearTimeout(debounce);
      debounce = setTimeout(() => {
        const count = removeOverlays(rules);
        if (count > 0) { restoreScroll(); sweepHighZIndexOverlays(); }
      }, 150);
    });
    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
      console.log('[AAK] MutationObserver active');
    }
  };

  // ─── periodicSweep ────────────────────────────────────────────────────────
  const periodicSweep = (rules) => {
    let ticks = 0;
    const id = setInterval(() => {
      const count = removeOverlays(rules);
      sweepHighZIndexOverlays();
      if (count > 0) restoreScroll();
      if (++ticks >= 30) clearInterval(id);
    }, 500);
  };

  // ─── Init — whitelist + game site check first, then load remote rules ──────
  const run = (rules) => {
    console.log('[AAK] content.js loaded (v1.2) — starting cleanup');
    injectBlockingStyles();
    const n = removeOverlays(rules);
    restoreScroll();
    sweepHighZIndexOverlays();
    console.log(`[AAK] initial pass — ${n} element(s) removed`);
    observeDOMChanges(rules);
    periodicSweep(rules);
  };

  // Match current hostname against user rules keys (suffix match)
  const getUserRulesForHost = (userRules) => {
    if (!userRules) return [];
    const host = location.hostname.replace(/^www\./, '');
    for (const key of Object.keys(userRules)) {
      if (host === key || host.endsWith('.' + key)) return userRules[key];
    }
    return [];
  };

  // 1. Check global enabled flag + whitelist
  chrome.storage.local.get(['enabled', 'remoteRules', 'userRules', 'filterSubscriptions'], (data) => {
    if (data.enabled === false) {
      console.log('[AAK] extension disabled — skipping');
      return;
    }

    chrome.runtime.sendMessage({ type: 'checkWhitelist', host: location.hostname }, (res) => {
      if (res && res.whitelisted) {
        console.log('[AAK] site is whitelisted — skipping');
        return;
      }

      // 2. Merge user + local + remote + subscription rules
      const local     = window._AAK_RULES || [];
      const remote    = data.remoteRules  || [];
      const userSels  = getUserRulesForHost(data.userRules);
      const userRules = userSels.map((selector) => ({ selector, action: 'remove' }));
      const subRules  = (data.filterSubscriptions || [])
        .filter((s) => s.enabled !== false && Array.isArray(s.rules))
        .flatMap((s) => s.rules);
      const merged    = [...userRules, ...local, ...remote, ...subRules];
      if (userRules.length) console.log(`[AAK] applied ${userRules.length} user rule(s)`);
      if (remote.length)    console.log(`[AAK] merged ${remote.length} remote rule(s)`);
      if (subRules.length)  console.log(`[AAK] merged ${subRules.length} subscription rule(s)`);
      run(merged);
    });
  });

})();
