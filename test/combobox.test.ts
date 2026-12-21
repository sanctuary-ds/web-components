import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import "../src/components/combobox/register.js";
import "../src/components/dialog/register.js";
import type { SanChip } from "../src/components/chip/index.js";
import { SanCombobox } from "../src/components/combobox/index.js";
import type { SanDialog } from "../src/components/dialog/index.js";
import { SanOption } from "../src/components/option/index.js";
import { SanCombobox as RootSanCombobox } from "../src/index.js";
import { overlaySupport } from "../src/internal/overlay/support.js";
import { expectAccessible } from "./helpers/a11y.js";
import { axNodes } from "./helpers/ax.js";
import { emulateMedia } from "./helpers/media.js";
import { mouseHover, mouseReset } from "./helpers/mouse.js";

const SUPPORT = { ...overlaySupport };

const FRUITS = `
  <san-option value="apple">Apple</san-option>
  <san-option value="banana">Banana</san-option>
  <san-option value="cherry" disabled>Cherry</san-option>
  <san-option value="date">Date</san-option>
  <san-option value="elder">Elderberry</san-option>
  <san-option value="acai">Açaí</san-option>
`;

const BASIC = `
  <div style="padding: 40px 120px">
    <san-combobox id="fruit" label="Fruit" placeholder="Pick a fruit" name="fruit">${FRUITS}</san-combobox>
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
  for (const element of document.querySelectorAll("san-combobox, san-option, san-dialog")) {
    await (element as SanCombobox).updateComplete;
  }
  await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
}

function comboIn(root: ParentNode = document, selector = "san-combobox"): SanCombobox {
  const combo = root.querySelector<SanCombobox>(selector);
  if (!combo) {
    throw new Error(`Expected ${selector}`);
  }
  return combo;
}

function shadow<T extends HTMLElement = HTMLElement>(combo: SanCombobox, selector: string): T {
  const element = combo.shadowRoot?.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Expected ${selector} in the shadow root`);
  }
  return element;
}

const input = (combo: SanCombobox) => shadow<HTMLInputElement>(combo, "input[part='input']");
const panel = (combo: SanCombobox) => shadow(combo, ".panel");
const chips = (combo: SanCombobox) =>
  Array.from(combo.shadowRoot?.querySelectorAll<SanChip>("san-chip") ?? []);
const chipLabels = (combo: SanCombobox) => chips(combo).map((chip) => chip.textContent?.trim());

function optionNamed(combo: SanCombobox, text: string): SanOption {
  const option = [...combo.querySelectorAll<SanOption>("san-option")].find(
    (candidate) => candidate.textContent?.trim() === text,
  );
  if (!option) {
    throw new Error(`Expected option ${text}`);
  }
  return option;
}

const visibleLabels = (combo: SanCombobox) =>
  [...combo.querySelectorAll<SanOption>("san-option")]
    .filter((option) => !option.hidden)
    .map((option) => option.label);

/** The option the input currently points at through `ariaActiveDescendantElement`. */
function activeOption(combo: SanCombobox): string | undefined {
  const target = (input(combo) as unknown as { ariaActiveDescendantElement: Element | null })
    .ariaActiveDescendantElement;
  return target?.textContent?.trim();
}

async function focusInput(combo: SanCombobox): Promise<void> {
  input(combo).focus();
  await settle();
}

async function type(combo: SanCombobox, text: string): Promise<void> {
  await focusInput(combo);
  await userEvent.keyboard(text);
  await settle();
}

interface Recorded {
  input: number;
  change: number;
  events: Event[];
}

function record(combo: SanCombobox): Recorded {
  const recorded: Recorded = { input: 0, change: 0, events: [] };
  combo.addEventListener("input", (event) => {
    recorded.input += 1;
    recorded.events.push(event);
  });
  combo.addEventListener("change", (event) => {
    recorded.change += 1;
    recorded.events.push(event);
  });
  return recorded;
}

async function renderForm(markup: string): Promise<HTMLFormElement> {
  const root = await render(`<form>${markup}</form>`);
  return root.querySelector("form") as HTMLFormElement;
}

afterEach(async () => {
  Object.assign(overlaySupport, SUPPORT);
  await emulateMedia({ forcedColors: null, reducedMotion: null });
  document.body.replaceChildren();
});

describe("registration and exports", () => {
  it("registers the element and re-exports the class from the package root", () => {
    expect(customElements.get("san-combobox")).toBe(SanCombobox);
    expect(customElements.get("san-option")).toBe(SanOption);
    expect(customElements.get("san-chip")).toBeDefined();
    expect(RootSanCombobox).toBe(SanCombobox);
  });
});

describe("<san-option> additions", () => {
  it("highlight() shows :state(highlighted) without focus, and select behavior stays", async () => {
    const root = await render(BASIC);
    const option = optionNamed(comboIn(root), "Apple");
    expect(option.matches(":state(highlighted)")).toBe(false);
    option.highlight(true);
    expect(option.matches(":state(highlighted)")).toBe(true);
    expect(document.activeElement).not.toBe(option);
    option.highlight(false);
    expect(option.matches(":state(highlighted)")).toBe(false);
  });

  it("an option with the hidden attribute is not rendered", async () => {
    const root = await render(BASIC);
    const option = optionNamed(comboIn(root), "Apple");
    option.hidden = true;
    await option.updateComplete;
    expect(getComputedStyle(option).display).toBe("none");
  });
});

