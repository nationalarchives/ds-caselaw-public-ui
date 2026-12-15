import { beforeEach, describe, expect, it, jest } from "@jest/globals";

import { setupSearchResultsControls } from "./search_results_controls";

const FORM_SELECTOR = "form[data-search-results-controls]";
const SUBMIT_SELECTOR = "[type='submit']";

function createFixture(): string {
  return `
    <div>
      <form data-search-results-controls>
        <input name="query" value="example" />
        <select name="order"><option value="date">Oldest</option></select>
        <select name="per_page"><option value="25">25</option></select>
        <select name="unrelated"><option value="other">Other</option></select>
        <input type="submit" value="Sort" />
        <input type="submit" value="Apply" />
      </form>
    </div>
    <div>
      <form data-search-results-controls>
        <select name="per_page"><option value="50">50</option></select>
        <input type="submit" value="Apply" />
      </form>
    </div>
  `;
}

function getElement<T extends Element>(
  selector: string,
  root: ParentNode = document,
): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`${selector} not found in test fixture`);
  return element;
}

function getForms(root: ParentNode = document): HTMLFormElement[] {
  return [...root.querySelectorAll<HTMLFormElement>(FORM_SELECTOR)];
}

describe("setupSearchResultsControls", () => {
  beforeEach(() => {
    document.body.innerHTML = createFixture();
  });

  it("leaves buttons available until JavaScript enhances the controls", () => {
    const buttons = [
      ...document.querySelectorAll<HTMLElement>(SUBMIT_SELECTOR),
    ];
    expect(buttons.every((button) => !button.hidden)).toBe(true);

    setupSearchResultsControls();

    expect(buttons.every((button) => button.hidden)).toBe(true);
  });

  it.each(["order", "per_page"])(
    "submits the top form when %s changes",
    (name) => {
      const [form] = getForms();
      form.requestSubmit = jest.fn<HTMLFormElement["requestSubmit"]>();
      setupSearchResultsControls();

      getElement<HTMLSelectElement>(
        `select[name='${name}']`,
        form,
      ).dispatchEvent(new Event("change"));

      expect(form.requestSubmit).toHaveBeenCalledTimes(1);
      expect(new FormData(form).get("query")).toBe("example");
    },
  );

  it("submits only the footer form when its page size changes", () => {
    const [top, footer] = getForms();
    top.requestSubmit = jest.fn<HTMLFormElement["requestSubmit"]>();
    footer.requestSubmit = jest.fn<HTMLFormElement["requestSubmit"]>();
    setupSearchResultsControls();

    getElement<HTMLSelectElement>("select", footer).dispatchEvent(
      new Event("change"),
    );

    expect(footer.requestSubmit).toHaveBeenCalledTimes(1);
    expect(top.requestSubmit).not.toHaveBeenCalled();
  });

  it("does not submit when an unrelated select changes", () => {
    const [form] = getForms();
    form.requestSubmit = jest.fn<HTMLFormElement["requestSubmit"]>();
    setupSearchResultsControls();

    getElement<HTMLSelectElement>(
      "select[name='unrelated']",
      form,
    ).dispatchEvent(new Event("change"));

    expect(form.requestSubmit).not.toHaveBeenCalled();
  });

  it("only initialises forms within the supplied root", () => {
    const root = document.createElement("section");
    root.innerHTML = createFixture();
    const documentButtons = [
      ...document.querySelectorAll<HTMLElement>(SUBMIT_SELECTOR),
    ];
    const rootButtons = [
      ...root.querySelectorAll<HTMLElement>(SUBMIT_SELECTOR),
    ];

    setupSearchResultsControls(root);

    expect(rootButtons.every((button) => button.hidden)).toBe(true);
    expect(documentButtons.every((button) => !button.hidden)).toBe(true);
  });

  it("leaves forms without the enhancement attribute untouched", () => {
    document.body.innerHTML = `
      <form>
        <select name="order"><option value="date">Oldest</option></select>
        <input type="submit" value="Sort" />
      </form>
    `;
    const form = getElement<HTMLFormElement>("form");
    const button = getElement<HTMLElement>(SUBMIT_SELECTOR, form);
    form.requestSubmit = jest.fn<HTMLFormElement["requestSubmit"]>();

    setupSearchResultsControls();
    getElement<HTMLSelectElement>("select", form).dispatchEvent(
      new Event("change"),
    );

    expect(button.hidden).toBe(false);
    expect(form.requestSubmit).not.toHaveBeenCalled();
  });

  it("does nothing when no matching forms are present", () => {
    document.body.innerHTML = "";

    expect(() => setupSearchResultsControls()).not.toThrow();
  });
});
