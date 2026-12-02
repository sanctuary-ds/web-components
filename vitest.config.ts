import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";
import type { BrowserCommand } from "vitest/node";
import type { AxRadio } from "./test/helpers/ax.js";
import type { MediaEmulationOptions } from "./test/helpers/media.js";

interface CdpFrameTree {
  frame: { id: string; url: string };
  childFrames?: CdpFrameTree[];
}

function findFrameId(tree: CdpFrameTree, url: string): string | undefined {
  if (tree.frame.url === url) {
    return tree.frame.id;
  }
  for (const child of tree.childFrames ?? []) {
    const found = findFrameId(child, url);
    if (found) {
      return found;
    }
  }
  return undefined;
}

/**
 * Reads the real Chromium accessibility tree through the Chrome DevTools Protocol.
 * DOM-based role queries (`getByRole`) never see `ElementInternals` ARIA, so this is
 * the observable route for the radio semantics the platform actually exposes.
 * `frameId` is the test iframe's; the AX tree is scoped to it.
 */
const axRadios: BrowserCommand<[], Promise<AxRadio[]>> = async (context) => {
  const page = context.page;
  const frame = await context.frame();
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send("Accessibility.enable");
    const { frameTree } = await cdp.send("Page.getFrameTree");
    const frameId = findFrameId(frameTree, frame.url());
    if (!frameId) {
      throw new Error(`axRadios: no CDP frame found for ${frame.url()}`);
    }
    const { nodes } = await cdp.send("Accessibility.getFullAXTree", { frameId });
    const radios: AxRadio[] = [];
    for (const node of nodes) {
      if (node.role?.value !== "radio" || node.ignored) {
        continue;
      }
      const prop = (name: string) =>
        node.properties?.find((entry) => entry.name === name)?.value.value;
      radios.push({
        name: String(node.name?.value ?? ""),
        checked: prop("checked") === undefined ? null : String(prop("checked")),
        disabled: prop("disabled") === true,
      });
    }
    return radios;
  } finally {
    await cdp.detach();
  }
};

const emulateMedia: BrowserCommand<[MediaEmulationOptions], Promise<void>> = async (
  context,
  options,
) => {
  await context.page.emulateMedia(options);
};

export default defineConfig({
  optimizeDeps: {
    include: ["lit/directives/live.js"],
  },
  test: {
    include: ["test/**/*.test.ts"],
    setupFiles: ["./test/setup.ts"],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      commands: { axRadios, emulateMedia },
      instances: [{ browser: "chromium" }],
    },
  },
});
