# Chrome Web Store & Firefox Add-ons Listing

Content and assets for the extension store submissions. Copy from here when filling out the dashboards.

## Product name

**Anti-Adblock Killer**

## Short description (≤132 chars)

> Removes anti-adblock walls, overlays, and paywalls. Lightweight, Manifest V3, works alongside your existing adblocker.

## Long description

> Tired of "please disable your ad blocker" walls? Anti-Adblock Killer silently removes anti-adblock overlays, paywalls, and nag modals so you can read the content you came for.
>
> **Not an adblocker.** Anti-Adblock Killer works _alongside_ uBlock Origin, AdGuard, or any other adblocker you already use. It only removes the detection walls.
>
> **How it works**
> • Spoofs common ad-block detection at page load (bait elements, global ad objects)
> • Blocks known detector scripts via declarativeNetRequest
> • Removes overlay elements by class, id, and text content
> • Restores page scroll when walls lock it
> • Persistently watches for walls injected after page load
>
> **Features**
> • Manifest V3 native — fast, low-memory, future-proof
> • Per-site whitelist: one click to disable on any site
> • Remote rule updates every 6 hours
> • Consent-banner safe: cookie/GDPR/KVKK popups are never touched
> • Shadow-DOM aware
> • Turkish news site coverage out of the box
>
> **Sites tested**
> Forbes, Wired, Business Insider, The Atlantic, Tom's Guide, YouTube, Hürriyet, Sözcü, Milliyet, Sabah, Habertürk, Akşam, Posta.
>
> **Open source** — MIT licensed. Report issues or contribute rules at the GitHub repo.

## Category

- Chrome Web Store: **Productivity**
- Firefox Add-ons: **Privacy & Security**

## Primary language

English (add TR, DE, ES later during localization phase)

## Privacy practices (Chrome Web Store required)

- **Personally identifiable information:** No
- **Health information:** No
- **Financial and payment information:** No
- **Authentication information:** No
- **Personal communications:** No
- **Location:** No
- **Web history:** No — the extension reads the current page DOM to remove overlays; nothing is sent anywhere.
- **User activity:** No
- **Website content:** Yes — required to detect and remove overlay elements. Processed locally, never transmitted.

**Data usage declaration:** "I do not sell or transfer user data to third parties, apart from the approved use cases. I do not use or transfer user data for purposes unrelated to my item's single purpose. I do not use or transfer user data to determine creditworthiness or for lending purposes."

## Permissions justification

| Permission | Justification |
|---|---|
| `storage` | Save enabled state, per-site whitelist, and cached remote rules. |
| `scripting` | Required by Manifest V3 for content script registration. |
| `declarativeNetRequest` | Block known adblock-detector scripts at the network layer. |
| `alarms` | Schedule remote rule updates every 6 hours. |
| `host_permissions: <all_urls>` | Content scripts must run on any page to remove walls. No page data is sent anywhere. |

## Asset checklist

Required before submitting:

- [ ] **Icon 128×128** (already in `icons/icon128.png`)
- [ ] **Small promotional tile 440×280** (Chrome)
- [ ] **Marquee promotional tile 1400×560** (Chrome, optional but recommended)
- [ ] **At least 1 screenshot 1280×800 or 640×400** (Chrome, up to 5)
  - Suggested shots:
    1. Popup UI with status + rule stats + "Disable on this site" button
    2. Before/after on a known wall site (Forbes or Hürriyet)
    3. Options/whitelist page (once built)
- [ ] **Firefox: 1 screenshot 1280×800 minimum**
- [ ] **Privacy policy URL** — see `PRIVACY.md` (to be hosted on GitHub Pages)
- [ ] **Homepage URL** — GitHub repo URL

## Submission steps

### Chrome Web Store

1. Pay one-time $5 developer registration fee at https://chrome.google.com/webstore/devconsole
2. Run `./build.sh`, upload `dist/adblockkiller-chrome-<version>.zip`
3. Fill in listing using content from this file
4. Submit for review (1-3 business days typical)

### Firefox Add-ons (AMO)

1. Register free developer account at https://addons.mozilla.org/developers/
2. Run `./build.sh`, upload `dist/adblockkiller-firefox-<version>.zip`
3. Choose "listed on addons.mozilla.org"
4. Fill in listing from this file
5. Automated review first; human review if flagged (usually <24h)

## Keywords (for search optimization)

anti-adblock, adblock bypass, paywall remover, anti-adblock killer, remove adblock wall, reklam engelleyici, ublock companion, annoyance blocker
