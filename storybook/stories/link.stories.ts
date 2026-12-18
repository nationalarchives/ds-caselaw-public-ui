import type { Meta } from "@storybook/html-vite";

import { createExampleStory, renderLoadedHtml } from "../helpers";

const meta = {
  title: "Components/Link",
  render: renderLoadedHtml,
} satisfies Meta;

export default meta;

const docs = `
    {% call link() %}
      Default link
    {% endcall %}
`;

export const Link = createExampleStory(
  "components/link.jinja",
  "link_examples",
  docs,
);
