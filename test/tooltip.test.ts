import { afterEach, describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import "../src/components/button/register.js";
import "../src/components/dialog/register.js";
import "../src/components/icon-button/register.js";
import "../src/components/toggle-button/register.js";
import "../src/components/tooltip/register.js";
import type { SanDialog } from "../src/components/dialog/index.js";
import { SanTooltip } from "../src/components/tooltip/index.js";
import { SanTooltip as RootSanTooltip } from "../src/index.js";
import { descriptionSupport } from "../src/internal/description.js";
import { overlaySupport } from "../src/internal/overlay/support.js";
import { expectAccessible } from "./helpers/a11y.js";
import { axNodes } from "./helpers/ax.js";
import { emulateMedia } from "./helpers/media.js";

const DEFAULT_VIEWPORT = { width: 414, height: 896 };
const SUPPORT = { ...overlaySupport };
const DESCRIPTION_SUPPORT = { ...descriptionSupport };

const BASIC = `
  <div style="padding: 160px 120px">
    <button id="save">Save</button>
    <san-tooltip for="save" show-delay="0" hide-delay="0">Save changes</san-tooltip>
  </div>
`;

async function render(markup: string): Promise<HTMLElement> {
  const wrapper = document.createElement("div");
  wrapper.innerHTML = markup.trim();
  document.body.append(wrapper);
  await settle();
  return wrapper;
}

async function settle(): Promise<void> {
  for (const tooltip of document.querySelectorAll("san-tooltip")) {
    await tooltip.updateComplete;
  }
  await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function tooltipIn(root: ParentNode, selector = "san-tooltip"): SanTooltip {
  const tooltip = root.querySelector<SanTooltip>(selector);
  if (!tooltip) {
    throw new Error(`Expected ${selector}`);
  }
  return tooltip;
}

function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`Expected #${id}`);
  }
  return element as T;
}

function finishTransitions(element: Element): void {
  for (const animation of element.getAnimations()) {
    animation.finish();
  }
}

function rect(element: Element): DOMRect {
  return element.getBoundingClientRect();
}

async function showNow(tooltip: SanTooltip): Promise<void> {
  tooltip.show();
  await settle();
  finishTransitions(tooltip);
  await settle();
}

function resolvedColor(property: "background-color" | "color", value: string): string {
  const probe = document.createElement("div");
  probe.style.setProperty(property, value);
  document.body.append(probe);
  const color = getComputedStyle(probe).getPropertyValue(property);
  probe.remove();
  return color;
}

afterEach(async () => {
  for (const tooltip of document.querySelectorAll<SanTooltip>("san-tooltip")) {
    tooltip.hide();
  }
  for (const dialog of document.querySelectorAll<SanDialog>("san-dialog")) {
    if (dialog.open) {
      dialog.close();
    }
  }
  await userEvent.unhover(document.body);
  document.body.replaceChildren();
  Object.assign(overlaySupport, SUPPORT);
  Object.assign(descriptionSupport, DESCRIPTION_SUPPORT);
  await emulateMedia({ forcedColors: null, reducedMotion: null });
  await page.viewport(DEFAULT_VIEWPORT.width, DEFAULT_VIEWPORT.height);
});

describe("san-tooltip: registration and defaults", () => {
  it("registers san-tooltip and re-exports the class from the root entry", () => {
    expect(customElements.get("san-tooltip")).toBe(SanTooltip);
    expect(RootSanTooltip).toBe(SanTooltip);
  });

  it("defaults to top placement, 500/100 ms delays, enabled and closed", () => {
    const tooltip = document.createElement("san-tooltip");
    expect(tooltip.placement).toBe("top");
    expect(tooltip.showDelay).toBe(500);
    expect(tooltip.hideDelay).toBe(100);
    expect(tooltip.disabled).toBe(false);
    expect(tooltip.open).toBe(false);
    expect(tooltip.for).toBe("");
    expect(tooltip.anchor).toBe(null);
  });
});

