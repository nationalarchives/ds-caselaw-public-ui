import type { StorybookConfig } from "@storybook/html-vite";

const STORYBOOK_SERVER =
  process.env.STORYBOOK_SERVER || "http://localhost:3000";

const config: StorybookConfig = {
  stories: ["../stories/**/*.mdx", "../stories/**/*.stories.ts"],
  addons: [
    "@storybook/addon-docs",
    "@chromatic-com/storybook",
    "@storybook/addon-designs",
  ],
  framework: {
    name: "@storybook/html-vite",
    options: {},
  },
  viteFinal: async (viteConfig) => {
    if (
      STORYBOOK_SERVER.includes("localhost") ||
      STORYBOOK_SERVER.includes("0.0.0.0")
    ) {
      viteConfig.server = {
        ...viteConfig.server,
        proxy: {
          ...viteConfig.server?.proxy,
          "/storybook-render": {
            target: STORYBOOK_SERVER,
            changeOrigin: true,
          },
          "/static": {
            target: STORYBOOK_SERVER,
            changeOrigin: true,
          },
        },
      };
    }

    return viteConfig;
  },
};

export default config;