describe("rendering and ARIA", () => {
  it("renders a native input with combobox semantics and a labelled listbox", async () => {
    const root = await render(BASIC);
    const combo = comboIn(root);
    const field = input(combo);
    expect(field.getAttribute("role")).toBe("combobox");
    expect(field.getAttribute("aria-autocomplete")).toBe("list");
    expect(field.getAttribute("aria-expanded")).toBe("false");
    expect(field.getAttribute("aria-controls")).toBe("panel");
    expect(field.placeholder).toBe("Pick a fruit");
    expect(panel(combo).getAttribute("role")).toBe("listbox");
    expect(panel(combo).getAttribute("part")).toBe("listbox");
    expect(panel(combo).getAttribute("aria-multiselectable")).toBeNull();
    expect(panel(combo).getAttribute("aria-labelledby")).toBe("label");
    const chevron = shadow(combo, "[part='chevron']");
    expect(chevron.getAttribute("aria-hidden")).toBe("true");
    expect(chevron.getAttribute("tabindex")).toBe("-1");
    expect(combo.open).toBe(false);
    expect(combo.inputValue).toBe("");
    expect(combo.value).toBe("");
    expect(combo.values).toEqual([]);
    expect(combo.selectedOptions).toEqual([]);
    expect(combo.filter).toBe("contains");
    expect(combo.emptyLabel).toBe("No results");
    expect(combo.variant).toBe("outlined");
    expect(combo.size).toBe("md");
    expect(shadow(combo, "label").getAttribute("for")).toBe("input");
  });

  it("exposes combobox name, expanded state and the multiselectable listbox in the accessibility tree", async () => {
    const root = await render(`<san-combobox label="Fruit" multiple>${FRUITS}</san-combobox>`);
    const combo = comboIn(root);
    const closed = (await axNodes(["combobox"])).find((node) => node.name === "Fruit");
    expect(closed?.expanded).toBe("false");
    combo.show();
    await settle();
    const open = (await axNodes(["combobox"])).find((node) => node.name === "Fruit");
    expect(open?.expanded).toBe("true");
    expect(panel(combo).getAttribute("aria-multiselectable")).toBe("true");
    const listboxes = await axNodes(["listbox"]);
    expect(listboxes.map((node) => node.name)).toContain("Fruit");
    expect(combo.matches(":state(open)")).toBe(true);
  });

  it("renders label, hint and error with describedby, aria-required and invalid state", async () => {
    const root = await render(
      `<san-combobox label="Fruit" hint="Pick one" error="Required" required>${FRUITS}</san-combobox>`,
    );
    const combo = comboIn(root);
    expect(shadow(combo, "label").textContent).toContain("Fruit");
    expect(shadow(combo, "#hint").textContent?.trim()).toBe("Pick one");
    expect(shadow(combo, "#error").textContent?.trim()).toBe("Required");
    expect(input(combo).getAttribute("aria-describedby")).toBe("error hint");
    expect(input(combo).getAttribute("aria-required")).toBe("true");
    expect(input(combo).getAttribute("aria-invalid")).toBe("true");
    expect(combo.matches(":state(error)")).toBe(true);
  });

  it("uses aria-label when there is no visible label and hide-label keeps the label accessible", async () => {
    const root = await render(`
      <san-combobox id="a" aria-label="Search fruit">${FRUITS}</san-combobox>
      <san-combobox id="b" label="Hidden" hide-label>${FRUITS}</san-combobox>
    `);
    expect(input(comboIn(root, "#a")).getAttribute("aria-label")).toBe("Search fruit");
    expect(shadow(comboIn(root, "#b"), "label").classList.contains("sr-only")).toBe(true);
  });

  it("shows the label of preselected options in the input", async () => {
    const root = await render(
      `<san-combobox label="Fruit">${FRUITS.replace('value="date"', 'value="date" selected')}</san-combobox>`,
    );
    const combo = comboIn(root);
    expect(input(combo).value).toBe("Date");
    expect(combo.inputValue).toBe("Date");
    expect(combo.value).toBe("date");
    expect(combo.selectedOptions.map((option) => option.label)).toEqual(["Date"]);
  });

  it("is axe-clean closed, open, empty, multiple and with errors", async () => {
    const root = await render(`
      <main style="background: var(--san-surface); color: var(--san-text); padding: 16px;">
        <san-combobox id="a" label="Fruit" hint="Hint">${FRUITS}</san-combobox>
        <san-combobox id="b" label="Many" multiple>${FRUITS.replace('value="apple"', 'value="apple" selected')}</san-combobox>
        <san-combobox id="c" label="Bad" error="Wrong">${FRUITS}</san-combobox>
      </main>
    `);
    await expectAccessible(root);
    const a = comboIn(root, "#a");
    a.show();
    await settle();
    await expectAccessible(root);
    await type(a, "zzz");
    expect(shadow(a, "[part='empty']")).toBeDefined();
    await expectAccessible(root);
    const b = comboIn(root, "#b");
    b.show();
    await settle();
    await expectAccessible(root);
  });
});

describe("filtering", () => {
  it("hides options not containing the query, ignoring case and diacritics", async () => {
    const root = await render(BASIC);
    const combo = comboIn(root);
    const recorded = record(combo);
    await type(combo, "AN");
    expect(combo.open).toBe(true);
    expect(combo.inputValue).toBe("AN");
    expect(visibleLabels(combo)).toEqual(["Banana"]);
    expect(recorded.input).toBe(2);
    expect(recorded.change).toBe(0);
    expect(recorded.events[0]).toBeInstanceOf(InputEvent);
    expect(recorded.events[0]?.composed).toBe(true);
    expect(combo.querySelectorAll("san-option[hidden]")).toHaveLength(5);

    await userEvent.keyboard("{Backspace}{Backspace}");
    await settle();
    expect(combo.inputValue).toBe("");
    expect(visibleLabels(combo)).toHaveLength(6);

    await userEvent.keyboard("acai");
    await settle();
    expect(visibleLabels(combo)).toEqual(["Açaí"]);
    await userEvent.keyboard("{Backspace}{Backspace}{Backspace}{Backspace}çaí");
    await settle();
    expect(visibleLabels(combo)).toEqual(["Açaí"]);
  });

  it("shows the empty label when nothing matches and hides it again otherwise", async () => {
    const root = await render(
      `<san-combobox label="Fruit" empty-label="Nada">${FRUITS}</san-combobox>`,
    );
    const combo = comboIn(root);
    await type(combo, "zzz");
    expect(visibleLabels(combo)).toEqual([]);
    const empty = shadow(combo, "[part='empty']");
    expect(empty.hidden).toBe(false);
    expect(empty.textContent?.trim()).toBe("Nada");
    expect(shadow(combo, "[role='status']").textContent?.trim()).toBe("Nada");
    await userEvent.keyboard("{Backspace}{Backspace}{Backspace}");
    await settle();
    expect(shadow(combo, "[part='empty']").hidden).toBe(true);
    expect(shadow(combo, "[role='status']").textContent?.trim()).toBe("");
  });

  it("filter=none never hides options and still reports input events", async () => {
    const root = await render(`<san-combobox label="Fruit" filter="none">${FRUITS}</san-combobox>`);
    const combo = comboIn(root);
    const recorded = record(combo);
    await type(combo, "zzz");
    expect(visibleLabels(combo)).toHaveLength(6);
    expect(combo.querySelectorAll("san-option[hidden]")).toHaveLength(0);
    expect(combo.inputValue).toBe("zzz");
    expect(recorded.input).toBe(3);
    expect(shadow(combo, "[part='empty']").hidden).toBe(true);
  });

  it("leaves options hidden by the application alone", async () => {
    const root = await render(BASIC);
    const combo = comboIn(root);
    optionNamed(combo, "Apple").hidden = true;
    await type(combo, "a");
    await userEvent.keyboard("{Backspace}");
    await settle();
    expect(optionNamed(combo, "Apple").hidden).toBe(true);
    expect(visibleLabels(combo)).toHaveLength(5);
  });

  it("does not filter by the selected label when reopened", async () => {
    const root = await render(BASIC);
    const combo = comboIn(root);
    combo.value = "banana";
    await settle();
    combo.show();
    await settle();
    expect(input(combo).value).toBe("Banana");
    expect(visibleLabels(combo)).toHaveLength(6);
  });
});

