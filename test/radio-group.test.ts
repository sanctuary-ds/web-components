import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { SanRadio } from "../src/components/radio/index.js";
import "../src/components/radio/register.js";
import { SanRadioGroup } from "../src/components/radio-group/index.js";
import "../src/components/radio-group/register.js";
import { expectAccessible } from "./helpers/a11y.js";
import { axRadios } from "./helpers/ax.js";

function mount(markup: string): HTMLElement {
  const container = document.createElement("div");
  container.innerHTML = markup;
  document.body.append(container);
  return container;
}

function mustQuery<T extends Element>(root: ParentNode, selector: string): T {
  const el = root.querySelector<T>(selector);
  if (!el) {
    throw new Error(`Expected element matching "${selector}"`);
  }
  return el;
}

function mustShadowQuery<T extends Element>(host: HTMLElement, selector: string): T {
  if (!host.shadowRoot) {
    throw new Error(`Expected shadowRoot on <${host.tagName.toLowerCase()}>`);
  }
  return mustQuery<T>(host.shadowRoot, selector);
}

function hasState(element: HTMLElement, state: string): boolean {
  return element.matches(`:state(${state})`);
}

function getRadiogroup(group: SanRadioGroup): HTMLElement {
  return mustShadowQuery<HTMLElement>(group, "[part='group']");
}

async function settle(group: SanRadioGroup): Promise<SanRadio[]> {
  await group.updateComplete;
  const radios = Array.from(group.querySelectorAll<SanRadio>("san-radio"));
  await Promise.all(radios.map((radio) => radio.updateComplete));
  await group.updateComplete;
  return radios;
}

function checkedValues(radios: SanRadio[]): string[] {
  return radios.filter((radio) => radio.checked).map((radio) => radio.value);
}

const PLAN = `
  <san-radio value="free">Free</san-radio>
  <san-radio value="pro">Pro</san-radio>
  <san-radio value="team">Team</san-radio>
`;

