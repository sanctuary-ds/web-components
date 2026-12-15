import type { StorybookConfig } from "@storybook/web-components-vite";
import { writeStorybookManifest } from "./storybook-manifest.ts";

const config: StorybookConfig = {
  stories: ["../stories/**/*.stories.ts", "../src/**/*.stories.ts"],
  addons: ["@storybook/addon-a11y"],
  framework: {
    name: "@storybook/web-components-vite",
    options: {
      customElementsManifest: writeStorybookManifest(),
    },
  },
  core: {
    disableTelemetry: true,
  },
};

export default config;
