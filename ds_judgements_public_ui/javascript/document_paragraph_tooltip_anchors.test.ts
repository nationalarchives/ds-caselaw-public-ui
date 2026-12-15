import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";

import {
  addDocumentParagraphAnchorLinkToSection,
  copyLinkToClipboard,
  createAnchorElement,
  createCopyableAnchorElement,
  createCopyElement,
  getTooltipPositionClass,
  isMobile,
  removeDocumentParagraphAnchorLinkFromSection,
  removeDocumentParagraphTooltipAnchors,
  setupDocumentParagraphTooltipAnchors,
} from "./document_paragraph_tooltip_anchors";

const originalClipboard = Object.getOwnPropertyDescriptor(
  navigator,
  "clipboard",
);
let writeTextMock: ReturnType<typeof jest.fn<Clipboard["writeText"]>>;

function setWindowInnerWidth(width: number): void {
  Object.defineProperty(window, "innerWidth", {
    writable: true,
    configurable: true,
    value: width,
  });
}

function setDocumentSections(): void {
  document.body.innerHTML = `
    <div id="first-section" class="judgment-body__section">
      <span class="judgment-body__number">123</span>
    </div>
    <div id="second-section" class="judgment-body__section">
      <span class="judgment-body__number">456</span>
    </div>
  `;
}

beforeEach(() => {
  document.body.innerHTML = "";
  setWindowInnerWidth(1135);
  jest.clearAllTimers();

  writeTextMock = jest
    .fn<Clipboard["writeText"]>()
    .mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: writeTextMock },
  });
});

afterAll(() => {
  if (originalClipboard) {
    Object.defineProperty(navigator, "clipboard", originalClipboard);
  } else {
    Reflect.deleteProperty(navigator, "clipboard");
  }
});

describe("isMobile", () => {
  it("returns true if window.innerWidth is less than 1135", () => {
    setWindowInnerWidth(1134);
    expect(isMobile()).toBe(true);
  });

  it("returns false if window.innerWidth is 1135 or greater", () => {
    setWindowInnerWidth(1135);
    expect(isMobile()).toBe(false);
  });
});

describe("getTooltipPositionClass", () => {
  it("returns the top tooltip class on mobile", () => {
    setWindowInnerWidth(1134);
    expect(getTooltipPositionClass()).toBe(
      "judgment-body__copy-link-tooltip--top",
    );
  });

  it("returns the left tooltip class on desktop", () => {
    expect(getTooltipPositionClass()).toBe(
      "judgment-body__copy-link-tooltip--left",
    );
  });
});

describe("createAnchorElement", () => {
  it("creates an anchor element with the correct attributes and content", () => {
    const element = createAnchorElement("test-id", "Test content");

    expect(element.tagName).toBe("A");
    expect(element.href).toContain("#test-id");
    expect(element.classList.contains("judgment-body__anchor-link")).toBe(true);
    expect(element.textContent).toBe("Paragraph Test content");
  });
});

describe("copyLinkToClipboard", () => {
  it("stops the event and copies text to the clipboard", () => {
    const event = new MouseEvent("click", { cancelable: true });
    const stopPropagation = jest.spyOn(event, "stopPropagation");

    copyLinkToClipboard(event, "Test text");

    expect(event.defaultPrevented).toBe(true);
    expect(stopPropagation).toHaveBeenCalled();
    expect(writeTextMock).toHaveBeenCalledWith("Test text");
  });
});

describe("createCopyElement", () => {
  it("copies its link and resets its feedback after three seconds", () => {
    const element = createCopyElement("Test text");

    expect(element.tagName).toBe("SPAN");
    expect(element.classList.contains("judgment-body__copy-link-tooltip")).toBe(
      true,
    );
    expect(element.textContent).toBe("Copy link to this paragraph");

    element.click();

    expect(writeTextMock).toHaveBeenCalledWith("Test text");
    expect(element.textContent).toBe("Copied!");
    expect(
      element.classList.contains("judgment-body__copy-link-tooltip--show"),
    ).toBe(true);

    jest.advanceTimersByTime(3000);

    expect(element.textContent).toBe("Copy link to this paragraph");
    expect(
      element.classList.contains("judgment-body__copy-link-tooltip--show"),
    ).toBe(false);
  });
});

