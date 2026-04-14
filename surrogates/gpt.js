// gpt.js surrogate — neutered Google Publisher Tag
// Mimics googletagservices.com/tag/js/gpt.js so pages detect "ads loaded"
// without ever fetching or rendering real ads.
(() => {
  'use strict';
  if (window.googletag && window.googletag.apiReady) return;

  const noopfn = () => {};
  const noopthisfn = function () { return this; };
  const noopnullfn = () => null;
  const noopemptyfn = () => '';
  const noopfalsefn = () => false;
  const nooparrayfn = () => [];

  const slotRegistry = Object.create(null);
  const makeSlot = (adUnitPath, sizes, slotId) => {
    if (slotId && slotRegistry[slotId]) return slotRegistry[slotId];
    const slot = {
      addService: noopthisfn,
      clearCategoryExclusions: noopthisfn,
      clearTargeting: noopthisfn,
      defineSizeMapping: noopthisfn,
      get: noopnullfn,
      getAdUnitPath: () => adUnitPath,
      getAttributeKeys: nooparrayfn,
      getCategoryExclusions: nooparrayfn,
      getDomId: () => slotId,
      getResponseInformation: noopnullfn,
      getSlotElementId: () => slotId,
      getSlotId: noopthisfn,
      getSizes: () => sizes || [],
      getTargeting: nooparrayfn,
      getTargetingKeys: nooparrayfn,
      set: noopthisfn,
      setCategoryExclusion: noopthisfn,
      setClickUrl: noopthisfn,
      setCollapseEmptyDiv: noopthisfn,
      setTargeting: noopthisfn,
      updateTargetingFromMap: noopthisfn,
    };
    if (slotId) slotRegistry[slotId] = slot;
    return slot;
  };

  const pubadsService = {
    addEventListener: function (type, listener) {
      // Immediately fire slotRenderEnded + slotOnload so sites believe ads rendered
      if (type === 'slotRenderEnded' || type === 'slotOnload' || type === 'impressionViewable') {
        setTimeout(() => {
          try {
            listener({
              slot: makeSlot('/fake', [[1, 1]], 'fake-slot'),
              isEmpty: false,
              size: [1, 1],
              advertiserId: 1,
              campaignId: 1,
              creativeId: 1,
              lineItemId: 1,
              serviceName: 'publisher_ads',
            });
          } catch (_) {}
        }, 10);
      }
      return this;
    },
    removeEventListener: noopthisfn,
    clear: noopfalsefn,
    clearCategoryExclusions: noopthisfn,
    clearTagForChildDirectedTreatment: noopthisfn,
    clearTargeting: noopthisfn,
    collapseEmptyDivs: noopfn,
    defineOutOfPagePassback: () => makeSlot('/fake', [], 'fake'),
    definePassback: () => makeSlot('/fake', [], 'fake'),
    disableInitialLoad: noopfn,
    display: noopfn,
    enableAsyncRendering: noopfn,
    enableLazyLoad: noopfn,
    enableSingleRequest: noopfn,
    enableSyncRendering: noopfn,
    enableVideoAds: noopfn,
    get: noopnullfn,
    getAttributeKeys: nooparrayfn,
    getTargeting: nooparrayfn,
    getTargetingKeys: nooparrayfn,
    getSlots: nooparrayfn,
    isInitialLoadDisabled: noopfalsefn,
    refresh: noopfn,
    set: noopthisfn,
    setCategoryExclusion: noopthisfn,
    setCentering: noopfn,
    setCookieOptions: noopthisfn,
    setForceSafeFrame: noopthisfn,
    setLocation: noopthisfn,
    setPublisherProvidedId: noopthisfn,
    setPrivacySettings: noopthisfn,
    setRequestNonPersonalizedAds: noopthisfn,
    setSafeFrameConfig: noopthisfn,
    setTagForChildDirectedTreatment: noopthisfn,
    setTargeting: noopthisfn,
    setVideoContent: noopthisfn,
    updateCorrelator: noopfn,
  };

  const companionAdsService = Object.assign({}, pubadsService, {
    setRefreshUnfilledSlots: noopthisfn,
  });

  const gt = {
    apiReady: true,
    pubadsReady: true,
    cmd: [],
    companionAds: () => companionAdsService,
    content: () => ({ setContent: noopfn }),
    defineOutOfPageSlot: (path, id) => makeSlot(path, [], id),
    defineSlot: (path, sizes, id) => makeSlot(path, sizes, id),
    defineUnit: (path, sizes, id) => makeSlot(path, sizes, id),
    destroySlots: noopfalsefn,
    disablePublisherConsole: noopfn,
    display: noopfn,
    enableServices: noopfn,
    getVersion: noopemptyfn,
    pubads: () => pubadsService,
    pubadsReady: true,
    setAdIframeTitle: noopfn,
    sizeMapping: () => ({
      addSize: noopthisfn,
      build: noopnullfn,
    }),
  };

  window.googletag = gt;

  // Drain any queued commands
  const drainCmd = () => {
    if (!Array.isArray(gt.cmd)) return;
    const queue = gt.cmd.slice();
    gt.cmd.length = 0;
    gt.cmd = {
      push: (fn) => { try { fn(); } catch (_) {} return 1; },
    };
    queue.forEach((fn) => { try { fn(); } catch (_) {} });
  };
  setTimeout(drainCmd, 1);
})();
