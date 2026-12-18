import type { Meta } from "@storybook/html-vite";

import { createExampleStory, renderLoadedHtml } from "../helpers";

const meta = {
  title: "Components/Navigation",
  render: renderLoadedHtml,
} satisfies Meta;

export default meta;

const docs = `
{{ navigation() }}
`;

export const Navigation = createExampleStory(
  "components/navigation.jinja",
  "navigation",
  docs,
);
