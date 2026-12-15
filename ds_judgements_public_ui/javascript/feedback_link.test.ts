import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { setupFeedbackLink } from "./feedback_link";

type DeviceClass = "mobile" | "tablet" | "desktop";

interface UserAgentDataStub {
  platform: string;
  mobile: boolean;
}

interface WindowSize {
  innerWidth: number | undefined;
  innerHeight: number | undefined;
}

interface ClientSize {
  clientWidth: number;
  clientHeight: number;
}

function setUAData(data: UserAgentDataStub | undefined): void {
  Object.defineProperty(navigator, "userAgentData", {
    value: data,
    configurable: true,
  });
}

function setPlatform(platform: string): void {
  Object.defineProperty(navigator, "platform", {
    value: platform,
    configurable: true,
  });
}

function setWindowSize({ innerWidth, innerHeight }: WindowSize): void {
  Object.defineProperty(window, "innerWidth", {
    value: innerWidth,
    configurable: true,
  });
  Object.defineProperty(window, "innerHeight", {
    value: innerHeight,
    configurable: true,
  });
}

function setClientSize({ clientWidth, clientHeight }: ClientSize): void {
  Object.defineProperty(document.documentElement, "clientWidth", {
    value: clientWidth,
    configurable: true,
  });
  Object.defineProperty(document.documentElement, "clientHeight", {
    value: clientHeight,
    configurable: true,
  });
}

function resetDOM(href = "https://example.com/feedback"): void {
  document.body.innerHTML = `<a data-feedback-link href="${href}">Feedback</a>`;
}

function getFeedbackLink(root: ParentNode = document): HTMLAnchorElement {
  const link = root.querySelector<HTMLAnchorElement>("a[data-feedback-link]");
  if (!link) throw new Error("Feedback link not found in test fixture");
  return link;
}

function getParams(root: ParentNode = document): URLSearchParams {
  return new URL(getFeedbackLink(root).href).searchParams;
}

function saveOriginals() {
  return {
    uaData: Object.getOwnPropertyDescriptor(navigator, "userAgentData"),
    platform: Object.getOwnPropertyDescriptor(navigator, "platform"),
    innerWidth: Object.getOwnPropertyDescriptor(window, "innerWidth"),
    innerHeight: Object.getOwnPropertyDescriptor(window, "innerHeight"),
    clientWidth: Object.getOwnPropertyDescriptor(
      document.documentElement,
      "clientWidth",
    ),
    clientHeight: Object.getOwnPropertyDescriptor(
      document.documentElement,
      "clientHeight",
    ),
  };
}

function restoreProperty(
  object: object,
  key: PropertyKey,
  descriptor: PropertyDescriptor | undefined,
): void {
  if (descriptor) {
    Object.defineProperty(object, key, descriptor);
  } else {
    Reflect.deleteProperty(object, key);
  }
}

describe("setupFeedbackLink", () => {
  let originals: ReturnType<typeof saveOriginals>;

  beforeEach(() => {
    originals = saveOriginals();
    setUAData(undefined);
    setPlatform("");
    setWindowSize({ innerWidth: 1200, innerHeight: 800 });
    setClientSize({ clientWidth: 1200, clientHeight: 800 });
    resetDOM();
  });

  afterEach(() => {
    restoreProperty(navigator, "userAgentData", originals.uaData);
    restoreProperty(navigator, "platform", originals.platform);
    restoreProperty(window, "innerWidth", originals.innerWidth);
    restoreProperty(window, "innerHeight", originals.innerHeight);
    restoreProperty(
      document.documentElement,
      "clientWidth",
      originals.clientWidth,
    );
    restoreProperty(
      document.documentElement,
      "clientHeight",
      originals.clientHeight,
    );
    document.body.innerHTML = "";
  });

  it("does nothing when no feedback link is present", () => {
    document.body.innerHTML = "";

    expect(() => setupFeedbackLink()).not.toThrow();
  });

  it("does nothing when the feedback link has no href", () => {
    document.body.innerHTML = "<a data-feedback-link>Feedback</a>";

    setupFeedbackLink();

    expect(getFeedbackLink().hasAttribute("href")).toBe(false);
  });

  it("uses navigator.userAgentData when available", () => {
    setUAData({ platform: "Windows", mobile: false });

    setupFeedbackLink();

    const params = getParams();
    expect(params.get("device-platform")).toBe("Windows");
    expect(params.get("device-class")).toBe("desktop");
    expect(params.get("browser-width")).toBe("1200");
    expect(params.get("browser-height")).toBe("800");
  });

  it("uses the mobile device class reported by navigator.userAgentData", () => {
    setUAData({ platform: "Android", mobile: true });
    setWindowSize({ innerWidth: 1600, innerHeight: 900 });

    setupFeedbackLink();

    expect(getParams().get("device-class")).toBe("mobile");
  });

  it.each<[number, DeviceClass]>([
    [768, "mobile"],
    [769, "tablet"],
    [1024, "tablet"],
    [1025, "desktop"],
  ])("classifies a %ipx viewport as %s", (innerWidth, expected) => {
    setPlatform("Test platform");
    setWindowSize({ innerWidth, innerHeight: 700 });

    setupFeedbackLink();

    const params = getParams();
    expect(params.get("device-platform")).toBe("Test platform");
    expect(params.get("device-class")).toBe(expected);
  });

  it("falls back when userAgentData has no platform", () => {
    setUAData({ platform: "", mobile: true });
    setPlatform("MacIntel");
    setWindowSize({ innerWidth: 900, innerHeight: 700 });

    setupFeedbackLink();

    const params = getParams();
    expect(params.get("device-platform")).toBe("MacIntel");
    expect(params.get("device-class")).toBe("tablet");
  });

  it("does not set a fallback platform when navigator.platform is empty", () => {
    setWindowSize({ innerWidth: 600, innerHeight: 700 });

    setupFeedbackLink();

    const params = getParams();
    expect(params.has("device-platform")).toBe(false);
    expect(params.get("device-class")).toBe("mobile");
  });

  it("uses documentElement dimensions when window dimensions are unavailable", () => {
    setWindowSize({ innerWidth: undefined, innerHeight: undefined });
    setClientSize({ clientWidth: 1111, clientHeight: 777 });
    setUAData({ platform: "Windows", mobile: false });

    setupFeedbackLink();

    const params = getParams();
    expect(params.get("browser-width")).toBe("1111");
    expect(params.get("browser-height")).toBe("777");
  });

  it("resolves relative URLs and preserves their existing parameters", () => {
    resetDOM("/feedback?foo=bar");

    setupFeedbackLink();

    const link = getFeedbackLink();
    expect(new URL(link.href).pathname).toBe("/feedback");
    expect(getParams().get("foo")).toBe("bar");
  });

  it("only updates links within the supplied root", () => {
    const root = document.createElement("div");
    root.innerHTML =
      '<a data-feedback-link href="https://example.com/scoped">Feedback</a>';
    const documentLink = getFeedbackLink();

    setupFeedbackLink(root);

    expect(getParams(root).get("browser-width")).toBe("1200");
    expect(documentLink.search).toBe("");
  });

  it("updates existing device parameters when initialized again", () => {
    setupFeedbackLink();
    setWindowSize({ innerWidth: 600, innerHeight: 700 });

    setupFeedbackLink();

    const params = getParams();
    expect(params.get("browser-width")).toBe("600");
    expect(params.get("browser-height")).toBe("700");
    expect(params.get("device-class")).toBe("mobile");
    expect(params.getAll("browser-width")).toHaveLength(1);
  });
});
