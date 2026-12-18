import type { StoryObj } from "@storybook/html-vite";

import renderComponentHtml from "./render_fetch";

const FALLBACK_HTML = "<div>No HTML returned</div>";

interface LoadedHtmlContext {
  loaded?: {
    html?: string;
  };
}

export function renderLoadedHtml(
  _args: unknown,
  context: LoadedHtmlContext,
): HTMLElement {
  const wrapper = document.createElement("div");
  wrapper.innerHTML = context.loaded?.html || FALLBACK_HTML;
  return wrapper;
}

export function createComponentHtmlLoader(
  templatePath: string,
  componentName: string,
): () => Promise<{ html: string }> {
  return async () => ({
    html: await renderComponentHtml(templatePath, componentName),
  });
}

export function createExampleStory(
  templatePath: string,
  exampleName: string,
  docs = "",
): StoryObj {
  return {
    loaders: [createComponentHtmlLoader(templatePath, exampleName)],
    parameters: {
      docs: {
        source: {
          code: docs,
          language: "django",
        },
      },
    },
  };
}
