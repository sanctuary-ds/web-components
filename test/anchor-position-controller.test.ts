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

class AnchorTestInnerOverlay extends LitElement {
  readonly states = new Set<string>();

  readonly position = new AnchorPositionController(this, {
    prefix: "anchor-inner",
    element: () => this.renderRoot?.querySelector<HTMLElement>(".panel") ?? null,
    setState: (name, active) => {
      if (active) {
        this.states.add(name);
      } else {
        this.states.delete(name);
      }
    },
  });

  get panel(): HTMLElement {
    return this.renderRoot.querySelector(".panel") as HTMLElement;
  }

  get anchor(): HTMLElement {
    return this.renderRoot.querySelector("#anchor") as HTMLElement;
  }

  protected override render() {
    return html`
      <button
        id="anchor"
        style="position: fixed; left: 150px; top: 200px; width: 60px; height: 30px; margin: 0"
      >
        A
      </button>
      <div
        class="panel"
        popover="manual"
        style="margin: 0; padding: 0; border: none; width: 100px; height: 40px; position: fixed; inset: auto; top: var(--_y, 0px); left: var(--_x, 0px)"
      ></div>
    `;
  }
}

customElements.define("anchor-test-inner-overlay", AnchorTestInnerOverlay);

describe("AnchorPositionController with an inner positioned element", () => {
  afterEach(() => {
    Object.assign(overlaySupport, SUPPORT);
    document.body.replaceChildren();
  });

  async function setupInner(): Promise<AnchorTestInnerOverlay> {
    const overlay = document.createElement("anchor-test-inner-overlay") as AnchorTestInnerOverlay;
    document.body.append(overlay);
    await overlay.updateComplete;
    return overlay;
  }

  it("positions the inner element in the JS fallback and keeps states on the host", async () => {
    overlaySupport.anchorPositioning = false;
    const overlay = await setupInner();
    overlay.position.attach(overlay.anchor, "bottom", "start");
    overlay.panel.showPopover();
    overlay.position.update();

    const rect = overlay.panel.getBoundingClientRect();
    expect(rect.top).toBe(230);
    expect(rect.left).toBe(150);
    expect(overlay.panel.style.getPropertyValue("--_x")).toBe("150px");
    expect(overlay.style.getPropertyValue("--_x")).toBe("");
    expect(overlay.states.has("fallback")).toBe(true);
    expect(overlay.states.has("side-bottom")).toBe(true);

    overlay.position.detach();
    expect(overlay.panel.style.getPropertyValue("--_x")).toBe("");
    expect(overlay.panel.style.getPropertyValue("--_y")).toBe("");
    expect(overlay.panel.style.getPropertyValue("position-anchor")).toBe("");
    expect(overlay.hasAttribute("style")).toBe(false);
    expect(overlay.states.size).toBe(0);
  });

  it.skipIf(!SUPPORT.anchorPositioning)(
    "anchors the inner element with CSS Anchor Positioning inside the shadow root",
    async () => {
      const overlay = await setupInner();
      overlay.position.attach(overlay.anchor, "bottom", "start");

      expect(overlay.states.has("anchored")).toBe(true);
      const name = overlay.anchor.style.getPropertyValue("anchor-name");
      expect(name).toMatch(/^--anchor-inner-\d+$/);
      expect(overlay.panel.style.getPropertyValue("position-anchor")).toBe(name);
      expect(overlay.style.getPropertyValue("position-anchor")).toBe("");

      overlay.position.detach();
      expect(overlay.panel.style.getPropertyValue("position-anchor")).toBe("");
      expect(overlay.anchor.style.getPropertyValue("anchor-name")).toBe("");
    },
  );

  it("does nothing when the inner element is not rendered yet", async () => {
    overlaySupport.anchorPositioning = false;
    const overlay = document.createElement("anchor-test-inner-overlay") as AnchorTestInnerOverlay;
    const anchor = document.createElement("button");
    document.body.append(anchor);

    overlay.position.attach(anchor, "bottom", "start");
    overlay.position.update();
    window.dispatchEvent(new Event("resize"));

    expect(overlay.hasAttribute("style")).toBe(false);
    expect(overlay.states.size).toBe(0);
    expect(() => overlay.position.detach()).not.toThrow();
  });

  it("follows viewport changes while the inner element is open", async () => {
    overlaySupport.anchorPositioning = false;
    const overlay = await setupInner();
    overlay.position.attach(overlay.anchor, "bottom", "start");
    overlay.panel.showPopover();
    overlay.position.update();
    overlay.anchor.style.left = "170px";
    window.dispatchEvent(new Event("resize"));
    expect(overlay.panel.style.getPropertyValue("--_x")).toBe("170px");
  });
});