describe("san-tooltip: association (S1)", () => {
  it("resolves for to a sibling trigger and shows on hover", async () => {
    const root = await render(BASIC);
    await userEvent.hover(byId("save"));
    await settle();
    expect(tooltipIn(root).open).toBe(true);
  });

  it("lets the anchor property override for", async () => {
    const root = await render(`
      <div style="padding: 160px 120px">
        <button id="save">Save</button>
        <button id="other">Other</button>
        <san-tooltip for="save" show-delay="0" hide-delay="0">Hint</san-tooltip>
      </div>
    `);
    const tooltip = tooltipIn(root);
    tooltip.anchor = byId("other");
    await settle();
    expect(tooltip.anchor).toBe(byId("other"));
    expect(byId("other").getAttribute("aria-describedby")).toBe(tooltip.id);
    expect(byId("save").hasAttribute("aria-describedby")).toBe(false);
    await userEvent.hover(byId("other"));
    await settle();
    expect(tooltip.open).toBe(true);
  });

  it("stays inert without throwing when the trigger is missing", async () => {
    const root = await render(`<san-tooltip for="missing" show-delay="0">Hint</san-tooltip>`);
    const tooltip = tooltipIn(root);
    tooltip.show();
    await settle();
    expect(tooltip.open).toBe(false);
  });

  it("moves listeners and the description when for changes", async () => {
    const root = await render(`
      <div style="padding: 160px 120px">
        <button id="a">A</button>
        <button id="b">B</button>
        <san-tooltip for="a" show-delay="0" hide-delay="0">Hint</san-tooltip>
      </div>
    `);
    const tooltip = tooltipIn(root);
    tooltip.for = "b";
    await settle();
    expect(byId("a").hasAttribute("aria-describedby")).toBe(false);
    expect(byId("b").getAttribute("aria-describedby")).toBe(tooltip.id);
    await userEvent.hover(byId("a"));
    await settle();
    expect(tooltip.open).toBe(false);
    await userEvent.hover(byId("b"));
    await settle();
    expect(tooltip.open).toBe(true);
  });

  it("removes its description from the trigger when disconnected", async () => {
    const root = await render(BASIC);
    tooltipIn(root).remove();
    await settle();
    expect(byId("save").hasAttribute("aria-describedby")).toBe(false);
  });

  it("associates with a matching trigger inserted after the tooltip connects", async () => {
    const root = await render(`
      <div style="padding: 160px 120px">
        <san-tooltip for="late" show-delay="0" hide-delay="0">Late hint</san-tooltip>
      </div>
    `);
    const tooltip = tooltipIn(root);
    const trigger = document.createElement("button");
    trigger.id = "late";
    trigger.textContent = "Late";
    root.firstElementChild?.prepend(trigger);
    await settle();

    expect(trigger.getAttribute("aria-describedby")).toBe(tooltip.id);
    await userEvent.hover(trigger);
    await settle();
    expect(tooltip.open).toBe(true);
  });

  it("hides and cleans up description when the trigger is removed while open", async () => {
    const root = await render(BASIC);
    const tooltip = tooltipIn(root);
    const trigger = byId("save");
    await showNow(tooltip);
    expect(tooltip.open).toBe(true);

    trigger.remove();
    await settle();

    expect(tooltip.open).toBe(false);
    expect(trigger.hasAttribute("aria-describedby")).toBe(false);
  });

  it("rebinds cleanly when the trigger is replaced by another element with the same id", async () => {
    const root = await render(BASIC);
    const tooltip = tooltipIn(root);
    const first = byId("save");
    await showNow(tooltip);
    expect(tooltip.open).toBe(true);

    const second = document.createElement("button");
    second.id = "save";
    second.textContent = "Save v2";
    first.replaceWith(second);
    await settle();

    expect(tooltip.open).toBe(false);
    expect(first.hasAttribute("aria-describedby")).toBe(false);
    expect(second.getAttribute("aria-describedby")).toBe(tooltip.id);
    await userEvent.hover(second);
    await settle();
    expect(tooltip.open).toBe(true);
  });

  it("re-resolves when an element's id changes to or from for", async () => {
    const root = await render(`
      <div style="padding: 160px 120px">
        <button id="other">Action</button>
        <san-tooltip for="target" show-delay="0" hide-delay="0">Hint</san-tooltip>
      </div>
    `);
    const tooltip = tooltipIn(root);
    const button = byId("other");
    expect(button.hasAttribute("aria-describedby")).toBe(false);

    button.id = "target";
    await settle();
    expect(button.getAttribute("aria-describedby")).toBe(tooltip.id);
    await showNow(tooltip);
    expect(tooltip.open).toBe(true);

    button.id = "renamed";
    await settle();
    expect(tooltip.open).toBe(false);
    expect(button.hasAttribute("aria-describedby")).toBe(false);
  });

  it("re-resolves dynamically inside a ShadowRoot", async () => {
    const host = document.createElement("div");
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `
      <div style="padding: 160px 120px">
        <san-tooltip for="shadow-save" show-delay="0" hide-delay="0">Shadow hint</san-tooltip>
      </div>
    `;
    document.body.append(host);
    await settle();

    const tooltip = tooltipIn(shadow);
    const button = document.createElement("button");
    button.id = "shadow-save";
    button.textContent = "Shadow save";
    shadow.firstElementChild?.prepend(button);
    await settle();

    expect(button.getAttribute("aria-describedby")).toBe(tooltip.id);
    await showNow(tooltip);
    expect(tooltip.open).toBe(true);
  });
});

