import { afterEach, beforeEach, describe, expect, it } from "vitest";
import "../src/components/button/register.js";
import "../src/components/chip/register.js";
import "../src/components/dialog/register.js";
import "../src/components/icon-button/register.js";
import "../src/components/tab/register.js";
import "../src/components/tab-panel/register.js";
import "../src/components/tabs/register.js";
import "../src/components/text-field/register.js";
import "../src/components/toggle-button/register.js";
import { emulateMedia } from "./helpers/media.js";
import { mouseHover, mousePress, mouseReset } from "./helpers/mouse.js";

/**
 * Characterization of the interaction state layers (hover / pressed) across the
 * components that share them. Each assertion reads the painted layer color and compares
 * it with the `--san-state-layer-*` token resolved against the element's own text color,
 * so the suite holds while the layer implementation moves to a shared module.
 */

const TRANSPARENT = "rgba(0, 0, 0, 0)";
type LayerToken = "hover" | "pressed";

let fixture: HTMLElement;

async function render<T extends HTMLElement>(markup: string): Promise<T> {
  fixture.innerHTML = markup.trim();
  const el = fixture.firstElementChild as T & { updateComplete?: Promise<unknown> };
  await el.updateComplete;
  for (const child of el.querySelectorAll<HTMLElement & { updateComplete?: Promise<unknown> }>(
    "*",
  )) {
    await child.updateComplete;
  }
  return el;
}

function inner(host: Element, selector: string): HTMLElement {
  const node = host.shadowRoot?.querySelector<HTMLElement>(selector);
  if (!node) {
    throw new Error(`Expected ${selector} in the shadow root of <${host.localName}>`);
  }
  return node;
}

/** Finishes pending transitions so computed colors are final. */
function settle(host: Element): void {
  void getComputedStyle(host).color;
  for (const animation of host.shadowRoot?.getAnimations() ?? []) {
    animation.finish();
  }
  for (const animation of host.getAnimations()) {
    animation.finish();
  }
}

/** Background painted by the `::before` state layer of `target`. */
function layer(target: Element): string {
  return getComputedStyle(target, "::before").backgroundColor;
}

/**
 * Tint painted by a small icon button: its `::before` layer when present, else its own
 * background (the pre-shared implementation painted the background directly).
 */
function tint(target: Element): string {
  const before = layer(target);
  return before === TRANSPARENT ? getComputedStyle(target).backgroundColor : before;
}

/** `--san-state-layer-<name>` resolved against the current text color of `target`. */
function token(target: Element, name: LayerToken, color = getComputedStyle(target).color): string {
  const probe = document.createElement("span");
  probe.style.color = color;
  probe.style.backgroundColor = `var(--san-state-layer-${name})`;
  document.body.append(probe);
  const value = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return value;
}