describe("createCopyableAnchorElement", () => {
  it("creates an anchor element containing copy functionality", () => {
    const element = createCopyableAnchorElement("test-id", "Test content");

    expect(element.tagName).toBe("A");
    expect(element.href).toContain("#test-id");
    expect(
      element.querySelector(".judgment-body__copy-link-tooltip"),
    ).not.toBeNull();
  });

  it("copies the anchor link when clicked on mobile", () => {
    setWindowInnerWidth(1134);
    const element = createCopyableAnchorElement("test-id", "Test content");
    const tooltip = element.querySelector<HTMLElement>(
      ".judgment-body__copy-link-tooltip",
    )!;

    element.click();

    expect(writeTextMock).toHaveBeenCalledWith(element.href);
    expect(tooltip.textContent).toBe("Copied!");

    jest.advanceTimersByTime(3000);

    expect(tooltip.textContent).toBe("Copy link to paragraph");
    expect(
      tooltip.classList.contains("judgment-body__copy-link-tooltip--show"),
    ).toBe(false);
  });
});

describe("addDocumentParagraphAnchorLinkToSection", () => {
  it("adds a copyable anchor link to a section", () => {
    document.body.innerHTML = `
      <div id="test-section" class="judgment-body__section">
        <span class="judgment-body__number">123</span>
      </div>
    `;
    const section = document.getElementById("test-section")!;

    addDocumentParagraphAnchorLinkToSection(section);

    const numberElement = section.querySelector<HTMLElement>(
      ".judgment-body__number",
    )!;
    expect(numberElement.dataset.numberContent).toBe("123");
    expect(numberElement.querySelector("a")).not.toBeNull();
  });

  it.each([
    ["a null section", null],
    ["an element without an ID", document.createElement("div")],
  ])("does nothing for %s", (_description, section) => {
    expect(() =>
      addDocumentParagraphAnchorLinkToSection(section),
    ).not.toThrow();
  });

  it("does nothing when the number element is missing", () => {
    const section = document.createElement("div");
    section.id = "test-section";

    addDocumentParagraphAnchorLinkToSection(section);

    expect(section.childElementCount).toBe(0);
  });
});

describe("removeDocumentParagraphAnchorLinkFromSection", () => {
  it("removes an anchor link and restores its original content", () => {
    document.body.innerHTML = `
      <div id="test-section" class="judgment-body__section">
        <span class="judgment-body__number" data-number-content="123">
          <a href="#test-section">123</a>
        </span>
      </div>
    `;
    const section = document.getElementById("test-section")!;

    removeDocumentParagraphAnchorLinkFromSection(section);

    expect(
      section.querySelector<HTMLElement>(".judgment-body__number")!.textContent,
    ).toBe("123");
  });

  it("does nothing when the number element is missing", () => {
    const section = document.createElement("div");
    section.id = "test-section";

    expect(() =>
      removeDocumentParagraphAnchorLinkFromSection(section),
    ).not.toThrow();
  });

  it("does not clear a number without saved content", () => {
    const section = document.createElement("div");
    section.id = "test-section";
    section.innerHTML = '<span class="judgment-body__number">123</span>';

    removeDocumentParagraphAnchorLinkFromSection(section);

    expect(section.textContent).toBe("123");
  });
});

describe("document paragraph tooltip anchors", () => {
  it("sets up and removes anchors throughout a root", () => {
    const root = document.createElement("div");
    root.innerHTML = `
      <div id="test-section" class="judgment-body__section">
        <span class="judgment-body__number">123</span>
      </div>
    `;

    setupDocumentParagraphTooltipAnchors(root);
    expect(root.querySelector(".judgment-body__anchor-link")).not.toBeNull();

    removeDocumentParagraphTooltipAnchors(root);
    expect(root.querySelector(".judgment-body__anchor-link")).toBeNull();
    expect(root.querySelector(".judgment-body__number")!.textContent).toBe(
      "123",
    );
  });

  it("debounces resize resets and uses the current viewport", () => {
    setDocumentSections();
    setupDocumentParagraphTooltipAnchors();
    expect(
      document.querySelector(".judgment-body__copy-link-tooltip--left"),
    ).not.toBeNull();

    setWindowInnerWidth(1134);
    window.dispatchEvent(new Event("resize"));
    window.dispatchEvent(new Event("resize"));
    jest.advanceTimersByTime(399);

    expect(
      document.querySelector(".judgment-body__copy-link-tooltip--left"),
    ).not.toBeNull();

    jest.advanceTimersByTime(1);

    expect(
      document.querySelectorAll(".judgment-body__anchor-link"),
    ).toHaveLength(2);
    expect(
      document.querySelectorAll(".judgment-body__copy-link-tooltip--top"),
    ).toHaveLength(2);
  });
});