describe("keyboard", () => {
  it("typing opens without activating an option; arrows move over visible enabled options with wrap", async () => {
    const root = await render(BASIC);
    const combo = comboIn(root);
    await type(combo, "e");
    expect(combo.open).toBe(true);
    expect(input(combo).getAttribute("aria-expanded")).toBe("true");
    expect(activeOption(combo)).toBeUndefined();
    expect(visibleLabels(combo)).toEqual(
      ["Apple", "Cherry", "Date", "Elderberry", "Açaí"].filter((l) =>
        l.toLowerCase().includes("e"),
      ),
    );

    await userEvent.keyboard("{ArrowDown}");
    expect(activeOption(combo)).toBe("Apple");
    await userEvent.keyboard("{ArrowDown}");
    expect(activeOption(combo)).toBe("Date");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(activeOption(combo)).toBe("Apple");
    await userEvent.keyboard("{ArrowUp}");
    expect(activeOption(combo)).toBe("Elderberry");
    expect(document.activeElement).toBe(combo);
    expect(combo.shadowRoot?.activeElement).toBe(input(combo));
  });

  it("exposes the active option in the accessibility tree and shows :state(highlighted)", async () => {
    const root = await render(BASIC);
    const combo = comboIn(root);
    await focusInput(combo);
    await userEvent.keyboard("{ArrowDown}");
    await settle();
    expect(combo.open).toBe(true);
    expect(activeOption(combo)).toBe("Apple");
    expect(optionNamed(combo, "Apple").matches(":state(highlighted)")).toBe(true);
    const options = await axNodes(["option"]);
    expect(options.map((node) => node.name)).toContain("Apple");
    await userEvent.keyboard("{ArrowDown}");
    expect(optionNamed(combo, "Apple").matches(":state(highlighted)")).toBe(false);
    expect(optionNamed(combo, "Banana").matches(":state(highlighted)")).toBe(true);
    expect(activeOption(combo)).toBe("Banana");
    expect(optionNamed(combo, "Banana").matches(":focus")).toBe(false);
  });

  it("first ArrowDown activates the selected option, else the first; ArrowUp the selected, else the last enabled", async () => {
    const root = await render(
      `<div><san-combobox id="a" label="A">${FRUITS.replace('value="date"', 'value="date" selected')}</san-combobox><san-combobox id="b" label="B">${FRUITS}</san-combobox></div>`,
    );
    const a = comboIn(root, "#a");
    await focusInput(a);
    await userEvent.keyboard("{ArrowDown}");
    expect(activeOption(a)).toBe("Date");
    a.hide();
    const b = comboIn(root, "#b");
    await focusInput(b);
    await userEvent.keyboard("{ArrowUp}");
    await settle();
    expect(b.open).toBe(true);
    expect(activeOption(b)).toBe("Açaí");
    await userEvent.keyboard("{ArrowUp}{ArrowUp}");
    expect(activeOption(b)).toBe("Date");
    await userEvent.keyboard("{ArrowUp}");
    expect(activeOption(b)).toBe("Banana");
  });

  it("skips disabled options and never selects them", async () => {
    const root = await render(BASIC);
    const combo = comboIn(root);
    await focusInput(combo);
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
    expect(activeOption(combo)).toBe("Date");
    expect(combo.value).toBe("");
  });

  it("Alt+ArrowDown opens, Alt+ArrowUp closes, Left/Right/Home/End stay text editing", async () => {
    const root = await render(BASIC);
    const combo = comboIn(root);
    await focusInput(combo);
    await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
    await settle();
    expect(combo.open).toBe(true);
    expect(activeOption(combo)).toBeUndefined();
    await userEvent.keyboard("{Alt>}{ArrowUp}{/Alt}");
    await settle();
    expect(combo.open).toBe(false);

    await userEvent.keyboard("abc{Home}X{End}Y{ArrowLeft}Z");
    await settle();
    expect(input(combo).value).toBe("XabcZY");
    expect(activeOption(combo)).toBeUndefined();
  });

  it("Enter selects the active option; without one it does nothing", async () => {
    const root = await render(BASIC);
    const combo = comboIn(root);
    const recorded = record(combo);
    await type(combo, "ban");
    await userEvent.keyboard("{Enter}");
    await settle();
    expect(combo.open).toBe(true);
    expect(combo.value).toBe("");
    expect(recorded.change).toBe(0);
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await settle();
    expect(combo.value).toBe("banana");
    expect(input(combo).value).toBe("Banana");
    expect(combo.open).toBe(false);
    expect(combo.matches(":state(open)")).toBe(false);
    expect(recorded.change).toBe(1);
    expect(recorded.input).toBe(3);
    expect(combo.shadowRoot?.activeElement).toBe(input(combo));
    expect(visibleLabels(combo)).toHaveLength(6);
  });

  it("Escape closes without committing and consumes the key; Tab closes and moves on", async () => {
    const root = await render(
      `<div><san-combobox label="Fruit">${FRUITS}</san-combobox><button id="next">next</button></div>`,
    );
    const combo = comboIn(root);
    combo.value = "apple";
    await settle();
    await type(combo, "{Backspace}{Backspace}{Backspace}");
    expect(combo.open).toBe(true);
    await userEvent.keyboard("{Escape}");
    await settle();
    expect(combo.open).toBe(false);
    expect(input(combo).value).toBe("Ap");
    expect(combo.value).toBe("apple");

    await userEvent.keyboard("{Tab}");
    await settle();
    expect(document.activeElement?.id).toBe("next");
    expect(input(combo).value).toBe("Apple");
    expect(combo.value).toBe("apple");
  });

  it("closes on Escape without closing an enclosing san-dialog", async () => {
    await render(`
      <san-dialog heading="Edit">
        <san-combobox label="Fruit">${FRUITS}</san-combobox>
      </san-dialog>
    `);
    const dialog = document.querySelector<SanDialog>("san-dialog");
    if (!dialog) {
      throw new Error("Expected san-dialog");
    }
    dialog.show();
    await settle();
    const combo = comboIn(dialog);
    await type(combo, "a");
    expect(combo.open).toBe(true);

    await userEvent.keyboard("{Escape}");
    await settle();
    expect(combo.open).toBe(false);
    expect(dialog.open).toBe(true);
    expect(combo.shadowRoot?.activeElement).toBe(input(combo));

    await userEvent.keyboard("{Escape}");
    await settle();
    expect(dialog.open).toBe(false);
  });

  it("clears the active option when the filter changes and when closing", async () => {
    const root = await render(BASIC);
    const combo = comboIn(root);
    await focusInput(combo);
    await userEvent.keyboard("{ArrowDown}");
    expect(activeOption(combo)).toBe("Apple");
    await userEvent.keyboard("b");
    await settle();
    expect(activeOption(combo)).toBeUndefined();
    expect(optionNamed(combo, "Apple").matches(":state(highlighted)")).toBe(false);
    await userEvent.keyboard("{ArrowDown}");
    expect(activeOption(combo)).toBe("Banana");
    combo.hide();
    await settle();
    expect(activeOption(combo)).toBeUndefined();
    expect(optionNamed(combo, "Banana").matches(":state(highlighted)")).toBe(false);
  });
});

