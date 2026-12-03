// Monetag Rewarded Ad Wrapper (Zone 12401858)
// Safe typeof window.show_12401858 === "function" check for offline/file:// and adblocked environments.
(function (global) {
  'use strict';

  function showRewardedAd(onToast) {
    var sdkFn = typeof global.show_12401858 === 'function' ? global.show_12401858 : null;

    if (!sdkFn) {
      if (onToast) onToast('Ad unavailable — Jungle bonus granted!');
      return new Promise(function (resolve) {
        setTimeout(function () {
          resolve({ watched: true, fallback: true });
        }, 400);
      });
    }

    try {
      var adPromise = Promise.resolve(sdkFn());
      var timeoutPromise = new Promise(function (_, reject) {
        setTimeout(function () {
          reject(new Error('ad_timeout'));
        }, 15000);
      });

      return Promise.race([adPromise, timeoutPromise])
        .then(function () {
          return { watched: true, fallback: false };
        })
        .catch(function () {
          if (onToast) onToast('Ad skipped or blocked — Jungle bonus granted!');
          return { watched: true, fallback: true };
        });
    } catch (e) {
      if (onToast) onToast('Ad unavailable — Jungle bonus granted!');
      return Promise.resolve({ watched: true, fallback: true });
    }
  }

  global.JungleQuest = global.JungleQuest || {};
  global.JungleQuest.showRewardedAd = showRewardedAd;
})(window);
