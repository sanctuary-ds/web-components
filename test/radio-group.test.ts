import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { SanRadio } from "../src/components/radio/index.js";
import "../src/components/radio/register.js";
import { SanRadioGroup } from "../src/components/radio-group/index.js";
import "../src/components/radio-group/register.js";
import { expectAccessible } from "./helpers/a11y.js";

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
    expect(bRadios.every((radio) => radio.tabIndex === -1)).toBe(true);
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
