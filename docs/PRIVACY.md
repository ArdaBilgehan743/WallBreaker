# Privacy Policy

**Anti-Adblock Killer** does not collect, transmit, or sell any user data.

## What the extension does

The extension runs locally in your browser. It reads the DOM of pages you visit to identify and remove anti-adblock overlay elements. All processing happens on your own device.

## What it stores

The following is stored in your browser's local extension storage (`chrome.storage.local`) and never leaves your device:

- Whether the extension is enabled globally
- A count of overlays removed (for display in the popup)
- Your per-site whitelist
- A cached copy of the public remote rule list

## Network requests

The extension makes exactly one type of outbound request: fetching the public rule list from a fixed GitHub-hosted URL every 6 hours. This request contains no personal data beyond what any normal HTTP client sends (IP address, user-agent).

## Third parties

The extension does not use any analytics, telemetry, tracking, or advertising SDKs. No third party receives any information from it.

## Contact

Report issues or questions at the GitHub repository.

**Last updated:** 2026-04-14
