import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { setupDocumentNavigation } from "./document_navigation";

describe("setupDocumentNavigation", () => {
  const originalObserver = window.IntersectionObserver;
  const originalInnerHeight = Object.getOwnPropertyDescriptor(
    window,
    "innerHeight",
  );
  let observeMock: ReturnType<typeof jest.fn<IntersectionObserver["observe"]>>;
  let observerCallback: IntersectionObserverCallback;
  let observer: IntersectionObserver;
  const observerConstructor =
    jest.fn<(options?: IntersectionObserverInit) => void>();

  function runObserver(
    entries: Pick<IntersectionObserverEntry, "target" | "isIntersecting">[],
  ): void {
    observerCallback(
      entries.map((entry) => ({
        ...entry,
        boundingClientRect: entry.target.getBoundingClientRect(),
        intersectionRect: entry.target.getBoundingClientRect(),
        rootBounds: null,
        intersectionRatio: entry.isIntersecting ? 1 : 0,
        time: 0,
      })),
      observer,
    );
  }

  function setDocumentHeight(height: number): void {
    Object.defineProperty(
      document.querySelector<HTMLElement>("[data-document-body]"),
      "scrollHeight",
      { configurable: true, value: height },
    );
  }

  beforeEach(() => {
    document.body.innerHTML = `
      <nav id="js-document-navigation"></nav>
      <div data-document-navigation-start></div>
      <main data-document-body></main>
      <div data-document-navigation-end></div>
    `;
    Object.defineProperty(window, "innerHeight", {
      configurable: true,
      value: 1000,
    });

    observeMock = jest.fn<IntersectionObserver["observe"]>();
    observerConstructor.mockClear();

    window.IntersectionObserver = class implements IntersectionObserver {
      readonly root = null;
      readonly rootMargin = "0px";
      readonly scrollMargin = "0px";
      readonly thresholds = [0];
      observe = observeMock;
      unobserve = jest.fn<IntersectionObserver["unobserve"]>();
      disconnect = jest.fn<IntersectionObserver["disconnect"]>();
      takeRecords = jest
        .fn<IntersectionObserver["takeRecords"]>()
        .mockReturnValue([]);

      constructor(
        callback: IntersectionObserverCallback,
        options?: IntersectionObserverInit,
      ) {
        observerCallback = callback;
        observer = this;
        observerConstructor(options);
      }
    };
  });

  afterEach(() => {
    window.IntersectionObserver = originalObserver;
    if (originalInnerHeight) {
      Object.defineProperty(window, "innerHeight", originalInnerHeight);
    }
  });

  it("does nothing when required elements are missing", () => {
    document.body.innerHTML = "";

    setupDocumentNavigation();

    expect(observerConstructor).not.toHaveBeenCalled();
  });

  it("enables autohide and observes both sentinels", () => {
    setDocumentHeight(1001);

    setupDocumentNavigation();

    expect(
      document.getElementById("js-document-navigation")!.classList,
    ).toContain("autohide");
    expect(observerConstructor).toHaveBeenCalledWith({
      root: null,
      rootMargin: "0px",
    });
    expect(observeMock).toHaveBeenCalledTimes(2);
    expect(observeMock.mock.calls[0][0]).toBe(
      document.querySelector("[data-document-navigation-start]"),
    );
    expect(observeMock.mock.calls[1][0]).toBe(
      document.querySelector("[data-document-navigation-end]"),
    );
  });

  it("does not show the navigation when the page does not scroll", () => {
    setDocumentHeight(1000);
    setupDocumentNavigation();

    runObserver([
      {
        target: document.querySelector("[data-document-navigation-start]")!,
        isIntersecting: false,
      },
    ]);

    expect(
      document.getElementById("js-document-navigation")!.classList,
    ).not.toContain("show");
  });

  it("shows the navigation when neither sentinel intersects", () => {
    setDocumentHeight(1001);
    setupDocumentNavigation();

    runObserver([
      {
        target: document.querySelector("[data-document-navigation-start]")!,
        isIntersecting: false,
      },
      {
        target: document.querySelector("[data-document-navigation-end]")!,
        isIntersecting: false,
      },
    ]);

    expect(
      document.getElementById("js-document-navigation")!.classList,
    ).toContain("show");
  });

  it.each([
    ["start", true, false],
    ["end", false, true],
  ])(
    "hides the navigation when the %s sentinel intersects",
    (_sentinel, startIntersects, endIntersects) => {
      setDocumentHeight(1001);
      const navigation = document.getElementById("js-document-navigation")!;
      navigation.classList.add("show");
      setupDocumentNavigation();

      runObserver([
        {
          target: document.querySelector("[data-document-navigation-start]")!,
          isIntersecting: startIntersects,
        },
        {
          target: document.querySelector("[data-document-navigation-end]")!,
          isIntersecting: endIntersects,
        },
      ]);

      expect(navigation.classList).not.toContain("show");
    },
  );
});
