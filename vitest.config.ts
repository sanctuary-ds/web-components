import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";
import type { BrowserCommand } from "vitest/node";
import type { AxNode, AxRadio } from "./test/helpers/ax.js";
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

/**
 * Non-ignored Chromium accessibility nodes whose role is in `roles` (CDP order, not
 * guaranteed tree order; filter by role before asserting order),
 * with their accessible description and the ARIA states composite widgets expose
 * (selected, disabled, orientation).
 */
const axNodes: BrowserCommand<[string[]], Promise<AxNode[]>> = async (context, roles) => {
  const page = context.page;
  const frame = await context.frame();
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send("Accessibility.enable");
    const { frameTree } = await cdp.send("Page.getFrameTree");
    const frameId = findFrameId(frameTree, frame.url());
    if (!frameId) {
      throw new Error(`axNodes: no CDP frame found for ${frame.url()}`);
    }
    const { nodes } = await cdp.send("Accessibility.getFullAXTree", { frameId });
    const wanted = new Set(roles);
    const result: AxNode[] = [];
    for (const node of nodes) {
      const role = String(node.role?.value ?? "");
      if (!wanted.has(role) || node.ignored) {
        continue;
      }
      const prop = (name: string) =>
        node.properties?.find((entry) => entry.name === name)?.value.value;
      result.push({
        role,
        name: String(node.name?.value ?? ""),
        description: String(node.description?.value ?? ""),
        selected: prop("selected") === undefined ? null : String(prop("selected")),
        disabled: prop("disabled") === true,
        orientation: prop("orientation") === undefined ? null : String(prop("orientation")),
        // Omitted when absent so existing deep-equality assertions keep their shape.
        ...(prop("expanded") === undefined ? {} : { expanded: String(prop("expanded")) }),
        ...(prop("hasPopup") === undefined ? {} : { haspopup: String(prop("hasPopup")) }),
      });
    }
    return result;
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

/**
 * Real (trusted) mouse click at test-frame viewport coordinates. Needed for Top Layer
 * interactions such as a `::backdrop` light dismiss, which has no element to click.
 * Coordinates are scaled when the orchestrator renders the test iframe scaled down.
 */
const mouseClick: BrowserCommand<[number, number], Promise<void>> = async (context, x, y) => {
  const point = await toPagePoint(context, x, y);
  await context.page.mouse.click(point.x, point.y);
};

/** Moves the real mouse to test-frame viewport coordinates, driving `:hover`. */
const mouseMove: BrowserCommand<[number, number], Promise<void>> = async (context, x, y) => {
  const point = await toPagePoint(context, x, y);
  await context.page.mouse.move(point.x, point.y);
};

/** Presses the real mouse button where the mouse is, driving `:active`. */
const mouseDown: BrowserCommand<[], Promise<void>> = async (context) => {
  await context.page.mouse.down();
};

/** Releases the real mouse button. */
const mouseUp: BrowserCommand<[], Promise<void>> = async (context) => {
  await context.page.mouse.up();
};

/** Maps test-frame viewport coordinates to page coordinates, scaling a scaled-down frame. */
async function toPagePoint(
  context: Parameters<BrowserCommand<[], unknown>>[0],
  x: number,
  y: number,
): Promise<{ x: number; y: number }> {
  const frame = await context.frame();
  const box = await (await frame.frameElement()).boundingBox();
  if (!box) {
    throw new Error("mouse command: the test frame has no bounding box");
  }
  const innerWidth = await frame.evaluate(() => window.innerWidth);
  const scale = innerWidth > 0 ? box.width / innerWidth : 1;
  return { x: box.x + x * scale, y: box.y + y * scale };
}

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
      commands: { axNodes, axRadios, emulateMedia, mouseClick, mouseDown, mouseMove, mouseUp },
      instances: [{ browser: "chromium" }],
    },
  },
});