describe("pointer", () => {
  it("clicking the input opens; clicking the chevron toggles; focus stays in the input", async () => {
    const root = await render(BASIC);
    const combo = comboIn(root);
    await userEvent.click(input(combo));
    await settle();
    expect(combo.open).toBe(true);
    expect(combo.shadowRoot?.activeElement).toBe(input(combo));
    await userEvent.click(shadow(combo, "[part='chevron']"));
    await settle();
    expect(combo.open).toBe(false);
    expect(combo.shadowRoot?.activeElement).toBe(input(combo));
    await userEvent.click(shadow(combo, "[part='chevron']"));
    await settle();
    expect(combo.open).toBe(true);
    expect(combo.shadowRoot?.activeElement).toBe(input(combo));
  });

  it("hover sets the active option; click selects, closes and fires one change", async () => {
    const root = await render(BASIC);
    const combo = comboIn(root);
    const recorded = record(combo);
    await focusInput(combo);
    combo.show();
    await settle();
    await mouseHover(optionNamed(combo, "Date"));
    await settle();
    expect(activeOption(combo)).toBe("Date");
    expect(optionNamed(combo, "Date").matches(":state(highlighted)")).toBe(true);

    await userEvent.click(optionNamed(combo, "Banana"));
    await settle();
    expect(combo.value).toBe("banana");
    expect(input(combo).value).toBe("Banana");
    expect(combo.open).toBe(false);
    expect(combo.shadowRoot?.activeElement).toBe(input(combo));
    expect(recorded.change).toBe(1);
    expect(recorded.input).toBe(0);
    expect(optionNamed(combo, "Banana").selected).toBe(true);
  });

  it("clicking a disabled option does nothing", async () => {
    const root = await render(BASIC);
    const combo = comboIn(root);
    const recorded = record(combo);
    combo.show();
    await settle();
    await userEvent.click(optionNamed(combo, "Cherry"), { force: true });
    await settle();
    expect(combo.value).toBe("");
    expect(combo.open).toBe(true);
    expect(recorded.change).toBe(0);
  });

  it("closes on outside click and on blur", async () => {
    const root = await render(
      `<div><san-combobox label="Fruit">${FRUITS}</san-combobox><button id="out" style="position: fixed; right: 0; bottom: 0">out</button></div>`,
    );
    const combo = comboIn(root);
    await userEvent.click(input(combo));
    await settle();
    expect(combo.open).toBe(true);
    await userEvent.click(root.querySelector("#out") as HTMLElement);
    await settle();
    expect(combo.open).toBe(false);

    await focusInput(combo);
    combo.show();
    await settle();
    (root.querySelector("#out") as HTMLElement).focus();
    await settle();
    expect(combo.open).toBe(false);
  });

  it("show() and hide() open and close programmatically; disabled never opens", async () => {
    const root = await render(
      `<div><san-combobox id="a" label="A">${FRUITS}</san-combobox><san-combobox id="b" label="B" disabled>${FRUITS}</san-combobox></div>`,
    );
    const a = comboIn(root, "#a");
    a.show();
    await settle();
    expect(a.open).toBe(true);
    a.hide();
    await settle();
    expect(a.open).toBe(false);
    const b = comboIn(root, "#b");
    b.show();
    await settle();
    expect(b.open).toBe(false);
    expect(input(b).disabled).toBe(true);
  });
});

describe("single, strict", () => {
  it("reverts text that is not the selected label on blur, without a change event", async () => {
    const root = await render(
      `<div><san-combobox label="Fruit">${FRUITS.replace('value="date"', 'value="date" selected')}</san-combobox><button id="out">x</button></div>`,
    );
    const combo = comboIn(root);
    const recorded = record(combo);
    await type(combo, "{Backspace}{Backspace}zz");
    expect(input(combo).value).toBe("Dazz");
    (root.querySelector("#out") as HTMLElement).focus();
    await settle();
    expect(input(combo).value).toBe("Date");
    expect(combo.inputValue).toBe("Date");
    expect(combo.value).toBe("date");
    expect(combo.open).toBe(false);
    expect(recorded.change).toBe(0);
    expect(recorded.input).toBe(4);
    expect(visibleLabels(combo)).toHaveLength(6);
  });

  it("reverts to an empty input when nothing is selected", async () => {
    const root = await render(
      `<div><san-combobox label="Fruit">${FRUITS}</san-combobox><button id="out">x</button></div>`,
    );
    const combo = comboIn(root);
    await type(combo, "app");
    (root.querySelector("#out") as HTMLElement).focus();
    await settle();
    expect(input(combo).value).toBe("");
    expect(combo.value).toBe("");
  });

  it("an empty input on commit clears the selection as a user change", async () => {
    const root = await render(
      `<div><san-combobox label="Fruit">${FRUITS.replace('value="date"', 'value="date" selected')}</san-combobox><button id="out">x</button></div>`,
    );
    const combo = comboIn(root);
    const recorded = record(combo);
    await type(combo, "{Backspace}{Backspace}{Backspace}{Backspace}");
    (root.querySelector("#out") as HTMLElement).focus();
    await settle();
    expect(combo.value).toBe("");
    expect(combo.values).toEqual([]);
    expect(combo.selectedOptions).toEqual([]);
    expect(optionNamed(combo, "Date").selected).toBe(false);
    expect(input(combo).value).toBe("");
    expect(recorded.change).toBe(1);
  });

  it("selecting a different option replaces the selection; re-selecting fires no change", async () => {
    const root = await render(
      `<san-combobox label="Fruit">${FRUITS.replace('value="date"', 'value="date" selected')}</san-combobox>`,
    );
    const combo = comboIn(root);
    const recorded = record(combo);
    combo.show();
    await settle();
    await userEvent.click(optionNamed(combo, "Apple"));
    await settle();
    expect(combo.values).toEqual(["apple"]);
    expect(optionNamed(combo, "Date").selected).toBe(false);
    expect(recorded.change).toBe(1);
    combo.show();
    await settle();
    await userEvent.click(optionNamed(combo, "Apple"));
    await settle();
    expect(recorded.change).toBe(1);
    expect(combo.open).toBe(false);
  });

  it("typed text equal to an option label is not accepted without choosing (strict)", async () => {
    const root = await render(
      `<div><san-combobox label="Fruit">${FRUITS}</san-combobox><button id="out">x</button></div>`,
    );
    const combo = comboIn(root);
    await type(combo, "Banana");
    (root.querySelector("#out") as HTMLElement).focus();
    await settle();
    expect(combo.value).toBe("");
    expect(input(combo).value).toBe("");
  });
});

