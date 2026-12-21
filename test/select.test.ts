import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import "../src/components/dialog/register.js";
import "../src/components/select/register.js";
import type { SanDialog } from "../src/components/dialog/index.js";
import { SanOption } from "../src/components/option/index.js";
import { SanSelect } from "../src/components/select/index.js";
import { SanOption as RootSanOption, SanSelect as RootSanSelect } from "../src/index.js";
import { overlaySupport } from "../src/internal/overlay/support.js";
import { expectAccessible } from "./helpers/a11y.js";
import { axNodes } from "./helpers/ax.js";
import { emulateMedia } from "./helpers/media.js";
import { mouseClick } from "./helpers/mouse.js";

const SUPPORT = { ...overlaySupport };

const FRUITS = `
  <san-option value="apple">Apple</san-option>
  <san-option value="banana">Banana</san-option>
  <san-option value="cherry" disabled>Cherry</san-option>
  <san-option value="date">Date</san-option>
  <san-option value="elder">Elderberry</san-option>
`;

const BASIC = `
  <div style="padding: 40px 120px">
    <san-select id="fruit" label="Fruit" placeholder="Pick a fruit" name="fruit">${FRUITS}</san-select>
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
  for (const element of document.querySelectorAll("san-select, san-option, san-dialog")) {
    await (element as SanSelect).updateComplete;
  }
  await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
}

function selectIn(root: ParentNode = document, selector = "san-select"): SanSelect {
  const select = root.querySelector<SanSelect>(selector);
  if (!select) {
    throw new Error(`Expected ${selector}`);
  }
  return select;
}

function shadow<T extends HTMLElement = HTMLElement>(select: SanSelect, selector: string): T {
  const element = select.shadowRoot?.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Expected ${selector} in the shadow root`);
  }
  return element;
}

const trigger = (select: SanSelect) => shadow<HTMLButtonElement>(select, "button[part='trigger']");
const panel = (select: SanSelect) => shadow(select, ".panel");
const valueText = (select: SanSelect) => shadow(select, ".value").textContent?.trim();

function optionNamed(select: SanSelect, text: string): SanOption {
  const option = [...select.querySelectorAll<SanOption>("san-option")].find(
    (candidate) => candidate.textContent?.trim() === text,
  );
  if (!option) {
    throw new Error(`Expected option ${text}`);
  }
  return option;
}

function activeText(): string | undefined {
  return document.activeElement?.textContent?.trim();
}

async function openWithKeyboard(select: SanSelect, key = "{Enter}"): Promise<void> {
  trigger(select).focus();
  await userEvent.keyboard(key);
  await settle();
}

interface Recorded {
  input: number;
  change: number;
  events: Event[];
}

function record(select: SanSelect): Recorded {
  const recorded: Recorded = { input: 0, change: 0, events: [] };
  select.addEventListener("input", (event) => {
    recorded.input += 1;
    recorded.events.push(event);
  });
  select.addEventListener("change", (event) => {
    recorded.change += 1;
    recorded.events.push(event);
  });
  return recorded;
}

afterEach(async () => {
  Object.assign(overlaySupport, SUPPORT);
  await emulateMedia({ forcedColors: null, reducedMotion: null });
  document.body.replaceChildren();
});

describe("registration and exports", () => {
  it("registers both elements and re-exports the classes from the package root", () => {
    expect(customElements.get("san-select")).toBe(SanSelect);
    expect(customElements.get("san-option")).toBe(SanOption);
    expect(RootSanSelect).toBe(SanSelect);
    expect(RootSanOption).toBe(SanOption);
  });
});

