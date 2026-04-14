// ima3.js surrogate — neutered Google IMA SDK
// Stubs the google.ima namespace so video-ad flows think the ad played and ended,
// firing CONTENT_RESUME_REQUESTED so the host content (game) starts immediately.
(() => {
  'use strict';
  if (window.google && window.google.ima && window.google.ima.__aak_stub) return;

  const noopfn = () => {};
  const noopthisfn = function () { return this; };
  const makeEnum = (keys) => {
    const out = {};
    keys.forEach((k) => { out[k] = k; });
    return out;
  };

  const AdEvent = { Type: makeEnum([
    'AD_BREAK_READY','AD_BUFFERING','AD_CAN_PLAY','AD_METADATA','AD_PROGRESS',
    'ALL_ADS_COMPLETED','CLICK','COMPLETE','CONTENT_PAUSE_REQUESTED',
    'CONTENT_RESUME_REQUESTED','DURATION_CHANGE','FIRST_QUARTILE','IMPRESSION',
    'INTERACTION','LINEAR_CHANGED','LOADED','LOG','MIDPOINT','PAUSED','RESUMED',
    'SKIPPABLE_STATE_CHANGED','SKIPPED','STARTED','THIRD_QUARTILE','USER_CLOSE',
    'VIDEO_CLICKED','VIDEO_ICON_CLICKED','VOLUME_CHANGED','VOLUME_MUTED'
  ]) };

  const AdErrorEvent = { Type: makeEnum(['AD_ERROR']) };

  class AdError extends Error {
    getErrorCode() { return 1009; }
    getVastErrorCode() { return 303; }
    getType() { return 'adLoadError'; }
    getMessage() { return 'no ads'; }
    getInnerError() { return null; }
  }

  class EventTarget {
    constructor() { this._l = {}; }
    addEventListener(type, listener) {
      (this._l[type] = this._l[type] || []).push(listener);
    }
    removeEventListener(type, listener) {
      const arr = this._l[type] || [];
      const i = arr.indexOf(listener);
      if (i > -1) arr.splice(i, 1);
    }
    _fire(type, evt) {
      (this._l[type] || []).slice().forEach((fn) => { try { fn(evt); } catch (_) {} });
    }
  }

  class AdsLoader extends EventTarget {
    constructor() { super(); }
    contentComplete() {}
    getSettings() { return ImaSdkSettings; }
    destroy() {}
    requestAds(req) {
      // Immediately dispatch an ad error — site fallback will resume content
      setTimeout(() => {
        const errEvt = {
          getError: () => new AdError('no ads'),
          getUserRequestContext: () => (req && req.getUserRequestContext && req.getUserRequestContext()) || null,
          type: 'adError',
        };
        this._fire('adError', errEvt);
      }, 10);
    }
  }

  class AdsManager extends EventTarget {
    constructor() { super(); }
    init() {}
    start() {
      setTimeout(() => {
        this._fire('contentResumeRequested', { type: 'contentResumeRequested' });
        this._fire('allAdsCompleted',       { type: 'allAdsCompleted' });
      }, 10);
    }
    destroy() {}
    getRemainingTime() { return 0; }
    pause() {}
    resume() {}
    stop() {}
    discardAdBreak() {}
    setVolume() {}
    getVolume() { return 0; }
    collapse() {}
    expand() {}
    resize() {}
    getCuePoints() { return [0]; }
    getCurrentAd() { return null; }
    getAdSkippableState() { return false; }
    configureAdsManager() {}
    skip() {}
    updateAdsRenderingSettings() {}
  }

  class AdDisplayContainer {
    constructor() {}
    initialize() {}
    destroy() {}
  }

  class AdsRequest {
    constructor() {
      this.adTagUrl = '';
      this.adsResponse = '';
    }
    setAdWillAutoPlay() {}
    setAdWillPlayMuted() {}
    setContinuousPlayback() {}
  }

  class AdsRenderingSettings {
    constructor() {
      this.restoreCustomPlaybackStateOnAdBreakComplete = false;
      this.enablePreloading = false;
      this.loadVideoTimeout = -1;
      this.bitrate = -1;
      this.autoAlign = true;
      this.playAdsAfterTime = -1;
      this.uiElements = [];
      this.useStyledLinearAds = false;
      this.useStyledNonLinearAds = false;
      this.disableUi = false;
    }
  }

  const ImaSdkSettings = {
    CompanionBackfillMode: { ALWAYS: 'always', ON_MASTER_AD: 'on_master_ad' },
    VpaidMode: { DISABLED: 0, ENABLED: 1, INSECURE: 2 },
    setAutoPlayAdBreaks: noopfn,
    setCompanionBackfill: noopfn,
    setDisableCustomPlaybackForIOS10Plus: noopfn,
    setDisableFlashAds: noopfn,
    setLocale: noopfn,
    setNumRedirects: noopfn,
    setPlayerType: noopfn,
    setPlayerVersion: noopfn,
    setPpid: noopfn,
    setVpaidMode: noopfn,
    setVpaidAllowed: noopfn,
    setCookiesEnabled: noopfn,
    setFeatureFlags: noopfn,
    setSessionId: noopfn,
    setStreamCorrelator: noopfn,
    getInstance: function () { return this; },
  };

  const ima = {
    __aak_stub: true,
    AdDisplayContainer,
    AdError,
    AdErrorEvent,
    AdEvent,
    AdsLoader,
    AdsManager,
    AdsManagerLoadedEvent: { Type: { ADS_MANAGER_LOADED: 'adsManagerLoaded' } },
    AdsRenderingSettings,
    AdsRequest,
    CompanionAdSelectionSettings: function () {},
    ImaSdkSettings,
    settings: ImaSdkSettings,
    UiElements: { AD_ATTRIBUTION: 'adAttribution', COUNTDOWN: 'countdown' },
    ViewMode: { NORMAL: 'normal', FULLSCREEN: 'fullscreen' },
    VERSION: '3.522.0',
  };

  window.google = window.google || {};
  window.google.ima = ima;
})();
