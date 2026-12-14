/**
 * @jest-environment-options {"url": "https://caselaw.nationalarchives.gov.uk/"}
 */
import { afterEach, describe, expect, it, jest } from "@jest/globals";

import { removeDuplicateConsentCookies } from "./consent_cookie_cleanup";

const SHARED = "path=/; domain=.nationalarchives.gov.uk";
const HOST = "path=/";
const HOST_DOMAIN = "path=/; domain=caselaw.nationalarchives.gov.uk";

function cookieList() {
  return document.cookie.split("; ").filter(Boolean).sort();
}

describe("removeDuplicateConsentCookies", () => {
  afterEach(() => {
    jest.restoreAllMocks();
    cookieList().forEach((cookie) => {
      const name = cookie.split("=")[0];
      [SHARED, HOST, HOST_DOMAIN].forEach((scope) => {
        document.cookie = `${name}=; max-age=0; ${scope}`;
      });
    });
  });

  it("keeps a single shared copy", () => {
    document.cookie = `cookie_preferences=shared; ${SHARED}`;
    document.cookie = `cookie_preferences_set=true; ${SHARED}`;

    removeDuplicateConsentCookies();

    expect(cookieList()).toEqual([
      "cookie_preferences=shared",
      "cookie_preferences_set=true",
    ]);
  });

  it("keeps a single copy saved on this host", () => {
    document.cookie = `cookie_preferences=host; ${HOST}`;
    document.cookie = `cookie_preferences_set=true; ${HOST}`;

    removeDuplicateConsentCookies();

    expect(cookieList()).toEqual([
      "cookie_preferences=host",
      "cookie_preferences_set=true",
    ]);
  });

  it("removes this host's copies and keeps the shared ones", () => {
    document.cookie = `cookie_preferences=shared; ${SHARED}`;
    document.cookie = `cookie_preferences=host; ${HOST}`;
    document.cookie = `cookie_preferences_set=true; ${HOST}`;

    removeDuplicateConsentCookies();

    expect(cookieList()).toEqual(["cookie_preferences=shared"]);
  });

  it("removes copies saved with this host as the domain, as the banner saved them", () => {
    const writes = jest.spyOn(Document.prototype, "cookie", "set");
    document.cookie = `cookie_preferences=shared; ${SHARED}`;
    document.cookie = `cookie_preferences_set=true; ${SHARED}`;
    document.cookie = `cookie_preferences=host; ${HOST_DOMAIN}`;
    document.cookie = `cookie_preferences_set=true; ${HOST_DOMAIN}`;

    removeDuplicateConsentCookies();

    expect(cookieList()).toEqual([
      "cookie_preferences=shared",
      "cookie_preferences_set=true",
    ]);
    expect(writes).toHaveBeenCalledWith(
      `cookie_preferences=; max-age=0; ${HOST_DOMAIN}`,
    );
    expect(writes).toHaveBeenCalledWith(
      `cookie_preferences_set=; max-age=0; ${HOST_DOMAIN}`,
    );
  });

  it("only counts cookies named cookie_preferences", () => {
    document.cookie = `cookie_preferences=host; ${HOST}`;
    document.cookie = `old_cookie_preferences=other; ${HOST}`;

    removeDuplicateConsentCookies();

    expect(cookieList()).toEqual([
      "cookie_preferences=host",
      "old_cookie_preferences=other",
    ]);
  });
});
