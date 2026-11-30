import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { SanCheckbox } from "../src/components/checkbox/index.js";
import "../src/components/checkbox/register.js";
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

function getInput(checkbox: SanCheckbox): HTMLInputElement {
  return mustShadowQuery<HTMLInputElement>(checkbox, "input[part='input']");
}

function hasState(element: HTMLElement, state: string): boolean {
  return element.matches(`:state(${state})`);
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("<san-checkbox>", () => {
  it("registers the custom element with expected defaults", async () => {
    const container = mount('<san-checkbox label="Accept"></san-checkbox>');
    const checkbox = mustQuery<SanCheckbox>(container, "san-checkbox");
    await checkbox.updateComplete;

    expect(customElements.get("san-checkbox")).toBe(SanCheckbox);
    expect(checkbox).toBeInstanceOf(SanCheckbox);
    expect(checkbox.checked).toBe(false);
    expect(checkbox.defaultChecked).toBe(false);
    expect(checkbox.indeterminate).toBe(false);
    expect(checkbox.value).toBe("on");
    expect(checkbox.size).toBe("md");
    expect(checkbox.disabled).toBe(false);
    expect(checkbox.required).toBe(false);
    const input = getInput(checkbox);
    expect(input.type).toBe("checkbox");
    expect(input.checked).toBe(false);
    expect(input.getAttribute("aria-invalid")).toBe("false");
    expect(input.hasAttribute("aria-describedby")).toBe(false);
  });

  it("associates the label, supports slot='label', and falls back to host aria-label", async () => {
    const container = mount(`
      <san-checkbox id="a" label="Accept terms" required></san-checkbox>
      <san-checkbox id="b"><span slot="label">Slotted label</span></san-checkbox>
      <san-checkbox id="c" aria-label="Fallback name"></san-checkbox>
    `);
    const a = mustQuery<SanCheckbox>(container, "#a");
    const b = mustQuery<SanCheckbox>(container, "#b");
    const c = mustQuery<SanCheckbox>(container, "#c");
    await Promise.all([a.updateComplete, b.updateComplete, c.updateComplete]);

    const labelA = mustShadowQuery<HTMLElement>(a, "[part='label']");
    expect(labelA.textContent).toContain("Accept terms");
    expect(labelA.hidden).toBe(false);
    expect(mustShadowQuery<HTMLElement>(a, ".required-indicator").getAttribute("aria-hidden")).toBe(
      "true",
    );
    expect(getInput(a).labels?.length).toBe(1);
    expect(getInput(a).hasAttribute("aria-label")).toBe(false);

    expect(mustShadowQuery<HTMLElement>(b, "[part='label']").hidden).toBe(false);

    expect(mustShadowQuery<HTMLElement>(c, "[part='label']").hidden).toBe(true);
    expect(getInput(c).getAttribute("aria-label")).toBe("Fallback name");
    c.setAttribute("aria-label", "Updated name");
    await c.updateComplete;
    expect(getInput(c).getAttribute("aria-label")).toBe("Updated name");
  });

  it("toggles on user click, clears indeterminate, and emits composed input then change", async () => {
    const container = mount('<san-checkbox label="Notify" indeterminate></san-checkbox>');
    const checkbox = mustQuery<SanCheckbox>(container, "san-checkbox");
    await checkbox.updateComplete;
    expect(getInput(checkbox).indeterminate).toBe(true);
    expect(hasState(checkbox, "indeterminate")).toBe(true);

    const events: string[] = [];
    const checkedAtInput: boolean[] = [];
    container.addEventListener("input", (event) => {
      events.push("input");
      checkedAtInput.push((event.target as SanCheckbox).checked);
    });
    container.addEventListener("change", () => events.push("change"));

    await userEvent.click(mustShadowQuery<HTMLElement>(checkbox, "[part='label']"));
    await checkbox.updateComplete;

    expect(checkbox.checked).toBe(true);
    expect(checkbox.indeterminate).toBe(false);
    expect(checkbox.hasAttribute("indeterminate")).toBe(false);
    expect(hasState(checkbox, "checked")).toBe(true);
    expect(hasState(checkbox, "indeterminate")).toBe(false);
    expect(events).toEqual(["input", "change"]);
    expect(checkedAtInput).toEqual([true]);

    await userEvent.keyboard(" ");
    await checkbox.updateComplete;
    expect(checkbox.checked).toBe(false);
    expect(events).toEqual(["input", "change", "input", "change"]);
  });

  it("does not dispatch events for programmatic changes and reflects them to the native input", async () => {
    const container = mount('<san-checkbox label="Silent"></san-checkbox>');
    const checkbox = mustQuery<SanCheckbox>(container, "san-checkbox");
    await checkbox.updateComplete;
    const listener = vi.fn();
    container.addEventListener("input", listener);
    container.addEventListener("change", listener);

    checkbox.checked = true;
    checkbox.indeterminate = true;
    await checkbox.updateComplete;

    expect(listener).not.toHaveBeenCalled();
    expect(getInput(checkbox).checked).toBe(true);
    expect(getInput(checkbox).indeterminate).toBe(true);
    expect(checkbox.hasAttribute("indeterminate")).toBe(true);
  });

  it("forwards host click() to the internal input and ignores it while disabled", async () => {
    const container = mount(`
      <label for="ext">External label</label>
      <san-checkbox id="ext"></san-checkbox>
      <san-checkbox id="off" label="Off" disabled></san-checkbox>
    `);
    const checkbox = mustQuery<SanCheckbox>(container, "#ext");
    const disabled = mustQuery<SanCheckbox>(container, "#off");
    await Promise.all([checkbox.updateComplete, disabled.updateComplete]);
    const change = vi.fn();
    container.addEventListener("change", change);

    checkbox.click();
    await checkbox.updateComplete;
    expect(checkbox.checked).toBe(true);
    expect(change).toHaveBeenCalledTimes(1);

    await userEvent.click(mustQuery<HTMLLabelElement>(container, "label[for='ext']"));
    await checkbox.updateComplete;
    expect(checkbox.checked).toBe(false);
    expect(change).toHaveBeenCalledTimes(2);

    disabled.click();
    await userEvent.click(mustShadowQuery<HTMLElement>(disabled, "[part='label']"), {
      force: true,
    });
    await disabled.updateComplete;
    expect(disabled.checked).toBe(false);
    expect(getInput(disabled).disabled).toBe(true);
    expect(change).toHaveBeenCalledTimes(2);
  });

  it("submits value only while checked and honors custom value and null-safe attributes", async () => {
    const container = mount(`
      <form>
        <san-checkbox name="terms" label="Terms"></san-checkbox>
        <san-checkbox name="news" value="weekly" label="News" checked></san-checkbox>
      </form>
    `);
    const form = mustQuery<HTMLFormElement>(container, "form");
    const terms = mustQuery<SanCheckbox>(container, "san-checkbox[name='terms']");
    const news = mustQuery<SanCheckbox>(container, "san-checkbox[name='news']");
    await Promise.all([terms.updateComplete, news.updateComplete]);

    let data = new FormData(form);
    expect(data.has("terms")).toBe(false);
    expect(data.get("news")).toBe("weekly");

    terms.checked = true;
    await terms.updateComplete;
    data = new FormData(form);
    expect(data.get("terms")).toBe("on");

    news.removeAttribute("value");
    for (const attr of ["label", "hint", "error"]) {
      news.setAttribute(attr, "x");
      news.removeAttribute(attr);
    }
    await news.updateComplete;
    expect(news.value).toBe("on");
    expect(news.label).toBe("");
    expect(news.hint).toBe("");
    expect(news.error).toBe("");
    expect(new FormData(form).get("news")).toBe("on");
  });

  it("mirrors the checked attribute as defaultChecked and restores it on form.reset()", async () => {
    const container = mount(`
      <form><san-checkbox name="opt" label="Option" checked></san-checkbox></form>
    `);
    const form = mustQuery<HTMLFormElement>(container, "form");
    const checkbox = mustQuery<SanCheckbox>(container, "san-checkbox");
    await checkbox.updateComplete;

    expect(checkbox.checked).toBe(true);
    expect(checkbox.defaultChecked).toBe(true);

    // Pristine: attribute changes update live checkedness.
    checkbox.removeAttribute("checked");
    await checkbox.updateComplete;
    expect(checkbox.defaultChecked).toBe(false);
    expect(checkbox.checked).toBe(false);

    checkbox.defaultChecked = true;
    await checkbox.updateComplete;
    expect(checkbox.hasAttribute("checked")).toBe(true);
    expect(checkbox.checked).toBe(true);

    // Dirty: attribute changes no longer touch live checkedness.
    await userEvent.click(getInput(checkbox));
    await checkbox.updateComplete;
    expect(checkbox.checked).toBe(false);
    checkbox.setAttribute("checked", "");
    await checkbox.updateComplete;
    expect(checkbox.checked).toBe(false);

    // Programmatic `checked` also marks dirty like native.
    checkbox.checked = true;
    checkbox.defaultChecked = false;
    await checkbox.updateComplete;
    expect(checkbox.checked).toBe(true);

    form.reset();
    await checkbox.updateComplete;
    expect(checkbox.checked).toBe(false);
    expect(getInput(checkbox).checked).toBe(false);

    // Reset clears the dirty flag.
    checkbox.defaultChecked = true;
    await checkbox.updateComplete;
    expect(checkbox.checked).toBe(true);
  });

  it("restores state and respects <fieldset disabled> without mutating host disabled", async () => {
    const container = mount(`
      <form>
        <fieldset>
          <san-checkbox name="opt" value="yes" label="Option"></san-checkbox>
        </fieldset>
      </form>
    `);
    const form = mustQuery<HTMLFormElement>(container, "form");
    const fieldset = mustQuery<HTMLFieldSetElement>(container, "fieldset");
    const checkbox = mustQuery<SanCheckbox>(container, "san-checkbox");
    await checkbox.updateComplete;

    checkbox.formStateRestoreCallback("checked", "restore");
    await checkbox.updateComplete;
    expect(checkbox.checked).toBe(true);
    expect(new FormData(form).get("opt")).toBe("yes");

    checkbox.formStateRestoreCallback("unchecked", "restore");
    await checkbox.updateComplete;
    expect(checkbox.checked).toBe(false);

    checkbox.checked = true;
    fieldset.disabled = true;
    await checkbox.updateComplete;
    expect(checkbox.disabled).toBe(false);
    expect(checkbox.hasAttribute("disabled")).toBe(false);
    expect(getInput(checkbox).disabled).toBe(true);
    expect(new FormData(form).has("opt")).toBe(false);

    fieldset.disabled = false;
    await checkbox.updateComplete;
    expect(getInput(checkbox).disabled).toBe(false);
    expect(new FormData(form).get("opt")).toBe("yes");
  });

  it("validates required without premature feedback and links the error only while visible", async () => {
    const container = mount(`
      <form>
        <san-checkbox name="terms" label="Terms" hint="Read them first" required></san-checkbox>
      </form>
    `);
    const form = mustQuery<HTMLFormElement>(container, "form");
    const checkbox = mustQuery<SanCheckbox>(container, "san-checkbox");
    await checkbox.updateComplete;
    const input = getInput(checkbox);
    const errorEl = mustShadowQuery<HTMLElement>(checkbox, "[part='error']");
    const hintEl = mustShadowQuery<HTMLElement>(checkbox, "[part='hint']");

    expect(checkbox.validity.valueMissing).toBe(true);
    expect(checkbox.checkValidity()).toBe(false);
    await checkbox.updateComplete;
    expect(hasState(checkbox, "invalid")).toBe(true);
    expect(hasState(checkbox, "user-invalid")).toBe(false);
    expect(errorEl.hidden).toBe(true);
    expect(input.getAttribute("aria-invalid")).toBe("false");
    expect(input.getAttribute("aria-describedby")).toBe(hintEl.id);

    // Check then uncheck by user reveals feedback immediately.
    await userEvent.click(input);
    await userEvent.click(input);
    await checkbox.updateComplete;
    expect(hasState(checkbox, "user-invalid")).toBe(true);
    expect(errorEl.hidden).toBe(false);
    expect(errorEl.textContent?.trim().length).toBeGreaterThan(0);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe(`${errorEl.id} ${hintEl.id}`);

    // Live recovery.
    await userEvent.click(input);
    await checkbox.updateComplete;
    expect(checkbox.validity.valid).toBe(true);
    expect(hasState(checkbox, "user-invalid")).toBe(false);
    expect(errorEl.hidden).toBe(true);
    expect(input.getAttribute("aria-describedby")).toBe(hintEl.id);

    // Failed submit reveals feedback on a pristine control.
    form.reset();
    await checkbox.updateComplete;
    expect(hasState(checkbox, "user-invalid")).toBe(false);
    const submit = vi.fn((event: Event) => event.preventDefault());
    form.addEventListener("submit", submit);
    form.requestSubmit();
    await checkbox.updateComplete;
    expect(submit).not.toHaveBeenCalled();
    expect(hasState(checkbox, "user-invalid")).toBe(true);
    expect(input.getAttribute("aria-invalid")).toBe("true");
  });

  it("supports explicit error prop, slot='error', and setCustomValidity", async () => {
    const container = mount(`
      <san-checkbox id="prop" label="Prop" error="Server rejected"></san-checkbox>
      <san-checkbox id="slot" label="Slot"><span slot="error">Slotted error</span></san-checkbox>
      <san-checkbox id="custom" label="Custom"></san-checkbox>
    `);
    const prop = mustQuery<SanCheckbox>(container, "#prop");
    const slotted = mustQuery<SanCheckbox>(container, "#slot");
    const custom = mustQuery<SanCheckbox>(container, "#custom");
    await Promise.all([prop.updateComplete, slotted.updateComplete, custom.updateComplete]);

    expect(hasState(prop, "error")).toBe(true);
    expect(mustShadowQuery<HTMLElement>(prop, "[part='error']").textContent).toContain(
      "Server rejected",
    );
    expect(getInput(prop).getAttribute("aria-invalid")).toBe("true");
    prop.error = "";
    await prop.updateComplete;
    expect(hasState(prop, "error")).toBe(false);
    expect(getInput(prop).getAttribute("aria-invalid")).toBe("false");

    expect(hasState(slotted, "error")).toBe(true);
    expect(mustShadowQuery<HTMLElement>(slotted, "[part='error']").hidden).toBe(false);

    custom.setCustomValidity("Pick this one");
    expect(custom.validity.customError).toBe(true);
    expect(custom.reportValidity()).toBe(false);
    await custom.updateComplete;
    expect(hasState(custom, "user-invalid")).toBe(true);
    expect(mustShadowQuery<HTMLElement>(custom, "[part='error']").textContent).toContain(
      "Pick this one",
    );
    custom.setCustomValidity("");
    await custom.updateComplete;
    expect(custom.validity.valid).toBe(true);
  });

  it("renders input geometry per size inside a contained in-flow hit target", async () => {
    const container = mount(`
      <san-checkbox size="sm" label="Small"></san-checkbox>
      <san-checkbox size="md" label="Medium"></san-checkbox>
      <san-checkbox size="lg" label="Large"></san-checkbox>
    `);
    const boxes = Array.from(container.querySelectorAll<SanCheckbox>("san-checkbox"));
    await Promise.all(boxes.map((box) => box.updateComplete));
    const rootFontSize = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    const expected = [1, 1.25, 1.5].map((rem) => rem * rootFontSize);

    boxes.forEach((checkbox, index) => {
      const rect = getInput(checkbox).getBoundingClientRect();
      expect(rect.width).toBeCloseTo(expected[index] ?? 0, 0);
      expect(rect.height).toBeCloseTo(expected[index] ?? 0, 0);

      const host = checkbox.getBoundingClientRect();
      const box = mustShadowQuery<HTMLElement>(checkbox, "[part='box']").getBoundingClientRect();
      expect(box.width).toBeGreaterThanOrEqual(1.5 * rootFontSize - 0.5);
      expect(box.height).toBeGreaterThanOrEqual(1.5 * rootFontSize - 0.5);
      expect(box.top).toBeGreaterThanOrEqual(host.top - 0.5);
      expect(box.bottom).toBeLessThanOrEqual(host.bottom + 0.5);
      expect(box.left).toBeGreaterThanOrEqual(host.left - 0.5);
      expect(box.right).toBeLessThanOrEqual(host.right + 0.5);
    });
  });

  it("keeps stacked neighbours from stealing clicks at their shared edge", async () => {
    const container = mount(`
      <san-checkbox id="first" label="First" style="display:block;margin:0"></san-checkbox>
      <san-checkbox id="second" label="Second" style="display:block;margin:0"></san-checkbox>
    `);
    const first = mustQuery<SanCheckbox>(container, "#first");
    const second = mustQuery<SanCheckbox>(container, "#second");
    await Promise.all([first.updateComplete, second.updateComplete]);

    const firstHost = first.getBoundingClientRect();
    const secondHost = second.getBoundingClientRect();
    const boxRect = mustShadowQuery<HTMLElement>(first, "[part='box']").getBoundingClientRect();
    const x = boxRect.left + boxRect.width / 2;

    expect(document.elementFromPoint(x, firstHost.bottom - 1)).toBe(first);
    expect(document.elementFromPoint(x, secondHost.top + 1)).toBe(second);
  });

  it("raises the hit target through --san-checkbox-target-size", async () => {
    const container = mount(
      '<san-checkbox label="Touch" style="--san-checkbox-target-size: var(--san-size-target-min)"></san-checkbox>',
    );
    const checkbox = mustQuery<SanCheckbox>(container, "san-checkbox");
    await checkbox.updateComplete;
    const rootFontSize = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    const target = 2.75 * rootFontSize;

    const box = mustShadowQuery<HTMLElement>(checkbox, "[part='box']").getBoundingClientRect();
    expect(box.width).toBeCloseTo(target, 0);
    expect(box.height).toBeCloseTo(target, 0);
    expect(checkbox.getBoundingClientRect().height).toBeGreaterThanOrEqual(target - 0.5);
  });

  it("tolerates programmatic null text and value assignments", async () => {
    const container = mount(
      '<form><san-checkbox name="opt" label="L" checked></san-checkbox></form>',
    );
    const form = mustQuery<HTMLFormElement>(container, "form");
    const checkbox = mustQuery<SanCheckbox>(container, "san-checkbox");
    await checkbox.updateComplete;

    for (const key of ["label", "hint", "error", "value"] as const) {
      (checkbox as unknown as Record<string, unknown>)[key] = null;
    }
    await expect(checkbox.updateComplete).resolves.toBe(true);
    expect(new FormData(form).get("opt")).toBe("on");
  });

  it("paints checked and indeterminate states with the glazing fill", async () => {
    const container = mount(`
      <main data-san-flavor="lauds">
        <san-checkbox id="off" label="Off"></san-checkbox>
        <san-checkbox id="on" label="On" checked></san-checkbox>
        <san-checkbox id="mixed" label="Mixed" indeterminate></san-checkbox>
      </main>
    `);
    const off = mustQuery<SanCheckbox>(container, "#off");
    const on = mustQuery<SanCheckbox>(container, "#on");
    const mixed = mustQuery<SanCheckbox>(container, "#mixed");
    await Promise.all([off.updateComplete, on.updateComplete, mixed.updateComplete]);

    const offBg = getComputedStyle(getInput(off)).backgroundColor;
    const onBg = getComputedStyle(getInput(on)).backgroundColor;
    const mixedBg = getComputedStyle(getInput(mixed)).backgroundColor;
    expect(onBg).not.toBe(offBg);
    expect(mixedBg).toBe(onBg);

    const indicator = (el: SanCheckbox) =>
      getComputedStyle(mustShadowQuery<HTMLElement>(el, "[part='indicator']")).opacity;
    expect(indicator(off)).toBe("0");
    expect(indicator(on)).toBe("1");
    expect(indicator(mixed)).toBe("1");
    expect(mustShadowQuery<SVGElement>(mixed, "[part='indicator']").dataset.mark).toBe("dash");
    expect(mustShadowQuery<SVGElement>(on, "[part='indicator']").dataset.mark).toBe("check");
  });

  it("delegates focus to the internal input", async () => {
    const container = mount('<san-checkbox label="Focus me"></san-checkbox>');
    const checkbox = mustQuery<SanCheckbox>(container, "san-checkbox");
    await checkbox.updateComplete;

    checkbox.focus();
    expect(document.activeElement).toBe(checkbox);
    expect(checkbox.shadowRoot?.activeElement).toBe(getInput(checkbox));
  });

  for (const flavor of ["lauds", "compline"]) {
    it(`passes axe-core in ${flavor} across states`, async () => {
      const container = mount(`
        <main data-san-flavor="${flavor}" style="background: var(--san-surface); color: var(--san-text); padding: 16px;">
          <form>
            <san-checkbox name="a" label="Unchecked" hint="Helper text"></san-checkbox>
            <san-checkbox name="b" label="Checked" checked></san-checkbox>
            <san-checkbox name="c" label="Indeterminate" indeterminate></san-checkbox>
            <san-checkbox name="d" label="Invalid" error="Required"></san-checkbox>
            <san-checkbox name="e" label="Disabled" disabled checked></san-checkbox>
            <san-checkbox name="f" aria-label="Unlabeled visually"></san-checkbox>
          </form>
        </main>
      `);
      const boxes = Array.from(container.querySelectorAll<SanCheckbox>("san-checkbox"));
      await Promise.all(boxes.map((box) => box.updateComplete));
      await expectAccessible(container);
    });
  }
});
