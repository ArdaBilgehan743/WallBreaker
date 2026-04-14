# Anti-Adblock Killer — Chrome Extension
## Project Brief for Claude Code

---

## What This Does

Build a Chrome Manifest V3 extension that **removes anti-adblock walls** — the overlays, modals, banners, and paywalls that sites show when they detect an adblocker is running. The extension should work silently in the background, requiring zero user interaction.

**The chain:** User has an adblocker (e.g. uBlock Origin) → Site detects adblocker → Site shows a "please disable your adblocker" wall → **This extension kills that wall.**

---

## Tech Stack

- **Manifest Version:** 3 (MV3) — required for Chrome Web Store
- **Languages:** JavaScript (no TypeScript, keep it lean)
- **No build tools** — plain files, no webpack/vite
- **No external dependencies** — pure browser APIs only

---

## File Structure

```
anti-adblock-killer/
├── manifest.json
├── background.js          # Service worker
├── content.js             # Main injected script
├── content-early.js       # Injected at document_start
├── rules/
│   ├── cosmetic.js        # DOM removal rules
│   └── sites/             # Per-site overrides (optional, start empty)
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png        # Placeholder icons are fine
└── README.md
```

---

## manifest.json Requirements

```json
{
  "manifest_version": 3,
  "name": "Anti-Adblock Killer",
  "version": "1.0.0",
  "description": "Removes anti-adblock walls and overlays automatically.",
  "permissions": ["storage", "scripting"],
  "host_permissions": ["<all_urls>"],
  "background": {
    "service_worker": "background.js"
  },
  "content_scripts": [
    {
      "matches": ["<all_urls>"],
      "js": ["content-early.js"],
      "run_at": "document_start",
      "all_frames": true
    },
    {
      "matches": ["<all_urls>"],
      "js": ["content.js"],
      "run_at": "document_idle",
      "all_frames": true
    }
  ],
  "action": {
    "default_title": "Anti-Adblock Killer"
  }
}
```

---

## Core Logic to Implement

### 1. `content-early.js` — Run at `document_start`

This script runs **before** the page JS loads. Its job:

- **Spoof `navigator.webdriver`** to `false`
- **Override common adblock detection APIs:**
  - Patch `document.createElement` to intercept bait elements (ads are sometimes "bait" elements — small invisible divs with class names like `ad`, `adsbox`, `ad-banner` that detectors check if they got blocked)
  - Return fake non-zero `offsetHeight`/`offsetWidth` for bait elements so detection scripts think ads loaded fine
- **Disable `MutationObserver`-based re-checks** on the `<body>`

```javascript
// Pattern to implement:
// Sites create a div with class="adsbox" and check if offsetHeight === 0
// If 0, they know adblocker is active
// We need to spoof these properties
```

### 2. `content.js` — Run at `document_idle`

This is the main cleaner. It should:

**A) Remove anti-adblock overlays by selector pattern matching:**

Common selectors to target and remove:
```
- [class*="adblock-modal"]
- [class*="adblock-wall"]
- [class*="adblock-overlay"]
- [id*="adblock-notice"]
- [class*="ab-notice"]
- [class*="anti-adblock"]
- [id*="anti-adblock"]
- [class*="adblocker-detected"]
- [id*="adblocker-detected"]
- [class*="adblock-detected"]
- [class*="ad-blocker-detected"]
- div[style*="z-index: 999999"]  // Heuristic for overlays
```

**B) Restore scrolling** after overlay removal:
- `document.body.style.overflow = "auto"`
- `document.documentElement.style.overflow = "auto"`
- Remove `overflow: hidden` that sites set to lock scroll

**C) MutationObserver** to watch for dynamically injected overlays:
- Observe `document.body` for `childList` and `subtree` changes
- Re-run removal logic when new nodes are added

**D) Text-based heuristic detection:**
- After DOM is ready, scan for elements containing phrases like:
  - "adblock detected"
  - "ad blocker detected"
  - "please disable your ad blocker"
  - "adblocker kullandığınızı"  ← Turkish variant
  - "reklam engelleyici"        ← Turkish
