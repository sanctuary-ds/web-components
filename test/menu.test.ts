import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import "../src/components/button/register.js";
import "../src/components/dialog/register.js";
import "../src/components/icon-button/register.js";
import "../src/components/menu/register.js";
import "../src/components/toggle-button/register.js";
import { SanButton } from "../src/components/button/index.js";
import type { SanDialog } from "../src/components/dialog/index.js";
import { type MenuSelectDetail, SanMenu } from "../src/components/menu/index.js";
import { SanMenuItem } from "../src/components/menu-item/index.js";
import { SanMenuSeparator } from "../src/components/menu-separator/index.js";
import {
  SanMenu as RootSanMenu,
  SanMenuItem as RootSanMenuItem,
  SanMenuSeparator as RootSanMenuSeparator,
} from "../src/index.js";
import { overlaySupport } from "../src/internal/overlay/support.js";
import { expectAccessible } from "./helpers/a11y.js";
import { axNodes } from "./helpers/ax.js";
import { emulateMedia } from "./helpers/media.js";
import { mouseClick, mouseHover, mousePress, mouseReset } from "./helpers/mouse.js";

const SUPPORT = { ...overlaySupport };

const ITEMS = `
  <san-menu-item value="edit">Edit</san-menu-item>
  <san-menu-item value="duplicate">Duplicate</san-menu-item>
  <san-menu-separator></san-menu-separator>
  <san-menu-item value="archive" disabled>Archive</san-menu-item>
  <san-menu-item value="delete">Delete</san-menu-item>
`;

const BASIC = `
  <div style="padding: 40px 120px">
    <button id="actions">Actions</button>
    <san-menu for="actions">${ITEMS}</san-menu>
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
  for (const element of document.querySelectorAll("san-menu, san-menu-item, san-button")) {
    await (element as SanMenu).updateComplete;
  }
  await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
}

function menuIn(root: ParentNode = document, selector = "san-menu"): SanMenu {
  const menu = root.querySelector<SanMenu>(selector);
  if (!menu) {
    throw new Error(`Expected ${selector}`);
  }
  return menu;
}

function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`Expected #${id}`);
  }
  return element as T;
}

function itemNamed(menu: SanMenu, text: string): SanMenuItem {
  const item = [...menu.querySelectorAll<SanMenuItem>("san-menu-item")].find(
    (candidate) => candidate.textContent?.trim() === text,
  );
  if (!item) {
    throw new Error(`Expected item ${text}`);
  }
  return item;
}

function focusedItemText(): string | null {
  const active = document.activeElement;
  return active instanceof SanMenuItem ? (active.textContent?.trim() ?? "") : null;
}

