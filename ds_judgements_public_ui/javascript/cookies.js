import { CookieBanner } from "@nationalarchives/frontend/nationalarchives/components/cookie-banner/cookie-banner.mjs";
import Cookies from "@nationalarchives/cookies";

import { removeDuplicateConsentCookies } from "./consent_cookie_cleanup";
import { loadGtmWhenUsageAccepted } from "./gtm_consent";

document.addEventListener("DOMContentLoaded", () => {
    removeDuplicateConsentCookies();
    const cookies = new Cookies();
    loadGtmWhenUsageAccepted(cookies, () => import("./gtm_script.js"));

    const cookieBannerElement = document.querySelector(
        '[data-module="tna-cookie-banner"]',
    );

    if (cookieBannerElement) {
        new CookieBanner(cookieBannerElement);
    }
});
