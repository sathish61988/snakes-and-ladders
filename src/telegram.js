// Telegram WebApp SDK Integration with graceful browser fallback

export class TelegramBridge {
  constructor() {
    this.tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
    this.user = null;
  }

  init() {
    if (!this.tg) {
      return {
        isTelegram: false,
        name: 'Explorer',
        avatarUrl: null,
        initials: 'EX',
      };
    }

    try {
      this.tg.ready();
      this.tg.expand();
      if (typeof this.tg.setHeaderColor === 'function') {
        this.tg.setHeaderColor('#0d3b26');
      }
      if (typeof this.tg.setBackgroundColor === 'function') {
        this.tg.setBackgroundColor('#051e12');
      }
    } catch {
      // Ignore unsupported Telegram client methods
    }

    const rawUser = this.tg.initDataUnsafe && this.tg.initDataUnsafe.user;
    if (rawUser) {
      const fullName = [rawUser.first_name, rawUser.last_name].filter(Boolean).join(' ').trim();
      const name = fullName || rawUser.username || 'Explorer';
      const initials = name
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() || '')
        .join('') || 'TG';

      this.user = {
        isTelegram: true,
        name,
        username: rawUser.username || '',
        avatarUrl: rawUser.photo_url || null,
        initials,
      };
      return this.user;
    }

    return {
      isTelegram: true,
      name: 'Explorer',
      avatarUrl: null,
      initials: 'TG',
    };
  }

  haptic(type = 'light') {
    try {
      if (this.tg?.HapticFeedback?.impactOccurred) {
        this.tg.HapticFeedback.impactOccurred(type);
      }
    } catch {
      // Ignore if haptic feedback is unavailable
    }
  }

  challengeFriends(onFallbackNotify) {
    const gameUrl = window.location.href.split('#')[0];
    const text = encodeURIComponent(
      '🐍🪜 I just played Snakes & Ladders: Jungle Quest! Think you can beat me to tile 100? Roll the dice!'
    );
    const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(gameUrl)}&text=${text}`;

    if (this.tg && typeof this.tg.openTelegramLink === 'function') {
      try {
        this.tg.openTelegramLink(shareUrl);
        return;
      } catch {
        // Fall through to browser fallback
      }
    }

    // Browser fallback
    const popup = window.open(shareUrl, '_blank', 'noopener,noreferrer');
    if (!popup && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(gameUrl).catch(() => {});
      if (onFallbackNotify) onFallbackNotify('Challenge link copied to clipboard!');
      return;
    }
    if (onFallbackNotify) onFallbackNotify('Opening Telegram share...');
  }
}

export const telegram = new TelegramBridge();