describe("single, allow-custom", () => {
  const markup = `<div><san-combobox label="Fruit" name="fruit" allow-custom>${FRUITS}</san-combobox><button id="out">x</button></div>`;

  it("Enter without an active option commits custom text as the value", async () => {
    const root = await render(markup);
    const combo = comboIn(root);
    const recorded = record(combo);
    await type(combo, "Kiwi{Enter}");
    expect(combo.value).toBe("Kiwi");
    expect(combo.values).toEqual(["Kiwi"]);
    expect(combo.selectedOptions).toEqual([]);
    expect(input(combo).value).toBe("Kiwi");
    expect(combo.open).toBe(false);
    expect(recorded.change).toBe(1);
    expect(recorded.input).toBe(4);
  });

  it("text equal (case-insensitive) to an option label selects that option", async () => {
    const root = await render(markup);
    const combo = comboIn(root);
    const recorded = record(combo);
    await type(combo, "banana{Enter}");
    expect(combo.value).toBe("banana");
    expect(combo.selectedOptions.map((option) => option.label)).toEqual(["Banana"]);
    expect(input(combo).value).toBe("Banana");
    expect(recorded.change).toBe(1);
  });

  it("blur commits custom text; unchanged text fires no change; empty clears", async () => {
    const root = await render(markup);
    const combo = comboIn(root);
    const recorded = record(combo);
    await type(combo, "Kiwi");
    (root.querySelector("#out") as HTMLElement).focus();
    await settle();
    expect(combo.value).toBe("Kiwi");
    expect(recorded.change).toBe(1);

    await type(combo, "{Backspace}{Backspace}{Backspace}{Backspace}Kiwi");
    (root.querySelector("#out") as HTMLElement).focus();
    await settle();
    expect(recorded.change).toBe(1);

    await type(combo, "{Backspace}{Backspace}{Backspace}{Backspace}");
    (root.querySelector("#out") as HTMLElement).focus();
    await settle();
    expect(combo.value).toBe("");
    expect(combo.values).toEqual([]);
    expect(input(combo).value).toBe("");
    expect(recorded.change).toBe(2);
  });

  it("choosing an option replaces a custom value; a custom value replaces an option", async () => {
    const root = await render(markup);
    const combo = comboIn(root);
    await type(combo, "Kiwi{Enter}");
    combo.show();
    await settle();
    await userEvent.click(optionNamed(combo, "Apple"));
    await settle();
    expect(combo.values).toEqual(["apple"]);
    await type(combo, "{Backspace}{Backspace}{Backspace}{Backspace}{Backspace}Fig{Enter}");
    expect(combo.values).toEqual(["Fig"]);
    expect(optionNamed(combo, "Apple").selected).toBe(false);
  });

  it("Tab commits custom text", async () => {
    const root = await render(markup);
    const combo = comboIn(root);
    await type(combo, "Kiwi{Tab}");
    await settle();
    expect(combo.value).toBe("Kiwi");
    expect(document.activeElement?.id).toBe("out");
  });
});

