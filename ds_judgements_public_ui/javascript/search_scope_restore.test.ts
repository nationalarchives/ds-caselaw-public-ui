import { beforeEach, describe, expect, it } from "@jest/globals";
import {
  SEARCH_SCOPE_PREFERENCE_COOKIE,
  restoreSavedScope,
  savedScopeIsHigherCourts,
} from "./search_scope_restore";

// Matches the GOV.UK radios macro output for idPrefix "scope".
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

function checkedValue(form: HTMLFormElement): string | undefined {
  return form.querySelector<HTMLInputElement>('input[name="scope"]:checked')
    ?.value;
}

describe("savedScopeIsHigherCourts", () => {
  it.each([
    [`${SEARCH_SCOPE_PREFERENCE_COOKIE}=higher_courts`],
    [`a=1; ${SEARCH_SCOPE_PREFERENCE_COOKIE}=higher_courts; b=2`],
    [`a=1;${SEARCH_SCOPE_PREFERENCE_COOKIE}=higher_courts`],
  ])("is true for %p", (cookie) => {
    expect(savedScopeIsHigherCourts(cookie)).toBe(true);
  });

  it.each([
    [""],
    [`${SEARCH_SCOPE_PREFERENCE_COOKIE}=all_courts`],
    [`${SEARCH_SCOPE_PREFERENCE_COOKIE}=invalid`],
    [`${SEARCH_SCOPE_PREFERENCE_COOKIE}=%E0%A4%A`],
    [`${SEARCH_SCOPE_PREFERENCE_COOKIE}=higher_courts_extra`],
    [`other_${SEARCH_SCOPE_PREFERENCE_COOKIE}=higher_courts`],
  ])("is false for %p", (cookie) => {
    expect(savedScopeIsHigherCourts(cookie)).toBe(false);
  });

  it("reads document.cookie by default", () => {
    document.cookie = `${SEARCH_SCOPE_PREFERENCE_COOKIE}=higher_courts; path=/`;
    expect(savedScopeIsHigherCourts()).toBe(true);
    document.cookie = `${SEARCH_SCOPE_PREFERENCE_COOKIE}=; max-age=0; path=/`;
    expect(savedScopeIsHigherCourts()).toBe(false);
  });
});

describe("restoreSavedScope", () => {
  let form: HTMLFormElement;

  beforeEach(() => {
    form = renderForm();
  });

  it("selects higher courts when that is the saved preference", () => {
    restoreSavedScope(form, `${SEARCH_SCOPE_PREFERENCE_COOKIE}=higher_courts`);
    expect(checkedValue(form)).toBe("higher_courts");
  });

  it.each([
    [""],
    [`${SEARCH_SCOPE_PREFERENCE_COOKIE}=all_courts`],
    [`${SEARCH_SCOPE_PREFERENCE_COOKIE}=invalid`],
  ])("leaves the all courts default for %p", (cookie) => {
    restoreSavedScope(form, cookie);
    expect(checkedValue(form)).toBe("all_courts");
  });

  it("does nothing without a form", () => {
    expect(() =>
      restoreSavedScope(
        null,
        `${SEARCH_SCOPE_PREFERENCE_COOKIE}=higher_courts`,
      ),
    ).not.toThrow();
  });
});
