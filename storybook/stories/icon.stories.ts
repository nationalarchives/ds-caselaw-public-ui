import type { Meta } from "@storybook/html-vite";

import { createExampleStory, renderLoadedHtml } from "../helpers";

const ICON_TEMPLATE = "components/icon.jinja";

const meta = {
  title: "Components/Icon",
  render: renderLoadedHtml,
} satisfies Meta;

export default meta;

const sizeDocs = `
    {{ icon(name="circle_xmark_solid", size="sm") }}
`;

export const Sizes = createExampleStory(
  ICON_TEMPLATE,
  "icon_size_examples",
  sizeDocs,
);

const variantDocs = `
    {{ icon(name="download") }}
`;

export const Variants = createExampleStory(
  ICON_TEMPLATE,
  "icon_variant_examples",
  variantDocs,
);