describe("multiple", () => {
  const markup = `<div><san-combobox label="Fruit" name="fruit" multiple>${FRUITS.replace('value="apple"', 'value="apple" selected').replace('value="date"', 'value="date" selected')}</san-combobox><button id="out">x</button></div>`;

  it("renders selected options as removable chips before the input; the input stays empty", async () => {
    const root = await render(markup);
    const combo = comboIn(root);
    expect(chipLabels(combo)).toEqual(["Apple", "Date"]);
    for (const chip of chips(combo)) {
      expect(chip.removable).toBe(true);
      expect(chip.getAttribute("part")).toBe("chip");
    }
    expect(chips(combo)[0]?.removeLabel).toBe("Remove Apple");
    expect(input(combo).value).toBe("");
    expect(combo.values).toEqual(["apple", "date"]);
    expect(combo.value).toBe("apple");
    expect(input(combo).placeholder).toBe("");
    const first = chips(combo)[0] as SanChip;
    expect(
      first.compareDocumentPosition(input(combo)) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("selecting toggles the option, clears the query, keeps the listbox open and shows checks", async () => {
    const root = await render(markup);
    const combo = comboIn(root);
    const recorded = record(combo);
    await type(combo, "ban");
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await settle();
    expect(combo.values).toEqual(["apple", "banana", "date"]);
    expect(chipLabels(combo)).toEqual(["Apple", "Banana", "Date"]);
    expect(combo.open).toBe(true);
    expect(input(combo).value).toBe("");
    expect(combo.inputValue).toBe("");
    expect(visibleLabels(combo)).toHaveLength(6);
    expect(optionNamed(combo, "Banana").selected).toBe(true);
    expect(optionNamed(combo, "Banana").matches(":state(selected)")).toBe(true);
    expect(recorded.change).toBe(1);

    await userEvent.click(optionNamed(combo, "Banana"));
    await settle();
    expect(combo.values).toEqual(["apple", "date"]);
    expect(combo.open).toBe(true);
    expect(recorded.change).toBe(2);
  });

  it("Backspace in an empty input removes the last chip; with text it edits the text", async () => {
    const root = await render(markup);
    const combo = comboIn(root);
    const recorded = record(combo);
    await type(combo, "x{Backspace}");
    expect(combo.values).toEqual(["apple", "date"]);
    expect(recorded.change).toBe(0);
    await userEvent.keyboard("{Backspace}");
    await settle();
    expect(combo.values).toEqual(["apple"]);
    expect(chipLabels(combo)).toEqual(["Apple"]);
    expect(optionNamed(combo, "Date").selected).toBe(false);
    expect(recorded.change).toBe(1);
    expect(combo.shadowRoot?.activeElement).toBe(input(combo));
    await userEvent.keyboard("{Backspace}{Backspace}");
    await settle();
    expect(combo.values).toEqual([]);
    expect(recorded.change).toBe(2);
  });

  it("removing a chip with its remove button deselects it, keeps focus in the input and fires change", async () => {
    const root = await render(markup);
    const combo = comboIn(root);
    const recorded = record(combo);
    await focusInput(combo);
    const remove = chips(combo)[0]?.shadowRoot?.querySelector<HTMLElement>("[part='remove']");
    if (!remove) {
      throw new Error("Expected remove button");
    }
    await userEvent.click(remove);
    await settle();
    expect(combo.values).toEqual(["date"]);
    expect(chipLabels(combo)).toEqual(["Date"]);
    expect(optionNamed(combo, "Apple").selected).toBe(false);
    expect(recorded.change).toBe(1);
    expect(combo.shadowRoot?.activeElement).toBe(input(combo));
    expect(recorded.events.filter((event) => event.type === "remove")).toEqual([]);
  });

  it("keeps chip remove buttons out of the tab order", async () => {
    const root = await render(markup);
    const combo = comboIn(root);
    await focusInput(combo);
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    await settle();
    expect(document.activeElement).not.toBe(combo);
    expect(combo.contains(document.activeElement)).toBe(false);
    expect(combo.shadowRoot?.activeElement).toBeNull();
    await userEvent.keyboard("{Tab}");
    await settle();
    expect(combo.shadowRoot?.activeElement).toBe(input(combo));
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement?.id).toBe("out");
  });

  it("blur discards the query and leaves the selection alone", async () => {
    const root = await render(markup);
    const combo = comboIn(root);
    const recorded = record(combo);
    await type(combo, "xyz");
    (root.querySelector("#out") as HTMLElement).focus();
    await settle();
    expect(input(combo).value).toBe("");
    expect(combo.values).toEqual(["apple", "date"]);
    expect(recorded.change).toBe(0);
    expect(combo.open).toBe(false);
  });

  it("switching multiple off keeps one selected option", async () => {
    const root = await render(markup);
    const combo = comboIn(root);
    combo.multiple = false;
    await settle();
    expect(combo.values).toHaveLength(1);
    expect(input(combo).value).toBe(combo.selectedOptions[0]?.label);
    expect(chips(combo)).toEqual([]);
  });

  it("allow-custom: Enter without an active option adds a trimmed custom chip, without duplicates", async () => {
    const root = await render(
      `<san-combobox label="Fruit" name="fruit" multiple allow-custom>${FRUITS}</san-combobox>`,
    );
    const combo = comboIn(root);
    const recorded = record(combo);
    await type(combo, "  Kiwi {Enter}");
    expect(combo.values).toEqual(["Kiwi"]);
    expect(combo.selectedOptions).toEqual([]);
    expect(chipLabels(combo)).toEqual(["Kiwi"]);
    expect(input(combo).value).toBe("");
    expect(recorded.change).toBe(1);

    await userEvent.keyboard("Kiwi{Enter}");
    await settle();
    expect(combo.values).toEqual(["Kiwi"]);
    expect(recorded.change).toBe(1);

    await userEvent.keyboard("apple{Enter}");
    await settle();
    expect(combo.values).toEqual(["apple", "Kiwi"]);
    expect(recorded.change).toBe(2);

    await userEvent.keyboard("{Backspace}");
    await settle();
    expect(combo.values).toEqual(["apple"]);
    expect(recorded.change).toBe(3);
  });

  it("without allow-custom Enter with text and no active option adds nothing", async () => {
    const root = await render(markup);
    const combo = comboIn(root);
    await type(combo, "Kiwi{Enter}");
    expect(combo.values).toEqual(["apple", "date"]);
    expect(input(combo).value).toBe("Kiwi");
  });
});

describe("events", () => {
  it("programmatic changes fire neither input nor change", async () => {
    const root = await render(`<san-combobox label="Fruit" multiple>${FRUITS}</san-combobox>`);
    const combo = comboIn(root);
    const recorded = record(combo);
    combo.value = "banana";
    combo.values = ["apple", "date"];
    optionNamed(combo, "Elderberry").selected = true;
    await settle();
    expect(combo.values).toEqual(["apple", "date", "elder"]);
    expect(chipLabels(combo)).toEqual(["Apple", "Date", "Elderberry"]);
    expect(recorded.events).toEqual([]);
  });

  it("setting value selects only that option, '' clears, and the input follows (single)", async () => {
    const root = await render(`<san-combobox label="Fruit">${FRUITS}</san-combobox>`);
    const combo = comboIn(root);
    combo.value = "banana";
    await settle();
    expect(input(combo).value).toBe("Banana");
    expect(combo.inputValue).toBe("Banana");
    combo.value = "date";
    await settle();
    expect(combo.values).toEqual(["date"]);
    expect(optionNamed(combo, "Banana").selected).toBe(false);
    combo.value = "";
    await settle();
    expect(combo.values).toEqual([]);
    expect(input(combo).value).toBe("");
    combo.value = "unknown";
    await settle();
    expect(combo.values).toEqual([]);
  });

  it("allow-custom: programmatic unmatched values become custom values", async () => {
    const root = await render(
      `<san-combobox label="Fruit" multiple allow-custom>${FRUITS}</san-combobox>`,
    );
    const combo = comboIn(root);
    combo.values = ["apple", "Kiwi", "Kiwi"];
    await settle();
    expect(combo.values).toEqual(["apple", "Kiwi"]);
    expect(chipLabels(combo)).toEqual(["Apple", "Kiwi"]);
    expect(combo.selectedOptions.map((option) => option.value)).toEqual(["apple"]);
  });

  it("reflects multiple, allow-custom and filter", async () => {
    const root = await render(`<san-combobox label="Fruit">${FRUITS}</san-combobox>`);
    const combo = comboIn(root);
    combo.multiple = true;
    combo.allowCustom = true;
    combo.filter = "none";
    await settle();
    expect(combo.hasAttribute("multiple")).toBe(true);
    expect(combo.hasAttribute("allow-custom")).toBe(true);
    expect(combo.getAttribute("filter")).toBe("none");
  });
});

describe("forms", () => {
  it("accepts value and values assigned before connection (Lit property bindings)", async () => {
    const element = document.createElement("san-combobox") as SanCombobox;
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
    expect(input(element).value).toBe("B");
    element.required = true;
    element.values = [];
    await element.updateComplete;
    expect(element.validity.valueMissing).toBe(true);
  });

  it("single: submits the value, nothing when empty; custom values submit as typed", async () => {
    const form = await renderForm(
      `<san-combobox name="fruit" label="Fruit" allow-custom>${FRUITS}</san-combobox>`,
    );
    const combo = comboIn(form);
    expect(new FormData(form).has("fruit")).toBe(false);
    combo.value = "banana";
    await settle();
    expect(new FormData(form).getAll("fruit")).toEqual(["banana"]);
    combo.value = "Kiwi";
    await settle();
    expect(new FormData(form).getAll("fruit")).toEqual(["Kiwi"]);
    combo.value = "";
    await settle();
    expect(new FormData(form).has("fruit")).toBe(false);
  });

  it("multiple: repeats the name, option values then custom values", async () => {
    const form = await renderForm(
      `<san-combobox name="fruit" label="Fruit" multiple allow-custom>${FRUITS}</san-combobox><san-combobox label="No name" multiple>${FRUITS}</san-combobox>`,
    );
    const combo = comboIn(form);
    expect(new FormData(form).has("fruit")).toBe(false);
    combo.values = ["Kiwi", "date", "apple"];
    await settle();
    expect(combo.values).toEqual(["apple", "date", "Kiwi"]);
    expect(new FormData(form).getAll("fruit")).toEqual(["apple", "date", "Kiwi"]);
  });

  it("required with no value is valueMissing anchored on the input, interaction-aware", async () => {
    const form = await renderForm(
      `<san-combobox name="fruit" label="Fruit" required>${FRUITS}</san-combobox>`,
    );
    const combo = comboIn(form);
    expect(combo.validity.valueMissing).toBe(true);
    expect(combo.checkValidity()).toBe(false);
    expect(combo.validationMessage).not.toBe("");
    expect(combo.matches(":state(invalid)")).toBe(true);
    expect(combo.matches(":state(user-invalid)")).toBe(false);
    expect(form.checkValidity()).toBe(false);

    combo.reportValidity();
    await settle();
    expect(combo.matches(":state(user-invalid)")).toBe(true);
    expect(shadow(combo, ".error").hasAttribute("hidden")).toBe(false);
    expect(shadow(combo, ".error").textContent?.trim()).toBe(combo.validationMessage);
    expect(input(combo).getAttribute("aria-invalid")).toBe("true");

    combo.show();
    await settle();
    await userEvent.click(optionNamed(combo, "Apple"));
    await settle();
    expect(combo.validity.valid).toBe(true);
    expect(combo.matches(":state(user-invalid)")).toBe(false);
    expect(combo.matches(":state(user-valid)")).toBe(true);
    expect(shadow(combo, ".error").hasAttribute("hidden")).toBe(true);
  });

  it("a custom value satisfies required", async () => {
    const form = await renderForm(
      `<san-combobox name="fruit" label="Fruit" required allow-custom>${FRUITS}</san-combobox>`,
    );
    const combo = comboIn(form);
    combo.value = "Kiwi";
    await settle();
    expect(combo.validity.valid).toBe(true);
  });

  it("reset restores selected-attribute defaults and clears custom values and the query", async () => {
    const form = await renderForm(
      `<san-combobox name="fruit" label="Fruit" allow-custom>${FRUITS.replace('value="banana"', 'value="banana" selected')}</san-combobox>
       <san-combobox id="m" name="m" label="Many" multiple allow-custom>${FRUITS.replace('value="apple"', 'value="apple" selected')}</san-combobox>`,
    );
    const combo = comboIn(form);
    combo.value = "Kiwi";
    await type(combo, "zz");
    await settle();
    form.reset();
    await settle();
    expect(combo.value).toBe("banana");
    expect(input(combo).value).toBe("Banana");
    expect(combo.inputValue).toBe("Banana");
    expect(new FormData(form).get("fruit")).toBe("banana");

    const many = comboIn(form, "#m");
    many.values = ["banana", "Kiwi"];
    await type(many, "qq");
    form.reset();
    await settle();
    expect(many.values).toEqual(["apple"]);
    expect(input(many).value).toBe("");
    expect(new FormData(form).getAll("m")).toEqual(["apple"]);
    expect(chipLabels(many)).toEqual(["Apple"]);
  });

  it("supports restoreFormState; unmatched values restore as custom only with allow-custom", async () => {
    const form = await renderForm(`
      <san-combobox id="one" name="one" label="One">${FRUITS}</san-combobox>
      <san-combobox id="two" name="two" label="Two" allow-custom>${FRUITS}</san-combobox>
      <san-combobox id="many" name="many" label="Many" multiple allow-custom>${FRUITS}</san-combobox>
    `);
    const one = comboIn(form, "#one");
    const two = comboIn(form, "#two");
    const many = comboIn(form, "#many");
    one.formStateRestoreCallback("date", "restore");
    two.formStateRestoreCallback("Kiwi", "restore");
    const restored = new FormData();
    restored.append("many", "apple");
    restored.append("many", "Kiwi");
    many.formStateRestoreCallback(restored, "restore");
    await settle();
    expect(one.value).toBe("date");
    expect(input(one).value).toBe("Date");
    expect(two.value).toBe("Kiwi");
    expect(input(two).value).toBe("Kiwi");
    expect(many.values).toEqual(["apple", "Kiwi"]);
    expect(new FormData(form).getAll("many")).toEqual(["apple", "Kiwi"]);

    one.formStateRestoreCallback("Kiwi", "restore");
    await settle();
    expect(one.values).toEqual([]);
  });

  it("disabled never submits and disables the input", async () => {
    const form = await renderForm(
      `<san-combobox name="fruit" label="Fruit" disabled>${FRUITS.replace('value="apple"', 'value="apple" selected')}</san-combobox>`,
    );
    expect(new FormData(form).has("fruit")).toBe(false);
    expect(input(comboIn(form)).disabled).toBe(true);
  });
});

describe("options changing while open", () => {
  it("re-applies the filter to options added later and drops a removed active option", async () => {
    const root = await render(BASIC);
    const combo = comboIn(root);
    await type(combo, "ban");
    await userEvent.keyboard("{ArrowDown}");
    expect(activeOption(combo)).toBe("Banana");
    const extra = document.createElement("san-option");
    extra.textContent = "Bananarama";
    combo.append(extra);
    await settle();
    expect(visibleLabels(combo)).toEqual(["Banana", "Bananarama"]);
    optionNamed(combo, "Banana").remove();
    await settle();
    expect(activeOption(combo)).toBeUndefined();
  });

  it("an option removed while hidden by the filter is shown again when re-inserted", async () => {
    const root = await render(BASIC);
    const combo = comboIn(root);
    await type(combo, "ban");
    const apple = optionNamed(combo, "Apple");
    expect(apple.hidden).toBe(true);

    apple.remove();
    await settle();
    expect(apple.hidden).toBe(false);

    combo.append(apple);
    await userEvent.keyboard("{Backspace}{Backspace}{Backspace}");
    await settle();
    expect(apple.hidden).toBe(false);
    expect(visibleLabels(combo)).toContain("Apple");
  });
});

describe("values assigned before options exist", () => {
  for (const allowCustom of [false, true]) {
    it(`select the matching options once they arrive (allow-custom ${allowCustom})`, async () => {
      const root = await render(
        `<san-combobox label="Fruit" ${allowCustom ? "allow-custom" : ""}></san-combobox>`,
      );
      const combo = comboIn(root);
      const events = record(combo);
      combo.value = "banana";

      combo.innerHTML = FRUITS;
      await settle();

      expect(combo.value).toBe("banana");
      expect(combo.selectedOptions.map((option) => option.label)).toEqual(["Banana"]);
      expect(optionNamed(combo, "Banana").selected).toBe(true);
      expect(input(combo).value).toBe("Banana");
      expect(events.change).toBe(0);
      expect(events.input).toBe(0);
    });
  }

  it("multiple allow-custom: late options take over matching values, the rest stay custom", async () => {
    const root = await render(
      `<san-combobox label="Fruit" name="fruit" multiple allow-custom></san-combobox>`,
    );
    const combo = comboIn(root);
    combo.values = ["zed", "apple"];

    combo.innerHTML = FRUITS;
    await settle();

    expect(combo.selectedOptions.map((option) => option.label)).toEqual(["Apple"]);
    expect(combo.values).toEqual(["apple", "zed"]);
    expect(chipLabels(combo)).toEqual(["Apple", "zed"]);
  });
});

describe("<san-combobox> tier-5 properties", () => {
  it("maps --san-combobox-* onto the field and the panel", async () => {
    await emulateMedia({ reducedMotion: "reduce" });
    await mouseReset();
    const root = await render(
      `<san-combobox label="Fruit" placeholder="Pick" multiple>${FRUITS.replace('value="apple"', 'value="apple" selected')}</san-combobox>`,
    );
    const combo = comboIn(root);
    combo.style.setProperty("--san-combobox-bg", "rgb(1, 2, 3)");
    combo.style.setProperty("--san-combobox-border", "rgb(4, 5, 6)");
    combo.style.setProperty("--san-combobox-radius", "11px");
    combo.style.setProperty("--san-combobox-height", "70px");
    combo.style.setProperty("--san-combobox-padding-inline", "21px");
    combo.style.setProperty("--san-combobox-fg", "rgb(7, 8, 9)");
    combo.style.setProperty("--san-combobox-label-color", "rgb(10, 11, 12)");
    combo.style.setProperty("--san-combobox-chip-gap", "13px");
    await settle();
    const control = shadow(combo, ".control");
    const style = getComputedStyle(control);
    expect(style.backgroundColor).toBe("rgb(1, 2, 3)");
    expect(style.borderTopColor).toBe("rgb(4, 5, 6)");
    expect(style.borderTopLeftRadius).toBe("11px");
    expect(Number.parseFloat(style.minHeight)).toBe(70);
    expect(style.paddingLeft).toBe("21px");
    expect(getComputedStyle(input(combo)).color).toBe("rgb(7, 8, 9)");
    expect(getComputedStyle(shadow(combo, "label")).color).toBe("rgb(10, 11, 12)");
    expect(getComputedStyle(shadow(combo, ".entries")).columnGap).toBe("13px");
  });

  it("maps the panel properties and the placeholder color", async () => {
    await emulateMedia({ reducedMotion: "reduce" });
    const root = await render(
      `<san-combobox label="Fruit" placeholder="Pick">${FRUITS}</san-combobox>`,
    );
    const combo = comboIn(root);
    combo.style.setProperty("--san-combobox-background", "rgb(1, 2, 3)");
    combo.style.setProperty("--san-combobox-border-color", "rgb(4, 5, 6)");
    combo.style.setProperty("--san-combobox-panel-radius", "9px");
    combo.style.setProperty("--san-combobox-panel-padding", "7px");
    combo.style.setProperty("--san-combobox-max-height", "120px");
    combo.style.setProperty("--san-combobox-placeholder-color", "rgb(9, 8, 7)");
    combo.show();
    await settle();
    const style = getComputedStyle(panel(combo));
    expect(style.backgroundColor).toBe("rgb(1, 2, 3)");
    expect(style.borderTopColor).toBe("rgb(4, 5, 6)");
    expect(style.borderTopLeftRadius).toBe("9px");
    expect(style.paddingTop).toBe("7px");
    expect(Number.parseFloat(style.maxHeight)).toBe(120);
    expect(getComputedStyle(input(combo), "::placeholder").color).toBe("rgb(9, 8, 7)");
  });

  it("variant filled and size lg change the control", async () => {
    await emulateMedia({ reducedMotion: "reduce" });
    const root = await render(
      `<div><san-combobox id="a" label="A">${FRUITS}</san-combobox><san-combobox id="b" label="B" variant="filled" size="lg">${FRUITS}</san-combobox></div>`,
    );
    const a = getComputedStyle(shadow(comboIn(root, "#a"), ".control"));
    const b = getComputedStyle(shadow(comboIn(root, "#b"), ".control"));
    expect(b.backgroundColor).not.toBe(a.backgroundColor);
    expect(Number.parseFloat(b.minHeight)).toBeGreaterThan(Number.parseFloat(a.minHeight));
  });
});

describe("loading state", () => {
  const status = (combo: SanCombobox) => shadow(combo, "[role='status']").textContent?.trim();
  const NONE = `<san-combobox label="Fruit" name="fruit"></san-combobox>`;

  it("is off by default: no aria-busy and no visible loading row", async () => {
    const root = await render(BASIC);
    const combo = comboIn(root);
    expect(combo.loading).toBe(false);
    expect(combo.loadingLabel).toBe("Loading…");
    combo.show();
    await settle();
    expect(panel(combo).hasAttribute("aria-busy")).toBe(false);
    const row = combo.shadowRoot?.querySelector<HTMLElement>("[part='loading']");
    expect(row?.hidden ?? true).toBe(true);
  });

  it("reflects the loading attribute", async () => {
    const root = await render(BASIC);
    const combo = comboIn(root);
    combo.loading = true;
    await settle();
    expect(combo.hasAttribute("loading")).toBe(true);
    combo.loading = false;
    await settle();
    expect(combo.hasAttribute("loading")).toBe(false);
  });

  it("shows the loading label instead of the empty label when there are no options", async () => {
    const root = await render(NONE);
    const combo = comboIn(root);
    combo.loading = true;
    combo.show();
    await settle();
    const row = shadow(combo, "[part='loading']");
    expect(row.hidden).toBe(false);
    expect(row.textContent?.trim()).toBe("Loading…");
    expect(shadow(combo, "[part='empty']").hidden).toBe(true);
    expect(panel(combo).getAttribute("aria-busy")).toBe("true");
    expect(status(combo)).toBe("Loading…");
  });

  it("keeps present options visible next to the loading row", async () => {
    const root = await render(BASIC);
    const combo = comboIn(root);
    combo.loading = true;
    combo.show();
    await settle();
    expect(visibleLabels(combo)).toContain("Apple");
    expect(shadow(combo, "[part='loading']").hidden).toBe(false);
    expect(shadow(combo, "[part='empty']").hidden).toBe(true);
    expect(panel(combo).getAttribute("aria-busy")).toBe("true");
    expect(status(combo)).toBe("Loading…");
  });

  it("shows the empty label again when loading ends with no visible option", async () => {
    const root = await render(`<san-combobox label="Fruit" empty-label="Nada"></san-combobox>`);
    const combo = comboIn(root);
    combo.loading = true;
    combo.show();
    await settle();
    combo.loading = false;
    await settle();
    expect(shadow(combo, "[part='loading']").hidden).toBe(true);
    expect(shadow(combo, "[part='empty']").hidden).toBe(false);
    expect(status(combo)).toBe("Nada");
    expect(panel(combo).hasAttribute("aria-busy")).toBe(false);
  });

  it("clears the live region when loading ends with visible options", async () => {
    const root = await render(BASIC);
    const combo = comboIn(root);
    combo.loading = true;
    combo.show();
    await settle();
    combo.loading = false;
    await settle();
    expect(status(combo)).toBe("");
  });

  it("uses a custom loading-label", async () => {
    const root = await render(
      `<san-combobox label="Fruit" loading loading-label="Cargando"></san-combobox>`,
    );
    const combo = comboIn(root);
    expect(combo.loadingLabel).toBe("Cargando");
    combo.show();
    await settle();
    expect(shadow(combo, "[part='loading']").textContent?.trim()).toBe("Cargando");
    expect(status(combo)).toBe("Cargando");
  });

  it("does not change value, form value or emit events while toggling", async () => {
    const form = await renderForm(
      `<san-combobox label="Fruit" name="fruit" multiple>${FRUITS}</san-combobox>`,
    );
    const combo = comboIn(form);
    combo.values = ["apple", "banana"];
    await settle();
    const recorded = record(combo);
    combo.show();
    combo.loading = true;
    await settle();
    combo.loading = false;
    await settle();
    expect(combo.values).toEqual(["apple", "banana"]);
    expect(combo.value).toBe("apple");
    expect(new FormData(form).getAll("fruit")).toEqual(["apple", "banana"]);
    expect(combo.open).toBe(true);
    expect(recorded.input + recorded.change).toBe(0);
  });

  it("does not open the listbox by itself", async () => {
    const root = await render(BASIC);
    const combo = comboIn(root);
    combo.loading = true;
    await settle();
    expect(combo.open).toBe(false);
  });

  it("has no axe violations with the open listbox loading", async () => {
    const root = await render(`
      <main style="background: var(--san-surface); color: var(--san-text); padding: 16px;">
        <san-combobox label="Fruit">${FRUITS}</san-combobox>
      </main>
    `);
    const combo = comboIn(root);
    combo.loading = true;
    combo.show();
    await settle();
    await expectAccessible(root);
  });
});
