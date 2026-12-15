import { getCookie } from "./stateful_details";

/*
 * Homepage scope radios: keep these behaviours working when you change this file.
 *
 * - Default "all courts": omit scope from the GET query (temporarily remove name on
 *   submit), then restore name on the next task after the browser builds submission
 *   data (covers cancelled submits and listener order). Also restore on bfcache pageshow.
 * - "Higher courts": submit scope=higher_courts.
 * - While the module is loading: do not overwrite an explicit choice (including a label
 *   click on the already-checked all-courts option) when applying the saved cookie.
 *   An inline listener in home.jinja sets HOMEPAGE_SCOPE_CHOSEN_DATASET before this
 *   bundle runs; this module sets the same flag once its listeners are attached.
 * - Malformed preference cookies: fall back to all courts and keep listeners attached.
 *
 * Without JavaScript, the normal scope radio group still submits scope=all_courts for
 * the default; that matches server markup only, not the JS omission behaviour above.
 */

export const SEARCH_SCOPE_PREFERENCE_COOKIE = "search_scope_preference";
export const SEARCH_SCOPE_PREFERENCE_COOKIE_MAX_AGE = 365 * 24 * 60 * 60;
export const HOMEPAGE_SCOPE_CHOSEN_DATASET = "homepageScopeChosen";
const FORM_SELECTOR = "#analytics-search-form";
const SCOPE_RADIO_SELECTOR = 'input[name="scope"]';

let scopeChosenByUserBeforeInit = false;
const watchedForms = new WeakSet<HTMLFormElement>();

export function resetSearchScopePreferenceEarlyInteractionForTests(): void {
  scopeChosenByUserBeforeInit = false;
  delete document.documentElement.dataset[HOMEPAGE_SCOPE_CHOSEN_DATASET];
}

function userChoseScopeBeforeInit(): boolean {
  return (
    scopeChosenByUserBeforeInit ||
    document.documentElement.dataset[HOMEPAGE_SCOPE_CHOSEN_DATASET] === "true"
  );
}

function isScopeControl(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest(SCOPE_RADIO_SELECTOR) !== null) {
    return true;
  }

  const label = target.closest("label[for]");
  if (!label) return false;

  const controlId = label.getAttribute("for");
  return controlId?.startsWith("scope-") ?? false;
}

export function watchScopeInteractionBeforeInit(form: HTMLFormElement): void {
  if (watchedForms.has(form)) return;
  watchedForms.add(form);

  const markChosen = (event: Event) => {
    if (isScopeControl(event.target)) {
      scopeChosenByUserBeforeInit = true;
      document.documentElement.dataset[HOMEPAGE_SCOPE_CHOSEN_DATASET] = "true";
    }
  };

  form.addEventListener("pointerdown", markChosen, true);
  form.addEventListener("click", markChosen, true);
  form.addEventListener("input", markChosen, true);
  form.addEventListener("change", markChosen, true);
}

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

function applyScopeSelection(
  radios: HTMLInputElement[],
  scope: "all_courts" | "higher_courts",
): void {
  for (const radio of radios) {
    radio.checked = radio.value === scope;
  }
}

function shouldRestoreScopeFromCookie(radios: HTMLInputElement[]): boolean {
  if (userChoseScopeBeforeInit()) return false;
  return !radios.some((radio) => radio.checked !== radio.defaultChecked);
}

function setScopeCookie(scope: string): void {
  const value = scope === "higher_courts" ? "higher_courts" : "all_courts";
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${SEARCH_SCOPE_PREFERENCE_COOKIE}=${encodeURIComponent(value)}; max-age=${SEARCH_SCOPE_PREFERENCE_COOKIE_MAX_AGE}; path=/; SameSite=Lax${secure}`;
}

function readSavedScope(cookieString?: string): string | null {
  try {
    return getCookie(
      SEARCH_SCOPE_PREFERENCE_COOKIE,
      cookieString ?? document.cookie,
    );
  } catch {
    return null;
  }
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
  cookieString?: string,
): () => void {
  if (!form) return () => {};

  const radios = getScopeRadios(form);
  if (radios.length === 0) return () => {};

  watchScopeInteractionBeforeInit(form);

  if (shouldRestoreScopeFromCookie(radios)) {
    const saved = readSavedScope(cookieString);
    const targetScope =
      saved === "higher_courts" ? "higher_courts" : "all_courts";
    applyScopeSelection(radios, targetScope);
  }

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

const formOnLoad = document.querySelector<HTMLFormElement>(FORM_SELECTOR);
if (formOnLoad) {
  watchScopeInteractionBeforeInit(formOnLoad);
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
