// popup.js — Popup UI logic for Anti-Adblock Killer
// Reads/writes chrome.storage.local: { enabled, wallsRemoved, whitelist, ruleStats }

'use strict';

const statusDot     = document.getElementById('statusDot');
const statusText    = document.getElementById('statusText');
const wallCount     = document.getElementById('wallCount');
const toggleBtn     = document.getElementById('toggleBtn');
const ruleCount     = document.getElementById('ruleCount');
const ruleUpdated   = document.getElementById('ruleUpdated');
const siteHost      = document.getElementById('siteHost');
const siteToggleBtn = document.getElementById('siteToggleBtn');
const pickerBtn     = document.getElementById('pickerBtn');
const optionsBtn    = document.getElementById('optionsBtn');

let currentHost = '';

// ── Render global state ─────────────────────────────────────────────────────
const applyState = (enabled, count) => {
  if (enabled) {
    statusDot.classList.remove('off');
    statusText.classList.remove('off');
    statusText.textContent = 'Enabled';
    toggleBtn.classList.remove('disabled');
    toggleBtn.textContent = 'Disable Extension';
  } else {
    statusDot.classList.add('off');
    statusText.classList.add('off');
    statusText.textContent = 'Disabled';
    toggleBtn.classList.add('disabled');
    toggleBtn.textContent = 'Enable Extension';
  }
  wallCount.textContent = (count || 0).toLocaleString();
};

// ── Render rule stats ───────────────────────────────────────────────────────
const renderRuleStats = (stats) => {
  if (!stats) { ruleCount.textContent = '—'; ruleUpdated.textContent = 'never synced'; return; }
  const total = (stats.builtIn || 0) + (stats.remote || 0);
  ruleCount.textContent = `${total} (${stats.builtIn || 0}+${stats.remote || 0})`;
  if (stats.lastUpdated) {
    const ago = Math.floor((Date.now() - stats.lastUpdated) / 60000);
    ruleUpdated.textContent = ago < 1 ? 'just now'
      : ago < 60 ? `${ago} min ago`
      : ago < 1440 ? `${Math.floor(ago / 60)} h ago`
      : `${Math.floor(ago / 1440)} d ago`;
  } else {
    ruleUpdated.textContent = 'never synced';
  }
};

// ── Render per-site whitelist button ────────────────────────────────────────
const renderSiteButton = (host, whitelisted) => {
  siteHost.textContent = host || 'unknown';
  if (whitelisted) {
    siteToggleBtn.textContent = 'Enable on this site';
    siteToggleBtn.style.background = '#6c63ff';
    siteToggleBtn.style.color = '#fff';
  } else {
    siteToggleBtn.textContent = 'Disable on this site';
    siteToggleBtn.style.background = '#2a2a38';
    siteToggleBtn.style.color = '#e8e8f0';
  }
};

// ── Load initial state ───────────────────────────────────────────────────────
chrome.storage.local.get(['enabled', 'wallsRemoved', 'ruleStats'], (data) => {
  applyState(data.enabled !== false, data.wallsRemoved || 0);
  renderRuleStats(data.ruleStats);
});

// Current tab host + whitelist status
chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  try {
    const url = new URL(tabs[0].url);
    currentHost = url.hostname.replace(/^www\./, '');
    if (!/^https?:/.test(url.protocol)) {
      siteHost.textContent = '(not a webpage)';
      siteToggleBtn.disabled = true;
      siteToggleBtn.style.opacity = '0.4';
      return;
    }
    chrome.runtime.sendMessage({ type: 'checkWhitelist', host: currentHost }, (res) => {
      renderSiteButton(currentHost, res && res.whitelisted);
    });
  } catch (_) {
    siteHost.textContent = '(unavailable)';
    siteToggleBtn.disabled = true;
    siteToggleBtn.style.opacity = '0.4';
  }
});

// ── Global toggle ────────────────────────────────────────────────────────────
toggleBtn.addEventListener('click', () => {
  chrome.storage.local.get(['enabled', 'wallsRemoved'], (data) => {
    const next = !(data.enabled !== false);
    chrome.storage.local.set({ enabled: next }, () => {
      applyState(next, data.wallsRemoved || 0);
    });
  });
});

// ── Per-site toggle ──────────────────────────────────────────────────────────
siteToggleBtn.addEventListener('click', () => {
  if (!currentHost) return;
  chrome.runtime.sendMessage({ type: 'checkWhitelist', host: currentHost }, (res) => {
    const type = res && res.whitelisted ? 'removeFromWhitelist' : 'addToWhitelist';
    chrome.runtime.sendMessage({ type, host: currentHost }, () => {
      renderSiteButton(currentHost, type === 'addToWhitelist');
    });
  });
});

// ── Element picker ───────────────────────────────────────────────────────────
pickerBtn.addEventListener('click', () => {
  chrome.runtime.sendMessage({ type: 'startPicker' }, () => {
    window.close();
  });
});

// ── Options page ─────────────────────────────────────────────────────────────
optionsBtn.addEventListener('click', () => {
  if (chrome.runtime.openOptionsPage) {
    chrome.runtime.openOptionsPage();
  } else {
    chrome.tabs.create({ url: chrome.runtime.getURL('options.html') });
  }
});

// ── Live updates ─────────────────────────────────────────────────────────────
chrome.storage.onChanged.addListener((changes) => {
  if (changes.wallsRemoved) {
    wallCount.textContent = (changes.wallsRemoved.newValue || 0).toLocaleString();
  }
  if (changes.enabled !== undefined) {
    chrome.storage.local.get('wallsRemoved', (d) => {
      applyState(changes.enabled.newValue !== false, d.wallsRemoved || 0);
    });
  }
  if (changes.ruleStats) {
    renderRuleStats(changes.ruleStats.newValue);
  }
});
