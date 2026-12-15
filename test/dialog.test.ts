import { afterEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import "../src/components/dialog/register.js";
import { SanDialog } from "../src/components/dialog/index.js";
import { SanDialog as RootSanDialog } from "../src/index.js";
import { expectAccessible } from "./helpers/a11y.js";
import { axNodes } from "./helpers/ax.js";
import { emulateMedia } from "./helpers/media.js";
import { mouseClick } from "./helpers/mouse.js";

const FORM = `
  <san-dialog heading="Edit profile">
    <p>Update your public details.</p>
    <input aria-label="Display name" />
    <button slot="footer" data-dialog="close" value="cancel">Cancel</button>
    <button slot="footer" data-dialog="close" value="save">Save</button>
  </san-dialog>
`;

const DEFAULT_VIEWPORT = { width: 414, height: 896 };

async function render(markup: string, attrs: Record<string, string> = {}): Promise<SanDialog> {
  const wrapper = document.createElement("div");
  wrapper.innerHTML = markup.trim();
  const dialog = wrapper.firstElementChild as SanDialog;
  for (const [name, value] of Object.entries(attrs)) {
    dialog.setAttribute(name, value);
  }
  document.body.append(dialog);
  await settle(dialog);
  return dialog;
}

async function settle(dialog: SanDialog): Promise<void> {
  await dialog.updateComplete;
  await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
  await dialog.updateComplete;
}

function nativeDialog(dialog: SanDialog): HTMLDialogElement {
  const inner = dialog.shadowRoot?.querySelector("dialog");
  if (!inner) {
    throw new Error("Expected a native <dialog> in the shadow root");
  }
  return inner;
}

function part(dialog: SanDialog, name: string): HTMLElement | null {
  return dialog.shadowRoot?.querySelector<HTMLElement>(`[part~="${name}"]`) ?? null;
}

function record(target: EventTarget, types: string[]): Event[] {
  const events: Event[] = [];
  for (const type of types) {
    target.addEventListener(type, (event) => events.push(event));
  }
  return events;
}

function nextEvent(target: EventTarget, type: string, timeout = 2000): Promise<Event> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timed out waiting for "${type}"`)), timeout);
    target.addEventListener(
      type,
      (event) => {
        clearTimeout(timer);
        resolve(event);
      },
      { once: true },
    );
  });
}

async function openDialog(dialog: SanDialog): Promise<void> {
  dialog.show();
  await settle(dialog);
}

async function finishTransitions(dialog: SanDialog): Promise<void> {
  for (const animation of nativeDialog(dialog).getAnimations({ subtree: true })) {
    animation.finish();
  }
  await settle(dialog);
}

function types(events: Event[]): string[] {
  return events.map((event) => event.type);
}

afterEach(async () => {
  for (const dialog of document.querySelectorAll("san-dialog")) {
    if (dialog.open) {
      dialog.close();
    }
  }
  await new Promise((resolve) => setTimeout(resolve, 0));
  document.body.replaceChildren();
  await page.viewport(DEFAULT_VIEWPORT.width, DEFAULT_VIEWPORT.height);
  vi.restoreAllMocks();
});

describe("san-dialog: registration and exports", () => {
  it("registers san-dialog and re-exports the class from the root entry", () => {
    expect(customElements.get("san-dialog")).toBe(SanDialog);
    expect(RootSanDialog).toBe(SanDialog);
  });

  it("is closed by default with closerequest closing and md size", async () => {
    const dialog = await render(FORM);
    expect(dialog.open).toBe(false);
    expect(dialog.hasAttribute("open")).toBe(false);
    expect(nativeDialog(dialog).open).toBe(false);
    expect(dialog.closedBy).toBe("closerequest");
    expect(dialog.getAttribute("closedby")).toBe("closerequest");
    expect(dialog.size).toBe("md");
    expect(dialog.returnValue).toBe("");
  });
});

describe("san-dialog: opening (S1, S3)", () => {
  it("opens modally in the top layer through show()", async () => {
    const dialog = await render(FORM);
    await openDialog(dialog);
    expect(dialog.open).toBe(true);
    expect(dialog.hasAttribute("open")).toBe(true);
    expect(nativeDialog(dialog).open).toBe(true);
    expect(nativeDialog(dialog).matches(":modal")).toBe(true);
  });

  it("opens modally when the open attribute is set", async () => {
    const dialog = await render(FORM, { open: "" });
    expect(nativeDialog(dialog).matches(":modal")).toBe(true);
  });

  it("dispatches a cancelable beforetoggle and then toggle when opening", async () => {
    const dialog = await render(FORM);
    const events = record(dialog, ["beforetoggle", "toggle"]);
    await openDialog(dialog);
    expect(types(events)).toEqual(["beforetoggle", "toggle"]);
    const [before, toggle] = events as [ToggleEvent, ToggleEvent];
    expect(before).toBeInstanceOf(ToggleEvent);
    expect(before.cancelable).toBe(true);
    expect([before.oldState, before.newState]).toEqual(["closed", "open"]);
    expect([toggle.oldState, toggle.newState]).toEqual(["closed", "open"]);
    expect(toggle.cancelable).toBe(false);
  });

  it("stays closed when beforetoggle is canceled", async () => {
    const dialog = await render(FORM);
    const events = record(dialog, ["toggle"]);
    dialog.addEventListener("beforetoggle", (event) => event.preventDefault());
    await openDialog(dialog);
    expect(dialog.open).toBe(false);
    expect(dialog.hasAttribute("open")).toBe(false);
    expect(nativeDialog(dialog).open).toBe(false);
    expect(events).toEqual([]);
  });

  it("ignores show() while already open", async () => {
    const dialog = await render(FORM);
    await openDialog(dialog);
    const events = record(dialog, ["beforetoggle", "toggle"]);
    await openDialog(dialog);
    expect(events).toEqual([]);
  });
});

describe("san-dialog: closing (S1-S3)", () => {
  it("close(value) closes, sets returnValue, and dispatches beforetoggle, toggle and close", async () => {
    const dialog = await render(FORM);
    await openDialog(dialog);
    const events = record(dialog, ["beforetoggle", "toggle", "cancel", "close"]);
    const closed = nextEvent(dialog, "close");
    dialog.close("saved");
    await closed;
    await settle(dialog);
    expect(dialog.open).toBe(false);
    expect(dialog.hasAttribute("open")).toBe(false);
    expect(nativeDialog(dialog).open).toBe(false);
    expect(dialog.returnValue).toBe("saved");
    expect(types(events)).toEqual(["beforetoggle", "toggle", "close"]);
    const [before, toggle, close] = events as [ToggleEvent, ToggleEvent, Event];
    expect([before.oldState, before.newState]).toEqual(["open", "closed"]);
    expect(before.cancelable).toBe(false);
    expect([toggle.oldState, toggle.newState]).toEqual(["open", "closed"]);
    expect(close.cancelable).toBe(false);
  });

  it("closes when the open property is set to false", async () => {
    const dialog = await render(FORM);
    await openDialog(dialog);
    const closed = nextEvent(dialog, "close");
    dialog.open = false;
    await closed;
    expect(nativeDialog(dialog).open).toBe(false);
  });

  it("resets returnValue on each opening", async () => {
    const dialog = await render(FORM);
    await openDialog(dialog);
    const closed = nextEvent(dialog, "close");
    dialog.close("first");
    await closed;
    await openDialog(dialog);
    expect(dialog.returnValue).toBe("");
  });

  it("closes with Escape after a cancelable cancel event", async () => {
    const dialog = await render(FORM);
    await openDialog(dialog);
    const events = record(dialog, ["cancel", "close"]);
    const closed = nextEvent(dialog, "close");
    await userEvent.keyboard("{Escape}");
    await closed;
    expect(types(events)).toEqual(["cancel", "close"]);
    expect(dialog.open).toBe(false);
    expect(dialog.returnValue).toBe("");
  });

  it("stays open when the cancel event from Escape is canceled", async () => {
    const dialog = await render(FORM);
    await openDialog(dialog);
    // A trusted click grants the user activation that makes `cancel` cancelable.
    await userEvent.click(dialog.querySelector("input") as HTMLInputElement);
    dialog.addEventListener("cancel", (event) => event.preventDefault());
    await userEvent.keyboard("{Escape}");
    await settle(dialog);
    expect(dialog.open).toBe(true);
    expect(nativeDialog(dialog).open).toBe(true);
  });

  it("closes from a [data-dialog=close] element with its value and no cancel event", async () => {
    const dialog = await render(FORM);
    await openDialog(dialog);
    const events = record(dialog, ["cancel", "close"]);
    const closed = nextEvent(dialog, "close");
    await userEvent.click(dialog.querySelector('[value="save"]') as HTMLButtonElement);
    await closed;
    expect(dialog.returnValue).toBe("save");
    expect(types(events)).toEqual(["close"]);
  });

  it("closes from a light-DOM <form method=dialog> with the submitter value", async () => {
    const dialog = await render(`
      <san-dialog heading="Rename">
        <form method="dialog" id="rename">
          <input aria-label="Name" name="name" value="Draft" />
        </form>
        <button slot="footer" form="rename" value="confirm">Rename</button>
      </san-dialog>
    `);
    await openDialog(dialog);
    const href = location.href;
    const closed = nextEvent(dialog, "close");
    await userEvent.click(dialog.querySelector('[value="confirm"]') as HTMLButtonElement);
    await closed;
    expect(dialog.returnValue).toBe("confirm");
    expect(dialog.open).toBe(false);
    expect(location.href).toBe(href);
  });

  it("requestClose(value) dispatches a cancelable cancel and closes with the value", async () => {
    const dialog = await render(FORM);
    await openDialog(dialog);
    const events = record(dialog, ["cancel", "close"]);
    const closed = nextEvent(dialog, "close");
    dialog.requestClose("dismissed");
    await closed;
    expect(types(events)).toEqual(["cancel", "close"]);
    expect(events[0]?.cancelable).toBe(true);
    expect(dialog.returnValue).toBe("dismissed");
  });

  it("requestClose() keeps the dialog open when cancel is canceled", async () => {
    const dialog = await render(FORM);
    await openDialog(dialog);
    dialog.addEventListener("cancel", (event) => event.preventDefault());
    dialog.requestClose("dismissed");
    await settle(dialog);
    expect(dialog.open).toBe(true);
    expect(dialog.returnValue).toBe("");
  });
});

describe("san-dialog: close button (S2)", () => {
  it("renders a labelled close button that requests closing", async () => {
    const dialog = await render(FORM);
    await openDialog(dialog);
    const button = part(dialog, "close-button") as HTMLButtonElement;
    expect(button).toBeInstanceOf(HTMLButtonElement);
    expect(button.getAttribute("aria-label")).toBe("Close");
    const events = record(dialog, ["cancel", "close"]);
    const closed = nextEvent(dialog, "close");
    await userEvent.click(button);
    await closed;
    expect(types(events)).toEqual(["cancel", "close"]);
  });

  it("uses close-label as the close button name", async () => {
    const dialog = await render(FORM, { "close-label": "Cerrar" });
    expect(part(dialog, "close-button")?.getAttribute("aria-label")).toBe("Cerrar");
  });

  it("omits the close button with hide-close-button", async () => {
    const dialog = await render(FORM, { "hide-close-button": "" });
    expect(part(dialog, "close-button")).toBeNull();
  });

  it("places the close button last in DOM order", async () => {
    const dialog = await render(FORM);
    const inner = nativeDialog(dialog);
    expect(inner.lastElementChild).toBe(part(dialog, "close-button"));
  });
});

describe("san-dialog: closedby (S2)", () => {
  it("mirrors closedby on the native dialog", async () => {
    const dialog = await render(FORM, { closedby: "any" });
    expect(dialog.closedBy).toBe("any");
    expect(nativeDialog(dialog).getAttribute("closedby")).toBe("any");
  });

  it("falls back to closerequest for an unknown closedby value", async () => {
    const dialog = await render(FORM, { closedby: "bogus" });
    expect(nativeDialog(dialog).getAttribute("closedby")).toBe("closerequest");
  });

  it("does not close on a backdrop click by default", async () => {
    const dialog = await render(FORM);
    await openDialog(dialog);
    await mouseClick(4, 4);
    await settle(dialog);
    expect(dialog.open).toBe(true);
  });

  it('closes on a backdrop click with closedby="any"', async () => {
    const dialog = await render(FORM, { closedby: "any" });
    await openDialog(dialog);
    const events = record(dialog, ["cancel", "close"]);
    const closed = nextEvent(dialog, "close");
    await mouseClick(4, 4);
    await closed;
    expect(types(events)).toEqual(["cancel", "close"]);
  });

  it('ignores Escape with closedby="none"', async () => {
    const dialog = await render(FORM, { closedby: "none" });
    await openDialog(dialog);
    await userEvent.keyboard("{Escape}");
    await settle(dialog);
    expect(dialog.open).toBe(true);
  });

  describe("without native closedby support", () => {
    const descriptor = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "closedBy");

    afterEach(() => {
      if (descriptor) {
        Object.defineProperty(HTMLDialogElement.prototype, "closedBy", descriptor);
      }
    });

    function removeNativeSupport(): void {
      expect(descriptor, "Chromium is expected to support closedBy natively").toBeDefined();
      Reflect.deleteProperty(HTMLDialogElement.prototype, "closedBy");
    }

    it("does not render the native closedby attribute", async () => {
      removeNativeSupport();
      const dialog = await render(FORM, { closedby: "any" });
      expect(nativeDialog(dialog).hasAttribute("closedby")).toBe(false);
    });

    it('closes on a backdrop click with closedby="any"', async () => {
      removeNativeSupport();
      const dialog = await render(FORM, { closedby: "any" });
      await openDialog(dialog);
      const events = record(dialog, ["cancel", "close"]);
      const closed = nextEvent(dialog, "close");
      await mouseClick(4, 4);
      await closed;
      expect(types(events)).toEqual(["cancel", "close"]);
    });

    it("does not close on a click inside the panel", async () => {
      removeNativeSupport();
      const dialog = await render(FORM, { closedby: "any" });
      await openDialog(dialog);
      await userEvent.click(dialog.querySelector("p") as HTMLParagraphElement);
      await settle(dialog);
      expect(dialog.open).toBe(true);
    });

    it('ignores Escape with closedby="none"', async () => {
      removeNativeSupport();
      const dialog = await render(FORM, { closedby: "none" });
      await openDialog(dialog);
      await userEvent.click(dialog.querySelector("input") as HTMLInputElement);
      const events = record(dialog, ["cancel"]);
      await userEvent.keyboard("{Escape}");
      await settle(dialog);
      expect(dialog.open).toBe(true);
      expect(events).toEqual([]);
    });
  });
});

describe("san-dialog: accessibility (S4)", () => {
  it("is named by heading", async () => {
    const dialog = await render(FORM);
    await openDialog(dialog);
    expect(part(dialog, "heading")?.localName).toBe("h2");
    expect(await axNodes(["dialog"])).toEqual([expect.objectContaining({ name: "Edit profile" })]);
  });

  it("is named by the heading slot", async () => {
    const dialog = await render(`
      <san-dialog>
        <span slot="heading">Delete <em>draft</em></span>
        <p>Body</p>
      </san-dialog>
    `);
    await openDialog(dialog);
    expect(await axNodes(["dialog"])).toEqual([expect.objectContaining({ name: "Delete draft" })]);
  });

  it("is named by label when there is no heading", async () => {
    const dialog = await render(`<san-dialog label="Image preview"><p>Body</p></san-dialog>`);
    await openDialog(dialog);
    expect(part(dialog, "heading")?.hidden).toBe(true);
    expect(await axNodes(["dialog"])).toEqual([expect.objectContaining({ name: "Image preview" })]);
  });

  it("uses the alertdialog role with alert", async () => {
    const dialog = await render(FORM, { alert: "" });
    await openDialog(dialog);
    expect(await axNodes(["alertdialog"])).toEqual([
      expect.objectContaining({ name: "Edit profile" }),
    ]);
    expect(await axNodes(["dialog"])).toEqual([]);
  });

  it("warns once, on opening, when the dialog has no accessible name", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const dialog = await render(`<san-dialog><p>Body</p></san-dialog>`);
    expect(warn).not.toHaveBeenCalled();
    await openDialog(dialog);
    const closed = nextEvent(dialog, "close");
    dialog.close();
    await closed;
    await openDialog(dialog);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("<san-dialog>");
  });

  it("does not warn when named", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await openDialog(await render(FORM));
    await openDialog(await render(`<san-dialog label="Preview"><p>Body</p></san-dialog>`));
    expect(warn).not.toHaveBeenCalled();
  });

  it("passes axe-core while open", async () => {
    const dialog = await render(FORM, { alert: "" });
    await openDialog(dialog);
    await finishTransitions(dialog);
    await expectAccessible(dialog);
  });
});

describe("san-dialog: focus (S4)", () => {
  it("focuses the first focusable content element, not the close button", async () => {
    const dialog = await render(FORM);
    await openDialog(dialog);
    expect(document.activeElement).toBe(dialog.querySelector("input"));
  });

  it("honors autofocus in the content", async () => {
    const dialog = await render(FORM);
    dialog.querySelector('[value="cancel"]')?.setAttribute("autofocus", "");
    await openDialog(dialog);
    expect(document.activeElement).toBe(dialog.querySelector('[value="cancel"]'));
  });

  it("focuses the close button when the content has nothing focusable", async () => {
    const dialog = await render(`<san-dialog heading="Notice"><p>Saved.</p></san-dialog>`);
    await openDialog(dialog);
    expect(dialog.shadowRoot?.activeElement).toBe(part(dialog, "close-button"));
  });

  it("focuses the dialog itself when nothing inside is focusable", async () => {
    const dialog = await render(
      `<san-dialog heading="Notice" hide-close-button><p>Saved.</p></san-dialog>`,
    );
    await openDialog(dialog);
    expect(dialog.shadowRoot?.activeElement).toBe(nativeDialog(dialog));
  });

  it("returns focus to the opener after Escape", async () => {
    const opener = document.createElement("button");
    opener.textContent = "Edit";
    document.body.append(opener);
    const dialog = await render(FORM);
    opener.addEventListener("click", () => dialog.show());
    await userEvent.click(opener);
    await settle(dialog);
    expect(document.activeElement).toBe(dialog.querySelector("input"));
    const closed = nextEvent(dialog, "close");
    await userEvent.keyboard("{Escape}");
    await closed;
    await settle(dialog);
    expect(document.activeElement).toBe(opener);
  });

  it("returns focus to the opener after a footer action", async () => {
    const opener = document.createElement("button");
    opener.textContent = "Edit";
    document.body.append(opener);
    const dialog = await render(FORM);
    opener.focus();
    await openDialog(dialog);
    const closed = nextEvent(dialog, "close");
    await userEvent.click(dialog.querySelector('[value="save"]') as HTMLButtonElement);
    await closed;
    await settle(dialog);
    expect(document.activeElement).toBe(opener);
  });
});

describe("san-dialog: size and layout (S5, S6)", () => {
  async function inlineSize(size: string): Promise<number> {
    const dialog = await render(FORM, { size });
    await openDialog(dialog);
    await finishTransitions(dialog);
    const width = nativeDialog(dialog).getBoundingClientRect().width;
    dialog.close();
    return width;
  }

  it("maps size sm|md|lg to 24, 32 and 48rem", async () => {
    await page.viewport(1280, 900);
    expect(await inlineSize("sm")).toBe(384);
    expect(await inlineSize("md")).toBe(512);
    expect(await inlineSize("lg")).toBe(768);
  });

  it("lets --san-dialog-width override the size preset", async () => {
    await page.viewport(1280, 900);
    const dialog = await render(FORM, { size: "lg", style: "--san-dialog-width: 20rem" });
    await openDialog(dialog);
    await finishTransitions(dialog);
    expect(nativeDialog(dialog).getBoundingClientRect().width).toBe(320);
  });

  it("never exceeds the viewport minus the inline margins", async () => {
    await page.viewport(400, 800);
    const dialog = await render(FORM, { size: "lg" });
    await openDialog(dialog);
    await finishTransitions(dialog);
    const rect = nativeDialog(dialog).getBoundingClientRect();
    expect(rect.width).toBe(400 - 2 * 16);
  });

  it("scrolls only the body and keeps header and footer visible", async () => {
    await page.viewport(800, 400);
    const dialog = await render(`
      <san-dialog heading="Terms">
        <div style="block-size: 2000px">Long content</div>
        <button slot="footer" data-dialog="close">Accept</button>
      </san-dialog>
    `);
    await openDialog(dialog);
    await finishTransitions(dialog);
    const inner = nativeDialog(dialog).getBoundingClientRect();
    const body = part(dialog, "body") as HTMLElement;
    const footer = part(dialog, "footer") as HTMLElement;
    expect(inner.height).toBeLessThanOrEqual(400);
    expect(getComputedStyle(body).overflowY).toBe("auto");
    expect(getComputedStyle(body).overscrollBehaviorY).toBe("contain");
    expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
    expect(footer.getBoundingClientRect().bottom).toBeLessThanOrEqual(inner.bottom);
  });

  it("hides the footer when nothing is slotted into it", async () => {
    const dialog = await render(`<san-dialog heading="Notice"><p>Saved.</p></san-dialog>`);
    expect(part(dialog, "footer")?.hidden).toBe(true);
    const action = document.createElement("button");
    action.slot = "footer";
    action.textContent = "OK";
    dialog.append(action);
    await settle(dialog);
    expect(part(dialog, "footer")?.hidden).toBe(false);
  });
});

describe("san-dialog: page scroll lock (S6)", () => {
  it("locks page scroll while open and restores it on close", async () => {
    document.documentElement.style.overflow = "clip";
    try {
      const dialog = await render(FORM);
      await openDialog(dialog);
      expect(document.documentElement.style.overflow).toBe("hidden");
      const closed = nextEvent(dialog, "close");
      dialog.close();
      await closed;
      expect(document.documentElement.style.overflow).toBe("clip");
    } finally {
      document.documentElement.style.removeProperty("overflow");
    }
  });

  it("keeps the lock until the last of several open dialogs closes", async () => {
    const outer = await render(FORM);
    const inner = await render(`<san-dialog heading="Confirm"><p>Sure?</p></san-dialog>`);
    await openDialog(outer);
    await openDialog(inner);
    const innerClosed = nextEvent(inner, "close");
    inner.close();
    await innerClosed;
    expect(document.documentElement.style.overflow).toBe("hidden");
    const outerClosed = nextEvent(outer, "close");
    outer.close();
    await outerClosed;
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("releases the lock when an open dialog is removed", async () => {
    const dialog = await render(FORM);
    await openDialog(dialog);
    dialog.remove();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(document.documentElement.style.overflow).toBe("");
  });
});

describe("san-dialog: motion and forced colors (S7)", () => {
  it("animates entry with @starting-style transitions", async () => {
    const dialog = await render(FORM);
    await openDialog(dialog);
    const properties = nativeDialog(dialog)
      .getAnimations()
      .map((animation) => (animation as CSSTransition).transitionProperty);
    expect(properties).toEqual(expect.arrayContaining(["opacity", "scale"]));
  });

  it("keeps the panel layout and position while the exit transition runs", async () => {
    await page.viewport(1280, 900);
    const dialog = await render(FORM);
    await openDialog(dialog);
    await finishTransitions(dialog);
    const inner = nativeDialog(dialog);
    const openRect = inner.getBoundingClientRect();
    dialog.close();
    expect(inner.getAnimations().length).toBeGreaterThan(0);
    const style = getComputedStyle(inner);
    expect(style.display).toBe("flex");
    expect(style.flexDirection).toBe("column");
    expect(style.position).toBe("fixed");
    const header = (part(dialog, "header") as HTMLElement).getBoundingClientRect();
    const body = (part(dialog, "body") as HTMLElement).getBoundingClientRect();
    expect(body.top).toBeGreaterThanOrEqual(header.bottom);
    // The exit starts where the open panel was: no jump out of the centered position.
    expect(Math.abs(inner.getBoundingClientRect().top - openRect.top)).toBeLessThan(2);
  });

  it("drops movement under prefers-reduced-motion", async () => {
    await emulateMedia({ reducedMotion: "reduce" });
    try {
      const dialog = await render(FORM);
      await openDialog(dialog);
      const properties = nativeDialog(dialog)
        .getAnimations()
        .map((animation) => (animation as CSSTransition).transitionProperty);
      expect(properties).not.toContain("scale");
      expect(properties).not.toContain("translate");
    } finally {
      await emulateMedia({ reducedMotion: null });
    }
  });

  it("uses a CanvasText border under forced colors", async () => {
    await emulateMedia({ forcedColors: "active" });
    try {
      const probe = document.createElement("div");
      probe.style.color = "CanvasText";
      document.body.append(probe);
      const dialog = await render(FORM);
      await openDialog(dialog);
      await finishTransitions(dialog);
      const style = getComputedStyle(nativeDialog(dialog));
      expect(style.borderTopStyle).toBe("solid");
      expect(style.borderTopColor).toBe(getComputedStyle(probe).color);
    } finally {
      await emulateMedia({ forcedColors: null });
    }
  });
});
