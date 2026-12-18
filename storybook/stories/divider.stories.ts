import type { Meta } from "@storybook/html-vite";

import { createExampleStory, renderLoadedHtml } from "../helpers";

const meta = {
  title: "Components/Divider",
  render: renderLoadedHtml,
} satisfies Meta;

export default meta;

const docs = `
    {{ divider() }}
`;

export const Divider = createExampleStory(
  "components/divider.jinja",
  "divider",
  docs,
);