describe("san-tooltip: popover host and API (S2)", () => {
  it("is a hint popover with the tooltip role", async () => {
    const root = await render(BASIC);
    const tooltip = tooltipIn(root);
    expect(tooltip.getAttribute("popover")).toBe("hint");
    await showNow(tooltip);
    expect(tooltip.matches(":popover-open")).toBe(true);
    expect(await axNodes(["tooltip"])).toEqual([
      expect.objectContaining({ role: "tooltip", name: "Save changes" }),
    ]);
  });

  it("falls back to a manual popover without popover=hint support", async () => {
    overlaySupport.popoverHint = false;
    const root = await render(BASIC);
    const tooltip = tooltipIn(root);
    expect(tooltip.getAttribute("popover")).toBe("manual");
    await userEvent.hover(byId("save"));
    await settle();
    expect(tooltip.open).toBe(true);
  });

  it("opens and closes through show() and hide() with native toggle events", async () => {
    const root = await render(BASIC);
    const tooltip = tooltipIn(root);
    const events: ToggleEvent[] = [];
    tooltip.addEventListener("beforetoggle", (event) => events.push(event as ToggleEvent));
    tooltip.addEventListener("toggle", (event) => events.push(event as ToggleEvent));
    await showNow(tooltip);
    expect(tooltip.open).toBe(true);
    tooltip.hide();
    await settle();
    expect(tooltip.open).toBe(false);
    expect(events.map((event) => `${event.type}:${event.newState}`)).toEqual([
      "beforetoggle:open",
      "toggle:open",
      "beforetoggle:closed",
      "toggle:closed",
    ]);
  });

  it("never shows while disabled and hides when disabled while open", async () => {
    const root = await render(BASIC);
    const tooltip = tooltipIn(root);
    await showNow(tooltip);
    tooltip.disabled = true;
    await settle();
    expect(tooltip.open).toBe(false);
    expect(tooltip.hasAttribute("disabled")).toBe(true);
    tooltip.show();
    await userEvent.hover(byId("save"));
    await settle();
    expect(tooltip.open).toBe(false);
  });
});

