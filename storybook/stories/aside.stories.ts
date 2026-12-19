import type { Meta } from "@storybook/html-vite";

import { createExampleStory, renderLoadedHtml } from "../helpers";

const meta = {
  title: "Components/Aside",
  render: renderLoadedHtml,
} satisfies Meta;

export default meta;

const docs = `
  {% call aside_container() %}
    <div>Content</div>
    {% call aside() %}
      Aside
    {% endcall %}
  {% endcall %}
`;

export const Aside = createExampleStory(
  "components/aside.jinja",
  "aside_examples",
  docs,
);
