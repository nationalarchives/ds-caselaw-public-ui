import type { Meta } from "@storybook/html-vite";

import { createExampleStory, renderLoadedHtml } from "../helpers";

const meta = {
  title: "Components/Grid",
  render: renderLoadedHtml,
} satisfies Meta;

export default meta;

const docs = `
  {% call grid() %}
    <div>Grid item 1</div>
    <div>Grid item 2</div>
    <div>Grid item 3</div>
  {% endcall %}
`;

export const Grid = createExampleStory(
  "components/grid.jinja",
  "grid_examples",
  docs,
);
