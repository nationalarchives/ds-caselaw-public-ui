import { SEARCH_SCOPE_PREFERENCE_COOKIE } from "./search_scope_restore";

/*
 * Homepage scope radios: keep these behaviours working when you change this file.
 *
 * - Default "all courts": omit scope from the GET query (temporarily remove name on
 *   submit), then restore name on the next task after the browser builds submission
 *   data (covers cancelled submits and listener order). Also restore on bfcache pageshow.
 * - "Higher courts": submit scope=higher_courts.
 * - Save the chosen scope to the preference cookie on change and on submit.
 *
 * Applying the saved preference is not done here: search_scope_restore.ts is inlined
 * in home.jinja so it happens before the page is painted, rather than after this
 * deferred module loads.
 *
 * Without JavaScript, the normal scope radio group still submits scope=all_courts for
 * the default; that matches server markup only, not the JS omission behaviour above.
 */

export { SEARCH_SCOPE_PREFERENCE_COOKIE };
export const SEARCH_SCOPE_PREFERENCE_COOKIE_MAX_AGE = 365 * 24 * 60 * 60;
const FORM_SELECTOR = "#analytics-search-form";

function getScopeRadios(form: HTMLFormElement): HTMLInputElement[] {
  return Array.from(
    form.querySelectorAll<HTMLInputElement>(
      '[data-scope-radio], input[name="scope"]',
    ),
  );
}

function restoreScopeRadios(radios: HTMLInputElement[]): void {
  for (const radio of radios) {
    const savedName = radio.dataset.scopeRadioName;
    if (savedName) {
      radio.name = savedName;
      delete radio.dataset.scopeRadioName;
    }
    radio.removeAttribute("data-scope-radio");
    radio.disabled = false;
  }
}

export function restoreHomepageScopeRadios(): void {
  const form = document.querySelector<HTMLFormElement>(FORM_SELECTOR);
  if (!form) return;
  restoreScopeRadios(getScopeRadios(form));
}

function setScopeCookie(scope: string): void {
  const value = scope === "higher_courts" ? "higher_courts" : "all_courts";
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${SEARCH_SCOPE_PREFERENCE_COOKIE}=${encodeURIComponent(value)}; max-age=${SEARCH_SCOPE_PREFERENCE_COOKIE_MAX_AGE}; path=/; SameSite=Lax${secure}`;
}

function selectedScopeValue(radios: HTMLInputElement[]): string {
  return radios.find((radio) => radio.checked)?.value ?? "all_courts";
}

function temporarilyOmitScopeFromSubmission(radios: HTMLInputElement[]): void {
  for (const radio of radios) {
    if (!radio.dataset.scopeRadioName) {
      radio.dataset.scopeRadioName = radio.name;
    }
    radio.setAttribute("data-scope-radio", "");
    radio.removeAttribute("name");
  }
}

export function initSearchScopePreference(
  form: HTMLFormElement | null,
): () => void {
  if (!form) return () => {};

  const radios = getScopeRadios(form);
  if (radios.length === 0) return () => {};

  const onChange = (event: Event) => {
    const target = event.target as HTMLInputElement | null;
    if (target?.name === "scope" && target.checked) {
      setScopeCookie(target.value);
    }
  };

  const onSubmitCapture = () => {
    const selected = selectedScopeValue(radios);
    setScopeCookie(selected);
    if (selected === "all_courts") {
      temporarilyOmitScopeFromSubmission(radios);
      window.setTimeout(() => {
        restoreScopeRadios(radios);
      }, 0);
    }
  };

  form.addEventListener("change", onChange);
  form.addEventListener("submit", onSubmitCapture, true);

  return () => {
    form.removeEventListener("change", onChange);
    form.removeEventListener("submit", onSubmitCapture, true);
  };
}

window.addEventListener("pageshow", (event) => {
  if (event.persisted) {
    restoreHomepageScopeRadios();
  }
});

document.addEventListener("DOMContentLoaded", () => {
  const form = document.querySelector<HTMLFormElement>(FORM_SELECTOR);
  initSearchScopePreference(form);
});