describe("san-tooltip: showing and hiding (S3)", () => {
  it("waits for show-delay before showing on hover", async () => {
    const root = await render(`
      <div style="padding: 160px 120px">
        <button id="save">Save</button>
        <san-tooltip for="save" show-delay="300" hide-delay="0">Hint</san-tooltip>
      </div>
    `);
    const tooltip = tooltipIn(root);
    await userEvent.hover(byId("save"));
    await wait(100);
    expect(tooltip.open).toBe(false);
    await wait(350);
    expect(tooltip.open).toBe(true);
  });

  it("cancels a pending show when the pointer leaves first", async () => {
    const root = await render(`
      <div style="padding: 160px 120px">
        <button id="save">Save</button>
        <button id="away">Away</button>
        <san-tooltip for="save" show-delay="200" hide-delay="0">Hint</san-tooltip>
      </div>
    `);
    await userEvent.hover(byId("save"));
    await userEvent.hover(byId("away"));
    await wait(300);
    expect(tooltipIn(root).open).toBe(false);
  });

  it("shows immediately on keyboard focus", async () => {
    const root = await render(`
      <div style="padding: 160px 120px">
        <button id="save">Save</button>
        <san-tooltip for="save" show-delay="5000">Hint</san-tooltip>
      </div>
    `);
    await userEvent.tab();
    expect(document.activeElement).toBe(byId("save"));
    await settle();
    expect(tooltipIn(root).open).toBe(true);
  });

  it("shows on keyboard focus of the inner control of a button component", async () => {
    const root = await render(`
      <div style="padding: 160px 120px">
        <san-icon-button id="save" label="Save">S</san-icon-button>
        <san-tooltip for="save" show-delay="5000">Save changes</san-tooltip>
      </div>
    `);
    await userEvent.tab();
    await settle();
    expect(tooltipIn(root).open).toBe(true);
  });

  it("hides after hide-delay once the pointer leaves the trigger", async () => {
    const root = await render(`
      <div style="padding: 160px 120px">
        <button id="save">Save</button>
        <button id="away">Away</button>
        <san-tooltip for="save" show-delay="0" hide-delay="150">Hint</san-tooltip>
      </div>
    `);
    const tooltip = tooltipIn(root);
    await userEvent.hover(byId("save"));
    await settle();
    await userEvent.hover(byId("away"));
    await wait(50);
    expect(tooltip.open).toBe(true);
    await wait(200);
    expect(tooltip.open).toBe(false);
  });

  it("stays open while the pointer moves onto the tooltip (hoverable)", async () => {
    const root = await render(`
      <div style="padding: 160px 120px">
        <button id="save">Save</button>
        <button id="away">Away</button>
        <san-tooltip for="save" show-delay="0" hide-delay="150">Save changes</san-tooltip>
      </div>
    `);
    const tooltip = tooltipIn(root);
    await userEvent.hover(byId("save"));
    await settle();
    finishTransitions(tooltip);
    await userEvent.hover(tooltip);
    await wait(250);
    expect(tooltip.open).toBe(true);
    await userEvent.hover(byId("away"));
    await wait(250);
    expect(tooltip.open).toBe(false);
  });

  it("hides when focus leaves the trigger", async () => {
    const root = await render(`
      <div style="padding: 160px 120px">
        <button id="save">Save</button>
        <button id="next">Next</button>
        <san-tooltip for="save" show-delay="0" hide-delay="0">Hint</san-tooltip>
      </div>
    `);
    await userEvent.tab();
    await settle();
    expect(tooltipIn(root).open).toBe(true);
    await userEvent.tab();
    await settle();
    expect(tooltipIn(root).open).toBe(false);
  });

  it("hides on Escape and keeps focus on the trigger", async () => {
    const root = await render(BASIC);
    await userEvent.tab();
    await settle();
    expect(tooltipIn(root).open).toBe(true);
    await userEvent.keyboard("{Escape}");
    await settle();
    expect(tooltipIn(root).open).toBe(false);
    expect(document.activeElement).toBe(byId("save"));
  });

  it("hides on Escape without closing an enclosing san-dialog", async () => {
    await render(`
      <san-dialog heading="Edit">
        <button id="save">Save</button>
        <san-tooltip for="save" show-delay="0" hide-delay="0">Save changes</san-tooltip>
      </san-dialog>
    `);
    const dialog = document.querySelector<SanDialog>("san-dialog");
    if (!dialog) {
      throw new Error("Expected san-dialog");
    }
    dialog.show();
    await settle();
    byId("save").focus({ focusVisible: true } as FocusOptions);
    const tooltip = tooltipIn(dialog);
    await showNow(tooltip);
    await userEvent.keyboard("{Escape}");
    await settle();
    expect(tooltip.open).toBe(false);
    expect(dialog.open).toBe(true);
    await userEvent.keyboard("{Escape}");
    await settle();
    expect(dialog.open).toBe(false);
  });

  it("hides when the trigger is activated with the pointer or the keyboard", async () => {
    const root = await render(`
      <div style="padding: 160px 120px">
        <button id="before">Before</button>
        <button id="save">Save</button>
        <san-tooltip for="save" show-delay="0" hide-delay="0">Save changes</san-tooltip>
      </div>
    `);
    const tooltip = tooltipIn(root);
    await userEvent.hover(byId("save"));
    await settle();
    expect(tooltip.open).toBe(true);
    await userEvent.click(byId("save"));
    await settle();
    expect(tooltip.open).toBe(false);

    byId("before").focus();
    await userEvent.tab();
    await settle();
    expect(tooltip.open).toBe(true);
    await userEvent.keyboard("{Enter}");
    await settle();
    expect(tooltip.open).toBe(false);
  });

  it("ignores touch pointers", async () => {
    const root = await render(BASIC);
    byId("save").dispatchEvent(
      new PointerEvent("pointerenter", { pointerType: "touch", bubbles: false }),
    );
    await wait(50);
    expect(tooltipIn(root).open).toBe(false);
  });

  for (const popoverHint of [true, false]) {
    it(`keeps a single tooltip open at a time (popover hint: ${popoverHint})`, async () => {
      overlaySupport.popoverHint = popoverHint;
      await render(`
        <div style="padding: 160px 120px">
          <button id="a">A</button>
          <button id="b">B</button>
          <san-tooltip id="ta" for="a" show-delay="0">A hint</san-tooltip>
          <san-tooltip id="tb" for="b" show-delay="0">B hint</san-tooltip>
        </div>
      `);
      const first = byId<SanTooltip>("ta");
      const second = byId<SanTooltip>("tb");
      await showNow(first);
      await showNow(second);
      expect(first.open).toBe(false);
      expect(second.open).toBe(true);
    });
  }
});

