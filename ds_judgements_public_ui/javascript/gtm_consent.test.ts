import { beforeEach, describe, expect, it, jest } from "@jest/globals";

import { loadGtmWhenUsageAccepted } from "./gtm_consent";

type Preferences = Record<string, boolean>;

function fakeCookies() {
  const callbacks: Array<(preferences: Preferences) => void> = [];
  return {
    on: (
      _event: "changePreference",
      callback: (preferences: Preferences) => void,
    ) => {
      callbacks.push(callback);
    },
    changePreference: (preferences: Preferences) => {
      callbacks.forEach((callback) => callback(preferences));
    },
  };
}

describe("loadGtmWhenUsageAccepted", () => {
  let cookies: ReturnType<typeof fakeCookies>;
  let loadGtm: jest.Mock<() => void>;

  beforeEach(() => {
    document.head.innerHTML = "";
    cookies = fakeCookies();
    loadGtm = jest.fn();
  });

  it("loads GTM when usage cookies are accepted", () => {
    loadGtmWhenUsageAccepted(cookies, loadGtm);

    cookies.changePreference({
      usage: true,
      settings: true,
      marketing: true,
      essential: true,
    });

    expect(loadGtm).toHaveBeenCalledTimes(1);
  });

  it("does not load GTM when usage cookies are rejected", () => {
    loadGtmWhenUsageAccepted(cookies, loadGtm);

    cookies.changePreference({
      usage: false,
      settings: false,
      marketing: false,
      essential: true,
    });

    expect(loadGtm).not.toHaveBeenCalled();
  });

  it("does not load GTM when another preference changes", () => {
    loadGtmWhenUsageAccepted(cookies, loadGtm);

    cookies.changePreference({ settings: true });

    expect(loadGtm).not.toHaveBeenCalled();
  });

  it("loads GTM only once", () => {
    loadGtmWhenUsageAccepted(cookies, loadGtm);

    cookies.changePreference({ usage: true });
    cookies.changePreference({ usage: true });

    expect(loadGtm).toHaveBeenCalledTimes(1);
  });

  it("does not load GTM again when the page already has it", () => {
    document.head.innerHTML =
      '<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-MMVM4CJ"></script>';
    loadGtmWhenUsageAccepted(cookies, loadGtm);

    cookies.changePreference({ usage: true });

    expect(loadGtm).not.toHaveBeenCalled();
  });
});