describe("<san-option>", () => {
  it("defaults value to its trimmed text and exposes a read-only label", async () => {
    await render(`
      <san-select label="Fruit">
        <san-option id="a">  Apple pie </san-option>
        <san-option id="b" value="b-value"><svg slot="start"></svg>Banana</san-option>
      </san-select>
    `);
    const a = document.getElementById("a") as SanOption;
    const b = document.getElementById("b") as SanOption;
    expect(a.value).toBe("Apple pie");
    expect(a.label).toBe("Apple pie");
    expect(b.value).toBe("b-value");
    expect(b.label).toBe("Banana");
    a.value = "custom";
    expect(a.value).toBe("custom");
    expect(a.label).toBe("Apple pie");
  });

  it("exposes role=option with selected and disabled state in the accessibility tree", async () => {
    const root = await render(
      `<san-select label="Fruit" multiple>${FRUITS.replace('value="banana"', 'value="banana" selected')}</san-select>`,
    );
    const select = selectIn(root);
    select.show();
    await settle();

    const options = await axNodes(["option"]);
    const byName = (name: string) => options.find((node) => node.name === name);
    expect(options.map((node) => node.name).sort()).toEqual([
      "Apple",
      "Banana",
      "Cherry",
      "Date",
      "Elderberry",
    ]);
    expect(byName("Banana")?.selected).toBe("true");
    expect(byName("Apple")?.selected).toBe("false");
    expect(byName("Cherry")?.disabled).toBe(true);
    expect(byName("Apple")?.disabled).toBe(false);
  });

  it("marks :state(selected) and highlights with :state(highlighted) on focus", async () => {
    const root = await render(BASIC);
    const select = selectIn(root);
    const apple = optionNamed(select, "Apple");
    expect(apple.matches(":state(selected)")).toBe(false);
    apple.selected = true;
    await apple.updateComplete;
    expect(apple.matches(":state(selected)")).toBe(true);
    expect(apple.hasAttribute("selected")).toBe(true);

    select.show();
    await settle();
    expect(apple.matches(":state(highlighted)")).toBe(true);
    optionNamed(select, "Banana").focus();
    expect(apple.matches(":state(highlighted)")).toBe(false);
    expect(optionNamed(select, "Banana").matches(":state(highlighted)")).toBe(true);
  });

  it("is focusable programmatically only while enabled", async () => {
    const root = await render(BASIC);
    const select = selectIn(root);
    expect(optionNamed(select, "Apple").getAttribute("tabindex")).toBe("-1");
    expect(optionNamed(select, "Cherry").hasAttribute("tabindex")).toBe(false);
  });

  it("applies the tier-5 option properties", async () => {
    const root = await render(BASIC);
    const select = selectIn(root);
    const apple = optionNamed(select, "Apple");
    select.show();
    await settle();
    apple.style.setProperty("--san-option-height", "60px");
    apple.style.setProperty("--san-option-radius", "9px");
    expect(getComputedStyle(apple).minBlockSize).toBe("60px");
    expect(getComputedStyle(apple).borderTopLeftRadius).toBe("9px");
  });
});

