// content-early.js — MAIN world, document_start
// Runs in the PAGE's JavaScript context (not the extension's isolated world).
// chrome.* APIs are NOT available here — only browser/DOM APIs.
// Goal: spoof all common adblock detection mechanisms before page JS runs.

(() => {
  'use strict';

  // ─── Shared ad-element matcher ────────────────────────────────────────────
  // Used by all spoof layers to identify bait elements sites create to detect adblockers.
  const AD_PATTERN = /ad[-_]?(?:slot|unit|banner|box|wrap|container|frame|sense|server)|adsbox|adsense|advert|sponsor|doubleclick|prebid|dfp[-_]/i;

  const isAdLike = (el) => {
    if (!el || el.nodeType !== 1) return false;
    const cls = typeof el.className === 'string' ? el.className : '';
    const id  = el.id || '';
    return AD_PATTERN.test(cls) || AD_PATTERN.test(id);
  };

  // ─── 1. navigator.webdriver ───────────────────────────────────────────────
  try {
    Object.defineProperty(navigator, 'webdriver', {
      get: () => false,
      configurable: true,
    });
  } catch (_) {}

  // ─── 2. offsetHeight / offsetWidth / clientHeight / clientWidth ───────────
  // Sites create a div.adsbox, append it to body, check offsetHeight.
  // If 0 (adblocker hid it) → adblock wall. We return 1 ONLY when the real
  // value is already 0 — so legitimate elements (e.g. game canvases) are untouched.
  const spoofDimensionProps = () => {
    const props = ['offsetHeight', 'offsetWidth', 'clientHeight', 'clientWidth'];
    props.forEach((prop) => {
      const desc = Object.getOwnPropertyDescriptor(HTMLElement.prototype, prop);
      if (!desc || !desc.get) return;
      Object.defineProperty(HTMLElement.prototype, prop, {
        get() {
          const real = desc.get.call(this);
          // Only spoof when element is actually hidden AND looks like an ad bait
          return (real === 0 && isAdLike(this)) ? 1 : real;
        },
        configurable: true,
      });
    });
  };

  // ─── 3. getComputedStyle ──────────────────────────────────────────────────
  // Some detectors call getComputedStyle(baitEl).display — "none" means blocked.
  // Only proxy when the element is actually hidden (display:none / visibility:hidden).
  const spoofGetComputedStyle = () => {
    const native = window.getComputedStyle.bind(window);
    window.getComputedStyle = function (el, pseudo) {
      const result = native(el, pseudo);
      if (!isAdLike(el)) return result;
      // Only intercept if the element is truly hidden — avoids breaking visible game elements
      if (result.display !== 'none' && result.visibility !== 'hidden') return result;
      return new Proxy(result, {
        get(target, prop) {
          if (prop === 'display')    return 'block';
          if (prop === 'visibility') return 'visible';
          if (prop === 'opacity')    return '1';
          if (prop === 'height' || prop === 'width') return '1px';
          const val = target[prop];
          return typeof val === 'function' ? val.bind(target) : val;
        },
      });
    };
  };

  // ─── 4. getBoundingClientRect ─────────────────────────────────────────────
  // Detectors check rect.height === 0 on a bait element. Return a non-zero rect
  // ONLY when the real rect is actually zero — so game canvases stay untouched.
  const spoofGetBoundingClientRect = () => {
    const native = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function () {
      const rect = native.call(this);
      if (isAdLike(this) && rect.height === 0 && rect.width === 0) {
        return {
          top: 0, left: 0, right: 1, bottom: 1,
          width: 1, height: 1, x: 0, y: 0,
          toJSON() { return this; },
        };
      }
      return rect;
    };
  };

  // ─── 5. IntersectionObserver ──────────────────────────────────────────────
  // Some detectors use IntersectionObserver to check ad visibility.
  // We intercept callbacks and inject a fake "fully visible" entry for ad-like targets.
  const spoofIntersectionObserver = () => {
    const Native = window.IntersectionObserver;
    if (!Native) return;

    window.IntersectionObserver = function (callback, options) {
      const wrapped = (entries, observer) => {
        const patched = entries.map((entry) => {
          if (!isAdLike(entry.target)) return entry;
          return new Proxy(entry, {
            get(t, prop) {
              if (prop === 'isIntersecting')    return true;
              if (prop === 'intersectionRatio') return 1;
              if (prop === 'intersectionRect')  return t.boundingClientRect;
              return t[prop];
            },
          });
        });
        callback(patched, observer);
      };
      return new Native(wrapped, options);
    };
    window.IntersectionObserver.prototype = Native.prototype;
  };

  // ─── 6. Global ad variable stubs ──────────────────────────────────────────
  // Pre-define before page scripts run so existence/value checks pass.
  const spoofGlobalAdVars = () => {
    window.canRunAds       = true;
    window._adsWorks       = true;
    window._adsLoaded      = true;
    window.adBlockDetected = false;
    window.isAdBlockActive = false;

    if (!window.adsbygoogle) {
      window.adsbygoogle = { loaded: true, push() {} };
    }
    if (!window.googletag) {
      window.googletag = {
        cmd: [],
        pubads:         () => ({ addEventListener() {}, refresh() {} }),
        enableServices: () => {},
        display:        () => {},
        defineSlot:     () => ({ addService: () => ({}) }),
      };
    }
    // Prebid.js stub — some detectors check window.pbjs existence
    if (!window.pbjs) {
      window.pbjs = { que: [], requestBids() {}, addAdUnits() {} };
    }
    // Admiral / Adngin stub
    if (!window.adngin) {
      window.adngin = { queue: { push() {} }, adnginLoaderReady: true };
    }
  };

  // ─── Run all layers ───────────────────────────────────────────────────────
  try { spoofDimensionProps();        } catch (e) { console.log('[AAK] dimensionProps err:', e); }
  try { spoofGetComputedStyle();      } catch (e) { console.log('[AAK] getComputedStyle err:', e); }
  try { spoofGetBoundingClientRect(); } catch (e) { console.log('[AAK] getBCR err:', e); }
  try { spoofIntersectionObserver();  } catch (e) { console.log('[AAK] intersectionObserver err:', e); }
  try { spoofGlobalAdVars();          } catch (e) { console.log('[AAK] globalAdVars err:', e); }

  console.log('[AAK] content-early.js — MAIN world spoof layer active (v1.1)');
})();
