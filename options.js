// options.js — full settings page
'use strict';

const rulesList   = document.getElementById('rulesList');
const subsList    = document.getElementById('subsList');
const newHost     = document.getElementById('newHost');
const newSelector = document.getElementById('newSelector');
const addRuleBtn  = document.getElementById('addRuleBtn');
const exportBtn   = document.getElementById('exportBtn');
const importBtn   = document.getElementById('importBtn');
const newSubUrl   = document.getElementById('newSubUrl');
const addSubBtn   = document.getElementById('addSubBtn');
const diag        = document.getElementById('diag');

const escapeHTML = (s) => s.replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

// ─── User rules rendering ───────────────────────────────────────────────────
const renderRules = (userRules) => {
  const hosts = Object.keys(userRules || {}).sort();
  if (hosts.length === 0) {
    rulesList.innerHTML = '<div class="empty">No user rules yet. Use the picker in the popup to create one.</div>';
    return;
  }
  rulesList.innerHTML = hosts.map((host) => `
    <div class="rule-group">
      <div class="rule-host">${escapeHTML(host)}</div>
      ${userRules[host].map((sel) => `
        <div class="rule-item">
          <span class="sel">${escapeHTML(sel)}</span>
          <button data-host="${escapeHTML(host)}" data-sel="${escapeHTML(sel)}">Delete</button>
        </div>
      `).join('')}
    </div>
  `).join('');

  rulesList.querySelectorAll('button[data-host]').forEach((btn) => {
    btn.addEventListener('click', () => {
      chrome.runtime.sendMessage(
        { type: 'removeUserRule', host: btn.dataset.host, selector: btn.dataset.sel },
        () => loadRules()
      );
    });
  });
};

const loadRules = () => {
  chrome.runtime.sendMessage({ type: 'getUserRules' }, (res) => {
    renderRules(res && res.userRules);
  });
};

addRuleBtn.addEventListener('click', () => {
  const host = newHost.value.trim().replace(/^www\./, '');
  const sel  = newSelector.value.trim();
  if (!host || !sel) return;
  chrome.runtime.sendMessage({ type: 'addUserRule', host, selector: sel }, () => {
    newHost.value = ''; newSelector.value = '';
    loadRules();
  });
});

// ─── Export / Import ────────────────────────────────────────────────────────
exportBtn.addEventListener('click', () => {
  chrome.storage.local.get(['userRules', 'whitelist', 'filterSubscriptions'], (data) => {
    const payload = {
      exportedAt: new Date().toISOString(),
      version: 1,
      userRules: data.userRules || {},
      whitelist: data.whitelist || [],
      filterSubscriptions: (data.filterSubscriptions || []).map((s) => ({ url: s.url, name: s.name, enabled: s.enabled })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url;
    a.download = `wallbreaker-settings-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });
});

importBtn.addEventListener('click', () => {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'application/json';
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const patch = {};
      if (parsed.userRules)           patch.userRules = parsed.userRules;
      if (parsed.whitelist)           patch.whitelist = parsed.whitelist;
      if (parsed.filterSubscriptions) patch.filterSubscriptions = parsed.filterSubscriptions;
      chrome.storage.local.set(patch, () => {
        loadRules(); loadSubs();
        alert('Settings imported.');
      });
    } catch (err) {
      alert('Invalid JSON: ' + err.message);
    }
  };
  input.click();
});

// ─── Filter subscriptions ───────────────────────────────────────────────────
const renderSubs = (subs) => {
  if (!subs || subs.length === 0) {
    subsList.innerHTML = '<div class="empty">No subscriptions.</div>';
    return;
  }
  subsList.innerHTML = subs.map((s, i) => `
    <div class="sub-item">
      <div class="info">
        <div class="name">${escapeHTML(s.name || '(unnamed feed)')}</div>
        <div class="url">${escapeHTML(s.url)}</div>
        <div class="meta">
          ${s.ruleCount ? s.ruleCount + ' rules · ' : ''}
          ${s.lastFetched ? 'synced ' + new Date(s.lastFetched).toLocaleString() : 'not yet fetched'}
          ${s.error ? ' · <span style="color:#ff7e7e">error: ' + escapeHTML(s.error) + '</span>' : ''}
        </div>
      </div>
      <button class="ghost" data-idx="${i}" data-action="refresh">Refresh</button>
      <button class="ghost" data-idx="${i}" data-action="remove" style="color:#ff7e7e">Remove</button>
    </div>
  `).join('');

  subsList.querySelectorAll('button[data-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.action;
      const idx    = parseInt(btn.dataset.idx, 10);
      chrome.runtime.sendMessage({ type: 'subscription:' + action, index: idx }, () => loadSubs());
    });
  });
};

const loadSubs = () => {
  chrome.storage.local.get('filterSubscriptions', (d) => renderSubs(d.filterSubscriptions || []));
};

addSubBtn.addEventListener('click', () => {
  const url = newSubUrl.value.trim();
  if (!url) return;
  chrome.runtime.sendMessage({ type: 'subscription:add', url }, (res) => {
    if (res && res.ok) {
      newSubUrl.value = '';
      loadSubs();
    } else {
      alert('Failed to subscribe: ' + (res && res.reason || 'unknown'));
    }
  });
});

// ─── Diagnostics ────────────────────────────────────────────────────────────
const loadDiag = () => {
  chrome.storage.local.get(['ruleStats', 'wallsRemoved', 'enabled'], (d) => {
    const m = chrome.runtime.getManifest();
    const rs = d.ruleStats || {};
    diag.innerHTML = `
      Version: ${m.version}<br>
      Enabled: ${d.enabled !== false ? 'yes' : 'no'}<br>
      Walls removed (all-time): ${d.wallsRemoved || 0}<br>
      Built-in rules: ${rs.builtIn || 0}<br>
      Remote rules: ${rs.remote || 0}<br>
      Last rule sync: ${rs.lastUpdated ? new Date(rs.lastUpdated).toLocaleString() : 'never'}<br>
      User agent: ${navigator.userAgent}
    `;
  });
};

// ─── Init ───────────────────────────────────────────────────────────────────
loadRules();
loadSubs();
loadDiag();