describe("<san-select> trigger and selection model", () => {
  it("renders the trigger button with listbox popup ARIA and a labelled listbox panel", async () => {
    const root = await render(BASIC);
    const select = selectIn(root);
    const button = trigger(select);
    const listbox = panel(select);

    expect(button.type).toBe("button");
    expect(button.classList.contains("native-control")).toBe(true);
    expect(button.getAttribute("aria-haspopup")).toBe("listbox");
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(button.getAttribute("aria-controls")).toBe(listbox.id);
    expect(listbox.id).not.toBe("");
    expect(listbox.getAttribute("role")).toBe("listbox");
    expect(listbox.getAttribute("popover")).toBe("auto");
    expect(listbox.getAttribute("part")).toBe("listbox");
    expect(listbox.hasAttribute("aria-multiselectable")).toBe(false);
    expect(select.open).toBe(false);

    const nodes = (await axNodes(["button"])).filter((node) => node.haspopup === "listbox");
    expect(nodes).toHaveLength(1);
    expect(nodes[0]?.name).toBe("Fruit Pick a fruit");
    expect(nodes[0]?.expanded).toBe("false");
  });

  it("shows the placeholder with no implicit selection", async () => {
    const root = await render(BASIC);
    const select = selectIn(root);
    expect(valueText(select)).toBe("Pick a fruit");
    expect(select.value).toBe("");
    expect(select.values).toEqual([]);
    expect(select.selectedOptions).toEqual([]);
    expect(optionNamed(select, "Apple").selected).toBe(false);
  });

  it("single: shows the selected label and keeps only one option selected", async () => {
    const root = await render(
      `<san-select label="Fruit">${FRUITS.replace('value="apple"', 'value="apple" selected').replace('value="date"', 'value="date" selected')}</san-select>`,
    );
    const select = selectIn(root);
    // The last `selected` option wins, like a native <select>.
    expect(select.value).toBe("date");
    expect(select.values).toEqual(["date"]);
    expect(optionNamed(select, "Apple").selected).toBe(false);
    expect(valueText(select)).toBe("Date");
    expect(select.selectedOptions).toEqual([optionNamed(select, "Date")]);
  });

  it("value selects only the matching option; values selects exactly those; neither fires events", async () => {
    const root = await render(`<san-select label="Fruit" multiple>${FRUITS}</san-select>`);
    const select = selectIn(root);
    const recorded = record(select);

    select.values = ["apple", "date"];
    await settle();
    expect(select.values).toEqual(["apple", "date"]);
    expect(select.value).toBe("apple");
    expect(valueText(select)).toBe("Apple, Date");

    select.value = "banana";
    await settle();
    expect(select.values).toEqual(["banana"]);
    expect(valueText(select)).toBe("Banana");

    select.value = "nope";
    await settle();
    expect(select.values).toEqual([]);
    expect(select.value).toBe("");

    select.values = [];
    await settle();
    expect(select.selectedOptions).toEqual([]);
    expect(recorded.events).toHaveLength(0);
  });

  it("setting value before the options exist applies once they connect", async () => {
    const select = document.createElement("san-select") as SanSelect;
    select.label = "Fruit";
    select.value = "banana";
    document.body.append(select);
    select.innerHTML = FRUITS;
    await settle();
    expect(select.value).toBe("banana");
    expect(valueText(select)).toBe("Banana");
  });

  it("multiple: lists 1-2 labels and summarizes 3+ with count-label", async () => {
    const root = await render(
      `<san-select label="Fruit" multiple placeholder="Pick">${FRUITS}</san-select>`,
    );
    const select = selectIn(root);
    expect(valueText(select)).toBe("Pick");

    select.values = ["apple"];
    await settle();
    expect(valueText(select)).toBe("Apple");
    select.values = ["apple", "banana"];
    await settle();
    expect(valueText(select)).toBe("Apple, Banana");
    select.values = ["apple", "banana", "date"];
    await settle();
    expect(valueText(select)).toBe("3 selected");

    select.countLabel = "{count} frutas";
    await settle();
    expect(valueText(select)).toBe("3 frutas");
  });

  it("reflects multiple and exposes aria-multiselectable on the listbox", async () => {
    const root = await render(`<san-select label="Fruit" multiple>${FRUITS}</san-select>`);
    const select = selectIn(root);
    expect(select.hasAttribute("multiple")).toBe(true);
    expect(panel(select).getAttribute("aria-multiselectable")).toBe("true");
    select.multiple = false;
    await settle();
    expect(select.hasAttribute("multiple")).toBe(false);
    expect(panel(select).hasAttribute("aria-multiselectable")).toBe(false);
  });

  it("switching multiple off keeps only the first selected option", async () => {
    const root = await render(`<san-select label="Fruit" multiple>${FRUITS}</san-select>`);
    const select = selectIn(root);
    select.values = ["banana", "date"];
    await settle();
    select.multiple = false;
    await settle();
    expect(select.values).toEqual(["banana"]);
  });

  it("exposes label, hide-label, hint, error and size/variant like the text field", async () => {
    const root = await render(`
      <san-select label="Fruit" hide-label hint="Helper" error="Broken" variant="filled" size="lg">${FRUITS}</san-select>
    `);
    const select = selectIn(root);
    expect(shadow(select, ".label").classList.contains("sr-only")).toBe(true);
    expect(shadow(select, ".hint").textContent?.trim()).toBe("Helper");
    expect(shadow(select, ".error").textContent?.trim()).toBe("Broken");
    expect(select.matches(":state(error)")).toBe(true);
    const describedBy = trigger(select).getAttribute("aria-describedby") ?? "";
    expect(describedBy.split(" ")).toEqual(["error", "hint"]);
    expect(select.getAttribute("variant")).toBe("filled");
    expect(select.getAttribute("size")).toBe("lg");
  });

  it("supports slotted label, hint and error content and a start adornment", async () => {
    const root = await render(`
      <san-select>
        <span slot="label">Slotted label</span>
        <svg slot="start" width="16" height="16"></svg>
        <span slot="hint">Slotted hint</span>
        <span slot="error">Slotted error</span>
        ${FRUITS}
      </san-select>
    `);
    const select = selectIn(root);
    expect(shadow(select, ".label").hasAttribute("hidden")).toBe(false);
    expect(shadow(select, ".start").hasAttribute("hidden")).toBe(false);
    expect(shadow(select, ".hint").hasAttribute("hidden")).toBe(false);
    expect(shadow(select, ".error").hasAttribute("hidden")).toBe(false);
    expect(select.shadowRoot?.querySelector("slot[name='end']")).toBeNull();
  });
});

describe("<san-select> keyboard on the trigger", () => {
  it.each([
    ["Enter", "{Enter}"],
    ["Space", " "],
    ["ArrowDown", "{ArrowDown}"],
    ["Alt+ArrowDown", "{Alt>}{ArrowDown}{/Alt}"],
  ])(
    "%s opens and focuses the first enabled option when nothing is selected",
    async (_name, key) => {
      const root = await render(BASIC);
      const select = selectIn(root);
      await openWithKeyboard(select, key);
      expect(select.open).toBe(true);
      expect(trigger(select).getAttribute("aria-expanded")).toBe("true");
      expect(document.activeElement).toBe(optionNamed(select, "Apple"));
    },
  );

  it("opens on the selected option", async () => {
    const root = await render(BASIC);
    const select = selectIn(root);
    select.value = "date";
    await openWithKeyboard(select, "{ArrowDown}");
    expect(document.activeElement).toBe(optionNamed(select, "Date"));
  });

  it("ArrowUp opens on the selected option, else the last enabled one", async () => {
    const root = await render(BASIC);
    const select = selectIn(root);
    await openWithKeyboard(select, "{ArrowUp}");
    expect(document.activeElement).toBe(optionNamed(select, "Elderberry"));
    select.hide();
    await settle();

    select.value = "banana";
    await openWithKeyboard(select, "{ArrowUp}");
    expect(document.activeElement).toBe(optionNamed(select, "Banana"));
  });

  it("skips a disabled first option when opening", async () => {
    const root = await render(`
      <san-select label="Fruit">
        <san-option disabled>Zero</san-option><san-option>One</san-option>
      </san-select>
    `);
    const select = selectIn(root);
    await openWithKeyboard(select);
    expect(activeText()).toBe("One");
  });

  it("opens on a printable character and focuses the typeahead match", async () => {
    const root = await render(BASIC);
    const select = selectIn(root);
    await openWithKeyboard(select, "d");
    expect(select.open).toBe(true);
    expect(document.activeElement).toBe(optionNamed(select, "Date"));
  });

  it("a printable character with no match does not open", async () => {
    const root = await render(BASIC);
    const select = selectIn(root);
    await openWithKeyboard(select, "z");
    expect(select.open).toBe(false);
  });

  it("does not open a disabled select", async () => {
    const root = await render(`<san-select label="Fruit" disabled>${FRUITS}</san-select>`);
    const select = selectIn(root);
    expect(trigger(select).disabled).toBe(true);
    select.show();
    await settle();
    expect(select.open).toBe(false);
  });
});

