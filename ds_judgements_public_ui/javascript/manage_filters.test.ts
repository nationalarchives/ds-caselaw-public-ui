import { beforeEach, describe, expect, it } from "@jest/globals";

import { manageFilters, setupManageFilters } from "./manage_filters";

const WRAPPER_SELECTOR = ".js-results-facets-wrapper";
const BUTTON_SELECTOR = ".results-search-component__toggle-control";
const TOGGLE_AREA_SELECTOR = ".js-results-facets";
const CONTROL_CONTAINER_SELECTOR = ".js-results-control-container";
const APPLIED_FILTERS_SELECTOR = ".js-results-facets-applied-filters";

function createFixture(): string {
  return `
    <div class="js-results-facets-wrapper">
      <div class="js-results-control-container"></div>
      <div class="js-results-facets" style="display: none"></div>
      <div class="js-results-facets-applied-filters"></div>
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

describe("manage_filters", () => {
  beforeEach(() => {
    document.body.innerHTML = createFixture();
  });

  it("initialises the button with correct text when there are no filters", () => {
    manageFilters(getElement(WRAPPER_SELECTOR));
    const button = getElement<HTMLButtonElement>(BUTTON_SELECTOR);

    expect(button.textContent).toBe("Filter by court, date or person");
    expect(button.getAttribute("aria-expanded")).toBe("false");
  });

  it("initialises the button when filters are applied", () => {
    getElement(APPLIED_FILTERS_SELECTOR).innerHTML =
      '<div class="filter-item">Filter 1</div>';

    manageFilters(getElement(WRAPPER_SELECTOR));
    const button = getElement<HTMLButtonElement>(BUTTON_SELECTOR);

    expect(button.textContent).toBe("Apply filters");
    expect(button.getAttribute("aria-expanded")).toBe("false");
  });

  it("toggles the filter section on click", () => {
    manageFilters(getElement(WRAPPER_SELECTOR));

    const button = getElement<HTMLButtonElement>(BUTTON_SELECTOR);
    const toggleArea = getElement<HTMLElement>(TOGGLE_AREA_SELECTOR);

    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(button.classList.contains("collapsed")).toBe(true);
    expect(toggleArea.style.display).toBe("none");

    button.click();

    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(button.classList.contains("collapsed")).toBe(false);
    expect(toggleArea.style.display).toBe("block");

    button.click();

    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(button.classList.contains("collapsed")).toBe(true);
    expect(toggleArea.style.display).toBe("none");
  });

  it("updates the button text based on the presence of filters", () => {
    manageFilters(getElement(WRAPPER_SELECTOR));
    const button = getElement<HTMLButtonElement>(BUTTON_SELECTOR);

    expect(button.textContent).toBe("Filter by court, date or person");

    getElement(APPLIED_FILTERS_SELECTOR).innerHTML =
      '<div class="filter-item">Filter 1</div>';
    button.click();

    expect(button.textContent).toBe("Hide filters");
  });

  it.each([TOGGLE_AREA_SELECTOR, CONTROL_CONTAINER_SELECTOR])(
    "does nothing when %s is missing",
    (selector) => {
      getElement(selector).remove();

      manageFilters(getElement(WRAPPER_SELECTOR));

      expect(document.querySelector(BUTTON_SELECTOR)).toBeNull();
    },
  );

  it("uses custom button text", () => {
    manageFilters(getElement(WRAPPER_SELECTOR), {
      collapsed_text_with_filters: "Edit filters",
      collapsed_text_without_filters: "Add filters",
      expanded_text: "Close filters",
    });
    const button = getElement<HTMLButtonElement>(BUTTON_SELECTOR);

    expect(button.textContent).toBe("Add filters");

    button.click();
    expect(button.textContent).toBe("Close filters");

    getElement(APPLIED_FILTERS_SELECTOR).innerHTML =
      '<div class="filter-item">Filter 1</div>';
    button.click();
    expect(button.textContent).toBe("Edit filters");
  });

  it("initialises every wrapper within the supplied root only", () => {
    const root = document.createElement("section");
    root.innerHTML = `${createFixture()}${createFixture()}`;

    setupManageFilters(root);

    expect(root.querySelectorAll(BUTTON_SELECTOR)).toHaveLength(2);
    expect(document.querySelector(BUTTON_SELECTOR)).toBeNull();
  });
});
