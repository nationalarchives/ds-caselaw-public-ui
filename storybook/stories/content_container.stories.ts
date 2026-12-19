import type { Meta } from "@storybook/html-vite";

import { createExampleStory, renderLoadedHtml } from "../helpers";

const meta = {
  title: "Components/Content container",
  render: renderLoadedHtml,
} satisfies Meta;

export default meta;

const docs = `
  {% call content_container() %}
    Content goes here
  {% endcall %}
`;

export const ContentContainer = createExampleStory(
  "components/content_container.jinja",
  "content_container_examples",
  docs,
);
