import type { Meta } from "@storybook/html-vite";

import { createExampleStory, renderLoadedHtml } from "../helpers";

const meta = {
  title: "Components/FCL Logo",
  render: renderLoadedHtml,
} satisfies Meta;

export default meta;

const docs = `
{{ fcl_logo() }}
`;

export const FCLLogo = createExampleStory(
  "components/fcl_logo.jinja",
  "fcl_logo",
  docs,
);