describe("san-tooltip: accessible description (S4)", () => {
  it("appends its id to a native trigger's aria-describedby", async () => {
    await render(`
      <div>
        <span id="extra">Extra</span>
        <button id="save" aria-describedby="extra">Save</button>
        <san-tooltip for="save">Save changes</san-tooltip>
      </div>
    `);
    const tooltip = tooltipIn(document);
    expect(tooltip.id).toMatch(/^san-tooltip-\d+$/);
    expect(byId("save").getAttribute("aria-describedby")).toBe(`extra ${tooltip.id}`);
    expect(await axNodes(["button"])).toEqual([
      expect.objectContaining({ name: "Save", description: "Extra Save changes" }),
    ]);
    tooltip.remove();
    await settle();
    expect(byId("save").getAttribute("aria-describedby")).toBe("extra");
  });

  it("keeps an author id on the tooltip", async () => {
    await render(`
      <div>
        <button id="save">Save</button>
        <san-tooltip id="save-tip" for="save">Save changes</san-tooltip>
      </div>
    `);
    expect(byId("save").getAttribute("aria-describedby")).toBe("save-tip");
  });

  for (const elementReflection of [true, false]) {
    const mode = elementReflection ? "element reflection" : "mirror fallback";

    it(`describes the inner control of san-icon-button (${mode})`, async () => {
      descriptionSupport.elementReflection = elementReflection;
      await render(`
        <div>
          <san-icon-button id="save" label="Save">S</san-icon-button>
          <san-tooltip for="save">Save changes (Ctrl+S)</san-tooltip>
        </div>
      `);
      expect(await axNodes(["button"])).toEqual([
        expect.objectContaining({ name: "Save", description: "Save changes (Ctrl+S)" }),
      ]);
      expect(byId("save").hasAttribute("aria-describedby")).toBe(false);
    });

    it(`describes san-button and san-toggle-button (${mode})`, async () => {
      descriptionSupport.elementReflection = elementReflection;
      await render(`
        <div>
          <san-button id="send">Send</san-button>
          <san-tooltip for="send">Send now</san-tooltip>
          <san-toggle-button id="bold">Bold</san-toggle-button>
          <san-tooltip for="bold">Ctrl+B</san-tooltip>
        </div>
      `);
      const nodes = (await axNodes(["button"])).map(({ name, description }) => ({
        name,
        description,
      }));
      expect(nodes).toEqual(
        expect.arrayContaining([
          { name: "Send", description: "Send now" },
          { name: "Bold", description: "Ctrl+B" },
        ]),
      );
    });

    it(`follows tooltip text changes and removal (${mode})`, async () => {
      descriptionSupport.elementReflection = elementReflection;
      await render(`
        <div>
          <san-icon-button id="save" label="Save">S</san-icon-button>
          <san-tooltip for="save">Save changes</san-tooltip>
        </div>
      `);
      const tooltip = tooltipIn(document);
      tooltip.textContent = "Save all";
      await settle();
      expect(await axNodes(["button"])).toEqual([
        expect.objectContaining({ description: "Save all" }),
      ]);
      tooltip.remove();
      await settle();
      expect(await axNodes(["button"])).toEqual([expect.objectContaining({ description: "" })]);
    });
  }

  it("leaves buttons without a tooltip undescribed", async () => {
    await render(`<san-button>Plain</san-button>`);
    expect(await axNodes(["button"])).toEqual([
      expect.objectContaining({ name: "Plain", description: "" }),
    ]);
  });

  it("is axe-clean while open", async () => {
    const root = await render(`
      <div style="padding: 160px 120px">
        <san-icon-button id="save" label="Save">S</san-icon-button>
        <san-tooltip for="save" show-delay="0">Save changes</san-tooltip>
      </div>
    `);
    await showNow(tooltipIn(root));
    await expectAccessible(root);
  });
});

