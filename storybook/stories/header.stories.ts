import type { Meta } from "@storybook/html-vite";

import { createExampleStory, renderLoadedHtml } from "../helpers";

const meta = {
  title: "Components/Header",
  render: renderLoadedHtml,
} satisfies Meta;

export default meta;

const docs = `
  {% call header() %}
    Content
  {% endcall %}
`;

export const Header = createExampleStory(
  "components/header.jinja",
  "header_examples",
  docs,
);