describe("state layer parity", () => {
  beforeEach(async () => {
    fixture = document.createElement("div");
    fixture.style.padding = "2rem";
    document.body.append(fixture);
    await emulateMedia({ reducedMotion: "reduce" });
  });

  afterEach(async () => {
    await mouseReset();
    await emulateMedia({ reducedMotion: null });
    fixture.remove();
  });

  describe("<san-tab>", () => {
    const TABS = `
      <san-tabs>
        <san-tab>One</san-tab>
        <san-tab>Two</san-tab>
        <san-tab disabled>Three</san-tab>
        <san-tab-panel>1</san-tab-panel>
        <san-tab-panel>2</san-tab-panel>
        <san-tab-panel>3</san-tab-panel>
      </san-tabs>`;

    async function tabs(): Promise<HTMLElement[]> {
      const root = await render(TABS);
      return [...root.querySelectorAll<HTMLElement>("san-tab")];
    }

    it("paints no layer at rest", async () => {
      const [, two] = await tabs();
      expect(two && layer(two)).toBe(TRANSPARENT);
    });

    it("paints the hover layer on hover, selected or not", async () => {
      const [one, two] = await tabs();
      if (!one || !two) throw new Error("Expected tabs");
      await mouseHover(two);
      settle(two);
      expect(layer(two)).toBe(token(two, "hover"));
      await mouseHover(one);
      settle(one);
      expect(layer(one)).toBe(token(one, "hover"));
    });

    it("paints the pressed layer while pressed", async () => {
      const [, two] = await tabs();
      if (!two) throw new Error("Expected tabs");
      await mousePress(two);
      settle(two);
      expect(layer(two)).toBe(token(two, "pressed"));
    });

    it("paints no layer on a hovered or pressed disabled tab", async () => {
      const [, , three] = await tabs();
      if (!three) throw new Error("Expected tabs");
      await mouseHover(three);
      settle(three);
      expect(layer(three)).toBe(TRANSPARENT);
      await mousePress(three);
      settle(three);
      expect(layer(three)).toBe(TRANSPARENT);
    });
  });

  describe("button family", () => {
    for (const variant of ["soft", "outlined", "ghost"]) {
      it(`paints the hover layer on a hovered ${variant} san-button`, async () => {
        const button = await render(`<san-button variant="${variant}">Save</san-button>`);
        const control = inner(button, ".control");
        expect(layer(control)).toBe(TRANSPARENT);
        await mouseHover(control);
        settle(button);
        expect(layer(control)).toBe(token(control, "hover"));
      });
    }

    it("paints no hover layer on a filled san-button", async () => {
      const button = await render(`<san-button>Save</san-button>`);
      const control = inner(button, ".control");
      await mouseHover(control);
      settle(button);
      expect(layer(control)).toBe(TRANSPARENT);
    });

    for (const variant of ["filled", "soft", "outlined", "ghost"]) {
      it(`paints the pressed layer on a pressed ${variant} san-button`, async () => {
        const button = await render(`<san-button variant="${variant}">Save</san-button>`);
        const control = inner(button, ".control");
        await mousePress(control);
        settle(button);
        expect(layer(control)).toBe(token(control, "pressed"));
      });
    }

    it("paints no layer on a disabled or loading san-button", async () => {
      for (const state of ["disabled", "loading"]) {
        const button = await render(`<san-button variant="soft" ${state}>Save</san-button>`);
        const control = inner(button, ".control");
        await mousePress(control);
        settle(button);
        expect(layer(control), state).toBe(TRANSPARENT);
        await mouseReset();
      }
    });

    it("paints the hover layer on a hovered ghost san-icon-button", async () => {
      const button = await render(
        `<san-icon-button variant="ghost" label="Close"><svg viewBox="0 0 20 20"></svg></san-icon-button>`,
      );
      const control = inner(button, ".control");
      await mouseHover(control);
      settle(button);
      expect(layer(control)).toBe(token(control, "hover"));
    });

    it("drops the hover layer, but keeps the pressed one, on a pressed san-toggle-button", async () => {
      const toggle = await render(`<san-toggle-button variant="outlined">Bold</san-toggle-button>`);
      const control = inner(toggle, ".control");
      await mouseHover(control);
      settle(toggle);
      expect(layer(control)).toBe(token(control, "hover"));

      (toggle as HTMLElement & { pressed: boolean }).pressed = true;
      await (toggle as HTMLElement & { updateComplete: Promise<unknown> }).updateComplete;
      settle(toggle);
      expect(layer(control)).toBe(TRANSPARENT);

      await mousePress(control);
      settle(toggle);
      expect(layer(control)).toBe(token(control, "pressed"));
    });
  });

  describe("<san-chip>", () => {
    it("paints the hover layer on a hovered outlined chip action", async () => {
      const chip = await render(`<san-chip selectable>Filter</san-chip>`);
      const action = inner(chip, ".action");
      expect(layer(action)).toBe(TRANSPARENT);
      await mouseHover(action);
      settle(chip);
      expect(layer(action)).toBe(token(action, "hover"));
    });

    it("paints no hover layer on a filled or selected chip action", async () => {
      for (const attrs of [`variant="filled"`, "selected"]) {
        const chip = await render(`<san-chip selectable ${attrs}>Filter</san-chip>`);
        const action = inner(chip, ".action");
        await mouseHover(action);
        settle(chip);
        expect(layer(action), attrs).toBe(TRANSPARENT);
        await mouseReset();
      }
    });

    it("paints the pressed layer on a pressed chip action, selected or not", async () => {
      for (const attrs of ["", "selected"]) {
        const chip = await render(`<san-chip selectable ${attrs}>Filter</san-chip>`);
        const action = inner(chip, ".action");
        await mousePress(action);
        settle(chip);
        expect(layer(action), attrs || "unselected").toBe(token(action, "pressed"));
        await mouseReset();
      }
    });

    it("paints no layer on a pressed disabled chip action", async () => {
      const chip = await render(`<san-chip selectable disabled>Filter</san-chip>`);
      const action = inner(chip, ".action");
      await mousePress(action);
      settle(chip);
      expect(layer(action)).toBe(TRANSPARENT);
    });

    it("tints the remove button on hover and press", async () => {
      const chip = await render(`<san-chip removable>Tag</san-chip>`);
      const remove = inner(chip, ".remove");
      expect(tint(remove)).toBe(TRANSPARENT);
      await mouseHover(remove);
      settle(chip);
      expect(tint(remove)).toBe(token(remove, "hover"));
      await mousePress(remove);
      settle(chip);
      expect(tint(remove)).toBe(token(remove, "pressed"));
    });
  });

  describe("<san-text-field> action button", () => {
    it("tints the clear button on hover and press", async () => {
      const field = await render(
        `<san-text-field label="Search" clearable value="abc"></san-text-field>`,
      );
      const clear = inner(field, "[part='clear-button']");
      expect(tint(clear)).toBe(TRANSPARENT);
      await mouseHover(clear);
      settle(field);
      expect(tint(clear)).toBe(token(clear, "hover"));
      await mousePress(clear);
      settle(field);
      expect(tint(clear)).toBe(token(clear, "pressed"));
    });
  });

  describe("<san-dialog> close button", () => {
    it("tints the close button on hover and press", async () => {
      const dialog = await render<HTMLElement & { show(): void; updateComplete: Promise<unknown> }>(
        `<san-dialog heading="Title"><p>Body</p></san-dialog>`,
      );
      dialog.show();
      await dialog.updateComplete;
      const close = inner(dialog, ".close");
      settle(dialog);
      expect(tint(close)).toBe(TRANSPARENT);
      await mouseHover(close);
      settle(dialog);
      expect(tint(close)).toBe(token(close, "hover"));
      await mousePress(close);
      settle(dialog);
      expect(tint(close)).toBe(token(close, "pressed"));
    });
  });
});