describe("<san-select> keyboard inside the listbox", () => {
  it("moves with arrows, wraps, skips disabled options and supports Home/End", async () => {
    const root = await render(BASIC);
    const select = selectIn(root);
    await openWithKeyboard(select);
    expect(activeText()).toBe("Apple");

    await userEvent.keyboard("{ArrowDown}");
    expect(activeText()).toBe("Banana");
    await userEvent.keyboard("{ArrowDown}");
    expect(activeText()).toBe("Date");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(activeText()).toBe("Apple");
    await userEvent.keyboard("{ArrowUp}");
    expect(activeText()).toBe("Elderberry");
    await userEvent.keyboard("{Home}");
    expect(activeText()).toBe("Apple");
    await userEvent.keyboard("{End}");
    expect(activeText()).toBe("Elderberry");
  });

  it("moves focus by typeahead", async () => {
    const root = await render(BASIC);
    const select = selectIn(root);
    await openWithKeyboard(select);
    await userEvent.keyboard("e");
    expect(activeText()).toBe("Elderberry");
    await new Promise((resolve) => setTimeout(resolve, 600));
    await userEvent.keyboard("b");
    expect(activeText()).toBe("Banana");
  });

  it("Enter selects, closes, returns focus to the trigger and fires one input and one change", async () => {
    const root = await render(BASIC);
    const select = selectIn(root);
    const recorded = record(select);
    await openWithKeyboard(select);
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await settle();

    expect(select.value).toBe("banana");
    expect(select.open).toBe(false);
    expect(select.shadowRoot?.activeElement).toBe(trigger(select));
    expect(valueText(select)).toBe("Banana");
    expect(recorded.input).toBe(1);
    expect(recorded.change).toBe(1);
    expect(recorded.events.map((event) => event.type)).toEqual(["input", "change"]);
    for (const event of recorded.events) {
      expect(event.bubbles).toBe(true);
      expect(event.composed).toBe(true);
    }
  });

  it("Space selects like Enter and does not reopen on key release", async () => {
    const root = await render(BASIC);
    const select = selectIn(root);
    const recorded = record(select);
    await openWithKeyboard(select);
    await userEvent.keyboard("{ArrowDown}{ArrowDown} ");
    await settle();

    expect(select.value).toBe("date");
    expect(select.open).toBe(false);
    expect(recorded.change).toBe(1);
  });

  it("choosing the already selected option closes without events", async () => {
    const root = await render(BASIC);
    const select = selectIn(root);
    select.value = "apple";
    const recorded = record(select);
    await openWithKeyboard(select);
    await userEvent.keyboard("{Enter}");
    await settle();
    expect(select.open).toBe(false);
    expect(select.value).toBe("apple");
    expect(recorded.events).toHaveLength(0);
  });

  it("multiple: Enter and Space toggle options and keep the listbox open", async () => {
    const root = await render(`<san-select label="Fruit" multiple name="f">${FRUITS}</san-select>`);
    const select = selectIn(root);
    const recorded = record(select);
    await openWithKeyboard(select);
    await userEvent.keyboard("{Enter}{ArrowDown} ");
    await settle();

    expect(select.open).toBe(true);
    expect(select.values).toEqual(["apple", "banana"]);
    expect(activeText()).toBe("Banana");
    expect(recorded.input).toBe(2);
    expect(recorded.change).toBe(2);

    await userEvent.keyboard("{Enter}");
    await settle();
    expect(select.values).toEqual(["apple"]);
    expect(recorded.change).toBe(3);
    expect(optionNamed(select, "Apple").getAttribute("selected")).toBe("");
  });

  it("closes on Escape and returns focus to the trigger without events", async () => {
    const root = await render(BASIC);
    const select = selectIn(root);
    const recorded = record(select);
    await openWithKeyboard(select);
    await userEvent.keyboard("{Escape}");
    await settle();
    expect(select.open).toBe(false);
    expect(select.shadowRoot?.activeElement).toBe(trigger(select));
    expect(recorded.events).toHaveLength(0);
  });

  it("closes on Escape without closing an enclosing san-dialog", async () => {
    await render(`
      <san-dialog heading="Edit">
        <san-select label="Fruit">${FRUITS}</san-select>
      </san-dialog>
    `);
    const dialog = document.querySelector<SanDialog>("san-dialog");
    if (!dialog) {
      throw new Error("Expected san-dialog");
    }
    dialog.show();
    await settle();
    const select = selectIn(dialog);
    await openWithKeyboard(select);
    expect(select.open).toBe(true);

    await userEvent.keyboard("{Escape}");
    await settle();
    expect(select.open).toBe(false);
    expect(dialog.open).toBe(true);
    expect(select.shadowRoot?.activeElement).toBe(trigger(select));

    await userEvent.keyboard("{Escape}");
    await settle();
    expect(dialog.open).toBe(false);
  });

  it("closes on Tab and returns focus to the trigger", async () => {
    const root = await render(BASIC);
    const select = selectIn(root);
    await openWithKeyboard(select);
    await userEvent.keyboard("{Tab}");
    await settle();
    expect(select.open).toBe(false);
    expect(select.shadowRoot?.activeElement).toBe(trigger(select));
    expect(select.value).toBe("");
  });

  it("moves focus to the next enabled option when the focused one becomes disabled", async () => {
    const root = await render(BASIC);
    const select = selectIn(root);
    await openWithKeyboard(select);
    optionNamed(select, "Apple").disabled = true;
    await settle();
    expect(activeText()).toBe("Banana");
  });

  it("moves focus when the focused option is removed and closes when none is left", async () => {
    const root = await render(
      `<san-select label="Fruit"><san-option>One</san-option><san-option>Two</san-option></san-select>`,
    );
    const select = selectIn(root);
    await openWithKeyboard(select);
    optionNamed(select, "One").remove();
    await settle();
    expect(activeText()).toBe("Two");
    optionNamed(select, "Two").remove();
    await settle();
    expect(select.open).toBe(false);
  });
});

