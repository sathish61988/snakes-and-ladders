// Monetag Rewarded Ad Wrapper (Zone 12401858)
// Safe typeof window.show_12401858 === "function" check for offline/file:// and adblocked environments.
(function (global) {
  'use strict';

  function showRewardedAd(onToast) {
    var audio = global.JungleQuest && global.JungleQuest.audio ? global.JungleQuest.audio : null;
    const adController = window.Adsgram ? window.Adsgram.init({ blockId: "63871" }) : null;

    if (!adController) {
      if (onToast) onToast('Ad unavailable — Jungle bonus granted!');
      return new Promise(function (resolve) {
        setTimeout(function () {
          resolve({ watched: true, fallback: true });
        }, 400);
      });
    }

    if (audio && typeof audio.pauseForAd === 'function') {
      audio.pauseForAd();
    }

    try {
      var adPromise = adController.show();
      var timeoutPromise = new Promise(function (_, reject) {
        setTimeout(function () {
          reject(new Error('ad_timeout'));
        }, 15000);
      });

      return Promise.race([adPromise, timeoutPromise])
        .then(function () {
          if (audio && typeof audio.resumeAfterAd === 'function') audio.resumeAfterAd();
          return { watched: true, fallback: false };
        })
        .catch(function () {
          if (audio && typeof audio.resumeAfterAd === 'function') audio.resumeAfterAd();
          if (onToast) onToast('Ad skipped or blocked — Jungle bonus granted!');
          return { watched: true, fallback: true };
        });
    } catch (e) {
      if (audio && typeof audio.resumeAfterAd === 'function') audio.resumeAfterAd();
      if (onToast) onToast('Ad unavailable — Jungle bonus granted!');
      return Promise.resolve({ watched: true, fallback: true });
    }
  }

  global.JungleQuest = global.JungleQuest || {};
  global.JungleQuest.showRewardedAd = showRewardedAd;
})(window);
