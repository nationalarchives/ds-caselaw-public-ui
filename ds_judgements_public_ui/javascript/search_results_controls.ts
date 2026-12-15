const FORM_SELECTOR = "form[data-search-results-controls]";
const SELECT_SELECTOR = "select[name='order'], select[name='per_page']";
const SUBMIT_SELECTOR = "[type='submit']";

export function setupSearchResultsControls(root: ParentNode = document): void {
  root.querySelectorAll<HTMLFormElement>(FORM_SELECTOR).forEach((form) => {
    form
      .querySelectorAll<HTMLSelectElement>(SELECT_SELECTOR)
      .forEach((select) => {
        select.addEventListener("change", () => form.requestSubmit());
      });

    form.querySelectorAll<HTMLElement>(SUBMIT_SELECTOR).forEach((button) => {
      button.hidden = true;
    });
  });
}