describe("<san-select> pointer", () => {
  it("click on the trigger toggles the listbox", async () => {
    const root = await render(BASIC);
    const select = selectIn(root);
    const button = trigger(select);
    await userEvent.click(button);
    await settle();
    expect(select.open).toBe(true);
    expect(document.activeElement).toBe(optionNamed(select, "Apple"));

    await userEvent.click(button);
    await settle();
    expect(select.open).toBe(false);
  });

  it("clicking an option selects it, closes and fires one input and one change", async () => {
    const root = await render(BASIC);
    const select = selectIn(root);
    const recorded = record(select);
    select.show();
    await settle();
    await userEvent.click(optionNamed(select, "Banana"));
    await settle();
    expect(select.value).toBe("banana");
    expect(select.open).toBe(false);
    expect(recorded.input).toBe(1);
    expect(recorded.change).toBe(1);
  });

  it("clicking a disabled option does nothing", async () => {
    const root = await render(BASIC);
    const select = selectIn(root);
    const recorded = record(select);
    select.show();
    await settle();
    await userEvent.click(optionNamed(select, "Cherry"), { force: true });
    await settle();
    expect(select.value).toBe("");
    expect(select.open).toBe(true);
    expect(recorded.events).toHaveLength(0);
  });

  it("multiple: clicking toggles options and keeps the listbox open", async () => {
    const root = await render(`<san-select label="Fruit" multiple>${FRUITS}</san-select>`);
    const select = selectIn(root);
    const recorded = record(select);
    select.show();
    await settle();
    await userEvent.click(optionNamed(select, "Apple"));
    await userEvent.click(optionNamed(select, "Date"));
    await settle();
    expect(select.open).toBe(true);
    expect(select.values).toEqual(["apple", "date"]);
    expect(recorded.change).toBe(2);
    await userEvent.click(optionNamed(select, "Apple"));
    await settle();
    expect(select.values).toEqual(["date"]);
  });

  it("light-dismisses on an outside click without changing the value", async () => {
    const root = await render(
      `${BASIC}<button id="outside" style="margin: 400px 0 0 0">Outside</button>`,
    );
    const select = selectIn(root);
    select.show();
    await settle();
    expect(select.open).toBe(true);
    await userEvent.click(document.getElementById("outside") as HTMLElement);
    await settle();
    expect(select.open).toBe(false);
    expect(select.value).toBe("");
    expect(trigger(select).getAttribute("aria-expanded")).toBe("false");
  });

  it("a real mouse click on an option selects it", async () => {
    const root = await render(BASIC);
    const select = selectIn(root);
    select.show();
    await settle();
    const banana = optionNamed(select, "Banana");
    const rect = banana.getBoundingClientRect();
    await mouseClick(rect.left + 4, rect.top + rect.height / 2);
    await settle();
    expect(select.value).toBe("banana");
  });
});

