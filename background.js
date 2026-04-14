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
    fetchAllSubscriptions();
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

// ─── Filter subscriptions ────────────────────────────────────────────────────
// Stored as: filterSubscriptions: [{url, name, enabled, rules, ruleCount, lastFetched, error}]
const fetchSubscription = async (sub) => {
  try {
    const r = await fetch(sub.url, { cache: 'no-cache' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const payload = await r.json();
    const rules = Array.isArray(payload) ? payload
                : Array.isArray(payload.rules) ? payload.rules
                : null;
    if (!rules) throw new Error('not a rule array / missing "rules" field');
    sub.rules       = rules;
    sub.ruleCount   = rules.length;
    sub.name        = sub.name || payload.name || new URL(sub.url).hostname;
    sub.lastFetched = Date.now();
    sub.error       = null;
  } catch (err) {
    sub.error = err.message;
    console.warn(`[AAK] subscription fetch failed (${sub.url}):`, err.message);
  }
  return sub;
};

const fetchAllSubscriptions = () => {
  chrome.storage.local.get('filterSubscriptions', async (data) => {
    const subs = data.filterSubscriptions || [];
    if (subs.length === 0) return;
    await Promise.all(subs.filter((s) => s.enabled !== false).map(fetchSubscription));
    chrome.storage.local.set({ filterSubscriptions: subs }, () => {
      console.log(`[AAK] refreshed ${subs.length} subscription(s)`);
    });
  });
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

  // ─── Element picker ────────────────────────────────────────────────────────
  if (message.type === 'startPicker') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (!tab || !tab.id) { sendResponse({ ok: false, reason: 'no tab' }); return; }
      chrome.scripting.executeScript(
        { target: { tabId: tab.id, allFrames: false }, files: ['picker.js'] },
        () => {
          if (chrome.runtime.lastError) {
            console.warn('[AAK] picker inject failed:', chrome.runtime.lastError.message);
            sendResponse({ ok: false, reason: chrome.runtime.lastError.message });
          } else {
            sendResponse({ ok: true });
          }
        }
      );
    });
    return true;
  }

  // ─── User rules (from picker or options page) ──────────────────────────────
  if (message.type === 'addUserRule') {
    const host = (message.host || '').replace(/^www\./, '');
    const selector = (message.selector || '').trim();
    if (!host || !selector) { sendResponse({ ok: false, reason: 'missing fields' }); return true; }
    chrome.storage.local.get('userRules', (data) => {
      const rules = data.userRules || {};
      const list  = rules[host] || [];
      if (!list.includes(selector)) list.push(selector);
      rules[host] = list;
      chrome.storage.local.set({ userRules: rules }, () => {
        console.log(`[AAK] user rule added on ${host}: ${selector}`);
        sendResponse({ ok: true });
      });
    });
    return true;
  }

  if (message.type === 'removeUserRule') {
    const host = (message.host || '').replace(/^www\./, '');
    const selector = message.selector || '';
    chrome.storage.local.get('userRules', (data) => {
      const rules = data.userRules || {};
      if (rules[host]) {
        rules[host] = rules[host].filter((s) => s !== selector);
        if (rules[host].length === 0) delete rules[host];
      }
      chrome.storage.local.set({ userRules: rules }, () => {
        sendResponse({ ok: true });
      });
    });
    return true;
  }

  if (message.type === 'getUserRules') {
    chrome.storage.local.get('userRules', (data) => {
      sendResponse({ userRules: data.userRules || {} });
    });
    return true;
  }

  // ─── Filter subscriptions ─────────────────────────────────────────────────
  if (message.type === 'subscription:add') {
    const url = (message.url || '').trim();
    if (!/^https?:\/\//.test(url)) { sendResponse({ ok: false, reason: 'invalid URL' }); return true; }
    chrome.storage.local.get('filterSubscriptions', async (data) => {
      const subs = data.filterSubscriptions || [];
      if (subs.some((s) => s.url === url)) { sendResponse({ ok: false, reason: 'already subscribed' }); return; }
      const sub = { url, name: '', enabled: true, rules: [], ruleCount: 0, lastFetched: null, error: null };
      await fetchSubscription(sub);
      subs.push(sub);
      chrome.storage.local.set({ filterSubscriptions: subs }, () => sendResponse({ ok: true }));
    });
    return true;
  }

  if (message.type === 'subscription:remove') {
    chrome.storage.local.get('filterSubscriptions', (data) => {
      const subs = data.filterSubscriptions || [];
      subs.splice(message.index, 1);
      chrome.storage.local.set({ filterSubscriptions: subs }, () => sendResponse({ ok: true }));
    });
    return true;
  }

  if (message.type === 'subscription:refresh') {
    chrome.storage.local.get('filterSubscriptions', async (data) => {
      const subs = data.filterSubscriptions || [];
      if (subs[message.index]) {
        await fetchSubscription(subs[message.index]);
        chrome.storage.local.set({ filterSubscriptions: subs }, () => sendResponse({ ok: true }));
      } else {
        sendResponse({ ok: false });
      }
    });
    return true;
  }
});
