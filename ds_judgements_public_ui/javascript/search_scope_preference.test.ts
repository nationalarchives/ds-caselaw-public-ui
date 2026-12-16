import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import {
  SEARCH_SCOPE_PREFERENCE_COOKIE,
  initSearchScopePreference,
  restoreHomepageScopeRadios,
} from "./search_scope_preference";

// Matches the GOV.UK radios macro output for idPrefix "scope": the first item gets
// the bare prefix as its id, later items get a numeric suffix.
function renderForm(): HTMLFormElement {
  document.body.innerHTML = `
    <form id="analytics-search-form" method="get">
      <input id="scope" type="radio" name="scope" value="all_courts" checked />
      <label for="scope">All courts</label>
      <input id="scope-2" type="radio" name="scope" value="higher_courts" />
      <label for="scope-2">Higher courts</label>
    </form>
  `;
  return document.querySelector<HTMLFormElement>("#analytics-search-form")!;
}

function submitForm(form: HTMLFormElement): void {
  form.addEventListener("submit", (event) => event.preventDefault(), true);
  form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
}

function temporarilyBreakScopeRadiosForBfcacheTest(
  form: HTMLFormElement,
): void {
  for (const radio of form.querySelectorAll<HTMLInputElement>(
    'input[name="scope"]',
  )) {
    radio.dataset.scopeRadioName = radio.name;
    radio.setAttribute("data-scope-radio", "");
    radio.removeAttribute("name");
    radio.disabled = true;
  }
}

describe("initSearchScopePreference", () => {
  beforeEach(() => {
    document.cookie = `${SEARCH_SCOPE_PREFERENCE_COOKIE}=; max-age=0; path=/`;
  });

  it("returns a no-op cleanup when form is null", () => {
    const cleanup = initSearchScopePreference(null);
    expect(typeof cleanup).toBe("function");
    cleanup();
  });

  it("omits scope from form data on submit when all courts is selected", () => {
    const form = renderForm();
    initSearchScopePreference(form);
    let formDataAtSubmit: FormData | undefined;
    form.addEventListener(
      "submit",
      () => {
        formDataAtSubmit = new FormData(form);
      },
      true,
    );
    submitForm(form);

    const captured = formDataAtSubmit;
    expect(captured).toBeDefined();
    expect(captured?.has("scope")).toBe(false);
  });

  it("restores scope radios after a cancelled submit", () => {
    jest.useFakeTimers();
    const form = renderForm();
    initSearchScopePreference(form);
    submitForm(form);
    jest.runAllTimers();
    jest.useRealTimers();

    const radios = form.querySelectorAll<HTMLInputElement>(
      '[data-scope-radio], input[name="scope"]',
    );
    expect(radios[0].name).toBe("scope");
    expect(radios[1].name).toBe("scope");
    expect(radios[0].disabled).toBe(false);
    expect(radios[1].disabled).toBe(false);
  });

  it("restores scope radios after a back-forward cache restore", () => {
    const form = renderForm();
    initSearchScopePreference(form);
    temporarilyBreakScopeRadiosForBfcacheTest(form);

    restoreHomepageScopeRadios();

    const radios = form.querySelectorAll<HTMLInputElement>(
      'input[name="scope"]',
    );
    expect(radios).toHaveLength(2);
    expect(radios[0].disabled).toBe(false);
    expect(radios[1].disabled).toBe(false);
  });

  it("includes scope=higher_courts on submit when higher courts is selected", () => {
    const form = renderForm();
    initSearchScopePreference(form);

    const higher = form.querySelector<HTMLInputElement>(
      'input[value="higher_courts"]',
    )!;
    higher.checked = true;
    submitForm(form);

    const data = new FormData(form);
    expect(data.get("scope")).toBe("higher_courts");
  });

  it("saves the selected scope cookie when radio selection changes", () => {
    const form = renderForm();
    initSearchScopePreference(form);

    const higher = form.querySelector<HTMLInputElement>(
      'input[value="higher_courts"]',
    )!;
    higher.checked = true;
    higher.dispatchEvent(new Event("change", { bubbles: true }));
    expect(document.cookie).toContain(
      `${SEARCH_SCOPE_PREFERENCE_COOKIE}=higher_courts`,
    );

    const all = form.querySelector<HTMLInputElement>(
      'input[value="all_courts"]',
    )!;
    all.checked = true;
    all.dispatchEvent(new Event("change", { bubbles: true }));
    expect(document.cookie).toContain(
      `${SEARCH_SCOPE_PREFERENCE_COOKIE}=all_courts`,
    );
  });

  it("saves the selected scope cookie on form submit", () => {
    const form = renderForm();
    initSearchScopePreference(form);

    const higher = form.querySelector<HTMLInputElement>(
      'input[value="higher_courts"]',
    )!;
    higher.checked = true;
    submitForm(form);
    expect(document.cookie).toContain(
      `${SEARCH_SCOPE_PREFERENCE_COOKIE}=higher_courts`,
    );
  });
});
