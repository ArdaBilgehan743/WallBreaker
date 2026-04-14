// background.js — Service Worker (Manifest V3)
// Handles install, alarms for remote rule updates, stats tracking, and whitelist management.

const RULE_UPDATE_ALARM = 'aak-rule-update';
const RULE_UPDATE_URL   = 'https://ardabilgehan743.github.io/WallBreaker/cosmetic.json';
const ALARM_PERIOD_MINS = 360; // 6 hours

// ─── Install / Update ─────────────────────────────────────────────────────────
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    // Set default state on first install — include wallsRemoved counter
    chrome.storage.local.set({ enabled: true, wallsRemoved: 0 }, () => {
      console.log('[AAK] Anti-Adblock Killer installed — enabled by default');
    });
    _scheduleAlarm();
  } else if (details.reason === 'update') {
    // Ensure wallsRemoved key exists after an update (missing in older installs)
    chrome.storage.local.get('wallsRemoved', (data) => {
      if (data.wallsRemoved === undefined) {
        chrome.storage.local.set({ wallsRemoved: 0 });
      }
    });
    console.log(`[AAK] Updated to version ${chrome.runtime.getManifest().version}`);
    _scheduleAlarm();
  }
});

// ─── Alarm setup ─────────────────────────────────────────────────────────────
const _scheduleAlarm = () => {
  chrome.alarms.get(RULE_UPDATE_ALARM, (existing) => {
    if (!existing) {
      chrome.alarms.create(RULE_UPDATE_ALARM, {
        delayInMinutes: 1,               // first fetch 1 min after install/update
        periodInMinutes: ALARM_PERIOD_MINS,
      });
      console.log('[AAK] Rule update alarm scheduled (every 6 h)');
    }
  });
};

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === RULE_UPDATE_ALARM) {
    console.log('[AAK] Rule update alarm fired — fetching remote rules');
    fetchRemoteRules();
  }
});

// ─── Remote rule fetch ────────────────────────────────────────────────────────
const fetchRemoteRules = async () => {
  try {
    const response = await fetch(RULE_UPDATE_URL, { cache: 'no-cache' });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ${response.statusText}`);
    }
    const rules = await response.json();
    if (!Array.isArray(rules)) {
      throw new Error('Remote rules payload is not an array');
    }
    chrome.storage.local.set({ remoteRules: rules }, () => {
      console.log(`[AAK] Remote rules stored — ${rules.length} rule(s)`);
      _updateRuleStats({ remote: rules.length });
    });
  } catch (err) {
    // Network failure or bad payload — leave existing cached remoteRules untouched.
    console.warn('[AAK] Remote rule fetch failed, keeping cached rules:', err.message);
  }
};

// ─── Rule stats helpers ───────────────────────────────────────────────────────
const _updateRuleStats = (patch) => {
  chrome.storage.local.get('ruleStats', (data) => {
    const existing = data.ruleStats || { builtIn: 0, remote: 0, lastUpdated: null };
    const updated  = Object.assign({}, existing, patch, { lastUpdated: Date.now() });
    chrome.storage.local.set({ ruleStats: updated }, () => {
      console.log('[AAK] Rule stats updated:', JSON.stringify(updated));
    });
  });
};

// ─── Message handler ──────────────────────────────────────────────────────────
// Storage format: { enabled: true, wallsRemoved: 0, whitelist: ['example.com'],
//                   remoteRules: [...], ruleStats: { builtIn, remote, lastUpdated } }
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'getStatus') {
    chrome.storage.local.get('enabled', (data) => {
      sendResponse({ enabled: data.enabled !== false });
    });
    return true; // keep channel open for async sendResponse
  }

  if (message.type === 'rulesLoaded') {
    // Sent by content.js after merging built-in + remote rules at init time.
    const { builtIn = 0, remote = 0 } = message;
    _updateRuleStats({ builtIn, remote });
    sendResponse({ ok: true });
    return true;
  }

  if (message.type === 'wallRemoved') {
    const increment = typeof message.count === 'number' && message.count > 0
      ? message.count
      : 1;
    chrome.storage.local.get('wallsRemoved', (data) => {
      const current = data.wallsRemoved || 0;
      const updated = current + increment;
      chrome.storage.local.set({ wallsRemoved: updated }, () => {
        console.log(`[AAK] wallsRemoved updated: ${current} → ${updated}`);
      });
    });
    // fire-and-forget — no sendResponse needed
  }

  if (message.type === 'checkWhitelist') {
    chrome.storage.local.get('whitelist', (data) => {
      const list = data.whitelist || [];
      const host = (message.host || '').replace(/^www\./, '');
      const whitelisted = list.some((entry) => host === entry || host.endsWith('.' + entry));
      sendResponse({ whitelisted });
    });
    return true;
  }

  if (message.type === 'addToWhitelist') {
    const host = (message.host || '').replace(/^www\./, '');
    if (!host) { sendResponse({ ok: false, reason: 'no host' }); return true; }
    chrome.storage.local.get('whitelist', (data) => {
      const list = data.whitelist || [];
      if (!list.includes(host)) {
        list.push(host);
        chrome.storage.local.set({ whitelist: list }, () => {
          console.log(`[AAK] added to whitelist: ${host}`);
          sendResponse({ ok: true, whitelist: list });
        });
      } else {
        sendResponse({ ok: true, whitelist: list }); // already present
      }
    });
    return true;
  }

  if (message.type === 'removeFromWhitelist') {
    const host = (message.host || '').replace(/^www\./, '');
    if (!host) { sendResponse({ ok: false, reason: 'no host' }); return true; }
    chrome.storage.local.get('whitelist', (data) => {
      const list = (data.whitelist || []).filter((e) => e !== host);
      chrome.storage.local.set({ whitelist: list }, () => {
        console.log(`[AAK] removed from whitelist: ${host}`);
        sendResponse({ ok: true, whitelist: list });
      });
    });
    return true;
  }
});
