// Telegram WebApp SDK Integration with graceful browser & file:// fallback
(function (global) {
  'use strict';

  function TelegramBridge() {
    this.tg = global.Telegram && global.Telegram.WebApp ? global.Telegram.WebApp : null;
    this.user = null;
  }

  TelegramBridge.prototype.init = function () {
    var cachedName = '';
    try { cachedName = localStorage.getItem('tz_verified_name') || ''; } catch (_) {}

    if (!this.tg) {
      var fallbackName = cachedName || 'Player';
      return {
        isTelegram: false,
        name: fallbackName,
        avatarUrl: null,
        initials: fallbackName.slice(0, 2).toUpperCase(),
      };
    }

    try {
      this.tg.ready();
      this.tg.expand();
      if (typeof this.tg.setHeaderColor === 'function') {
        this.tg.setHeaderColor('#15803d');
      }
      if (typeof this.tg.setBackgroundColor === 'function') {
        this.tg.setBackgroundColor('#166534');
      }
    } catch (e) {
      // Ignore unsupported Telegram client methods
    }

    var rawUser = this.tg.initDataUnsafe && this.tg.initDataUnsafe.user;
    if (rawUser) {
      var firstName = rawUser.first_name ? String(rawUser.first_name).trim() : '';
      var fullName = [rawUser.first_name, rawUser.last_name].filter(Boolean).join(' ').trim();
      var name = firstName || fullName || rawUser.username || cachedName || 'Player';
      try {
        if (firstName || fullName || rawUser.username) {
          localStorage.setItem('tz_verified_name', name);
        }
      } catch (_) {}
      var initials =
        name
          .split(/\s+/)
          .slice(0, 2)
          .map(function (p) {
            return p && p[0] ? p[0].toUpperCase() : '';
          })
          .join('') || 'PL';

      this.user = {
        isTelegram: true,
        name: name,
        username: rawUser.username || '',
        avatarUrl: rawUser.photo_url || null,
        initials: initials,
      };
      return this.user;
    }

    var tgFallback = cachedName || 'Player';
    return {
      isTelegram: true,
      name: tgFallback,
      avatarUrl: null,
      initials: tgFallback.slice(0, 2).toUpperCase(),
    };
  };

  TelegramBridge.prototype.haptic = function (type) {
    try {
      if (this.tg && this.tg.HapticFeedback && typeof this.tg.HapticFeedback.impactOccurred === 'function') {
        this.tg.HapticFeedback.impactOccurred(type || 'light');
      }
    } catch (e) {
      // Ignore if haptic feedback is unavailable
    }
  };

  TelegramBridge.prototype.triggerHaptic = function (eventType) {
    var hf =
      global.Telegram &&
      global.Telegram.WebApp &&
      global.Telegram.WebApp.HapticFeedback
        ? global.Telegram.WebApp.HapticFeedback
        : null;

    if (hf) {
      try {
        if (eventType === 'snake_bite') {
          if (typeof hf.notificationOccurred === 'function') hf.notificationOccurred('error');
          if (typeof hf.impactOccurred === 'function') hf.impactOccurred('heavy');
        } else if (eventType === 'ladder_climb') {
          if (typeof hf.notificationOccurred === 'function') hf.notificationOccurred('success');
        } else if (eventType === 'dice_roll') {
          if (typeof hf.impactOccurred === 'function') hf.impactOccurred('light');
        } else if (eventType === 'win') {
          if (typeof hf.notificationOccurred === 'function') hf.notificationOccurred('success');
        }
      } catch (e) {
        // Ignore unsupported Telegram haptic methods
      }
    }

    try {
      if (global.navigator && typeof global.navigator.vibrate === 'function') {
        if (eventType === 'snake_bite') {
          global.navigator.vibrate([140, 60, 220]);
        } else if (eventType === 'ladder_climb') {
          global.navigator.vibrate([50, 40, 80]);
        } else if (eventType === 'dice_roll') {
          global.navigator.vibrate(25);
        } else if (eventType === 'win') {
          global.navigator.vibrate([80, 50, 80, 50, 150]);
        }
      }
    } catch (e) {
      // Ignore on desktop Chrome, Safari, or restricted contexts
    }
  };

  TelegramBridge.prototype.challengeFriends = function (onFallbackNotify) {
    var href = global.location && global.location.href ? global.location.href.split('#')[0] : '';
    var isHttp = /^https?:\/\//i.test(href);
    var shareTarget = isHttp ? href : 'https://t.me';
    var text = encodeURIComponent(
      '🐍🪜 I just played Snakes & Ladders: Jungle Quest! Think you can beat me to tile 100? Roll the dice!'
    );
    var shareUrl = 'https://t.me/share/url?url=' + encodeURIComponent(shareTarget) + '&text=' + text;

    if (this.tg && typeof this.tg.openTelegramLink === 'function') {
      try {
        this.tg.openTelegramLink(shareUrl);
        return;
      } catch (e) {
        // Fall through to browser fallback
      }
    }

    var popup = null;
    try {
      popup = global.open(shareUrl, '_blank', 'noopener,noreferrer');
    } catch (e) {
      popup = null;
    }

    if (!popup && global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
      global.navigator.clipboard.writeText(shareTarget).catch(function () {});
      if (onFallbackNotify) onFallbackNotify('Challenge link copied to clipboard!');
      return;
    }
    if (onFallbackNotify) onFallbackNotify('Opening Telegram share...');
  };

  global.JungleQuest = global.JungleQuest || {};
  var bridge = new TelegramBridge();
  global.JungleQuest.telegram = bridge;
  global.triggerHaptic = function (eventType) {
    bridge.triggerHaptic(eventType);
  };
})(window);
