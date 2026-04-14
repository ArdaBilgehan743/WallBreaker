// picker.js — Element picker overlay, injected on demand by background worker.
// Uses closed shadow root for style isolation from host page.

(() => {
  'use strict';
  if (window.__AAK_PICKER_ACTIVE__) return;
  window.__AAK_PICKER_ACTIVE__ = true;

  // ── Smart selector generator ──────────────────────────────────────────────
  const isStableClass = (c) =>
    c && !/^(is-|has-|active|hover|focus|selected|open|\d|js-|__)/i.test(c) && c.length < 40;

  const generateSelector = (el) => {
    if (!el || el === document.body || el === document.documentElement) return 'body';
    if (el.id && /^[a-z_][\w-]*$/i.test(el.id)) {
      return '#' + CSS.escape(el.id);
    }
    const classes = [...(el.classList || [])].filter(isStableClass);
    if (classes.length) {
      const sel = el.tagName.toLowerCase() + '.' + classes.map(CSS.escape).join('.');
      if (document.querySelectorAll(sel).length <= 10) return sel;
    }
    // Fall back to a short ancestor path
    const path = [];
    let cur = el;
    while (cur && cur !== document.body && path.length < 4) {
      let part = cur.tagName.toLowerCase();
      const cc = [...(cur.classList || [])].filter(isStableClass).slice(0, 2);
      if (cc.length) part += '.' + cc.map(CSS.escape).join('.');
      else if (cur.parentElement) {
        const sibs = [...cur.parentElement.children].filter((c) => c.tagName === cur.tagName);
        if (sibs.length > 1) part += `:nth-of-type(${sibs.indexOf(cur) + 1})`;
      }
      path.unshift(part);
      cur = cur.parentElement;
    }
    return path.join(' > ');
  };

  const getAncestorAtDepth = (base, depth) => {
    let cur = base;
    for (let i = 0; i < depth; i++) {
      if (!cur.parentElement || cur.parentElement === document.body) break;
      cur = cur.parentElement;
    }
    return cur;
  };

  // ── Shadow-rooted overlay UI ──────────────────────────────────────────────
  const host = document.createElement('div');
  host.id = '__aak_picker_host';
  host.style.cssText = 'position:fixed;inset:0;z-index:2147483647;pointer-events:none;';
  const shadow = host.attachShadow({ mode: 'closed' });

  shadow.innerHTML = `
    <style>
      :host, * { box-sizing: border-box; }
      .hl {
        position: fixed;
        border: 2px solid #6c63ff;
        background: rgba(108,99,255,0.18);
        pointer-events: none;
        transition: all 60ms ease-out;
        box-shadow: 0 0 0 9999px rgba(0,0,0,0.32);
      }
      .panel {
        position: fixed;
        right: 16px;
        bottom: 16px;
        width: 320px;
        background: #0f0f13;
        color: #e8e8f0;
        border: 1px solid #2a2a38;
        border-radius: 10px;
        padding: 12px;
        font: 12px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        pointer-events: auto;
        box-shadow: 0 10px 40px rgba(0,0,0,0.5);
      }
      .panel h3 { margin: 0 0 8px; font-size: 13px; color: #fff; }
      .panel .hint { color: #9090a8; font-size: 11px; margin-bottom: 10px; line-height: 1.4; }
      .panel .sel {
        background: #1a1a24;
        border: 1px solid #2a2a38;
        border-radius: 6px;
        padding: 8px 10px;
        font-family: 'SF Mono', Menlo, monospace;
        font-size: 11px;
        word-break: break-all;
        color: #3ecf8e;
        margin-bottom: 8px;
        max-height: 80px;
        overflow-y: auto;
      }
      .panel .count { color: #6b6b80; font-size: 11px; margin-bottom: 10px; }
      .row { display: flex; gap: 6px; }
      button {
        flex: 1;
        padding: 7px;
        border: 1px solid #2a2a38;
        background: #1a1a24;
        color: #e8e8f0;
        border-radius: 6px;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        transition: background 0.15s;
      }
      button:hover { background: #2a2a38; }
      button.primary { background: #6c63ff; border-color: #6c63ff; color: #fff; }
      button.primary:hover { background: #7b73ff; }
      button.danger { background: #ff4e4e; border-color: #ff4e4e; color: #fff; }
      button:disabled { opacity: 0.4; cursor: not-allowed; }
      .locked .live-hint { display: none; }
      .locked-hint { display: none; }
      .locked .locked-hint { display: block; }
    </style>
    <div class="hl" id="hl" style="display:none"></div>
    <div class="panel" id="panel">
      <h3>WallBreaker — Element Picker</h3>
      <div class="hint live-hint">Hover to highlight, click to lock onto an element. Press <b>Esc</b> to cancel.</div>
      <div class="hint locked-hint">Use ⬆ / ⬇ to widen or narrow the selection, then Block to create a rule for this site.</div>
      <div class="sel" id="sel">—</div>
      <div class="count" id="count"></div>
      <div class="row" style="margin-bottom:6px">
        <button id="narrow" disabled>⬇ Narrow</button>
        <button id="widen"  disabled>⬆ Widen</button>
      </div>
      <div class="row">
        <button id="cancel">Cancel</button>
        <button id="block" class="primary" disabled>Block</button>
      </div>
    </div>
  `;

  (document.documentElement || document.body).appendChild(host);

  const hl       = shadow.getElementById('hl');
  const panel    = shadow.getElementById('panel');
  const selEl    = shadow.getElementById('sel');
  const countEl  = shadow.getElementById('count');
  const btnBlock = shadow.getElementById('block');
  const btnWiden = shadow.getElementById('widen');
  const btnNarrw = shadow.getElementById('narrow');
  const btnCncl  = shadow.getElementById('cancel');

  let hovered  = null;   // live hover target
  let locked   = null;   // clicked target (before depth adjust)
  let depth    = 0;      // parent walk depth
  let selected = null;   // final target after depth walk

  const paintHighlight = (el) => {
    if (!el) { hl.style.display = 'none'; return; }
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) { hl.style.display = 'none'; return; }
    hl.style.display = 'block';
    hl.style.left   = r.left + 'px';
    hl.style.top    = r.top  + 'px';
    hl.style.width  = r.width  + 'px';
    hl.style.height = r.height + 'px';
  };

  const updateSelectorPreview = (el) => {
    if (!el) { selEl.textContent = '—'; countEl.textContent = ''; return; }
    const sel = generateSelector(el);
    selEl.textContent = sel;
    try {
      const n = document.querySelectorAll(sel).length;
      countEl.textContent = `${n} element${n === 1 ? '' : 's'} would be affected on this page`;
    } catch (_) {
      countEl.textContent = 'selector invalid — try a different element';
    }
  };

  // ── Event handlers ───────────────────────────────────────────────────────
  const onMove = (e) => {
    if (locked) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    if (!el || el === host || host.contains(el)) return;
    hovered = el;
    paintHighlight(el);
    updateSelectorPreview(el);
  };

  const onClickCapture = (e) => {
    // Ignore clicks on our own panel
    if (e.composedPath && e.composedPath().some((n) => n === host)) return;
    e.preventDefault();
    e.stopPropagation();
    if (!hovered || locked) return;
    locked = hovered;
    depth = 0;
    selected = locked;
    panel.classList.add('locked');
    btnBlock.disabled  = false;
    btnWiden.disabled  = false;
    btnNarrw.disabled  = true;
    paintHighlight(selected);
    updateSelectorPreview(selected);
  };

  btnWiden.addEventListener('click', () => {
    if (!locked) return;
    depth++;
    selected = getAncestorAtDepth(locked, depth);
    btnNarrw.disabled = depth === 0;
    if (selected === document.body || !selected.parentElement) btnWiden.disabled = true;
    paintHighlight(selected);
    updateSelectorPreview(selected);
  });

  btnNarrw.addEventListener('click', () => {
    if (!locked || depth === 0) return;
    depth--;
    selected = getAncestorAtDepth(locked, depth);
    btnNarrw.disabled = depth === 0;
    btnWiden.disabled = false;
    paintHighlight(selected);
    updateSelectorPreview(selected);
  });

  btnBlock.addEventListener('click', () => {
    if (!selected) return;
    const sel = generateSelector(selected);
    const host = location.hostname.replace(/^www\./, '');
    chrome.runtime.sendMessage(
      { type: 'addUserRule', host, selector: sel },
      () => {
        try { selected.remove(); } catch (_) {}
        teardown();
      }
    );
  });

  btnCncl.addEventListener('click', () => teardown());

  const onKey = (e) => { if (e.key === 'Escape') teardown(); };

  const teardown = () => {
    document.removeEventListener('mousemove', onMove, true);
    document.removeEventListener('click',     onClickCapture, true);
    document.removeEventListener('keydown',   onKey, true);
    try { host.remove(); } catch (_) {}
    window.__AAK_PICKER_ACTIVE__ = false;
  };

  document.addEventListener('mousemove', onMove, true);
  document.addEventListener('click',     onClickCapture, true);
  document.addEventListener('keydown',   onKey, true);
})();
