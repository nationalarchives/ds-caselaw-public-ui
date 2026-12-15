import { CookieBanner } from "@nationalarchives/frontend/nationalarchives/components/cookie-banner/cookie-banner.mjs";
import Cookies from "@nationalarchives/cookies";

import { removeDuplicateConsentCookies } from "./consent_cookie_cleanup";
import { loadGtmWhenUsageAccepted } from "./gtm_consent";

const COOKIE_BANNER_SELECTOR = '[data-module="tna-cookie-banner"]';

export function setupCookies(): void {
  removeDuplicateConsentCookies();
  loadGtmWhenUsageAccepted(new Cookies(), () => import("./gtm_script.js"));

  const banner = document.querySelector(COOKIE_BANNER_SELECTOR);
  if (banner) new CookieBanner(banner);
}

document.addEventListener("DOMContentLoaded", () => {
  setupCookies();
});
