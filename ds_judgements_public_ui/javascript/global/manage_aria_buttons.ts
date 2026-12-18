const BUTTON_SELECTOR = "[role=button]";

export function setupManageAriaButtons(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>(BUTTON_SELECTOR).forEach((button) => {
    button.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") {
        return;
      }

      event.preventDefault();
      button.click();
    });
  });
}

setupManageAriaButtons();
