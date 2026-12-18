import type { Meta } from "@storybook/html-vite";

import { createExampleStory, renderLoadedHtml } from "../helpers";

const meta = {
  title: "Components/Details",
  render: renderLoadedHtml,
} satisfies Meta;

export default meta;

const docs = `
  {% call details(title="Details") %}
    Contents
  {% endcall %}
`;

export const Contents = createExampleStory(
  "components/details.jinja",
  "details_examples",
  docs,
);