function recordEvents(target: EventTarget): Array<{ type: string; composed: boolean }> {
  const events: Array<{ type: string; composed: boolean }> = [];
  for (const type of ["input", "change"]) {
    target.addEventListener(type, (event) => {
      events.push({ type: event.type, composed: event.composed });
    });
  }
  return events;
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("<san-radio-group> / <san-radio>", () => {
  it("registers both elements with expected defaults", async () => {
    const container = mount(`<san-radio-group label="Plan">${PLAN}</san-radio-group>`);
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    const radios = await settle(group);

    expect(customElements.get("san-radio-group")).toBe(SanRadioGroup);
    expect(customElements.get("san-radio")).toBe(SanRadio);
    expect(group.value).toBe("");
    expect(group.defaultValue).toBe("");
    expect(group.name).toBe("");
    expect(group.size).toBe("md");
    expect(group.orientation).toBe("vertical");
    expect(group.disabled).toBe(false);
    expect(group.required).toBe(false);
    expect(radios.map((radio) => radio.value)).toEqual(["free", "pro", "team"]);
    expect(checkedValues(radios)).toEqual([]);
    expect(radios.every((radio) => radio.size === "md" && !radio.disabled)).toBe(true);
    expect(radios.some((radio) => hasState(radio, "checked"))).toBe(false);
  });

  it("exposes a labelled radiogroup with hint description and aria-label fallback", async () => {
    const container = mount(`
      <san-radio-group id="a" label="Plan" hint="Billed monthly">${PLAN}</san-radio-group>
      <san-radio-group id="b" aria-label="Fallback name">${PLAN}</san-radio-group>
    `);
    const labelled = mustQuery<SanRadioGroup>(container, "#a");
    const fallback = mustQuery<SanRadioGroup>(container, "#b");
    await settle(labelled);
    await settle(fallback);

    const group = getRadiogroup(labelled);
    expect(group.getAttribute("role")).toBe("radiogroup");
    expect(group.getAttribute("aria-labelledby")).toBe("label");
    expect(mustShadowQuery<HTMLElement>(labelled, "#label").textContent?.trim()).toBe("Plan");
    expect(group.getAttribute("aria-describedby")).toBe("hint");
    expect(group.hasAttribute("aria-invalid")).toBe(false);

    const fallbackGroup = getRadiogroup(fallback);
    expect(fallbackGroup.hasAttribute("aria-labelledby")).toBe(false);
    expect(fallbackGroup.getAttribute("aria-label")).toBe("Fallback name");
  });

  it("checks the radio matching the value attribute and keeps single selection", async () => {
    const container = mount(`<san-radio-group label="Plan" value="pro">${PLAN}</san-radio-group>`);
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    const radios = await settle(group);
    const events = recordEvents(group);

    expect(group.value).toBe("pro");
    expect(group.defaultValue).toBe("pro");
    expect(checkedValues(radios)).toEqual(["pro"]);
    expect(hasState(mustQuery<SanRadio>(group, "[value='pro']"), "checked")).toBe(true);

    group.value = "team";
    await settle(group);
    expect(checkedValues(radios)).toEqual(["team"]);

    group.value = "missing";
    await settle(group);
    expect(checkedValues(radios)).toEqual([]);
    expect(events).toEqual([]);
  });

  it("selects on click and dispatches composed input and change once", async () => {
    const container = mount(`<san-radio-group label="Plan">${PLAN}</san-radio-group>`);
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    const radios = await settle(group);
    const events = recordEvents(group);

    await userEvent.click(mustQuery<SanRadio>(group, "[value='pro']"));
    await settle(group);
    expect(group.value).toBe("pro");
    expect(checkedValues(radios)).toEqual(["pro"]);
    expect(events).toEqual([
      { type: "input", composed: true },
      { type: "change", composed: true },
    ]);

    await userEvent.click(mustQuery<SanRadio>(group, "[value='pro']"));
    await settle(group);
    expect(events).toHaveLength(2);
  });

  it("updates checked state before the change event fires", async () => {
    const container = mount(`<san-radio-group label="Plan">${PLAN}</san-radio-group>`);
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    const radios = await settle(group);
    let seen: string[] = [];
    group.addEventListener("change", () => {
      seen = checkedValues(radios);
    });

    await userEvent.click(mustQuery<SanRadio>(group, "[value='team']"));
    expect(seen).toEqual(["team"]);
  });

  it("ignores user selection on disabled radios and disabled groups", async () => {
    const container = mount(`
      <san-radio-group id="a" label="A">
        <san-radio value="x">X</san-radio>
        <san-radio value="y" disabled>Y</san-radio>
      </san-radio-group>
      <san-radio-group id="b" label="B" disabled>${PLAN}</san-radio-group>
    `);
    const a = mustQuery<SanRadioGroup>(container, "#a");
    const b = mustQuery<SanRadioGroup>(container, "#b");
    await settle(a);
    const bRadios = await settle(b);
    const events = [...recordEvents(a), ...recordEvents(b)];

    const disabledRadio = mustQuery<SanRadio>(a, "[value='y']");
    expect(hasState(disabledRadio, "disabled")).toBe(true);
    disabledRadio.click();
    mustQuery<SanRadio>(b, "[value='pro']").click();
    await settle(a);
    await settle(b);

    expect(a.value).toBe("");
    expect(b.value).toBe("");
    expect(events).toEqual([]);
    expect(bRadios.every((radio) => hasState(radio, "disabled"))).toBe(true);
    expect(bRadios.every((radio) => radio.disabled === false)).toBe(true);
    expect(bRadios.every((radio) => !radio.hasAttribute("tabindex"))).toBe(true);
  });

  it("keeps one tab stop on the checked radio, or the first enabled radio", async () => {
    const container = mount(`
      <button id="before">Before</button>
      <san-radio-group label="Plan">
        <san-radio value="free" disabled>Free</san-radio>
        <san-radio value="pro">Pro</san-radio>
        <san-radio value="team">Team</san-radio>
      </san-radio-group>
    `);
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    const radios = await settle(group);

    expect(radios.map((radio) => radio.tabIndex)).toEqual([-1, 0, -1]);

    group.value = "team";
    await settle(group);
    expect(radios.map((radio) => radio.tabIndex)).toEqual([-1, -1, 0]);

    mustQuery<HTMLButtonElement>(container, "#before").focus();
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(radios[2]);
  });

  it("moves focus and selection with arrow keys, wrapping and skipping disabled radios", async () => {
    const container = mount(`
      <san-radio-group label="Plan" value="free">
        <san-radio value="free">Free</san-radio>
        <san-radio value="pro" disabled>Pro</san-radio>
        <san-radio value="team">Team</san-radio>
      </san-radio-group>
    `);
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    const radios = await settle(group);
    const events = recordEvents(group);

    radios[0]?.focus();
    await userEvent.keyboard("{ArrowDown}");
    await settle(group);
    expect(group.value).toBe("team");
    expect(document.activeElement).toBe(radios[2]);
    expect(radios.map((radio) => radio.tabIndex)).toEqual([-1, -1, 0]);

    await userEvent.keyboard("{ArrowDown}");
    await settle(group);
    expect(group.value).toBe("free");
    expect(document.activeElement).toBe(radios[0]);

    await userEvent.keyboard("{ArrowUp}");
    await settle(group);
    expect(group.value).toBe("team");

    await userEvent.keyboard("{ArrowLeft}");
    await settle(group);
    expect(group.value).toBe("free");

    await userEvent.keyboard("{ArrowRight}");
    await settle(group);
    expect(group.value).toBe("team");
    expect(events.filter((event) => event.type === "change")).toHaveLength(5);
  });

  it("flips left and right arrows under RTL", async () => {
    const container = mount(
      `<div dir="rtl"><san-radio-group label="Plan" orientation="horizontal" value="free">${PLAN}</san-radio-group></div>`,
    );
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    const radios = await settle(group);

    radios[0]?.focus();
    await userEvent.keyboard("{ArrowLeft}");
    await settle(group);
    expect(group.value).toBe("pro");

    await userEvent.keyboard("{ArrowRight}");
    await settle(group);
    expect(group.value).toBe("free");
  });

  it("selects the focused radio with Space", async () => {
    const container = mount(`<san-radio-group label="Plan">${PLAN}</san-radio-group>`);
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    const radios = await settle(group);
    const events = recordEvents(group);

    radios[0]?.focus();
    await userEvent.keyboard(" ");
    await settle(group);
    expect(group.value).toBe("free");
    expect(events.map((event) => event.type)).toEqual(["input", "change"]);
  });

  it("focuses the tab stop radio when the group is focused", async () => {
    const container = mount(`<san-radio-group label="Plan" value="team">${PLAN}</san-radio-group>`);
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    const radios = await settle(group);

    group.focus();
    expect(document.activeElement).toBe(radios[2]);
  });

  it("submits a single FormData entry only when a value is selected", async () => {
    const container = mount(`
      <form>
        <san-radio-group name="plan" label="Plan">${PLAN}</san-radio-group>
      </form>
    `);
    const form = mustQuery<HTMLFormElement>(container, "form");
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    await settle(group);

    expect(new FormData(form).has("plan")).toBe(false);

    await userEvent.click(mustQuery<SanRadio>(group, "[value='pro']"));
    await settle(group);
    expect(new FormData(form).getAll("plan")).toEqual(["pro"]);
    expect(Array.from(new FormData(form).keys())).toEqual(["plan"]);
  });

  it("restores defaultValue on form reset and tracks dirtiness for the value attribute", async () => {
    const container = mount(`
      <form>
        <san-radio-group name="plan" label="Plan" value="free">${PLAN}</san-radio-group>
      </form>
    `);
    const form = mustQuery<HTMLFormElement>(container, "form");
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    const radios = await settle(group);

    group.setAttribute("value", "pro");
    await settle(group);
    expect(group.value).toBe("pro");

    await userEvent.click(mustQuery<SanRadio>(group, "[value='team']"));
    await settle(group);
    group.setAttribute("value", "free");
    await settle(group);
    expect(group.value).toBe("team");
    expect(group.defaultValue).toBe("free");

    form.reset();
    await settle(group);
    expect(group.value).toBe("free");
    expect(checkedValues(radios)).toEqual(["free"]);
    expect(new FormData(form).get("plan")).toBe("free");

    group.setAttribute("value", "pro");
    await settle(group);
    expect(group.value).toBe("pro");
  });

  it("submits and validates only a value that matches an option", async () => {
    const container = mount(`
      <form>
        <san-radio-group name="plan" label="Plan" required value="missing">${PLAN}</san-radio-group>
      </form>
    `);
    const form = mustQuery<HTMLFormElement>(container, "form");
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    await settle(group);

    expect(group.value).toBe("missing");
    expect(new FormData(form).has("plan")).toBe(false);
    expect(group.validity.valueMissing).toBe(true);
    expect(group.checkValidity()).toBe(false);

    const late = document.createElement("san-radio") as SanRadio;
    late.value = "missing";
    late.textContent = "Added later";
    group.append(late);
    const radios = await settle(group);

    expect(checkedValues(radios)).toEqual(["missing"]);
    expect(new FormData(form).getAll("plan")).toEqual(["missing"]);
    expect(group.validity.valid).toBe(true);
  });

  it("matches native radios when the value belongs to a disabled option", async () => {
    const container = mount(`
      <form id="custom">
        <san-radio-group name="plan" label="Plan" required value="pro">
          <san-radio value="free">Free</san-radio>
          <san-radio value="pro" disabled>Pro</san-radio>
        </san-radio-group>
      </form>
      <form id="native">
        <input type="radio" name="plan" value="free" required />
        <input type="radio" name="plan" value="pro" disabled checked />
      </form>
    `);
    const custom = mustQuery<HTMLFormElement>(container, "#custom");
    const native = mustQuery<HTMLFormElement>(container, "#native");
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    const radios = await settle(group);
    const nativeRequired = mustQuery<HTMLInputElement>(native, "input[value='free']");

    expect(checkedValues(radios)).toEqual(["pro"]);
    expect(new FormData(native).has("plan")).toBe(false);
    expect(new FormData(custom).has("plan")).toBe(false);
    expect(nativeRequired.validity.valueMissing).toBe(false);
    expect(group.validity.valueMissing).toBe(false);
    expect(group.validity.valid).toBe(true);
  });

  it("restores form state through formStateRestoreCallback", async () => {
    const container = mount(`<san-radio-group label="Plan">${PLAN}</san-radio-group>`);
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    const radios = await settle(group);

    group.formStateRestoreCallback("team", "restore");
    await settle(group);
    expect(group.value).toBe("team");
    expect(checkedValues(radios)).toEqual(["team"]);
  });

  it("disables radios inside a disabled fieldset without mutating host disabled", async () => {
    const container = mount(`
      <form>
        <fieldset disabled>
          <san-radio-group name="plan" label="Plan" value="pro">${PLAN}</san-radio-group>
        </fieldset>
      </form>
    `);
    const form = mustQuery<HTMLFormElement>(container, "form");
    const fieldset = mustQuery<HTMLFieldSetElement>(container, "fieldset");
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    const radios = await settle(group);

    expect(group.disabled).toBe(false);
    expect(group.hasAttribute("disabled")).toBe(false);
    expect(radios.every((radio) => hasState(radio, "disabled"))).toBe(true);
    expect(new FormData(form).has("plan")).toBe(false);

    mustQuery<SanRadio>(group, "[value='team']").click();
    await settle(group);
    expect(group.value).toBe("pro");

    fieldset.disabled = false;
    await settle(group);
    expect(radios.some((radio) => hasState(radio, "disabled"))).toBe(false);
    expect(new FormData(form).get("plan")).toBe("pro");
  });

  it("reports valueMissing without premature feedback when required", async () => {
    const container = mount(`
      <form>
        <san-radio-group name="plan" label="Plan" required>${PLAN}</san-radio-group>
      </form>
    `);
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    await settle(group);

    expect(group.validity.valueMissing).toBe(true);
    expect(group.validationMessage.length).toBeGreaterThan(0);
    expect(group.checkValidity()).toBe(false);
    await settle(group);
    expect(hasState(group, "invalid")).toBe(true);
    expect(hasState(group, "user-invalid")).toBe(false);
    expect(getRadiogroup(group).hasAttribute("aria-invalid")).toBe(false);
    expect(getRadiogroup(group).getAttribute("aria-required")).toBe("true");

    expect(group.reportValidity()).toBe(false);
    await settle(group);
    expect(hasState(group, "user-invalid")).toBe(true);
    const radiogroup = getRadiogroup(group);
    expect(radiogroup.getAttribute("aria-invalid")).toBe("true");
    expect(radiogroup.getAttribute("aria-describedby")).toBe("error");
    expect(mustShadowQuery<HTMLElement>(group, "#error").hidden).toBe(false);
    expect(mustShadowQuery<HTMLElement>(group, "#error").textContent?.trim()).toBe(
      group.validationMessage,
    );

    await userEvent.click(mustQuery<SanRadio>(group, "[value='free']"));
    await settle(group);
    expect(group.validity.valid).toBe(true);
    expect(hasState(group, "user-invalid")).toBe(false);
    expect(hasState(group, "user-valid")).toBe(true);
    expect(getRadiogroup(group).hasAttribute("aria-invalid")).toBe(false);
  });

  it("reveals validation after a failed submit", async () => {
    const container = mount(`
      <form>
        <san-radio-group name="plan" label="Plan" required>${PLAN}</san-radio-group>
      </form>
    `);
    const form = mustQuery<HTMLFormElement>(container, "form");
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    await settle(group);

    let submitted = false;
    form.addEventListener("submit", (event) => {
      submitted = true;
      event.preventDefault();
    });
    form.requestSubmit();
    await settle(group);

    expect(submitted).toBe(false);
    expect(hasState(group, "user-invalid")).toBe(true);
  });

  it("shows explicit error and custom validity messages", async () => {
    const container = mount(`
      <san-radio-group id="a" label="A" error="Pick a plan">${PLAN}</san-radio-group>
      <san-radio-group id="b" label="B">${PLAN}<span slot="error">Slotted error</span></san-radio-group>
      <san-radio-group id="c" label="C">${PLAN}</san-radio-group>
    `);
    const a = mustQuery<SanRadioGroup>(container, "#a");
    const b = mustQuery<SanRadioGroup>(container, "#b");
    const c = mustQuery<SanRadioGroup>(container, "#c");
    await Promise.all([settle(a), settle(b), settle(c)]);

    expect(hasState(a, "error")).toBe(true);
    expect(mustShadowQuery<HTMLElement>(a, "#error").hidden).toBe(false);
    expect(mustShadowQuery<HTMLElement>(a, "#error").textContent?.trim()).toBe("Pick a plan");
    expect(getRadiogroup(a).getAttribute("aria-invalid")).toBe("true");
    expect(hasState(b, "error")).toBe(true);
    expect(mustShadowQuery<HTMLElement>(b, "#error").hidden).toBe(false);

    c.setCustomValidity("Server rejected");
    expect(c.validity.customError).toBe(true);
    expect(c.reportValidity()).toBe(false);
    await settle(c);
    expect(mustShadowQuery<HTMLElement>(c, "#error").textContent?.trim()).toBe("Server rejected");
    c.setCustomValidity("");
    expect(c.validity.valid).toBe(true);
  });

  it("propagates size to radios and lays out horizontally", async () => {
    const container = mount(`
      <san-radio-group id="v" label="V" size="lg">${PLAN}</san-radio-group>
      <san-radio-group id="h" label="H" orientation="horizontal">${PLAN}</san-radio-group>
    `);
    const vertical = mustQuery<SanRadioGroup>(container, "#v");
    const horizontal = mustQuery<SanRadioGroup>(container, "#h");
    const vRadios = await settle(vertical);
    await settle(horizontal);

    expect(vRadios.every((radio) => radio.size === "lg")).toBe(true);
    expect(vRadios.every((radio) => radio.getAttribute("size") === "lg")).toBe(true);
    expect(horizontal.getAttribute("orientation")).toBe("horizontal");
    expect(getComputedStyle(getRadiogroup(vertical)).flexDirection).toBe("column");
    expect(getComputedStyle(getRadiogroup(horizontal)).flexDirection).toBe("row");
    expect(getComputedStyle(getRadiogroup(horizontal)).flexWrap).toBe("wrap");

    vertical.size = "sm";
    await settle(vertical);
    expect(vRadios.every((radio) => radio.size === "sm")).toBe(true);
  });

  it("re-syncs when radios are added, removed, or change value", async () => {
    const container = mount(
      `<san-radio-group label="Plan" value="extra">${PLAN}</san-radio-group>`,
    );
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    await settle(group);

    const extra = document.createElement("san-radio") as SanRadio;
    extra.value = "extra";
    extra.textContent = "Extra";
    group.append(extra);
    let radios = await settle(group);
    expect(checkedValues(radios)).toEqual(["extra"]);
    expect(extra.tabIndex).toBe(0);

    extra.value = "other";
    radios = await settle(group);
    expect(checkedValues(radios)).toEqual([]);
    expect(radios[0]?.tabIndex).toBe(0);
  });

  it("contains the radio hit target in flow at the AA minimum", async () => {
    const container = mount(`
      <san-radio-group label="Plan">
        <san-radio value="a">A</san-radio>
        <san-radio value="b">B</san-radio>
      </san-radio-group>
    `);
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    const radios = await settle(group);

    const box = mustShadowQuery<HTMLElement>(radios[0] as SanRadio, "[part='box']");
    const rect = box.getBoundingClientRect();
    expect(rect.width).toBeGreaterThanOrEqual(24);
    expect(rect.height).toBeGreaterThanOrEqual(24);

    const second = (radios[1] as SanRadio).getBoundingClientRect();
    const hit = document.elementFromPoint(second.left + 4, second.top + second.height / 2);
    expect(hit).toBe(radios[1]);
  });

  it("paints the checked radio with the glazing fill", async () => {
    const container = mount(`
      <main data-san-flavor="lauds">
        <san-radio-group label="Plan" value="pro">${PLAN}</san-radio-group>
      </main>
    `);
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    const radios = await settle(group);
    const circle = (radio: SanRadio) =>
      getComputedStyle(mustShadowQuery<HTMLElement>(radio, ".circle")).backgroundColor;
    const indicator = (radio: SanRadio) =>
      getComputedStyle(mustShadowQuery<HTMLElement>(radio, "[part='indicator']")).opacity;

    expect(circle(radios[1] as SanRadio)).not.toBe(circle(radios[0] as SanRadio));
    expect(indicator(radios[0] as SanRadio)).toBe("0");
    expect(indicator(radios[1] as SanRadio)).toBe("1");
  });

  it("maps removed text attributes to empty strings", async () => {
    const container = mount(
      `<san-radio-group label="Plan" hint="Hint" error="Pick one">${PLAN}</san-radio-group>`,
    );
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    await settle(group);

    group.removeAttribute("error");
    group.removeAttribute("hint");
    group.removeAttribute("label");
    await settle(group);

    expect(group.error).toBe("");
    expect(group.hint).toBe("");
    expect(group.label).toBe("");
    expect(hasState(group, "error")).toBe(false);
    expect(getRadiogroup(group).hasAttribute("aria-invalid")).toBe(false);
  });

  it("tolerates programmatic null text and value assignments", async () => {
    const container = mount(`
      <form><san-radio-group name="plan" label="Plan" value="pro">${PLAN}</san-radio-group></form>
    `);
    const form = mustQuery<HTMLFormElement>(container, "form");
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    const radios = await settle(group);

    for (const key of ["label", "hint", "error"] as const) {
      (group as unknown as Record<string, unknown>)[key] = null;
    }
    (radios[0] as unknown as Record<string, unknown>).value = null;
    await expect(group.updateComplete).resolves.toBe(true);
    expect(new FormData(form).get("plan")).toBe("pro");

    (group as unknown as Record<string, unknown>).value = null;
    await settle(group);
    expect(group.value).toBe("");
    expect(new FormData(form).has("plan")).toBe(false);
  });

  for (const flavor of ["lauds", "compline"]) {
    it(`passes axe-core in ${flavor} across states`, async () => {
      const container = mount(`
        <main data-san-flavor="${flavor}" style="background: var(--san-surface); color: var(--san-text); padding: 16px;">
          <form>
            <san-radio-group name="a" label="No selection" hint="Helper text">${PLAN}</san-radio-group>
            <san-radio-group name="b" label="Selected" value="pro">${PLAN}</san-radio-group>
            <san-radio-group name="c" label="Invalid" error="Required">${PLAN}</san-radio-group>
            <san-radio-group name="d" label="Disabled" disabled value="free">${PLAN}</san-radio-group>
            <san-radio-group name="e" label="Horizontal" orientation="horizontal">
              <san-radio value="x">X</san-radio>
              <san-radio value="y" disabled>Y</san-radio>
            </san-radio-group>
            <san-radio-group name="f" aria-label="Unlabeled visually">${PLAN}</san-radio-group>
          </form>
        </main>
      `);
      const groups = Array.from(container.querySelectorAll<SanRadioGroup>("san-radio-group"));
      await Promise.all(groups.map((group) => settle(group)));
      await expectAccessible(container);
    });
  }
});

describe("<san-radio> review advisories", () => {
  const borderOf = (radio: SanRadio) =>
    getComputedStyle(mustShadowQuery<HTMLElement>(radio, ".circle")).borderTopColor;

  async function settledBorder(radio: SanRadio): Promise<string> {
    // The circle transitions border-color; wait past --san-duration-fast.
    await new Promise((resolve) => setTimeout(resolve, 400));
    return borderOf(radio);
  }

  it("changes the unchecked circle border on hover", async () => {
    const container = mount(`<san-radio-group label="Plan" value="free">${PLAN}</san-radio-group>`);
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    const radios = await settle(group);
    const target = radios[1] as SanRadio;

    const resting = await settledBorder(target);
    await userEvent.hover(target);
    const hovered = await settledBorder(target);
    expect(hovered).not.toBe(resting);

    await userEvent.unhover(target);
    expect(await settledBorder(target)).toBe(resting);

    const checked = radios[0] as SanRadio;
    await userEvent.unhover(checked);
    const checkedResting = await settledBorder(checked);
    await userEvent.hover(checked);
    expect(await settledBorder(checked)).not.toBe(checkedResting);
  });

  it("keeps the danger border on hover while the group shows invalid feedback", async () => {
    const container = mount(
      `<san-radio-group label="Plan" error="Pick one">${PLAN}</san-radio-group>`,
    );
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    const radios = await settle(group);
    const target = radios[1] as SanRadio;
    const probe = document.createElement("span");
    probe.style.borderTop = "1px solid var(--san-danger)";
    document.body.append(probe);
    const danger = getComputedStyle(probe).borderTopColor;

    expect(await settledBorder(target)).toBe(danger);
    await userEvent.hover(target);
    expect(await settledBorder(target)).toBe(danger);
  });

  it("honors --san-radio-border-hover on hover", async () => {
    const container = mount(
      `<san-radio-group label="Plan" style="--san-radio-border-hover: rgb(1, 2, 3)">${PLAN}</san-radio-group>`,
    );
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    const radios = await settle(group);
    await userEvent.hover(radios[0] as SanRadio);
    expect(await settledBorder(radios[0] as SanRadio)).toBe("rgb(1, 2, 3)");
  });

  it("does not throw when the group is defined before san-radio is upgraded", async () => {
    const frame = document.createElement("iframe");
    frame.srcdoc = `<!doctype html><html><body>
      <script>
        window.errors = [];
        window.addEventListener("error", (e) => window.errors.push(String(e.message)));
        window.addEventListener("unhandledrejection", (e) => window.errors.push(String(e.reason)));
      </script>
      <script type="module">
        window.loadGroup = async () => {
          const { SanRadioGroup } = await import("/src/components/radio-group/index.ts");
          customElements.define("san-radio-group", SanRadioGroup);
        };
        window.loadRadio = () => import("/src/components/radio/register.ts");
      </script>
      <san-radio-group id="g" label="Plan" value="pro">
        <san-radio value="free">Free</san-radio>
        <san-radio value="pro">Pro</san-radio>
      </san-radio-group>
    </body></html>`;
    const loaded = new Promise((resolve) =>
      frame.addEventListener("load", resolve, { once: true }),
    );
    document.body.append(frame);
    await loaded;
    const win = frame.contentWindow as unknown as Window & {
      errors: string[];
      loadGroup: () => Promise<unknown>;
      loadRadio: () => Promise<unknown>;
    };
    await new Promise((resolve) => setTimeout(resolve, 100));
    await win.loadGroup();
    const group = win.document.querySelector("#g") as SanRadioGroup;
    await group.updateComplete;
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(group.hasUpdated).toBe(true);
    expect(win.errors).toEqual([]);

    await win.loadRadio();
    await win.customElements.whenDefined("san-radio");
    await new Promise((resolve) => setTimeout(resolve, 100));
    const radios = Array.from(group.querySelectorAll<SanRadio>("san-radio"));
    await Promise.all(radios.map((radio) => radio.updateComplete));
    await group.updateComplete;
    expect(win.errors).toEqual([]);
    expect(radios.map((radio) => radio.checked)).toEqual([false, true]);
    expect(radios.map((radio) => radio.getAttribute("tabindex"))).toEqual(["-1", "0"]);
  });

  it("does not focus a clicked disabled radio, so arrow keys cannot select from it", async () => {
    const container = mount(`
      <san-radio-group label="Plan" value="free">
        <san-radio value="free">Free</san-radio>
        <san-radio value="pro" disabled>Pro</san-radio>
        <san-radio value="team">Team</san-radio>
      </san-radio-group>
      <san-radio-group id="off" label="Off" disabled>${PLAN}</san-radio-group>
    `);
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    const off = mustQuery<SanRadioGroup>(container, "#off");
    const radios = await settle(group);
    const offRadios = await settle(off);
    const events = [...recordEvents(group), ...recordEvents(off)];

    expect(radios[1]?.hasAttribute("tabindex")).toBe(false);
    for (const target of [radios[1] as SanRadio, offRadios[0] as SanRadio]) {
      await userEvent.click(target);
      expect(document.activeElement).not.toBe(target);
      await userEvent.keyboard("{ArrowDown}");
    }
    await settle(group);
    await settle(off);

    expect(group.value).toBe("free");
    expect(off.value).toBe("");
    expect(events).toEqual([]);
  });

  it("ignores keyboard events whose current radio is not selectable", async () => {
    const container = mount(`
      <san-radio-group label="Plan" value="team">
        <san-radio value="free">Free</san-radio>
        <san-radio value="pro">Pro</san-radio>
        <san-radio value="team">Team</san-radio>
      </san-radio-group>
    `);
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    const radios = await settle(group);
    const events = recordEvents(group);

    (radios[1] as SanRadio).disabled = true;
    await settle(group);
    const key = (target: Element, name: string) =>
      target.dispatchEvent(
        new KeyboardEvent("keydown", { key: name, bubbles: true, composed: true }),
      );
    key(radios[1] as SanRadio, "ArrowDown");
    key(radios[1] as SanRadio, " ");
    await settle(group);

    expect(group.value).toBe("team");
    expect(events).toEqual([]);
  });

  it("treats only the first radio of a duplicated value as the option", async () => {
    const container = mount(`
      <san-radio-group label="Plan" value="a">
        <san-radio value="a">A</san-radio>
        <san-radio value="b">B1</san-radio>
        <san-radio value="b">B2</san-radio>
        <san-radio value="c">C</san-radio>
      </san-radio-group>
    `);
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    const radios = await settle(group);
    const events = recordEvents(group);

    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(radios[0]);
    await userEvent.keyboard("{ArrowDown}");
    await settle(group);
    expect(group.value).toBe("b");
    expect(document.activeElement).toBe(radios[1]);
    expect(checkedValues(radios)).toEqual(["b"]);
    expect(radios[2]?.checked).toBe(false);
    expect(radios[2]?.hasAttribute("tabindex")).toBe(false);

    await userEvent.keyboard("{ArrowDown}");
    await settle(group);
    expect(group.value).toBe("c");
    expect(document.activeElement).toBe(radios[3]);

    // Clicking a later duplicate is not a selection.
    await userEvent.click(radios[2] as SanRadio);
    await settle(group);
    expect(group.value).toBe("c");
    expect(events.filter((event) => event.type === "change")).toHaveLength(2);
  });

  it("exposes the radio ARIA contract in the browser accessibility tree", async () => {
    const container = mount(`
      <san-radio-group label="Plan" value="free">
        <san-radio value="free">Free</san-radio>
        <san-radio value="pro">Pro</san-radio>
        <san-radio value="team" disabled>Team</san-radio>
      </san-radio-group>
    `);
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    await settle(group);

    expect(await axRadios()).toEqual([
      { name: "Free", checked: "true", disabled: false },
      { name: "Pro", checked: "false", disabled: false },
      { name: "Team", checked: "false", disabled: true },
    ]);

    await userEvent.click(mustQuery<SanRadio>(group, "[value='pro']"));
    await settle(group);
    expect(await axRadios()).toEqual([
      { name: "Free", checked: "false", disabled: false },
      { name: "Pro", checked: "true", disabled: false },
      { name: "Team", checked: "false", disabled: true },
    ]);

    group.disabled = true;
    await settle(group);
    expect((await axRadios()).map((radio) => radio.disabled)).toEqual([true, true, true]);
  });
});

describe("<san-radio> value default and runtime form sync", () => {
  it('defaults a radio without value to "on", selectable by click, and warns once per element', async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const container = mount(`
        <form>
          <san-radio-group name="opt" label="Opt"><san-radio>Only</san-radio></san-radio-group>
        </form>
      `);
      const form = mustQuery<HTMLFormElement>(container, "form");
      const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
      const radio = mustQuery<SanRadio>(group, "san-radio");
      const radios = await settle(group);
      const events = recordEvents(group);

      expect(radio.value).toBe("on");
      expect(warn).toHaveBeenCalledTimes(1);
      expect(String(warn.mock.calls[0]?.[0])).toContain('"on"');

      await userEvent.click(radio);
      await settle(group);
      expect(group.value).toBe("on");
      expect(checkedValues(radios)).toEqual(["on"]);
      expect(events.map((event) => event.type)).toEqual(["input", "change"]);
      expect(new FormData(form).getAll("opt")).toEqual(["on"]);

      radio.requestUpdate();
      await radio.updateComplete;
      expect(warn).toHaveBeenCalledTimes(1);
    } finally {
      warn.mockRestore();
    }
  });

  it("selects a value-less radio with Space and arrow keys", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const container = mount(
        `<san-radio-group label="Opt"><san-radio>One</san-radio><san-radio value="b">B</san-radio></san-radio-group>`,
      );
      const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
      const radios = await settle(group);
      const first = radios[0] as SanRadio;

      first.focus();
      await userEvent.keyboard(" ");
      expect(group.value).toBe("on");
      await userEvent.keyboard("{ArrowDown}");
      expect(group.value).toBe("b");
      await userEvent.keyboard("{ArrowDown}");
      expect(group.value).toBe("on");
    } finally {
      warn.mockRestore();
    }
  });

  it('resolves a removed value attribute or null to "on" and warns only without a value', async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const container = mount(
        `<san-radio-group label="Opt"><san-radio value="a">A</san-radio></san-radio-group>`,
      );
      const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
      const radio = mustQuery<SanRadio>(group, "san-radio");
      await settle(group);
      expect(warn).not.toHaveBeenCalled();

      radio.removeAttribute("value");
      expect(radio.value).toBe("on");
      (radio as unknown as { value: string | null }).value = null;
      await settle(group);
      group.value = "on";
      await settle(group);
      expect(radio.checked).toBe(true);

      const programmatic = document.createElement("san-radio") as SanRadio;
      programmatic.value = "late";
      group.append(programmatic);
      await settle(group);
      expect(warn).not.toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
  });

  it("updates FormData when the checked option is disabled or re-enabled at runtime", async () => {
    const container = mount(`
      <form>
        <san-radio-group name="plan" label="Plan" value="pro">${PLAN}</san-radio-group>
      </form>
    `);
    const form = mustQuery<HTMLFormElement>(container, "form");
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    const radios = await settle(group);
    const pro = radios[1] as SanRadio;
    expect(new FormData(form).getAll("plan")).toEqual(["pro"]);

    pro.disabled = true;
    await settle(group);
    expect(new FormData(form).has("plan")).toBe(false);

    pro.disabled = false;
    await settle(group);
    expect(new FormData(form).getAll("plan")).toEqual(["pro"]);
  });

  it("drops the entry and reports valueMissing when the checked option value changes at runtime", async () => {
    const container = mount(`
      <form>
        <san-radio-group name="plan" label="Plan" required value="pro">${PLAN}</san-radio-group>
      </form>
    `);
    const form = mustQuery<HTMLFormElement>(container, "form");
    const group = mustQuery<SanRadioGroup>(container, "san-radio-group");
    const radios = await settle(group);
    const pro = radios[1] as SanRadio;
    expect(group.validity.valueMissing).toBe(false);

    pro.value = "enterprise";
    await settle(group);
    expect(group.value).toBe("pro");
    expect(checkedValues(radios)).toEqual([]);
    expect(new FormData(form).has("plan")).toBe(false);
    expect(group.validity.valueMissing).toBe(true);

    pro.value = "pro";
    await settle(group);
    expect(new FormData(form).getAll("plan")).toEqual(["pro"]);
    expect(group.validity.valueMissing).toBe(false);
  });
});
