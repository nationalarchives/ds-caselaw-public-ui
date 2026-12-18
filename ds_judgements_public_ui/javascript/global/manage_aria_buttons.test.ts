import { beforeEach, describe, expect, it, jest } from "@jest/globals";

import { setupManageAriaButtons } from "./manage_aria_buttons";

const BUTTON_SELECTOR = "[role=button]";

function getButton(root: ParentNode = document): HTMLElement {
  const button = root.querySelector<HTMLElement>(BUTTON_SELECTOR);

  if (!button) {
    throw new Error(`Expected an element matching "${BUTTON_SELECTOR}"`);
  }

  return button;
}

function dispatchKeydown(button: HTMLElement, key: string): KeyboardEvent {
  const event = new KeyboardEvent("keydown", { key, cancelable: true });
  button.dispatchEvent(event);
  return event;
}

describe("setupManageAriaButtons", () => {
  beforeEach(() => {
    document.body.innerHTML = '<a href="#target" role="button">Remove</a>';
  });

  it.each(["Enter", " "])(
    "clicks the button and prevents the default action for %j",
    (key) => {
      const button = getButton();
      const click = jest.fn();
      button.addEventListener("click", click);
      setupManageAriaButtons();

      const event = dispatchKeydown(button, key);

      expect(click).toHaveBeenCalledTimes(1);
      expect(event.defaultPrevented).toBe(true);
    },
  );

  it("does nothing for other keys", () => {
    const button = getButton();
    const click = jest.fn();
    button.addEventListener("click", click);
    setupManageAriaButtons();

    const event = dispatchKeydown(button, "Escape");

    expect(click).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
  });

  it("initialises every button within the supplied root only", () => {
    const documentButton = getButton();
    const root = document.createElement("section");
    root.innerHTML = `
      <span role="button" tabindex="0">First</span>
      <span role="button" tabindex="0">Second</span>
    `;
    const rootButtons = root.querySelectorAll<HTMLElement>(BUTTON_SELECTOR);
    const documentClick = jest.fn();
    const rootClicks = Array.from(rootButtons, () => jest.fn());
    documentButton.addEventListener("click", documentClick);
    rootButtons.forEach((button, index) => {
      button.addEventListener("click", rootClicks[index]);
    });

    setupManageAriaButtons(root);
    dispatchKeydown(documentButton, " ");
    rootButtons.forEach((button) => dispatchKeydown(button, " "));

    expect(documentClick).not.toHaveBeenCalled();
    rootClicks.forEach((click) => expect(click).toHaveBeenCalledTimes(1));
  });
});
