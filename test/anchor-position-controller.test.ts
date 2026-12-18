import { html, LitElement } from "lit";
import { afterEach, describe, expect, it } from "vitest";
import {
  AnchorPositionController,
  type OverlayAlign,
  type OverlayPlacement,
} from "../src/internal/overlay/anchor-position-controller.js";
import { overlaySupport } from "../src/internal/overlay/support.js";

const SUPPORT = { ...overlaySupport };

class AnchorTestOverlay extends LitElement {
  readonly states = new Set<string>();

  readonly position = new AnchorPositionController(this, {
    prefix: "anchor-test",
    setState: (name, active) => {
      if (active) {
        this.states.add(name);
      } else {
        this.states.delete(name);
      }
    },
  });

  override connectedCallback(): void {
    super.connectedCallback();
    this.setAttribute("popover", "manual");
    Object.assign(this.style, {
      margin: "0",
      padding: "0",
      border: "none",
      width: "100px",
      height: "40px",
      position: "fixed",
      inset: "auto",
      top: "var(--_y, 0px)",
      left: "var(--_x, 0px)",
    });
  }

  protected override render() {
    return html`<slot></slot>`;
  }
}

customElements.define("anchor-test-overlay", AnchorTestOverlay);

async function setup(dir: "ltr" | "rtl" = "ltr") {
  const wrapper = document.createElement("div");
  wrapper.dir = dir;
  wrapper.innerHTML = `
    <button id="anchor" style="position: fixed; left: 150px; top: 200px; width: 60px; height: 30px; margin: 0">A</button>
    <anchor-test-overlay></anchor-test-overlay>
  `;
  document.body.append(wrapper);
  const overlay = wrapper.querySelector("anchor-test-overlay") as AnchorTestOverlay;
  await overlay.updateComplete;
  const anchor = wrapper.querySelector("#anchor") as HTMLElement;
  return { overlay, anchor };
}

function open(
  overlay: AnchorTestOverlay,
  anchor: HTMLElement,
  placement: OverlayPlacement,
  align?: OverlayAlign,
): DOMRect {
  overlay.position.attach(anchor, placement, align);
  overlay.showPopover();
  overlay.position.update();
  return overlay.getBoundingClientRect();
}

describe("AnchorPositionController alignment", () => {
  afterEach(() => {
    Object.assign(overlaySupport, SUPPORT);
    document.body.replaceChildren();
  });

  describe("JS fallback", () => {
    it("centers on the anchor by default (tooltip behavior unchanged)", async () => {
      overlaySupport.anchorPositioning = false;
      const { overlay, anchor } = await setup();

      const rect = open(overlay, anchor, "bottom");

      expect(rect.left).toBe(130);
      expect(rect.top).toBe(230);
      expect(overlay.states.has("align-center")).toBe(true);
    });

    it("aligns the start edge with the anchor's start edge", async () => {
      overlaySupport.anchorPositioning = false;
      const { overlay, anchor } = await setup();

      const rect = open(overlay, anchor, "bottom", "start");

      expect(rect.left).toBe(150);
      expect(overlay.states.has("align-left")).toBe(true);
      expect(overlay.states.has("align-center")).toBe(false);
    });

    it("aligns the end edge with the anchor's end edge", async () => {
      overlaySupport.anchorPositioning = false;
      const { overlay, anchor } = await setup();

      const rect = open(overlay, anchor, "top", "end");

      expect(rect.right).toBe(210);
      expect(rect.bottom).toBe(200);
      expect(overlay.states.has("align-right")).toBe(true);
    });

    it("resolves start and end alignment logically under RTL", async () => {
      overlaySupport.anchorPositioning = false;
      const { overlay, anchor } = await setup("rtl");

      const rect = open(overlay, anchor, "bottom", "start");

      expect(rect.right).toBe(210);
      expect(overlay.states.has("align-right")).toBe(true);
    });

    it("aligns on the block axis for inline sides", async () => {
      overlaySupport.anchorPositioning = false;
      const { overlay, anchor } = await setup();

      const start = open(overlay, anchor, "end", "start");
      expect(start.left).toBe(210);
      expect(start.top).toBe(200);
      expect(overlay.states.has("align-top")).toBe(true);
      overlay.hidePopover();

      const end = open(overlay, anchor, "end", "end");
      expect(end.bottom).toBe(230);
      expect(overlay.states.has("align-bottom")).toBe(true);
    });

    it("clears the alignment state on detach", async () => {
      overlaySupport.anchorPositioning = false;
      const { overlay, anchor } = await setup();
      open(overlay, anchor, "bottom", "start");
      overlay.hidePopover();

      overlay.position.detach();

      expect([...overlay.states].filter((state) => state.startsWith("align-"))).toEqual([]);
    });
  });

  it("reflects the physical alignment state in CSS Anchor Positioning mode", async () => {
    if (!SUPPORT.anchorPositioning) {
      return;
    }
    const { overlay, anchor } = await setup();

    overlay.position.attach(anchor, "bottom", "end");

    expect(overlay.states.has("anchored")).toBe(true);
    expect(overlay.states.has("align-right")).toBe(true);
  });
});
