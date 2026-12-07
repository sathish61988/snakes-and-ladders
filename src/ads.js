// AdsGram Rewarded Ad Wrapper
(function (global) {
  'use strict';

  var ADSGRAM_BLOCK_ID = '64076';

  function getAdsgramBlockId() {
    if (window.__tzAdsgram && typeof window.__tzAdsgram.getBlockId === 'function') {
      return window.__tzAdsgram.getBlockId(ADSGRAM_BLOCK_ID);
    }
    try {
      var qBlock = new URLSearchParams(window.location.search).get('blockId');
      if (qBlock && /^\d+$/.test(qBlock.trim())) return String(qBlock.trim());
    } catch (_) {}
    return String(ADSGRAM_BLOCK_ID);
  }

  async function showRewardedAd(onReward, onError) {
    var audio = global.JungleQuest && global.JungleQuest.audio ? global.JungleQuest.audio : null;
    var toastFn = global.JungleQuest && typeof global.JungleQuest.showToast === 'function'
      ? global.JungleQuest.showToast
      : null;

    if (window.__tzAdsgram) window.__tzAdsgram.hydrateHash();
    if (window.__tzAdsgram && !window.__tzAdsgram.isInsideTelegram()) {
      if (toastFn) toastFn('Open inside Telegram to watch rewarded ads.');
      if (typeof onError === 'function') onError(new Error('outside_telegram'));
      return false;
    }

    var sdk = window.__tzAdsgram
      ? await window.__tzAdsgram.waitForSdk(3000)
      : (window.Adsgram && typeof window.Adsgram.init === 'function' ? window.Adsgram : null);
    if (!sdk) {
      if (toastFn) toastFn('Ad SDK still loading. Try again.');
      if (typeof onError === 'function') onError(new Error('adsgram_unavailable'));
      return false;
    }

    if (audio && typeof audio.pauseForAd === 'function') {
      audio.pauseForAd();
    }

    var blockId = getAdsgramBlockId();
    try {
      var controller = sdk.init({ blockId: blockId });
      if (!controller || typeof controller.show !== 'function') {
        throw new Error('adsgram_controller_invalid');
      }
      var result = await controller.show();
      if (audio && typeof audio.resumeAfterAd === 'function') audio.resumeAfterAd();
      if (result && result.done === false) {
        if (typeof onError === 'function') onError(new Error('ad_skipped'));
        return false;
      }
      if (typeof onReward === 'function') onReward(result);
      return true;
    } catch (err) {
      console.error('[AdsGram Error]', blockId, err);
      if (audio && typeof audio.resumeAfterAd === 'function') audio.resumeAfterAd();
      var msg = (err && (err.description || err.message)) || 'Ad not filled right now, try again.';
      if (toastFn) toastFn(msg);
      if (typeof onError === 'function') onError(err);
      return false;
    }
  }

  global.JungleQuest = global.JungleQuest || {};
  global.JungleQuest.getAdsgramBlockId = getAdsgramBlockId;
  global.JungleQuest.showRewardedAd = showRewardedAd;
})(window);
