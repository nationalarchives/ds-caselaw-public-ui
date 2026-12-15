import { getQueryFromUrl } from "./document_search_links/utils";

const DOCUMENT_BODY_SELECTOR = "[data-document-body]";
const EXCLUDED_TAG_NAMES = new Set(["MARK", "SCRIPT", "STYLE"]);
export const MAX_HIGHLIGHT_QUERY_LENGTH = 256;

function highlightTextNode(node: Text, query: string): void {
  const text = node.data;
  const searchableText = text.toLocaleLowerCase("en-GB");
  const searchableQuery = query.toLocaleLowerCase("en-GB");
  let cursor = 0;
  const firstMatchIndex = searchableText.indexOf(searchableQuery);
  if (firstMatchIndex === -1) return;

  const fragment = document.createDocumentFragment();

  for (
    let matchIndex = firstMatchIndex;
    matchIndex !== -1;
    matchIndex = searchableText.indexOf(searchableQuery, cursor)
  ) {
    if (matchIndex > cursor) {
      fragment.appendChild(
        document.createTextNode(text.slice(cursor, matchIndex)),
      );
    }

    const mark = document.createElement("mark");
    mark.textContent = text.slice(matchIndex, matchIndex + query.length);
    fragment.appendChild(mark);

    cursor = matchIndex + query.length;
  }

  if (cursor < text.length) {
    fragment.appendChild(document.createTextNode(text.slice(cursor)));
  }

  node.replaceWith(fragment);
}

function highlightNode(node: Node, query: string): void {
  if (node instanceof Text) {
    highlightTextNode(node, query);
    return;
  }

  if (node instanceof Element && EXCLUDED_TAG_NAMES.has(node.tagName)) return;

  Array.from(node.childNodes).forEach((child) => highlightNode(child, query));
}

export function highlightText(root: Node, query: string): void {
  if (!query || query.length > MAX_HIGHLIGHT_QUERY_LENGTH) return;

  highlightNode(root, query);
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
