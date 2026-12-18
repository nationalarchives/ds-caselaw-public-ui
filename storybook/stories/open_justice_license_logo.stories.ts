import type { Meta } from "@storybook/html-vite";

import { createExampleStory, renderLoadedHtml } from "../helpers";

const meta = {
  title: "Components/OpenJusticeLicenseLogo",
  render: renderLoadedHtml,
} satisfies Meta;

export default meta;

const docs = `
{{ open_justice_license_logo() }}
`;

export const OpenJusticeLicenseLogo = createExampleStory(
  "components/open_justice_license_logo.jinja",
  "open_justice_license_logo",
  docs,
);
