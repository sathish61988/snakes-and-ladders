// Monetag Rewarded Ad Wrapper (Zone 12401858)
// Uses window.show_12401858() with graceful fallback if ad script is blocked or unavailable.

export async function showRewardedAd(onToast) {
  const sdkFn = typeof window.show_12401858 === 'function' ? window.show_12401858 : null;

  if (!sdkFn) {
    // Graceful fallback when adblocker or offline environment prevents libtl.com/sdk.js from loading
    if (onToast) onToast('Ad unavailable — Jungle bonus granted!');
    await new Promise((resolve) => setTimeout(resolve, 450));
    return { watched: true, fallback: true };
  }

  try {
    // Race against a reasonable timeout so a stalled ad never freezes the game UI
    const adPromise = Promise.resolve(sdkFn());
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('ad_timeout')), 15000)
    );
    await Promise.race([adPromise, timeoutPromise]);
    return { watched: true, fallback: false };
  } catch {
    if (onToast) onToast('Ad skipped or blocked — Jungle bonus granted!');
    return { watched: true, fallback: true };
  }
}
