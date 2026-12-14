const GTM_SCRIPT_SELECTOR = 'script[src*="googletagmanager.com/gtm.js"]';

type Preferences = Record<string, boolean>;

interface CookieEvents {
  on(
    event: "changePreference",
    callback: (preferences: Preferences) => void,
  ): void;
}

export function loadGtmWhenUsageAccepted(
  cookies: CookieEvents,
  loadGtm: () => unknown,
): void {
  let requested = false;

  cookies.on("changePreference", (preferences) => {
    if (preferences.usage !== true || requested) return;
    if (document.querySelector(GTM_SCRIPT_SELECTOR)) return;

    requested = true;
    loadGtm();
  });
}
