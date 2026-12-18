import { html, LitElement } from "lit";
import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { RovingFocusController } from "../src/internal/roving-focus-controller.js";

class RovingTestList extends LitElement {
  static typeahead = true;

  readonly roving = new RovingFocusController<HTMLElement>(this, {
    getItems: () =>
      [...this.querySelectorAll<HTMLElement>("[data-item]")].filter(
        (item) => !item.hasAttribute("data-disabled"),
      ),
    findItem: (event) => {
      const target = event.target as HTMLElement;
      return target.matches("[data-item]") ? target : null;
    },
    orientation: () => "vertical",
    homeEnd: true,
    typeahead: (this.constructor as typeof RovingTestList).typeahead
      ? (item) => item.textContent ?? ""
      : undefined,
    onNavigate: (item) => {
      this.navigated.push(item.textContent ?? "");
    },
  });

  navigated: string[] = [];

  protected override render() {
    return html`<slot></slot>`;
  }
}

class RovingPlainList extends RovingTestList {
  static override typeahead = false;
}

customElements.define("roving-test-list", RovingTestList);
customElements.define("roving-plain-list", RovingPlainList);

const ITEMS = `
  <button data-item tabindex="0">Apple</button>
  <button data-item tabindex="-1">Banana</button>
  <button data-item tabindex="-1" data-disabled>Blueberry</button>
  <button data-item tabindex="-1">Cherry</button>
  <button data-item tabindex="-1">Cranberry</button>
  <button data-item tabindex="-1">  date</button>
`;

async function render(tag: string): Promise<RovingTestList> {
  const list = document.createElement(tag) as RovingTestList;
  list.innerHTML = ITEMS;
  document.body.append(list);
  await list.updateComplete;
  return list;
}

function item(list: HTMLElement, text: string): HTMLElement {
  const found = [...list.querySelectorAll<HTMLElement>("[data-item]")].find(
    (candidate) => candidate.textContent?.trim() === text,
  );
  if (!found) {
    throw new Error(`Expected item ${text}`);
  }
  return found;
}

function focusedText(): string {
  return document.activeElement?.textContent?.trim() ?? "";
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

describe("RovingFocusController typeahead", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("moves focus to the next item whose text starts with the typed character", async () => {
    const list = await render("roving-test-list");
    item(list, "Apple").focus();

    await userEvent.keyboard("c");

    expect(focusedText()).toBe("Cherry");
    expect(list.navigated).toEqual(["Cherry"]);
  });

  it("matches case-insensitively and ignores leading whitespace", async () => {
    const list = await render("roving-test-list");
    item(list, "Apple").focus();

    await userEvent.keyboard("D");

    expect(focusedText()).toBe("date");
  });

  it("cycles through items sharing the first character when the same key repeats", async () => {
    const list = await render("roving-test-list");
    item(list, "Apple").focus();

    await userEvent.keyboard("c");
    await userEvent.keyboard("c");
    expect(focusedText()).toBe("Cranberry");

    await userEvent.keyboard("c");
    expect(focusedText()).toBe("Cherry");
  });

  it("matches a multi-character prefix typed in quick succession", async () => {
    const list = await render("roving-test-list");
    item(list, "Apple").focus();

    await userEvent.keyboard("cr");

    expect(focusedText()).toBe("Cranberry");
  });

  it("starts a new search after the typeahead timeout", async () => {
    const list = await render("roving-test-list");
    item(list, "Apple").focus();

    await userEvent.keyboard("c");
    await wait(600);
    await userEvent.keyboard("b");

    expect(focusedText()).toBe("Banana");
  });

  it("starts a fresh search after resetTypeahead()", async () => {
    const list = await render("roving-test-list");
    item(list, "Apple").focus();

    await userEvent.keyboard("c");
    expect(focusedText()).toBe("Cherry");
    list.roving.resetTypeahead();
    // Without the reset the query would be "cb" and match nothing.
    await userEvent.keyboard("b");

    expect(focusedText()).toBe("Banana");
  });

  it("skips items the host excludes", async () => {
    const list = await render("roving-test-list");
    item(list, "Banana").focus();

    await userEvent.keyboard("b");

    expect(focusedText()).toBe("Banana");
  });

  it("leaves focus in place when nothing matches", async () => {
    const list = await render("roving-test-list");
    item(list, "Apple").focus();

    await userEvent.keyboard("z");

    expect(focusedText()).toBe("Apple");
    expect(list.navigated).toEqual([]);
  });

  it("ignores Space and modified keys so hosts keep activation and shortcuts", async () => {
    const list = await render("roving-test-list");
    item(list, "Apple").focus();
    const events: KeyboardEvent[] = [];
    list.addEventListener("keydown", (event) => events.push(event));

    await userEvent.keyboard(" ");
    await userEvent.keyboard("{Control>}c{/Control}");

    expect(focusedText()).toBe("Apple");
    expect(events.every((event) => !event.defaultPrevented)).toBe(true);
  });

  it("does nothing without the typeahead option (existing consumers unchanged)", async () => {
    const list = await render("roving-plain-list");
    item(list, "Apple").focus();

    await userEvent.keyboard("c");

    expect(focusedText()).toBe("Apple");
  });

  it("keeps arrow and Home/End navigation", async () => {
    const list = await render("roving-test-list");
    item(list, "Apple").focus();

    await userEvent.keyboard("{ArrowDown}");
    expect(focusedText()).toBe("Banana");
    await userEvent.keyboard("{ArrowDown}");
    expect(focusedText()).toBe("Cherry");
    await userEvent.keyboard("{End}");
    expect(focusedText()).toBe("date");
  });
});