describe("<san-select> open state and accessibility tree", () => {
  it("exposes the open listbox, its options and aria-expanded in the accessibility tree", async () => {
    const root = await render(
      `<san-select label="Fruit" name="f">${FRUITS.replace('value="date"', 'value="date" selected')}</san-select>`,
    );
    const select = selectIn(root);
    select.show();
    await settle();

    const listboxes = await axNodes(["listbox"]);
    expect(listboxes).toHaveLength(1);
    expect(listboxes[0]?.name).toBe("Fruit");
    const buttons = (await axNodes(["button"])).filter((node) => node.haspopup === "listbox");
    expect(buttons[0]?.expanded).toBe("true");
    expect(buttons[0]?.name).toBe("Fruit Date");
    const options = await axNodes(["option"]);
    expect(options.find((node) => node.name === "Date")?.selected).toBe("true");
  });

  it("keeps the control's focused look while open and sets :state(open)", async () => {
    await emulateMedia({ reducedMotion: "reduce" });
    const root = await render(BASIC);
    const select = selectIn(root);
    const control = shadow(select, ".control");
    const resting = getComputedStyle(control).borderTopColor;
    select.show();
    await settle();
    expect(select.matches(":state(open)")).toBe(true);
    expect(getComputedStyle(control).borderTopColor).not.toBe(resting);
    select.hide();
    await settle();
    expect(select.matches(":state(open)")).toBe(false);
    expect(getComputedStyle(control).borderTopColor).toBe(resting);
  });

  it("places the panel below the trigger, at least as wide, with anchored states", async () => {
    const root = await render(BASIC);
    const select = selectIn(root);
    select.show();
    await settle();
    const control = shadow(select, ".control").getBoundingClientRect();
    const box = panel(select).getBoundingClientRect();
    expect(select.matches(":state(anchored)")).toBe(true);
    expect(select.matches(":state(side-bottom)")).toBe(true);
    expect(box.top).toBeGreaterThanOrEqual(control.bottom);
    expect(box.width).toBeGreaterThanOrEqual(control.width - 0.5);
    expect(Math.abs(box.left - control.left)).toBeLessThan(1);
  });

  it("falls back to JS positioning without CSS anchor positioning", async () => {
    overlaySupport.anchorPositioning = false;
    const root = await render(BASIC);
    const select = selectIn(root);
    select.show();
    await settle();
    const control = shadow(select, ".control").getBoundingClientRect();
    const box = panel(select).getBoundingClientRect();
    expect(select.matches(":state(fallback)")).toBe(true);
    expect(box.top).toBeGreaterThanOrEqual(control.bottom);
    expect(box.width).toBeGreaterThanOrEqual(control.width - 0.5);
  });

  it("is axe-clean closed and open (single and multiple)", async () => {
    const root = await render(`
      <main style="background: var(--san-surface); color: var(--san-text); padding: 16px;">
        <san-select label="Fruit" hint="Pick one" required>${FRUITS}</san-select>
        <san-select label="Many" multiple>${FRUITS}</san-select>
      </main>
    `);
    await expectAccessible(root);
    const [single, many] = document.querySelectorAll<SanSelect>("san-select");
    single?.show();
    await settle();
    await expectAccessible(root);
    single?.hide();
    many?.show();
    await settle();
    await expectAccessible(root);
  });

  it("is axe-clean with an explicit error", async () => {
    const root = await render(
      `<main style="background: var(--san-surface); color: var(--san-text); padding: 16px;"><san-select label="Fruit" error="Required">${FRUITS}</san-select></main>`,
    );
    await expectAccessible(root);
  });
});

