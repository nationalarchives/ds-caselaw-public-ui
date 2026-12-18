import type { Meta } from "@storybook/html-vite";

import { createExampleStory, renderLoadedHtml } from "../helpers";

const meta = {
  title: "Components/Tag",
  render: renderLoadedHtml,
} satisfies Meta;

export default meta;

const docs = `
  {% call tag(variant="button") %}
    Button variant
  {% endcall %}
`;

export const Tag = createExampleStory(
  "components/tag.jinja",
  "tag_examples",
  docs,
);
