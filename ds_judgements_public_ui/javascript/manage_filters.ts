import { setupSearchResultsControls } from "./search_results_controls";
import { setupCourtScopeFilters } from "./court_scope_filters";

const WRAPPER_SELECTOR = ".js-results-facets-wrapper";
const TOGGLE_AREA_SELECTOR = ".js-results-facets";
const CONTROL_CONTAINER_SELECTOR = ".js-results-control-container";
const APPLIED_FILTERS_SELECTOR = ".js-results-facets-applied-filters";

export interface ManageFiltersOptions {
  collapsed_text_with_filters?: string;
  collapsed_text_without_filters?: string;
  expanded_text?: string;
}

const DEFAULT_OPTIONS: Required<ManageFiltersOptions> = {
  collapsed_text_with_filters: "Apply filters",
  collapsed_text_without_filters: "Filter by court, date or person",
  expanded_text: "Hide filters",
};

export function manageFilters(
  wrapper: Element,
  options: ManageFiltersOptions = {},
): void {
  const settings = { ...DEFAULT_OPTIONS, ...options };
  const toggleArea = wrapper.querySelector<HTMLElement>(TOGGLE_AREA_SELECTOR);
  const controlContainer = wrapper.querySelector<HTMLElement>(
    CONTROL_CONTAINER_SELECTOR,
  );
  if (!toggleArea || !controlContainer) return;

  const filters = wrapper.querySelector<HTMLElement>(APPLIED_FILTERS_SELECTOR);
  const button = document.createElement("button");
  button.className = "results-search-component__toggle-control collapsed";
  button.type = "button";
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-controls", "js-results-facets");

  const collapsedText = (): string =>
    (filters?.children.length ?? 0) === 0
      ? settings.collapsed_text_without_filters
      : settings.collapsed_text_with_filters;

  button.textContent = collapsedText();

  button.addEventListener("click", () => {
    toggleArea.style.display =
      getComputedStyle(toggleArea).display === "none" ? "block" : "none";
    const collapsed = button.classList.toggle("collapsed");
    button.setAttribute("aria-expanded", String(!collapsed));
    button.textContent = collapsed ? collapsedText() : settings.expanded_text;
  });

  controlContainer.append(button);
}

export function setupManageFilters(root: ParentNode = document): void {
  root.querySelectorAll(WRAPPER_SELECTOR).forEach((wrapper) => {
    manageFilters(wrapper);
  });
}

setupManageFilters();
setupSearchResultsControls();
setupCourtScopeFilters();
