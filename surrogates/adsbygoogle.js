// adsbygoogle.js surrogate — neutered AdSense loader
(() => {
  'use strict';
  const noopfn = () => {};
  const adsbygoogle = window.adsbygoogle || [];
  const push = function (payload) {
    try {
      if (payload instanceof Object && payload.enable_page_level_ads) return;
      // Find any <ins class="adsbygoogle"> and mark as filled
      const ins = document.querySelectorAll('ins.adsbygoogle');
      ins.forEach((el) => {
        el.setAttribute('data-adsbygoogle-status', 'done');
        el.setAttribute('data-ad-status', 'filled');
      });
    } catch (_) {}
    return 1;
  };
  window.adsbygoogle = {
    loaded: true,
    push,
    pauseAdRequests: 0,
  };
  // Replay any queued items
  if (Array.isArray(adsbygoogle)) {
    adsbygoogle.forEach((item) => { try { push(item); } catch (_) {} });
  }
})();