describe("<san-select> forms", () => {
  it("accepts value and values assigned before connection (Lit property bindings)", async () => {
    const element = document.createElement("san-select") as SanSelect;
    element.setAttribute("name", "fruit");
    element.innerHTML = `<san-option value="a">A</san-option><san-option value="b">B</san-option>`;
    element.value = "b";
    expect(element.value).toBe("b");

    const form = document.createElement("form");
    form.append(element);
    document.body.append(form);
    await element.updateComplete;

    expect(element.value).toBe("b");
    expect(new FormData(form).get("fruit")).toBe("b");
    element.required = true;
    element.values = [];
    await element.updateComplete;
    expect(element.validity.valueMissing).toBe(true);
  });

  async function renderForm(select: string): Promise<HTMLFormElement> {
    const root = await render(`<form>${select}</form>`);
    return root.querySelector("form") as HTMLFormElement;
  }

  it("single: submits the value, nothing when none", async () => {
    const form = await renderForm(`<san-select name="fruit" label="Fruit">${FRUITS}</san-select>`);
    const select = selectIn(form);
    expect(new FormData(form).has("fruit")).toBe(false);
    select.value = "banana";
    await settle();
    expect(new FormData(form).getAll("fruit")).toEqual(["banana"]);
    select.value = "";
    await settle();
    expect(new FormData(form).has("fruit")).toBe(false);
  });

  it("multiple: submits the name repeated per value, nothing when none", async () => {
    const form = await renderForm(
      `<san-select name="fruit" label="Fruit" multiple>${FRUITS}</san-select>`,
    );
    const select = selectIn(form);
    expect(new FormData(form).has("fruit")).toBe(false);
    select.values = ["apple", "date"];
    await settle();
    expect(new FormData(form).getAll("fruit")).toEqual(["apple", "date"]);
    select.values = [];
    await settle();
    expect(new FormData(form).has("fruit")).toBe(false);
  });

  it("updates FormData after a user selection", async () => {
    const form = await renderForm(`<san-select name="fruit" label="Fruit">${FRUITS}</san-select>`);
    const select = selectIn(form);
    await openWithKeyboard(select);
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await settle();
    expect(new FormData(form).get("fruit")).toBe("banana");
  });

  it("submits nothing when disabled or inside a disabled fieldset", async () => {
    const root = await render(`
      <form>
        <san-select name="a" label="A" disabled>${FRUITS.replace('value="apple"', 'value="apple" selected')}</san-select>
        <fieldset disabled><san-select name="b" label="B">${FRUITS.replace('value="apple"', 'value="apple" selected')}</san-select></fieldset>
      </form>
    `);
    const form = root.querySelector("form") as HTMLFormElement;
    expect(new FormData(form).has("a")).toBe(false);
    expect(new FormData(form).has("b")).toBe(false);
  });

  it("required with no selection is valueMissing, anchored on the trigger", async () => {
    const form = await renderForm(
      `<san-select name="fruit" label="Fruit" required>${FRUITS}</san-select>`,
    );
    const select = selectIn(form);
    expect(select.validity.valueMissing).toBe(true);
    expect(select.validity.valid).toBe(false);
    expect(select.checkValidity()).toBe(false);
    expect(select.validationMessage).not.toBe("");
    expect(select.matches(":state(invalid)")).toBe(true);
    expect(select.matches(":state(user-invalid)")).toBe(false);
    expect(form.checkValidity()).toBe(false);

    select.value = "apple";
    await settle();
    expect(select.validity.valid).toBe(true);
    expect(select.checkValidity()).toBe(true);
    expect(select.matches(":state(invalid)")).toBe(false);
  });

  it("reveals :state(user-invalid) and the validation message after reportValidity", async () => {
    const form = await renderForm(
      `<san-select name="fruit" label="Fruit" required>${FRUITS}</san-select>`,
    );
    const select = selectIn(form);
    select.reportValidity();
    await settle();
    expect(select.matches(":state(user-invalid)")).toBe(true);
    expect(shadow(select, ".error").hasAttribute("hidden")).toBe(false);
    expect(shadow(select, ".error").textContent?.trim()).toBe(select.validationMessage);

    await openWithKeyboard(select);
    await userEvent.keyboard("{Enter}");
    await settle();
    expect(select.matches(":state(user-invalid)")).toBe(false);
    expect(select.matches(":state(user-valid)")).toBe(true);
    expect(shadow(select, ".error").hasAttribute("hidden")).toBe(true);
  });

  it("form reset restores the options that had the selected attribute at first connection", async () => {
    const form = await renderForm(
      `<san-select name="fruit" label="Fruit">${FRUITS.replace('value="banana"', 'value="banana" selected')}</san-select>`,
    );
    const select = selectIn(form);
    select.value = "date";
    await settle();
    expect(new FormData(form).get("fruit")).toBe("date");

    form.reset();
    await settle();
    expect(select.value).toBe("banana");
    expect(new FormData(form).get("fruit")).toBe("banana");
    expect(valueText(select)).toBe("Banana");
  });

  it("form reset clears a selection that was not there by default (multiple)", async () => {
    const form = await renderForm(
      `<san-select name="fruit" label="Fruit" multiple>${FRUITS.replace('value="apple"', 'value="apple" selected')}</san-select>`,
    );
    const select = selectIn(form);
    select.values = ["banana", "date"];
    await settle();
    form.reset();
    await settle();
    expect(select.values).toEqual(["apple"]);
    expect(new FormData(form).getAll("fruit")).toEqual(["apple"]);
  });

  it("supports restoreFormState for single and multiple selects", async () => {
    const form = await renderForm(`
      <san-select id="one" name="one" label="One">${FRUITS}</san-select>
      <san-select id="many" name="many" label="Many" multiple>${FRUITS}</san-select>
    `);
    const one = selectIn(form, "#one");
    const many = selectIn(form, "#many");
    one.formStateRestoreCallback("date", "restore");
    const restored = new FormData();
    restored.append("many", "apple");
    restored.append("many", "banana");
    many.formStateRestoreCallback(restored, "restore");
    await settle();
    expect(one.value).toBe("date");
    expect(many.values).toEqual(["apple", "banana"]);
    expect(new FormData(form).get("one")).toBe("date");
    expect(new FormData(form).getAll("many")).toEqual(["apple", "banana"]);
  });

  it("a programmatic change to an option's value updates the submitted value", async () => {
    const form = await renderForm(
      `<san-select name="fruit" label="Fruit">${FRUITS.replace('value="banana"', 'value="banana" selected')}</san-select>`,
    );
    const select = selectIn(form);
    optionNamed(select, "Banana").setAttribute("value", "plantain");
    await settle();
    expect(select.value).toBe("plantain");
    expect(new FormData(form).get("fruit")).toBe("plantain");
  });
});

