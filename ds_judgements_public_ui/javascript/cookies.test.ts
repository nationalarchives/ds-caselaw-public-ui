/**
 * @jest-environment-options {"url": "https://caselaw.nationalarchives.gov.uk/"}
 */
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { fixtures } from "@nationalarchives/frontend/nationalarchives/components/cookie-banner/fixtures.json";

import { setupCookies } from "./cookies";

const SHARED = "path=/; domain=.nationalarchives.gov.uk";
const HOST = "path=/; domain=caselaw.nationalarchives.gov.uk";
const ACCEPTED = encodeURIComponent(
  '{"usage":true,"settings":true,"marketing":true,"essential":true}',
);
const REJECTED = encodeURIComponent(
  '{"usage":false,"settings":false,"marketing":false,"essential":true}',
);

function banner() {
  return document.querySelector<HTMLElement>(
    '[data-module="tna-cookie-banner"]',
  )!;
}

function choose(choice: "accept" | "reject") {
  banner().querySelector<HTMLElement>(`[value="${choice}"]`)!.click();
}

async function gtmScripts() {
  await jest.advanceTimersByTimeAsync(0);
  return document.querySelectorAll('script[src*="googletagmanager.com"]');
}

describe("setupCookies", () => {
  beforeEach(() => {
    jest.resetModules(); // The GTM module only runs once otherwise.
    document.cookie.split("; ").forEach((cookie) => {
      const name = cookie.split("=")[0];
      document.cookie = `${name}=; max-age=0; ${SHARED}`;
      document.cookie = `${name}=; max-age=0; ${HOST}`;
    });
    Reflect.deleteProperty(window, "TNAFrontendCookieEvents");
    document.documentElement.dataset.tnaCookiesDomain =
      ".nationalarchives.gov.uk";
    document.head.innerHTML = "<script></script>";
    document.body.innerHTML = fixtures[0].html;
  });

  it("loads GTM when cookies are accepted in the banner", async () => {
    setupCookies();
    expect(banner().hidden).toBe(false);
    expect(await gtmScripts()).toHaveLength(0);

    choose("accept");

    expect(await gtmScripts()).toHaveLength(1);
    expect(document.cookie).toBe(
      `cookie_preferences=${ACCEPTED}; cookie_preferences_set=true`,
    );
  });

  it("does not load GTM when cookies are rejected in the banner", async () => {
    setupCookies();

    choose("reject");

    expect(await gtmScripts()).toHaveLength(0);
    expect(document.cookie).toBe(
      `cookie_preferences=${REJECTED}; cookie_preferences_set=true`,
    );
  });

  it("keeps the banner hidden when a choice has already been made", () => {
    document.cookie = `cookie_preferences=${ACCEPTED}; ${SHARED}`;
    document.cookie = `cookie_preferences_set=true; ${SHARED}`;

    setupCookies();

    expect(banner().hidden).toBe(true);
  });

  it("removes duplicate cookies before the banner checks for a choice", () => {
    // Without cookie_preferences_set, the shared copy is only the default.
    document.cookie = `cookie_preferences=${REJECTED}; ${SHARED}`;
    document.cookie = `cookie_preferences=${ACCEPTED}; ${HOST}`;
    document.cookie = `cookie_preferences_set=true; ${HOST}`;

    setupCookies();

    expect(banner().hidden).toBe(false);
  });

  it("does nothing to the page when there is no banner", async () => {
    document.body.innerHTML = "";

    setupCookies();

    expect(document.body.innerHTML).toBe("");
    expect(await gtmScripts()).toHaveLength(0);
  });
});
