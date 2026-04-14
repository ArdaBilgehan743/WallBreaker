// rules/scriptlets.js — MAIN world scriptlet library.
// Runs at document_start alongside content-early.js so page JS sees
// the patched environment before any adblock-detector code executes.
//
// Scriptlets are keyed by short names. scriptlet-rules.js then decides
// which to run per host. This mirrors a subset of uBlock Origin's
// scriptlet API and is intentionally tiny — only the ones that actually
// defeat client-side adblock detection.

(() => {
  'use strict';

  const resolveChain = (root, path) => {
    const parts = path.split('.');
    const last  = parts.pop();
    let obj = root;
    for (const p of parts) {
      if (obj[p] === undefined || obj[p] === null) obj[p] = {};
      obj = obj[p];
    }
    return { obj, last };
  };

  const coerceValue = (value) => {
    if (value === 'true')       return true;
    if (value === 'false')      return false;
    if (value === 'null')       return null;
    if (value === 'undefined')  return undefined;
    if (value === 'noopFunc')   return function () {};
    if (value === 'trueFunc')   return function () { return true; };
    if (value === 'falseFunc')  return function () { return false; };
    if (value === 'emptyArr')   return [];
    if (value === 'emptyObj')   return {};
    if (value === '0')          return 0;
    if (value === '')           return '';
    const num = Number(value);
    if (!isNaN(num)) return num;
    return value;
  };

  window._AAK_SCRIPTLETS = {

    // set-constant: override a property with a fixed value the page can't change.
    // Used to neutralize flags like `canRunAds` or `isAdBlockActive`.
    setConstant(path, value) {
      const { obj, last } = resolveChain(window, path);
      const v = coerceValue(value);
      try {
        Object.defineProperty(obj, last, {
          value: v,
          writable: false,
          configurable: false,
          enumerable: true,
        });
      } catch (_) {
        try { obj[last] = v; } catch (__) {}
      }
    },

    // abort-on-property-read: throw a ReferenceError when page reads the property.
    // Kills detector scripts that probe for e.g. `adBlockDetected`.
    abortOnPropertyRead(path) {
      const { obj, last } = resolveChain(window, path);
      const err = new ReferenceError('[AAK] blocked read: ' + path);
      try {
        Object.defineProperty(obj, last, {
          get() { throw err; },
          set() {},
          configurable: false,
        });
      } catch (_) {}
    },

    // no-fetch-if: return empty 200 for fetch() calls whose URL matches a regex.
    noFetchIf(pattern) {
      let re;
      try { re = new RegExp(pattern, 'i'); } catch (_) { return; }
      const orig = window.fetch;
      if (typeof orig !== 'function') return;
      window.fetch = new Proxy(orig, {
        apply(target, thisArg, args) {
          const input = args[0];
          const url = typeof input === 'string' ? input : (input && input.url) || '';
          if (re.test(url)) {
            return Promise.resolve(new Response('', { status: 200, statusText: 'OK' }));
          }
          return Reflect.apply(target, thisArg, args);
        },
      });
    },

    // no-xhr-if: stub XHR responses whose URL matches a regex.
    noXhrIf(pattern) {
      let re;
      try { re = new RegExp(pattern, 'i'); } catch (_) { return; }
      const origOpen = XMLHttpRequest.prototype.open;
      const origSend = XMLHttpRequest.prototype.send;
      XMLHttpRequest.prototype.open = function (method, url) {
        if (typeof url === 'string' && re.test(url)) this.__aak_blocked = true;
        return origOpen.apply(this, arguments);
      };
      XMLHttpRequest.prototype.send = function () {
        if (!this.__aak_blocked) return origSend.apply(this, arguments);
        try {
          Object.defineProperty(this, 'readyState',   { value: 4 });
          Object.defineProperty(this, 'status',       { value: 200 });
          Object.defineProperty(this, 'responseText', { value: '' });
          Object.defineProperty(this, 'response',     { value: '' });
        } catch (_) {}
        setTimeout(() => {
          if (typeof this.onreadystatechange === 'function') this.onreadystatechange();
          if (typeof this.onload === 'function') this.onload();
        }, 0);
      };
    },

    // prevent-setTimeout: block setTimeout callbacks whose source matches needle.
    // Kills retry loops that some detectors use to keep re-checking.
    preventSetTimeout(needle) {
      let re;
      try { re = new RegExp(needle, 'i'); } catch (_) { return; }
      const orig = window.setTimeout;
      window.setTimeout = new Proxy(orig, {
        apply(target, thisArg, args) {
          const fn = args[0];
          const code = typeof fn === 'function' ? fn.toString() : String(fn);
          if (re.test(code)) return 0;
          return Reflect.apply(target, thisArg, args);
        },
      });
    },

    // prevent-setInterval: same idea for setInterval.
    preventSetInterval(needle) {
      let re;
      try { re = new RegExp(needle, 'i'); } catch (_) { return; }
      const orig = window.setInterval;
      window.setInterval = new Proxy(orig, {
        apply(target, thisArg, args) {
          const fn = args[0];
          const code = typeof fn === 'function' ? fn.toString() : String(fn);
          if (re.test(code)) return 0;
          return Reflect.apply(target, thisArg, args);
        },
      });
    },
  };
})();