- If found, remove the closest `<div>` ancestor with a high z-index

### 3. `background.js` — Service Worker

Keep minimal. Responsibilities:

- Listen for `chrome.runtime.onInstalled` — log install, set default storage values
- Optionally: maintain an enabled/disabled toggle via `chrome.storage.local`
- No declarativeNetRequest rules needed for v1

---

## Key Technical Challenges & Solutions

### Challenge 1: Bait Element Spoofing

Sites do this:
```javascript
const bait = document.createElement('div');
bait.className = 'adsbox';
document.body.appendChild(bait);
if (bait.offsetHeight === 0) { showAdblockWall(); }
```

**Solution in `content-early.js`:** Override `HTMLElement.prototype` getters:
```javascript
const originalOffsetHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
  get: function() {
    if (this.className && /ad|banner|sponsor/i.test(this.className)) {
      return 1; // Spoof: pretend ad element is visible
    }
    return originalOffsetHeight.get.call(this);
  }
});
// Do the same for offsetWidth, clientHeight, clientWidth
```

### Challenge 2: `window.canRunAds` / `window.adsbygoogle` Checks

Some sites check for the existence of global ad variables.

**Solution:** In `content-early.js`, define these before page scripts run:
```javascript
window.canRunAds = true;
window.adsbygoogle = window.adsbygoogle || { loaded: true };
window.googletag = window.googletag || { cmd: [] };
```

### Challenge 3: Sites that reload or re-check after overlay dismissal

**Solution:** Use a persistent `MutationObserver` that never disconnects, re-running the cosmetic removal function every time new nodes are added.

### Challenge 4: Scroll lock

Many anti-adblock walls set `overflow: hidden` on `<html>` and `<body>`. Must restore scroll after removing the overlay.

---

## Cosmetic Rule Engine (rules/cosmetic.js)

Build a simple rule engine:

```javascript
// Export an array of rule objects
export const rules = [
  {
    // Matches by CSS selector
    selector: '[class*="adblock-modal"]',
    action: 'remove'
  },
  {
    // Matches by text content heuristic
    textContains: ['please disable your ad blocker', 'adblock detected'],
    action: 'removeAncestor', // Walk up to the blocking container
    ancestorDepth: 3
  },
  {
    // Restore scroll
    selector: 'body',
    action: 'unsetOverflow'
  }
];
```

The engine in `content.js` iterates these rules and applies the actions.

---

## What NOT to Do

- ❌ Don't use `eval()` — Chrome will reject it in MV3
- ❌ Don't use `document.write()`
- ❌ Don't fetch external scripts at runtime — everything must be bundled
- ❌ Don't use `XMLHttpRequest` for filter list updates in v1 (keep offline)
- ❌ Don't use `chrome.webRequest` (deprecated in MV3, need declarativeNetRequest instead)
- ❌ Don't add popup HTML for v1 — keep it headless

---

## Testing Targets

Test manually against these types of sites:
1. Sites with modal overlays that blur the background
2. Sites that replace content with an adblock wall
3. Sites that scroll-lock the page
4. Sites using text-based detection (not just bait divs)

You don't need automated tests for v1, but add `console.log` statements prefixed with `[AAK]` so testing is easy in DevTools.

---

## Code Style

- Use `const`/`let`, no `var`
- Use arrow functions
- Add brief comments explaining *why*, not *what*
- Group logic into clearly named functions: `removeOverlays()`, `restoreScroll()`, `spoofAdElements()`, `observeDOMChanges()`
- Keep each file under 200 lines — split if needed

---

## Deliverables

1. All files listed in the File Structure section
2. Working extension that can be loaded via `chrome://extensions` → "Load unpacked"
3. `README.md` with:
   - How to install (load unpacked)
   - How it works (1 paragraph)
   - Known limitations

---

## Stretch Goals (v2, don't implement now)

- Filter list in JSON format (like uBlock's cosmetic filters) loaded from `storage`
- Per-site rules in `rules/sites/` keyed by hostname
- Popup UI with enable/disable toggle
- Auto-update filter list from a remote URL using `chrome.alarms`
