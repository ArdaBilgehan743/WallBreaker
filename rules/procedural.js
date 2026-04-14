// rules/procedural.js — procedural selector evaluator (isolated world)
// Supported pseudo-classes:
//   :has-text("phrase")      — element.textContent (case-insensitive) contains phrase
//   :not-text("phrase")      — element.textContent does NOT contain phrase
//   :matches-css(prop: val)  — computed style prop equals val
//   :upward(n)               — walk up n parents after a match
//   :upward(selector)        — first ancestor matching selector
//
// Example rules:
//   div:has-text("ad blocker"):upward(2)
//   section.wall:matches-css(position: fixed)
//
// Exposed on window._AAK_PROCEDURAL with { query, isProcedural }.

window._AAK_PROCEDURAL = (() => {
  'use strict';

  const PSEUDO_RE = /:(has-text|not-text|matches-css|upward)\s*\(\s*((?:[^()"']|"[^"]*"|'[^']*')*?)\s*\)/g;

  const parse = (selector) => {
    PSEUDO_RE.lastIndex = 0;
    const first = PSEUDO_RE.exec(selector);
    if (!first) return null;
    const prefix = selector.slice(0, first.index).trim() || '*';
    const pseudos = [];
    PSEUDO_RE.lastIndex = 0;
    let m;
    while ((m = PSEUDO_RE.exec(selector)) !== null) {
      pseudos.push({ kind: m[1], arg: m[2].trim().replace(/^["']|["']$/g, '') });
    }
    return { prefix, pseudos };
  };

  const applyPseudo = (elements, pseudo) => {
    const out = [];
    const seen = new Set();
    for (const el of elements) {
      let match = null;
      if (pseudo.kind === 'has-text') {
        if ((el.textContent || '').toLowerCase().includes(pseudo.arg.toLowerCase())) match = el;
      } else if (pseudo.kind === 'not-text') {
        if (!(el.textContent || '').toLowerCase().includes(pseudo.arg.toLowerCase())) match = el;
      } else if (pseudo.kind === 'matches-css') {
        const colon = pseudo.arg.indexOf(':');
        if (colon > 0) {
          const prop = pseudo.arg.slice(0, colon).trim();
          const val  = pseudo.arg.slice(colon + 1).trim();
          try {
            const computed = window.getComputedStyle(el)[prop];
            if (computed && computed === val) match = el;
          } catch (_) {}
        }
      } else if (pseudo.kind === 'upward') {
        const n = parseInt(pseudo.arg, 10);
        if (!isNaN(n)) {
          let cur = el;
          for (let i = 0; i < n; i++) {
            if (!cur.parentElement || cur.parentElement === document.body) break;
            cur = cur.parentElement;
          }
          if (cur && cur !== document.body && cur !== document.documentElement) match = cur;
        } else {
          try {
            const ancestor = el.parentElement && el.parentElement.closest(pseudo.arg);
            if (ancestor) match = ancestor;
          } catch (_) {}
        }
      }
      if (match && !seen.has(match)) {
        seen.add(match);
        out.push(match);
      }
    }
    return out;
  };

  const query = (selector) => {
    const parsed = parse(selector);
    if (!parsed) {
      try { return [...document.querySelectorAll(selector)]; }
      catch (_) { return []; }
    }
    let els;
    try { els = [...document.querySelectorAll(parsed.prefix)]; }
    catch (_) { return []; }
    for (const p of parsed.pseudos) {
      els = applyPseudo(els, p);
      if (els.length === 0) break;
    }
    return els;
  };

  const isProcedural = (selector) => {
    if (typeof selector !== 'string') return false;
    PSEUDO_RE.lastIndex = 0;
    return PSEUDO_RE.test(selector);
  };

  return { query, isProcedural, parse };
})();