function center(element: Element): { x: number; y: number } {
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

async function clickElement(element: Element): Promise<void> {
  const { x, y } = center(element);
  await mouseClick(x, y);
  await settle();
}

async function openWithKeyboard(trigger: HTMLElement, key = "{Enter}"): Promise<void> {
  trigger.focus();
  await userEvent.keyboard(key);
  await settle();
}

function recordSelects(menu: SanMenu): CustomEvent<MenuSelectDetail>[] {
  const events: CustomEvent<MenuSelectDetail>[] = [];
  menu.addEventListener("select", (event) => events.push(event as CustomEvent<MenuSelectDetail>));
  return events;
}

afterEach(async () => {
  Object.assign(overlaySupport, SUPPORT);
  await mouseReset();
  await emulateMedia({ forcedColors: null });
  for (const menu of document.querySelectorAll<SanMenu>("san-menu")) {
    menu.hide();
  }
  document.body.replaceChildren();
});

describe("exports", () => {
  it("exposes the classes from the subpaths and the package root", () => {
    expect(RootSanMenu).toBe(SanMenu);
    expect(RootSanMenuItem).toBe(SanMenuItem);
    expect(RootSanMenuSeparator).toBe(SanMenuSeparator);
    expect(customElements.get("san-menu")).toBe(SanMenu);
    expect(customElements.get("san-menu-item")).toBe(SanMenuItem);
    expect(customElements.get("san-menu-separator")).toBe(SanMenuSeparator);
  });
});

describe("S1 association", () => {
  it("resolves the trigger by id and wires the menu button ARIA", async () => {
    await render(BASIC);
    const menu = menuIn();
    const trigger = byId("actions");

    expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(menu.id).not.toBe("");
    expect(trigger.getAttribute("aria-controls")).toBe(menu.id);
  });

  it("prefers the anchor property over for", async () => {
    await render(`
      <button id="actions">Actions</button>
      <button id="other">Other</button>
      <san-menu for="actions">${ITEMS}</san-menu>
    `);
    const menu = menuIn();
    menu.anchor = byId("other");
    await settle();

    expect(byId("actions").hasAttribute("aria-haspopup")).toBe(false);
    expect(byId("other").getAttribute("aria-haspopup")).toBe("menu");

    await clickElement(byId("other"));
    expect(menu.open).toBe(true);
  });

  it("stays inert without a trigger", async () => {
    await render(`<san-menu for="missing">${ITEMS}</san-menu>`);
    const menu = menuIn();

    expect(() => menu.show()).not.toThrow();
    expect(menu.open).toBe(false);
  });

  it("removes listeners and ARIA from the previous trigger on re-association and removal", async () => {
    await render(`
      <button id="actions" aria-controls="keep">Actions</button>
      <button id="other">Other</button>
      <span id="keep"></span>
      <san-menu for="actions">${ITEMS}</san-menu>
    `);
    const menu = menuIn();
    const first = byId("actions");
    expect(first.getAttribute("aria-controls")).toBe(`keep ${menu.id}`);

    menu.for = "other";
    await settle();
    expect(first.hasAttribute("aria-haspopup")).toBe(false);
    expect(first.hasAttribute("aria-expanded")).toBe(false);
    expect(first.getAttribute("aria-controls")).toBe("keep");
    await clickElement(first);
    expect(menu.open).toBe(false);

    const other = byId("other");
    menu.remove();
    expect(other.hasAttribute("aria-haspopup")).toBe(false);
    expect(other.hasAttribute("aria-controls")).toBe(false);
  });

  it("associates with a matching trigger inserted after the menu connects", async () => {
    await render(`<san-menu for="late">${ITEMS}</san-menu>`);
    const menu = menuIn();
    expect(menu.open).toBe(false);

    const trigger = document.createElement("button");
    trigger.id = "late";
    trigger.textContent = "Late";
    document.body.append(trigger);
    await settle();

    expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(trigger.getAttribute("aria-controls")).toBe(menu.id);

    await clickElement(trigger);
    expect(menu.open).toBe(true);
  });

  it("closes and clears trigger ARIA when the trigger is removed while open", async () => {
    await render(BASIC);
    const menu = menuIn();
    const trigger = byId("actions");
    await clickElement(trigger);
    expect(menu.open).toBe(true);

    trigger.remove();
    await settle();

    expect(menu.open).toBe(false);
    expect(trigger.hasAttribute("aria-haspopup")).toBe(false);
    expect(trigger.hasAttribute("aria-expanded")).toBe(false);
    expect(trigger.hasAttribute("aria-controls")).toBe(false);
  });

  it("rebinds cleanly when the trigger is replaced by another element with the same id", async () => {
    await render(BASIC);
    const menu = menuIn();
    const first = byId("actions");
    await clickElement(first);
    expect(menu.open).toBe(true);

    const second = document.createElement("button");
    second.id = "actions";
    second.textContent = "Actions v2";
    first.replaceWith(second);
    await settle();

    expect(menu.open).toBe(false);
    expect(first.hasAttribute("aria-haspopup")).toBe(false);
    expect(first.hasAttribute("aria-expanded")).toBe(false);
    expect(first.hasAttribute("aria-controls")).toBe(false);
    expect(second.getAttribute("aria-haspopup")).toBe("menu");
    expect(second.getAttribute("aria-expanded")).toBe("false");
    expect(second.getAttribute("aria-controls")).toBe(menu.id);

    await clickElement(second);
    expect(menu.open).toBe(true);
  });

  it("re-resolves when an element's id changes to or from for", async () => {
    await render(`
      <button id="other">Actions</button>
      <san-menu for="target">${ITEMS}</san-menu>
    `);
    const menu = menuIn();
    const button = byId("other");
    expect(button.hasAttribute("aria-haspopup")).toBe(false);

    button.id = "target";
    await settle();
    expect(button.getAttribute("aria-haspopup")).toBe("menu");
    expect(button.getAttribute("aria-controls")).toBe(menu.id);

    menu.show();
    await settle();
    expect(menu.open).toBe(true);

    button.id = "renamed";
    await settle();
    expect(menu.open).toBe(false);
    expect(button.hasAttribute("aria-haspopup")).toBe(false);
    expect(button.hasAttribute("aria-expanded")).toBe(false);
    expect(button.hasAttribute("aria-controls")).toBe(false);
  });

  it("re-resolves dynamically inside a ShadowRoot", async () => {
    const host = document.createElement("div");
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `<san-menu for="shadow-actions">${ITEMS}</san-menu>`;
    document.body.append(host);
    await settle();

    const menu = menuIn(shadow);
    const button = document.createElement("button");
    button.id = "shadow-actions";
    button.textContent = "Shadow actions";
    shadow.prepend(button);
    await settle();

    expect(button.getAttribute("aria-haspopup")).toBe("menu");
    expect(button.getAttribute("aria-controls")).toBe(menu.id);

    menu.show();
    await settle();
    expect(menu.open).toBe(true);
  });
});

describe("S5 popover and keyboard", () => {
  it("is an auto popover exposed as a menu of menu items and a separator", async () => {
    await render(BASIC);
    const menu = menuIn();
    menu.show();
    await settle();

    expect(menu.getAttribute("popover")).toBe("auto");
    const nodes = await axNodes(["menu", "menuitem", "separator"]);
    expect(nodes.map(({ role, name, disabled }) => ({ role, name, disabled }))).toEqual([
      { role: "menu", name: "", disabled: false },
      { role: "menuitem", name: "Edit", disabled: false },
      { role: "menuitem", name: "Duplicate", disabled: false },
      { role: "separator", name: "", disabled: false },
      { role: "menuitem", name: "Archive", disabled: true },
      { role: "menuitem", name: "Delete", disabled: false },
    ]);
  });

  it("toggles with the pointer and focuses the first item", async () => {
    await render(BASIC);
    const menu = menuIn();
    const trigger = byId("actions");

    await clickElement(trigger);
    expect(menu.open).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(focusedItemText()).toBe("Edit");

    await clickElement(trigger);
    expect(menu.open).toBe(false);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });

  it("opens on Enter, Space and ArrowDown on the first item, and on ArrowUp on the last", async () => {
    await render(BASIC);
    const menu = menuIn();
    const trigger = byId("actions");

    for (const key of ["{Enter}", " ", "{ArrowDown}"]) {
      await openWithKeyboard(trigger, key);
      expect(menu.open, key).toBe(true);
      expect(focusedItemText(), key).toBe("Edit");
      menu.hide();
      await settle();
    }

    await openWithKeyboard(trigger, "{ArrowUp}");
    expect(menu.open).toBe(true);
    expect(focusedItemText()).toBe("Delete");
  });

  it("moves with arrows, skipping disabled items and wrapping, plus Home/End", async () => {
    await render(BASIC);
    await openWithKeyboard(byId("actions"));

    await userEvent.keyboard("{ArrowDown}");
    expect(focusedItemText()).toBe("Duplicate");
    await userEvent.keyboard("{ArrowDown}");
    expect(focusedItemText()).toBe("Delete");
    await userEvent.keyboard("{ArrowDown}");
    expect(focusedItemText()).toBe("Edit");
    await userEvent.keyboard("{ArrowUp}");
    expect(focusedItemText()).toBe("Delete");
    await userEvent.keyboard("{Home}");
    expect(focusedItemText()).toBe("Edit");
    await userEvent.keyboard("{End}");
    expect(focusedItemText()).toBe("Delete");
  });

  it("supports first-character typeahead", async () => {
    await render(BASIC);
    await openWithKeyboard(byId("actions"));

    await userEvent.keyboard("d");
    expect(focusedItemText()).toBe("Duplicate");
    await userEvent.keyboard("d");
    expect(focusedItemText()).toBe("Delete");
  });

  it("closes on Escape and returns focus to the trigger", async () => {
    await render(BASIC);
    const menu = menuIn();
    const trigger = byId("actions");
    await openWithKeyboard(trigger);

    await userEvent.keyboard("{Escape}");
    await settle();

    expect(menu.open).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it("closes on Escape without closing an enclosing san-dialog", async () => {
    await render(`
      <san-dialog heading="Edit">
        <button id="actions">Actions</button>
        <san-menu for="actions">${ITEMS}</san-menu>
      </san-dialog>
    `);
    const dialog = document.querySelector<SanDialog>("san-dialog");
    if (!dialog) {
      throw new Error("Expected san-dialog");
    }
    dialog.show();
    await settle();
    const menu = menuIn(dialog);
    await openWithKeyboard(byId("actions"));
    expect(menu.open).toBe(true);

    await userEvent.keyboard("{Escape}");
    await settle();
    expect(menu.open).toBe(false);
    expect(dialog.open).toBe(true);
    expect(document.activeElement).toBe(byId("actions"));

    await userEvent.keyboard("{Escape}");
    await settle();
    expect(dialog.open).toBe(false);
  });

  it("closes on Tab and returns focus to the trigger", async () => {
    await render(BASIC);
    const menu = menuIn();
    const trigger = byId("actions");
    await openWithKeyboard(trigger);

    await userEvent.keyboard("{Tab}");
    await settle();

    expect(menu.open).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it("light-dismisses on an outside click without moving focus to the trigger", async () => {
    await render(`${BASIC}<button id="outside" style="margin-top: 300px">Outside</button>`);
    const menu = menuIn();
    await clickElement(byId("actions"));
    expect(menu.open).toBe(true);

    await clickElement(byId("outside"));

    expect(menu.open).toBe(false);
    expect(document.activeElement).toBe(byId("outside"));
  });

  it("exposes open, show(), hide(), toggle() and native toggle events", async () => {
    await render(BASIC);
    const menu = menuIn();
    const events: string[] = [];
    menu.addEventListener("beforetoggle", (event) =>
      events.push(`before:${(event as ToggleEvent).newState}`),
    );
    menu.addEventListener("toggle", (event) =>
      events.push(`toggle:${(event as ToggleEvent).newState}`),
    );

    menu.show();
    await settle();
    expect(menu.open).toBe(true);
    menu.toggle();
    await settle();
    expect(menu.open).toBe(false);
    menu.toggle();
    await settle();
    expect(menu.open).toBe(true);
    menu.hide();
    await settle();
    expect(menu.open).toBe(false);
    expect(events).toEqual([
      "before:open",
      "toggle:open",
      "before:closed",
      "toggle:closed",
      "before:open",
      "toggle:open",
      "before:closed",
      "toggle:closed",
    ]);
  });

  it("keeps only one menu open at a time", async () => {
    await render(`
      <button id="first">First</button>
      <san-menu id="first-menu" for="first">${ITEMS}</san-menu>
      <button id="second">Second</button>
      <san-menu id="second-menu" for="second">${ITEMS}</san-menu>
    `);
    const first = menuIn(document, "#first-menu");
    const second = menuIn(document, "#second-menu");

    first.show();
    second.show();
    await settle();

    expect(first.open).toBe(false);
    expect(second.open).toBe(true);
    expect(byId("first").getAttribute("aria-expanded")).toBe("false");
  });
});

describe("S6 activation", () => {
  it("dispatches a cancelable select with the item and value, then closes and refocuses the trigger", async () => {
    await render(BASIC);
    const menu = menuIn();
    const events = recordSelects(menu);
    await clickElement(byId("actions"));

    await clickElement(itemNamed(menu, "Duplicate"));

    expect(events).toHaveLength(1);
    expect(events[0]?.cancelable).toBe(true);
    expect(events[0]?.bubbles).toBe(true);
    expect(events[0]?.detail).toEqual({ item: itemNamed(menu, "Duplicate"), value: "duplicate" });
    expect(menu.open).toBe(false);
    expect(document.activeElement).toBe(byId("actions"));
  });

  it("activates the focused item with Enter and Space", async () => {
    await render(BASIC);
    const menu = menuIn();
    const events = recordSelects(menu);

    await openWithKeyboard(byId("actions"));
    await userEvent.keyboard("{Enter}");
    await settle();
    await openWithKeyboard(byId("actions"));
    await userEvent.keyboard("{ArrowDown}");
    await userEvent.keyboard(" ");
    await settle();

    expect(events.map((event) => event.detail.value)).toEqual(["edit", "duplicate"]);
    expect(menu.open).toBe(false);
  });

  it("stays open when select is canceled", async () => {
    await render(BASIC);
    const menu = menuIn();
    menu.addEventListener("select", (event) => event.preventDefault());
    await openWithKeyboard(byId("actions"));

    await userEvent.keyboard("{Enter}");
    await settle();

    expect(menu.open).toBe(true);
    expect(focusedItemText()).toBe("Edit");
  });

  it("never selects a disabled item", async () => {
    await render(BASIC);
    const menu = menuIn();
    const events = recordSelects(menu);
    await clickElement(byId("actions"));

    await clickElement(itemNamed(menu, "Archive"));

    expect(events).toEqual([]);
    expect(menu.open).toBe(true);
  });

  it("highlights the focused item, and moves focus to the item under the pointer", async () => {
    await render(BASIC);
    const menu = menuIn();
    await openWithKeyboard(byId("actions"));
    const edit = itemNamed(menu, "Edit");
    const remove = itemNamed(menu, "Delete");

    expect(edit.matches(":state(highlighted)")).toBe(true);

    await mouseHover(remove);
    await settle();
    expect(focusedItemText()).toBe("Delete");
    expect(remove.matches(":state(highlighted)")).toBe(true);
    expect(edit.matches(":state(highlighted)")).toBe(false);

    await mouseHover(itemNamed(menu, "Archive"));
    await settle();
    expect(focusedItemText()).toBe("Delete");
  });
});

describe("S7 trigger ARIA on Sanctuary buttons", () => {
  for (const [tag, content] of [
    ["san-button", "Actions"],
    ["san-icon-button", ""],
    ["san-toggle-button", "Actions"],
  ] as const) {
    it(`exposes haspopup and expanded on the inner control of <${tag}>`, async () => {
      await render(`
        <${tag} id="actions" label="Actions">${content}</${tag}>
        <san-menu for="actions">${ITEMS}</san-menu>
      `);
      const menu = menuIn();

      const closed = (await axNodes(["button"])).find((node) => node.name === "Actions");
      expect(closed?.haspopup).toBe("menu");
      expect(closed?.expanded).toBe("false");

      menu.show();
      await settle();
      const opened = (await axNodes(["button"])).find((node) => node.name === "Actions");
      expect(opened?.expanded).toBe("true");
      expect(byId("actions").hasAttribute("aria-haspopup")).toBe(false);

      menu.remove();
      await settle();
      const released = (await axNodes(["button"])).find((node) => node.name === "Actions");
      expect(released?.haspopup ?? null).toBeNull();
      expect(released?.expanded ?? null).toBeNull();
    });
  }

  it("opens from a san-button with the keyboard", async () => {
    await render(`
      <san-button id="actions">Actions</san-button>
      <san-menu for="actions">${ITEMS}</san-menu>
    `);
    const menu = menuIn();

    await openWithKeyboard(byId("actions"), "{ArrowDown}");
    expect(menu.open).toBe(true);
    expect(focusedItemText()).toBe("Edit");

    await userEvent.keyboard("{Escape}");
    await settle();
    expect(menu.open).toBe(false);
  });
});

describe("S3 placement", () => {
  for (const anchored of [true, false]) {
    describe(anchored ? "CSS Anchor Positioning" : "JS fallback", () => {
      it("defaults to bottom-start, aligned with the trigger's start edge", async () => {
        if (anchored && !SUPPORT.anchorPositioning) {
          return;
        }
        overlaySupport.anchorPositioning = anchored;
        await render(BASIC);
        const menu = menuIn();
        menu.show();
        await settle();

        const trigger = byId("actions").getBoundingClientRect();
        const rect = menu.getBoundingClientRect();
        expect(menu.placement).toBe("bottom-start");
        expect(menu.getAttribute("placement")).toBe("bottom-start");
        expect(Math.round(rect.left)).toBe(Math.round(trigger.left));
        expect(rect.top).toBeGreaterThan(trigger.bottom);
      });

      it("aligns the end edges with bottom-end", async () => {
        if (anchored && !SUPPORT.anchorPositioning) {
          return;
        }
        overlaySupport.anchorPositioning = anchored;
        await render(`
          <div style="padding: 40px 40px 40px 300px">
            <button id="actions">Actions</button>
            <san-menu for="actions" placement="bottom-end">${ITEMS}</san-menu>
          </div>
        `);
        const menu = menuIn();
        menu.show();
        await settle();

        const trigger = byId("actions").getBoundingClientRect();
        expect(Math.round(menu.getBoundingClientRect().right)).toBe(Math.round(trigger.right));
      });

      it("flips to the top when the bottom does not fit", async () => {
        if (anchored && !SUPPORT.anchorPositioning) {
          return;
        }
        overlaySupport.anchorPositioning = anchored;
        await render(`
          <button id="actions" style="position: fixed; left: 40px; bottom: 8px">Actions</button>
          <san-menu for="actions">${ITEMS}</san-menu>
        `);
        const menu = menuIn();
        menu.show();
        await settle();

        const trigger = byId("actions").getBoundingClientRect();
        expect(menu.getBoundingClientRect().bottom).toBeLessThanOrEqual(trigger.top);
      });
    });
  }
});

describe("S5-S6 keyboard and focus resilience", () => {
  it("opens on Enter after a press on the trigger released elsewhere", async () => {
    await render(BASIC);
    const menu = menuIn();
    const trigger = byId("actions");
    menu.show();
    await settle();

    await mousePress(trigger);
    await mouseReset();
    await settle();
    expect(menu.open).toBe(false);

    await openWithKeyboard(trigger);
    await settle();
    expect(menu.open).toBe(true);
    expect(document.activeElement).toBe(itemNamed(menu, "Edit"));
  });

  it("moves focus to the next enabled item when the focused item becomes disabled", async () => {
    await render(BASIC);
    const menu = menuIn();
    menu.show();
    await settle();
    const edit = itemNamed(menu, "Edit");
    expect(document.activeElement).toBe(edit);

    edit.disabled = true;
    await settle();
    expect(menu.open).toBe(true);
    expect(document.activeElement).toBe(itemNamed(menu, "Duplicate"));

    await userEvent.keyboard("{ArrowDown}");
    expect(document.activeElement).toBe(itemNamed(menu, "Delete"));
  });

  it("moves focus to the previous enabled item when the last one becomes disabled", async () => {
    await render(BASIC);
    const menu = menuIn();
    menu.show();
    await settle();
    await userEvent.keyboard("{ArrowUp}");
    const last = itemNamed(menu, "Delete");
    expect(document.activeElement).toBe(last);

    last.disabled = true;
    await settle();
    expect(menu.open).toBe(true);
    expect(document.activeElement).toBe(itemNamed(menu, "Duplicate"));
  });

  it("closes and returns focus to the trigger when no enabled item remains", async () => {
    await render(`
      <button id="actions">Actions</button>
      <san-menu for="actions"><san-menu-item>Only</san-menu-item></san-menu>
    `);
    const menu = menuIn();
    menu.show();
    await settle();

    itemNamed(menu, "Only").disabled = true;
    await settle();
    expect(menu.open).toBe(false);
    expect(document.activeElement).toBe(byId("actions"));
  });
});

describe("S5-S6 focused item removal and replacement", () => {
  it("moves focus to the enabled item that takes the removed item's position", async () => {
    await render(BASIC);
    const menu = menuIn();
    menu.show();
    await settle();
    const edit = itemNamed(menu, "Edit");
    expect(document.activeElement).toBe(edit);

    edit.remove();
    await settle();
    expect(menu.open).toBe(true);
    expect(document.activeElement).toBe(itemNamed(menu, "Duplicate"));
  });

  it("moves focus to the previous enabled item when the removed one was last", async () => {
    await render(BASIC);
    const menu = menuIn();
    menu.show();
    await settle();
    await userEvent.keyboard("{End}");
    const last = itemNamed(menu, "Delete");
    expect(document.activeElement).toBe(last);

    last.remove();
    await settle();
    expect(menu.open).toBe(true);
    expect(document.activeElement).toBe(itemNamed(menu, "Duplicate"));
  });

  it("moves focus to the replacement of the focused item", async () => {
    await render(BASIC);
    const menu = menuIn();
    menu.show();
    await settle();
    const replacement = document.createElement("san-menu-item");
    replacement.textContent = "Copy";
    itemNamed(menu, "Edit").replaceWith(replacement);
    await settle();

    expect(menu.open).toBe(true);
    expect(document.activeElement).toBe(replacement);
  });

  it("closes and returns focus to the trigger when no enabled item remains", async () => {
    await render(`
      <button id="actions">Actions</button>
      <san-menu for="actions"><san-menu-item value="only">Only</san-menu-item></san-menu>
    `);
    const menu = menuIn();
    menu.show();
    await settle();

    itemNamed(menu, "Only").remove();
    await settle();
    expect(menu.open).toBe(false);
    expect(document.activeElement).toBe(byId("actions"));
  });
});

describe("S5 typeahead across reopening", () => {
  it("starts a fresh search when the menu reopens within the typeahead timeout", async () => {
    await render(BASIC);
    const menu = menuIn();
    menu.show();
    await settle();
    await userEvent.keyboard("d");
    expect(focusedItemText()).toBe("Duplicate");

    await userEvent.keyboard("{Escape}");
    await settle();
    menu.show();
    await settle();
    expect(focusedItemText()).toBe("Edit");

    // Without a reset the query would be "de" and jump to Delete.
    await userEvent.keyboard("e");
    expect(focusedItemText()).toBe("Edit");
  });
});

describe("S1 trigger upgraded after association", () => {
  let counter = 0;

  it("replaces host ARIA with the internal hook once the trigger upgrades, and cleans up", async () => {
    counter += 1;
    const tag = `test-late-button-${counter}`;
    await render(`
      <${tag} id="actions" label="Actions">Actions</${tag}>
      <san-menu for="actions">${ITEMS}</san-menu>
    `);
    const menu = menuIn();
    const trigger = byId("actions");
    expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(trigger.getAttribute("aria-controls")).toBe(menu.id);

    customElements.define(tag, class extends SanButton {});
    await settle();
    await (trigger as SanButton).updateComplete;

    expect(trigger.hasAttribute("aria-haspopup")).toBe(false);
    expect(trigger.hasAttribute("aria-expanded")).toBe(false);
    expect(trigger.hasAttribute("aria-controls")).toBe(false);
    const closed = (await axNodes(["button"])).find((node) => node.name === "Actions");
    expect(closed?.haspopup).toBe("menu");
    expect(closed?.expanded).toBe("false");

    menu.show();
    await settle();
    const opened = (await axNodes(["button"])).find((node) => node.name === "Actions");
    expect(opened?.expanded).toBe("true");
    expect(trigger.hasAttribute("aria-expanded")).toBe(false);

    menu.remove();
    await settle();
    const released = (await axNodes(["button"])).find((node) => node.name === "Actions");
    expect(released?.haspopup ?? null).toBeNull();
    expect(trigger.hasAttribute("aria-haspopup")).toBe(false);
  });

  it("removes the host ARIA it wrote when the menu is removed before the trigger upgrades", async () => {
    counter += 1;
    const tag = `test-late-button-${counter}`;
    await render(`
      <${tag} id="actions" aria-controls="keep">Actions</${tag}>
      <san-menu for="actions">${ITEMS}</san-menu>
    `);
    const menu = menuIn();
    const trigger = byId("actions");
    expect(trigger.getAttribute("aria-controls")).toBe(`keep ${menu.id}`);

    menu.remove();
    expect(trigger.hasAttribute("aria-haspopup")).toBe(false);
    expect(trigger.hasAttribute("aria-expanded")).toBe(false);
    expect(trigger.getAttribute("aria-controls")).toBe("keep");
  });
});

describe("S4 surface", () => {
  it("paints the raised stone surface with tier-5 overrides", async () => {
    await render(`
      ${BASIC}
      <div id="probe" style="background: var(--san-surface-raised-2); border-radius: var(--san-radius-md)"></div>
    `);
    const menu = menuIn();
    menu.show();
    await settle();
    const style = getComputedStyle(menu);
    const probe = getComputedStyle(byId("probe"));

    expect(style.backgroundColor).toBe(probe.backgroundColor);
    expect(style.borderTopLeftRadius).toBe(probe.borderTopLeftRadius);
    expect(style.boxShadow).not.toBe("none");
    expect(style.borderTopStyle).toBe("solid");

    menu.style.setProperty("--san-menu-background", "rgb(1, 2, 3)");
    expect(getComputedStyle(menu).backgroundColor).toBe("rgb(1, 2, 3)");
  });

  it("uses system colors in forced-colors mode", async () => {
    await render(`
      ${BASIC}
      <div id="probe" style="background: Canvas; border: 1px solid CanvasText"></div>
    `);
    const menu = menuIn();
    menu.show();
    await settle();
    await emulateMedia({ forcedColors: "active" });

    const style = getComputedStyle(menu);
    const probe = getComputedStyle(byId("probe"));
    expect(style.backgroundColor).toBe(probe.backgroundColor);
    expect(style.borderTopColor).toBe(probe.borderTopColor);
    expect(style.borderTopStyle).toBe("solid");
    expect(style.forcedColorAdjust).not.toBe("none");
    expect(style.boxShadow).toBe("none");
  });

  it("is axe-clean while open", async () => {
    const root = await render(BASIC);
    menuIn().show();
    await settle();

    await expectAccessible(root);
  });
});