describe("san-tooltip: placement (S5)", () => {
  const OFFSET = 8;
  const CENTERED = `
    <div style="padding: 200px 160px">
      <button id="save" style="inline-size: 40px; block-size: 32px">S</button>
      <san-tooltip for="save" show-delay="0">Save</san-tooltip>
    </div>
  `;

  for (const anchorPositioning of [true, false]) {
    const mode = anchorPositioning ? "anchor positioning" : "JS fallback";

    it(`places the tooltip on each side, centered with the offset (${mode})`, async () => {
      overlaySupport.anchorPositioning = anchorPositioning;
      const root = await render(CENTERED);
      const tooltip = tooltipIn(root);
      const trigger = rect(byId("save"));
      const centerX = trigger.left + trigger.width / 2;
      const centerY = trigger.top + trigger.height / 2;

      await showNow(tooltip);
      let box = rect(tooltip);
      expect(box.bottom).toBeCloseTo(trigger.top - OFFSET, 0);
      expect(box.left + box.width / 2).toBeCloseTo(centerX, 0);

      tooltip.hide();
      tooltip.placement = "bottom";
      await showNow(tooltip);
      box = rect(tooltip);
      expect(box.top).toBeCloseTo(trigger.bottom + OFFSET, 0);
      expect(box.left + box.width / 2).toBeCloseTo(centerX, 0);

      tooltip.hide();
      tooltip.placement = "start";
      await showNow(tooltip);
      box = rect(tooltip);
      expect(box.right).toBeCloseTo(trigger.left - OFFSET, 0);
      expect(box.top + box.height / 2).toBeCloseTo(centerY, 0);

      tooltip.hide();
      tooltip.placement = "end";
      await showNow(tooltip);
      box = rect(tooltip);
      expect(box.left).toBeCloseTo(trigger.right + OFFSET, 0);
    });

    it(`resolves start and end against the trigger direction (${mode})`, async () => {
      overlaySupport.anchorPositioning = anchorPositioning;
      const root = await render(`
        <div dir="rtl" style="padding: 200px 160px">
          <button id="save" style="inline-size: 40px">S</button>
          <san-tooltip for="save" placement="start" show-delay="0">Save</san-tooltip>
        </div>
      `);
      await showNow(tooltipIn(root));
      expect(rect(tooltipIn(root)).left).toBeCloseTo(rect(byId("save")).right + OFFSET, 0);
    });

    it(`flips to the opposite side when it does not fit (${mode})`, async () => {
      overlaySupport.anchorPositioning = anchorPositioning;
      const root = await render(`
        <div style="padding: 4px 160px">
          <button id="save">S</button>
          <san-tooltip for="save" show-delay="0">Save</san-tooltip>
        </div>
      `);
      await showNow(tooltipIn(root));
      expect(rect(tooltipIn(root)).top).toBeCloseTo(rect(byId("save")).bottom + OFFSET, 0);
    });
  }

  it("follows the trigger on scroll in the JS fallback", async () => {
    overlaySupport.anchorPositioning = false;
    const root = await render(`
      <div style="padding: 200px 160px 2000px">
        <button id="save">S</button>
        <san-tooltip for="save" show-delay="0">Save</san-tooltip>
      </div>
    `);
    const tooltip = tooltipIn(root);
    await showNow(tooltip);
    window.scrollBy(0, 60);
    await settle();
    expect(rect(tooltip).bottom).toBeCloseTo(rect(byId("save")).top - OFFSET, 0);
    window.scrollTo(0, 0);
  });

  it("restores the trigger's own anchor-name when disconnected", async () => {
    overlaySupport.anchorPositioning = true;
    const root = await render(`
      <div style="padding: 200px 160px">
        <button id="save" style="anchor-name: --mine">S</button>
        <san-tooltip for="save" show-delay="0">Save</san-tooltip>
      </div>
    `);
    await showNow(tooltipIn(root));
    expect(byId("save").style.getPropertyValue("anchor-name")).toMatch(/^--mine, --san-tooltip-/);
    tooltipIn(root).remove();
    await settle();
    expect(byId("save").style.getPropertyValue("anchor-name")).toBe("--mine");
  });
});

