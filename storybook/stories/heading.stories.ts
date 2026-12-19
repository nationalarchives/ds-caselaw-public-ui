import type { Meta } from "@storybook/html-vite";

import { createExampleStory, renderLoadedHtml } from "../helpers";

const meta = {
  title: "Components/Heading",
  render: renderLoadedHtml,
} satisfies Meta;

export default meta;

const docs = `
  {% call heading() %}
    Content
  {% endcall %}
`;

export const Heading = createExampleStory(
  "components/heading.jinja",
  "heading_examples",
  docs,
);