describe("<san-select> tier-5 properties", () => {
  it("maps the field properties onto the control", async () => {
    await emulateMedia({ reducedMotion: "reduce" });
    const root = await render(BASIC);
    const select = selectIn(root);
    const control = shadow(select, ".control");
    const text = trigger(select);
    select.style.setProperty("--san-select-bg", "rgb(1, 2, 3)");
    select.style.setProperty("--san-select-border", "rgb(4, 5, 6)");
    select.style.setProperty("--san-select-radius", "11px");
    select.style.setProperty("--san-select-height", "70px");
    select.style.setProperty("--san-select-padding-inline", "21px");
    select.style.setProperty("--san-select-fg", "rgb(7, 8, 9)");
    select.style.setProperty("--san-select-label-color", "rgb(10, 11, 12)");
    select.style.setProperty("--san-select-icon-size", "30px");

    const style = getComputedStyle(control);
    expect(style.backgroundColor).toBe("rgb(1, 2, 3)");
    expect(style.borderTopColor).toBe("rgb(4, 5, 6)");
    expect(style.borderTopLeftRadius).toBe("11px");
    expect(style.minBlockSize).toBe("70px");
    expect(style.paddingLeft).toBe("21px");
    expect(getComputedStyle(text).color).toBe("rgb(7, 8, 9)");
    expect(getComputedStyle(shadow(select, ".label")).color).toBe("rgb(10, 11, 12)");
    expect(getComputedStyle(shadow(select, ".chevron svg")).width).toBe("30px");
  });

  it("maps the placeholder color, font and label font", async () => {
    const root = await render(BASIC);
    const select = selectIn(root);
    select.style.setProperty("--san-select-placeholder-color", "rgb(9, 8, 7)");
    select.style.setProperty("--san-select-font", "italic 20px serif");
    select.style.setProperty("--san-select-label-font", "bold 13px monospace");
    expect(getComputedStyle(shadow(select, ".value")).color).toBe("rgb(9, 8, 7)");
    expect(getComputedStyle(select).fontSize).toBe("20px");
    expect(getComputedStyle(shadow(select, ".label")).fontSize).toBe("13px");
  });

  it("maps the gap and the focus border", async () => {
    await emulateMedia({ reducedMotion: "reduce" });
    const root = await render(BASIC);
    const select = selectIn(root);
    select.style.setProperty("--san-select-gap", "17px");
    select.style.setProperty("--san-select-border-focus", "rgb(1, 1, 1)");
    expect(getComputedStyle(shadow(select, ".control")).columnGap).toBe("17px");
    trigger(select).focus();
    await settle();
    expect(getComputedStyle(shadow(select, ".control")).borderTopColor).toBe("rgb(1, 1, 1)");
  });

  it("maps the panel properties onto the shared panel hooks", async () => {
    const root = await render(BASIC);
    const select = selectIn(root);
    select.style.setProperty("--san-select-background", "rgb(1, 2, 3)");
    select.style.setProperty("--san-select-border-color", "rgb(4, 5, 6)");
    select.style.setProperty("--san-select-panel-radius", "13px");
    select.style.setProperty("--san-select-shadow", "none");
    select.style.setProperty("--san-select-panel-padding", "9px");
    select.style.setProperty("--san-select-max-height", "100px");
    select.show();
    await settle();

    const style = getComputedStyle(panel(select));
    expect(style.backgroundColor).toBe("rgb(1, 2, 3)");
    expect(style.borderTopColor).toBe("rgb(4, 5, 6)");
    expect(style.borderTopLeftRadius).toBe("13px");
    expect(style.boxShadow).toBe("none");
    expect(style.paddingTop).toBe("9px");
    expect(style.maxBlockSize).toBe("100px");
  });

  it("maps --san-select-offset onto the gap to the control", async () => {
    const root = await render(BASIC);
    const select = selectIn(root);
    select.style.setProperty("--san-select-offset", "25px");
    select.show();
    await settle();
    expect(getComputedStyle(panel(select)).marginTop).toBe("25px");
  });

  it("uses system colors in forced-colors mode", async () => {
    const root = await render(`
      ${BASIC}
      <div id="probe" style="background: Canvas; border: 1px solid CanvasText"></div>
    `);
    const select = selectIn(root);
    select.show();
    await settle();
    await emulateMedia({ forcedColors: "active" });

    const style = getComputedStyle(panel(select));
    const probe = getComputedStyle(document.getElementById("probe") as HTMLElement);
    expect(style.backgroundColor).toBe(probe.backgroundColor);
    expect(style.borderTopColor).toBe(probe.borderTopColor);
    expect(style.boxShadow).toBe("none");
    const control = getComputedStyle(shadow(select, ".control"));
    expect(control.backgroundColor).toBe(probe.backgroundColor);
  });
});