describe("san-tooltip: visuals and motion (S6)", () => {
  it("uses the inverse surface, inverse text and small radius by default", async () => {
    const root = await render(BASIC);
    const tooltip = tooltipIn(root);
    await showNow(tooltip);
    const style = getComputedStyle(tooltip);
    expect(style.backgroundColor).toBe(
      resolvedColor("background-color", "var(--san-surface-inverse)"),
    );
    expect(style.color).toBe(resolvedColor("color", "var(--san-text-inverse)"));
    expect(style.borderTopLeftRadius).toBe("4px");
    expect(style.maxInlineSize).toBe("320px");
    expect(style.fontSize).toBe("14px");
  });

  it("honors the tier-5 custom properties", async () => {
    const root = await render(BASIC);
    const tooltip = tooltipIn(root);
    tooltip.style.setProperty("--san-tooltip-background", "rgb(255, 0, 0)");
    tooltip.style.setProperty("--san-tooltip-color", "rgb(0, 0, 255)");
    tooltip.style.setProperty("--san-tooltip-radius", "2px");
    tooltip.style.setProperty("--san-tooltip-max-width", "100px");
    await showNow(tooltip);
    const style = getComputedStyle(tooltip);
    expect(style.backgroundColor).toBe("rgb(255, 0, 0)");
    expect(style.color).toBe("rgb(0, 0, 255)");
    expect(style.borderTopLeftRadius).toBe("2px");
    expect(style.maxInlineSize).toBe("100px");
  });

  it("fades opacity only, with discrete display and overlay", async () => {
    const root = await render(BASIC);
    const style = getComputedStyle(tooltipIn(root));
    expect(style.transitionProperty).toBe("opacity, display, overlay");
    expect(style.transitionBehavior).toContain("allow-discrete");
  });

  it("keeps the same fade under reduced motion", async () => {
    await emulateMedia({ reducedMotion: "reduce" });
    const root = await render(BASIC);
    expect(getComputedStyle(tooltipIn(root)).transitionProperty).toBe("opacity, display, overlay");
  });

  it("keeps its geometry while fading in and out, so nothing snaps at the end", async () => {
    const root = await render(BASIC);
    const tooltip = tooltipIn(root);
    await showNow(tooltip);
    const final = rect(tooltip).toJSON();
    tooltip.hide();
    finishTransitions(tooltip);
    await settle();
    tooltip.show();
    await wait(40);
    expect(Number(getComputedStyle(tooltip).opacity)).toBeLessThan(1);
    expect(rect(tooltip).toJSON()).toEqual(final);
    finishTransitions(tooltip);
    tooltip.hide();
    await wait(40);
    expect(Number(getComputedStyle(tooltip).opacity)).toBeLessThan(1);
    expect(rect(tooltip).toJSON()).toEqual(final);
  });

  it("centers and balances wrapped text, leaving no one-sided gap", async () => {
    const root = await render(`
      <div style="padding: 200px 40px">
        <button id="save">S</button>
        <san-tooltip for="save" show-delay="0">
          Publishing makes this draft visible to everyone in the workspace, including guests
        </san-tooltip>
      </div>
    `);
    const tooltip = tooltipIn(root);
    await showNow(tooltip);
    const style = getComputedStyle(tooltip);
    expect(style.textAlign).toBe("center");
    expect(style.textWrapStyle).toBe("balance");

    const range = document.createRange();
    range.selectNodeContents(tooltip);
    const lines = [...range.getClientRects()];
    expect(lines.length).toBeGreaterThan(1);
    const box = rect(tooltip);
    const padding = Number.parseFloat(style.paddingLeft);
    const leftGap = Math.min(...lines.map((line) => line.left)) - (box.left + padding);
    const rightGap = box.right - padding - Math.max(...lines.map((line) => line.right));
    expect(Math.abs(leftGap - rightGap)).toBeLessThanOrEqual(1);
  });

  it("uses system colors with a visible border in forced colors", async () => {
    await emulateMedia({ forcedColors: "active" });
    const root = await render(BASIC);
    const tooltip = tooltipIn(root);
    await showNow(tooltip);
    const style = getComputedStyle(tooltip);
    expect(style.borderTopStyle).toBe("solid");
    expect(style.borderTopColor).toBe(resolvedColor("color", "CanvasText"));
  });
});
