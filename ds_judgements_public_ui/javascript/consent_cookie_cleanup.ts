const CONSENT_COOKIES = ["cookie_preferences", "cookie_preferences_set"];

// In August 2026 the cookie banner saved these on this host instead of the shared
// .nationalarchives.gov.uk domain. Where both copies exist, remove this host's.
export function removeDuplicateConsentCookies(): void {
  const copies = document.cookie
    .split(";")
    .filter((cookie) => cookie.split("=")[0].trim() === "cookie_preferences");
  if (copies.length < 2) return;

  CONSENT_COOKIES.forEach((name) => {
    document.cookie = `${name}=; max-age=0; path=/`;
    document.cookie = `${name}=; max-age=0; path=/; domain=${window.location.hostname}`;
  });
}
