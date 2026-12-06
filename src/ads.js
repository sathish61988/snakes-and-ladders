// AdsGram Rewarded Ad Wrapper
(function (global) {
  'use strict';

  var ADSGRAM_BLOCK_ID = '63871';

  function getAdsgramBlockId() {
    try {
      var qBlock = new URLSearchParams(window.location.search).get('blockId');
      if (qBlock && qBlock.trim()) return String(qBlock.trim());
    } catch (_) {}
    return String(ADSGRAM_BLOCK_ID);
  }

  function showRewardedAd(onReward, onError) {
    var audio = global.JungleQuest && global.JungleQuest.audio ? global.JungleQuest.audio : null;
    var toastFn = global.JungleQuest && typeof global.JungleQuest.showToast === 'function'
      ? global.JungleQuest.showToast
      : null;

    var initData = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData;
    if (!initData || typeof initData !== 'string' || !initData.trim()) {
      if (toastFn) toastFn('Ads are only available inside Telegram.');
      if (typeof onError === 'function') onError(new Error('missing_init_data'));
      return Promise.resolve(false);
    }

    if (!window.Adsgram || typeof window.Adsgram.init !== 'function') {
      if (toastFn) toastFn('Ads are currently unavailable. Try again in a moment.');
      if (typeof onError === 'function') onError(new Error('adsgram_unavailable'));
      return Promise.resolve(false);
    }

    if (audio && typeof audio.pauseForAd === 'function') {
      audio.pauseForAd();
    }

    try {
      var controller = window.Adsgram.init({ blockId: getAdsgramBlockId() });
      if (!controller || typeof controller.show !== 'function') {
        throw new Error('adsgram_controller_invalid');
      }
      return Promise.resolve(controller.show())
        .then(function (result) {
          if (audio && typeof audio.resumeAfterAd === 'function') audio.resumeAfterAd();
          if (result && result.done === false) {
            if (typeof onError === 'function') onError(new Error('ad_skipped'));
            return false;
          }
          if (typeof onReward === 'function') onReward(result);
          return true;
        })
        .catch(function (err) {
          console.error(err);
          if (audio && typeof audio.resumeAfterAd === 'function') audio.resumeAfterAd();
          var msg = err && err.description
            ? '⏳ ' + err.description
            : 'Ads are currently unavailable. Try again in a moment.';
          if (toastFn) toastFn(msg);
          if (typeof onError === 'function') onError(err);
          return false;
        });
    } catch (e) {
      console.error(e);
      if (audio && typeof audio.resumeAfterAd === 'function') audio.resumeAfterAd();
      if (toastFn) toastFn('Ads are currently unavailable. Try again in a moment.');
      if (typeof onError === 'function') onError(e);
      return Promise.resolve(false);
    }
  }

  global.JungleQuest = global.JungleQuest || {};
  global.JungleQuest.getAdsgramBlockId = getAdsgramBlockId;
  global.JungleQuest.showRewardedAd = showRewardedAd;
})(window);
