import type { Preview } from "@storybook/html-vite";

const preview: Preview = {
  parameters: {
    controls: { expanded: true },
    layout: "padded",
  },
  tags: ["autodocs"],
};

export default preview;
