import { getQueryFromUrl } from "./document_search_links/utils";

const DOCUMENT_BODY_SELECTOR = "[data-document-body]";
const EXCLUDED_TAG_NAMES = new Set(["MARK", "SCRIPT", "STYLE"]);

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function highlightTextNode(node: Text, pattern: RegExp): void {
  const parts = node.data.split(pattern);
  if (parts.length === 1) return;

  const fragment = document.createDocumentFragment();

  parts.forEach((part, index) => {
    if (!part) return;

    if (index % 2 === 0) {
      fragment.appendChild(document.createTextNode(part));
    } else {
      const mark = document.createElement("mark");
      mark.textContent = part;
      fragment.appendChild(mark);
    }
  });

  node.replaceWith(fragment);
}

function highlightNode(node: Node, pattern: RegExp): void {
  if (node instanceof Text) {
    highlightTextNode(node, pattern);
    return;
  }

  if (node instanceof Element && EXCLUDED_TAG_NAMES.has(node.tagName)) return;

  Array.from(node.childNodes).forEach((child) => highlightNode(child, pattern));
}

export function highlightText(root: Node, query: string): void {
  if (!query) return;

  const pattern = new RegExp(`(${escapeRegExp(query)})`, "gi");
  highlightNode(root, pattern);
}

export function setupHighlightText(root: ParentNode = document): void {
  const query = getQueryFromUrl();
  if (!query) return;

  const container = root.querySelector<HTMLElement>(DOCUMENT_BODY_SELECTOR);
  if (!container) return;

  highlightText(container, query);
}

document.addEventListener("DOMContentLoaded", () => {
  setupHighlightText();
});
