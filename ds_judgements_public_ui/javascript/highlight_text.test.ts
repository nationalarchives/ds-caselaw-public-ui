import { beforeEach, describe, expect, it } from "@jest/globals";

import { getMarksInDocumentBody } from "./document_search_links/utils";
import {
  highlightText,
  MAX_HIGHLIGHT_QUERY_LENGTH,
  setupHighlightText,
} from "./highlight_text";

function setQuery(query: string): void {
  const params = new URLSearchParams({ query });
  window.history.replaceState({}, "", `/?${params.toString()}`);
}

function setDocumentBody(content: string): HTMLElement {
  document.body.innerHTML = `<div data-document-body>${content}</div>`;
  return document.querySelector<HTMLElement>("[data-document-body]")!;
}

beforeEach(() => {
  document.body.innerHTML = "";
  window.history.replaceState({}, "", "/");
});

describe("setupHighlightText", () => {
  it("does nothing when there is no query", () => {
    const container = setDocumentBody("Unchanged text");
    const originalTextNode = container.firstChild;

    setupHighlightText();

    expect(container.firstChild).toBe(originalTextNode);
    expect(container.querySelector("mark")).toBeNull();
  });

  it("does nothing when the document body is missing", () => {
    setQuery("query");

    expect(() => setupHighlightText()).not.toThrow();
  });

  it("highlights every match case-insensitively", () => {
    setQuery("query");
    const container = setDocumentBody("Query query QUERY");

    setupHighlightText();

    expect(
      Array.from(
        container.querySelectorAll("mark"),
        (mark) => mark.textContent,
      ),
    ).toEqual(["Query", "query", "QUERY"]);
  });

  it("highlights matches in separate descendant text nodes", () => {
    setQuery("alpha");
    const container = setDocumentBody(
      "<p>Alpha</p><p><strong>alpha</strong> beta</p>",
    );

    setupHighlightText();

    expect(container.querySelectorAll("mark")).toHaveLength(2);
    expect(container.textContent).toBe("Alphaalpha beta");
  });

  it("treats regular expression characters as literal text", () => {
    setQuery("C++");
    const container = setDocumentBody("C++ differs from C+ and CCC");

    setupHighlightText();

    expect(container.querySelectorAll("mark")).toHaveLength(1);
    expect(container.querySelector("mark")!.textContent).toBe("C++");
  });

  it("creates text content rather than HTML from a match", () => {
    const query = "<em>unsafe</em>";
    setQuery(query);
    const container = setDocumentBody("");
    container.textContent = `Before ${query} after`;

    setupHighlightText();

    expect(container.querySelector("mark")!.textContent).toBe(query);
    expect(container.querySelector("em")).toBeNull();
  });

  it("does not highlight inside marks, scripts, or styles", () => {
    setQuery("query");
    const container = setDocumentBody(`
      <mark>query</mark>
      <script>const query = true;</script>
      <style>.query { color: red; }</style>
      <p>query</p>
    `);

    setupHighlightText();

    expect(container.querySelectorAll("mark")).toHaveLength(2);
    expect(container.querySelector("mark mark")).toBeNull();
    expect(container.querySelector("script")!.textContent).toContain("query");
    expect(container.querySelector("style")!.textContent).toContain("query");
  });

  it("leaves unmatched text nodes in place", () => {
    setQuery("missing");
    const container = setDocumentBody("Unchanged text");
    const originalTextNode = container.firstChild;

    setupHighlightText();

    expect(container.firstChild).toBe(originalTextNode);
  });

  it("only highlights within the supplied root", () => {
    setQuery("query");
    const documentContainer = setDocumentBody("document query");
    const root = document.createElement("div");
    root.innerHTML = "<div data-document-body>scoped query</div>";

    setupHighlightText(root);

    expect(root.querySelectorAll("mark")).toHaveLength(1);
    expect(documentContainer.querySelector("mark")).toBeNull();
  });

  it("creates marks consumed by document search links", () => {
    setQuery("result");
    setDocumentBody("First result, second result");

    setupHighlightText();

    expect(getMarksInDocumentBody()).toHaveLength(2);
  });
});

describe("highlightText", () => {
  it("can highlight a supplied node directly", () => {
    const element = document.createElement("p");
    element.textContent = "Direct match";

    highlightText(element, "match");

    expect(element.innerHTML).toBe("Direct <mark>match</mark>");
  });

  it("does nothing for an empty query", () => {
    const element = document.createElement("p");
    element.textContent = "Unchanged";
    const originalTextNode = element.firstChild;

    highlightText(element, "");

    expect(element.firstChild).toBe(originalTextNode);
  });

  it("highlights a query at the maximum supported length", () => {
    const query = "a".repeat(MAX_HIGHLIGHT_QUERY_LENGTH);
    const element = document.createElement("p");
    element.textContent = `Before ${query} after`;

    highlightText(element, query);

    expect(element.querySelector("mark")!.textContent).toBe(query);
  });

  it("does nothing when the query exceeds the maximum supported length", () => {
    const query = "a".repeat(MAX_HIGHLIGHT_QUERY_LENGTH + 1);
    const element = document.createElement("p");
    element.textContent = query;
    const originalTextNode = element.firstChild;

    highlightText(element, query);

    expect(element.firstChild).toBe(originalTextNode);
    expect(element.querySelector("mark")).toBeNull();
  });

  it("handles repeated input with predictable non-overlapping matches", () => {
    const query = "a".repeat(MAX_HIGHLIGHT_QUERY_LENGTH);
    const element = document.createElement("p");
    element.textContent = "a".repeat(MAX_HIGHLIGHT_QUERY_LENGTH * 16);

    highlightText(element, query);

    expect(element.querySelectorAll("mark")).toHaveLength(16);
  });
});
