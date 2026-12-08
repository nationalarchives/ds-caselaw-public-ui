const MOBILE_BREAKPOINT = 1135;
const COPY_TOOLTIP_TEXT = "Copy link to this paragraph";
const MOBILE_COPY_TOOLTIP_TEXT = "Copy link to paragraph";
const COPIED_TOOLTIP_TEXT = "Copied!";
const COPY_FEEDBACK_DURATION_MS = 3000;
const RESET_DEBOUNCE_DELAY_MS = 400;
const SECTION_SELECTOR = ".judgment-body__section";
const NUMBER_SELECTOR = ".judgment-body__number";
const TOOLTIP_CLASS = "judgment-body__copy-link-tooltip";
const TOOLTIP_SHOW_CLASS = "judgment-body__copy-link-tooltip--show";
const TOOLTIP_TOP_CLASS = "judgment-body__copy-link-tooltip--top";
const TOOLTIP_LEFT_CLASS = "judgment-body__copy-link-tooltip--left";

export function isMobile(): boolean {
  return window.innerWidth < MOBILE_BREAKPOINT;
}

export function getTooltipPositionClass(): string {
  return isMobile() ? TOOLTIP_TOP_CLASS : TOOLTIP_LEFT_CLASS;
}

export function createAnchorElement(
  id: string,
  content: string,
): HTMLAnchorElement {
  const element = document.createElement("a");
  const text = document.createTextNode(content);
  const label = document.createElement("span");

  label.textContent = "Paragraph ";
  label.classList.add("visually-hidden");

  element.href = `#${id}`;
  element.classList.add("judgment-body__anchor-link");
  element.append(label, text);

  return element;
}

export function copyLinkToClipboard(event: Event, textToCopy: string): void {
  event.preventDefault();
  event.stopPropagation();
  void navigator.clipboard.writeText(textToCopy);
}

export function createCopyElement(textToCopy: string): HTMLSpanElement {
  const element = document.createElement("span");

  element.classList.add(TOOLTIP_CLASS, getTooltipPositionClass());
  element.textContent = COPY_TOOLTIP_TEXT;

  element.addEventListener("click", (event) => {
    copyLinkToClipboard(event, textToCopy);
    element.textContent = COPIED_TOOLTIP_TEXT;
    element.classList.add(TOOLTIP_SHOW_CLASS);

    window.setTimeout(() => {
      element.textContent = COPY_TOOLTIP_TEXT;
      element.classList.remove(TOOLTIP_SHOW_CLASS);
    }, COPY_FEEDBACK_DURATION_MS);
  });

  return element;
}

export function createCopyableAnchorElement(
  id: string,
  content: string,
): HTMLAnchorElement {
  const anchorElement = createAnchorElement(id, content);
  const copyElement = createCopyElement(anchorElement.href);

  if (isMobile()) {
    anchorElement.addEventListener("click", (event) => {
      copyLinkToClipboard(event, anchorElement.href);
      copyElement.textContent = COPIED_TOOLTIP_TEXT;
      copyElement.classList.add(TOOLTIP_SHOW_CLASS);

      window.setTimeout(() => {
        copyElement.textContent = MOBILE_COPY_TOOLTIP_TEXT;
        copyElement.classList.remove(TOOLTIP_SHOW_CLASS);
      }, COPY_FEEDBACK_DURATION_MS);
    });
  }

  anchorElement.appendChild(copyElement);

  return anchorElement;
}

export function addDocumentParagraphAnchorLinkToSection(
  section: Element | null,
): void {
  if (!(section instanceof HTMLElement) || !section.hasAttribute("id")) return;

  const numberElement = section.querySelector<HTMLElement>(NUMBER_SELECTOR);
  if (!numberElement) return;

  const numberContent = numberElement.textContent ?? "";
  numberElement.dataset.numberContent = numberContent;
  numberElement.replaceChildren(
    createCopyableAnchorElement(section.id, numberContent),
  );
}

export function removeDocumentParagraphAnchorLinkFromSection(
  section: Element | null,
): void {
  if (!(section instanceof HTMLElement) || !section.hasAttribute("id")) return;

  const numberElement = section.querySelector<HTMLElement>(NUMBER_SELECTOR);
  const numberContent = numberElement?.dataset.numberContent;
  if (!numberElement || numberContent === undefined) return;

  numberElement.textContent = numberContent;
}

export function removeDocumentParagraphTooltipAnchors(
  root: ParentNode = document,
): void {
  root
    .querySelectorAll<HTMLElement>(SECTION_SELECTOR)
    .forEach(removeDocumentParagraphAnchorLinkFromSection);
}

export function debounceResetDocumentParagraphTooltipAnchors(): () => void {
  let timeoutId: number | undefined;

  return () => {
    window.clearTimeout(timeoutId);
    timeoutId = window.setTimeout(() => {
      removeDocumentParagraphTooltipAnchors();
      setupDocumentParagraphTooltipAnchors();
    }, RESET_DEBOUNCE_DELAY_MS);
  };
}

const resetDocumentParagraphTooltipAnchors =
  debounceResetDocumentParagraphTooltipAnchors();

export function setupDocumentParagraphTooltipAnchors(
  root: ParentNode = document,
): void {
  root
    .querySelectorAll<HTMLElement>(SECTION_SELECTOR)
    .forEach(addDocumentParagraphAnchorLinkToSection);

  window.addEventListener("resize", resetDocumentParagraphTooltipAnchors);
}

document.addEventListener("DOMContentLoaded", () => {
  setupDocumentParagraphTooltipAnchors();
});
