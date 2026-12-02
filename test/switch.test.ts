import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { SanSwitch } from "../src/components/switch/index.js";
import "../src/components/switch/register.js";
import { expectAccessible } from "./helpers/a11y.js";
import { emulateMedia } from "./helpers/media.js";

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

function getInput(sw: SanSwitch): HTMLInputElement {
  return mustShadowQuery<HTMLInputElement>(sw, "input[part='input']");
}

function hasState(element: HTMLElement, state: string): boolean {
  return element.matches(`:state(${state})`);
}

function finishAnimations(element: Element): void {
  for (const animation of element.getAnimations()) {
    animation.finish();
  }
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("<san-switch>", () => {
  it("registers the custom element with expected defaults and switch role", async () => {
    const container = mount('<san-switch label="Enable notifications"></san-switch>');
    const sw = mustQuery<SanSwitch>(container, "san-switch");
    await sw.updateComplete;

    expect(customElements.get("san-switch")).toBe(SanSwitch);
    expect(sw).toBeInstanceOf(SanSwitch);
    expect(sw.checked).toBe(false);
    expect(sw.defaultChecked).toBe(false);
    expect(sw.value).toBe("on");
    expect(sw.size).toBe("md");
    expect(sw.labelPosition).toBe("end");
    expect(sw.disabled).toBe(false);
    expect(sw.required).toBe(false);

    const input = getInput(sw);
    expect(input.type).toBe("checkbox");
    expect(input.getAttribute("role")).toBe("switch");
    expect(input.checked).toBe(false);
    expect(input.getAttribute("aria-invalid")).toBe("false");
    expect(input.hasAttribute("aria-describedby")).toBe(false);
  });

  it("associates the label, supports slot='label', and falls back to host aria-label", async () => {
    const container = mount(`
      <san-switch id="a" label="Dark mode" required></san-switch>
      <san-switch id="b"><span slot="label">Slotted label</span></san-switch>
      <san-switch id="c" aria-label="Fallback switch"></san-switch>
    `);
    const a = mustQuery<SanSwitch>(container, "#a");
    const b = mustQuery<SanSwitch>(container, "#b");
    const c = mustQuery<SanSwitch>(container, "#c");
    await Promise.all([a.updateComplete, b.updateComplete, c.updateComplete]);

    const labelA = mustShadowQuery<HTMLElement>(a, "[part='label']");
    expect(labelA.textContent).toContain("Dark mode");
    expect(labelA.hidden).toBe(false);
    expect(mustShadowQuery<HTMLElement>(a, ".required-indicator").getAttribute("aria-hidden")).toBe(
      "true",
    );
    expect(getInput(a).labels?.length).toBe(1);
    expect(getInput(a).hasAttribute("aria-label")).toBe(false);

    expect(mustShadowQuery<HTMLElement>(b, "[part='label']").hidden).toBe(false);

    expect(mustShadowQuery<HTMLElement>(c, "[part='label']").hidden).toBe(true);
    expect(getInput(c).getAttribute("aria-label")).toBe("Fallback switch");
    c.setAttribute("aria-label", "Updated switch");
    await c.updateComplete;
    expect(getInput(c).getAttribute("aria-label")).toBe("Updated switch");
  });

  it("toggles on user click and Space key, emits composed input then change, and stays silent on programmatic updates", async () => {
    const container = mount('<san-switch label="Auto-save"></san-switch>');
    const sw = mustQuery<SanSwitch>(container, "san-switch");
    await sw.updateComplete;

    const events: string[] = [];
    const checkedAtInput: boolean[] = [];
    container.addEventListener("input", (event) => {
      events.push("input");
      checkedAtInput.push((event.target as SanSwitch).checked);
    });
    container.addEventListener("change", () => events.push("change"));

    await userEvent.click(mustShadowQuery<HTMLElement>(sw, "[part='label']"));
    await sw.updateComplete;

    expect(sw.checked).toBe(true);
    expect(hasState(sw, "checked")).toBe(true);
    expect(events).toEqual(["input", "change"]);
    expect(checkedAtInput).toEqual([true]);

    sw.focus();
    await userEvent.keyboard(" ");
    await sw.updateComplete;

    expect(sw.checked).toBe(false);
    expect(hasState(sw, "checked")).toBe(false);
    expect(events).toEqual(["input", "change", "input", "change"]);

    sw.checked = true;
    await sw.updateComplete;
    expect(sw.checked).toBe(true);
    expect(events).toEqual(["input", "change", "input", "change"]);
  });

  it("forwards host click() and ignores clicks when disabled", async () => {
    const container = mount(`
      <san-switch id="enabled" label="Enabled"></san-switch>
      <san-switch id="disabled" label="Disabled" disabled></san-switch>
    `);
    const enabled = mustQuery<SanSwitch>(container, "#enabled");
    const disabled = mustQuery<SanSwitch>(container, "#disabled");
    await Promise.all([enabled.updateComplete, disabled.updateComplete]);

    enabled.click();
    await enabled.updateComplete;
    expect(enabled.checked).toBe(true);

    disabled.click();
    await disabled.updateComplete;
    expect(disabled.checked).toBe(false);
  });

  it("participates in FormData, form reset, dirty checkedness, state restore, and fieldset disabled", async () => {
    const container = mount(`
      <form>
        <fieldset id="fs">
          <san-switch id="a" name="alerts" checked></san-switch>
          <san-switch id="b" name="digest" value="weekly"></san-switch>
        </fieldset>
      </form>
    `);
    const form = mustQuery<HTMLFormElement>(container, "form");
    const fieldset = mustQuery<HTMLFieldSetElement>(container, "#fs");
    const a = mustQuery<SanSwitch>(container, "#a");
    const b = mustQuery<SanSwitch>(container, "#b");
    await Promise.all([a.updateComplete, b.updateComplete]);

    expect(new FormData(form).get("alerts")).toBe("on");
    expect(new FormData(form).get("digest")).toBeNull();

    // Attribute changes update checked while pristine
    b.setAttribute("checked", "");
    await b.updateComplete;
    expect(b.checked).toBe(true);
    expect(new FormData(form).get("digest")).toBe("weekly");

    // Programmatic checked marks dirty so later attribute changes do not overwrite live state
    b.checked = false;
    await b.updateComplete;
    b.setAttribute("checked", "");
    await b.updateComplete;
    expect(b.checked).toBe(false);

    // Form reset restores defaultChecked and clears dirty flag
    a.checked = false;
    await a.updateComplete;
    expect(new FormData(form).get("alerts")).toBeNull();

    form.reset();
    await Promise.all([a.updateComplete, b.updateComplete]);
    expect(a.checked).toBe(true);
    expect(b.checked).toBe(true);
    expect(getInput(a).checked).toBe(true);
    expect(new FormData(form).get("alerts")).toBe("on");

    // formStateRestoreCallback restores serialized state
    a.formStateRestoreCallback("unchecked", "restore");
    await a.updateComplete;
    expect(a.checked).toBe(false);
    a.formStateRestoreCallback("checked", "restore");
    await a.updateComplete;
    expect(a.checked).toBe(true);

    // <fieldset disabled> disables internal control without mutating host disabled
    fieldset.disabled = true;
    await a.updateComplete;
    expect(a.disabled).toBe(false);
    expect(getInput(a).disabled).toBe(true);

    fieldset.disabled = false;
    await a.updateComplete;
    expect(getInput(a).disabled).toBe(false);
  });

  it("supports 3-layer validation with non-premature error reveal, explicit error, slot='error', and setCustomValidity", async () => {
    const container = mount(`
      <form>
        <san-switch id="req" name="terms" label="Accept policy" hint="Required to continue" required></san-switch>
        <san-switch id="exp" label="Explicit" error="Server rejected"></san-switch>
        <san-switch id="slotted" label="Slotted"><span slot="error">Slot error</span></san-switch>
      </form>
    `);
    const req = mustQuery<SanSwitch>(container, "#req");
    const exp = mustQuery<SanSwitch>(container, "#exp");
    const slotted = mustQuery<SanSwitch>(container, "#slotted");
    await Promise.all([req.updateComplete, exp.updateComplete, slotted.updateComplete]);

    // Required starts invalid but does not prematurely show error
    expect(req.validity.valueMissing).toBe(true);
    expect(hasState(req, "invalid")).toBe(true);
    expect(hasState(req, "user-invalid")).toBe(false);
    expect(getInput(req).getAttribute("aria-invalid")).toBe("false");
    expect(getInput(req).getAttribute("aria-describedby")).toBe("hint");

    // reportValidity reveals error and wires aria-describedby
    const invalidSpy = vi.fn();
    req.addEventListener("invalid", invalidSpy);
    expect(req.reportValidity()).toBe(false);
    await req.updateComplete;
    expect(invalidSpy).toHaveBeenCalledTimes(1);
    expect(hasState(req, "user-invalid")).toBe(true);
    expect(getInput(req).getAttribute("aria-invalid")).toBe("true");
    expect(getInput(req).getAttribute("aria-describedby")).toBe("error hint");

    // Toggling on clears error and marks user-valid
    await userEvent.click(mustShadowQuery<HTMLElement>(req, "[part='label']"));
    await req.updateComplete;
    expect(req.checkValidity()).toBe(true);
    expect(hasState(req, "user-invalid")).toBe(false);
    expect(hasState(req, "user-valid")).toBe(true);
    expect(getInput(req).getAttribute("aria-invalid")).toBe("false");
    expect(getInput(req).getAttribute("aria-describedby")).toBe("hint");

    // setCustomValidity
    req.setCustomValidity("Custom problem");
    expect(req.reportValidity()).toBe(false);
    await req.updateComplete;
    expect(mustShadowQuery<HTMLElement>(req, "[part='error']").textContent).toContain(
      "Custom problem",
    );
    req.setCustomValidity("");

    // Explicit error and slotted error show immediately
    expect(hasState(exp, "error")).toBe(true);
    expect(getInput(exp).getAttribute("aria-invalid")).toBe("true");
    expect(mustShadowQuery<HTMLElement>(exp, "[part='error']").hidden).toBe(false);

    expect(hasState(slotted, "error")).toBe(true);
    expect(getInput(slotted).getAttribute("aria-invalid")).toBe("true");
    expect(mustShadowQuery<HTMLElement>(slotted, "[part='error']").hidden).toBe(false);
  });

  it("supports label-position='end' (default) and label-position='start' with aligned footer", async () => {
    const container = mount(`
      <san-switch id="end" label="Control first" hint="Indented hint"></san-switch>
      <san-switch id="start" label="Label first" hint="Flush hint" label-position="start"></san-switch>
    `);
    const endSw = mustQuery<SanSwitch>(container, "#end");
    const startSw = mustQuery<SanSwitch>(container, "#start");
    await Promise.all([endSw.updateComplete, startSw.updateComplete]);

    const endTrack = mustShadowQuery<HTMLElement>(endSw, "[part='track']").getBoundingClientRect();
    const endLabel = mustShadowQuery<HTMLElement>(endSw, "[part='label']").getBoundingClientRect();
    expect(endTrack.right).toBeLessThanOrEqual(endLabel.left);
    expect(
      Number.parseFloat(
        getComputedStyle(mustShadowQuery<HTMLElement>(endSw, "[part='footer']")).paddingInlineStart,
      ),
    ).toBeGreaterThan(0);

    const startTrack = mustShadowQuery<HTMLElement>(
      startSw,
      "[part='track']",
    ).getBoundingClientRect();
    const startLabel = mustShadowQuery<HTMLElement>(
      startSw,
      "[part='label']",
    ).getBoundingClientRect();
    expect(startLabel.right).toBeLessThanOrEqual(startTrack.left);
    expect(
      Number.parseFloat(
        getComputedStyle(mustShadowQuery<HTMLElement>(startSw, "[part='footer']"))
          .paddingInlineStart,
      ),
    ).toBe(0);
  });

  it("scales sizes monotonically, paints glazing states, and moves the thumb in LTR and RTL", async () => {
    const container = mount(`
      <main data-san-flavor="lauds">
        <san-switch id="sm" size="sm" label="Small"></san-switch>
        <san-switch id="md" size="md" label="Medium"></san-switch>
        <san-switch id="lg" size="lg" label="Large"></san-switch>
        <san-switch id="on" label="Checked" checked></san-switch>
        <div dir="rtl">
          <san-switch id="rtl-off" label="RTL Off"></san-switch>
          <san-switch id="rtl-on" label="RTL On" checked></san-switch>
        </div>
      </main>
    `);
    const sm = mustQuery<SanSwitch>(container, "#sm");
    const md = mustQuery<SanSwitch>(container, "#md");
    const lg = mustQuery<SanSwitch>(container, "#lg");
    const on = mustQuery<SanSwitch>(container, "#on");
    const rtlOff = mustQuery<SanSwitch>(container, "#rtl-off");
    const rtlOn = mustQuery<SanSwitch>(container, "#rtl-on");
    await Promise.all([
      sm.updateComplete,
      md.updateComplete,
      lg.updateComplete,
      on.updateComplete,
      rtlOff.updateComplete,
      rtlOn.updateComplete,
    ]);

    const smRect = mustShadowQuery<HTMLElement>(sm, "[part='track']").getBoundingClientRect();
    const mdRect = mustShadowQuery<HTMLElement>(md, "[part='track']").getBoundingClientRect();
    const lgRect = mustShadowQuery<HTMLElement>(lg, "[part='track']").getBoundingClientRect();
    expect(smRect.width).toBeLessThan(mdRect.width);
    expect(mdRect.width).toBeLessThan(lgRect.width);
    expect(smRect.height).toBeLessThan(mdRect.height);
    expect(mdRect.height).toBeLessThan(lgRect.height);

    // Glazing checked background differs from unchecked, and flashed/grisaille render distinct glazed borders
    expect(getComputedStyle(getInput(on)).backgroundColor).not.toBe(
      getComputedStyle(getInput(md)).backgroundColor,
    );

    const glazedContainer = mount(`
      <main data-san-flavor="compline">
        <div data-san-glazing="flashed"><san-switch id="flashed" label="Flashed" checked></san-switch></div>
        <div data-san-glazing="grisaille"><san-switch id="grisaille" label="Grisaille" checked></san-switch></div>
      </main>
    `);
    const flashed = mustQuery<SanSwitch>(glazedContainer, "#flashed");
    const grisaille = mustQuery<SanSwitch>(glazedContainer, "#grisaille");
    await Promise.all([flashed.updateComplete, grisaille.updateComplete]);
    expect(getComputedStyle(getInput(flashed)).borderTopColor).not.toBe("rgba(0, 0, 0, 0)");
    expect(getComputedStyle(getInput(grisaille)).borderTopColor).not.toBe("rgba(0, 0, 0, 0)");

    // Thumb shifts right in LTR when checked
    const offThumb = mustShadowQuery<HTMLElement>(md, "[part='thumb']");
    const onThumb = mustShadowQuery<HTMLElement>(on, "[part='thumb']");
    finishAnimations(offThumb);
    finishAnimations(onThumb);
    const offDelta =
      offThumb.getBoundingClientRect().left -
      mustShadowQuery<HTMLElement>(md, "[part='track']").getBoundingClientRect().left;
    const onDelta =
      onThumb.getBoundingClientRect().left -
      mustShadowQuery<HTMLElement>(on, "[part='track']").getBoundingClientRect().left;
    expect(onDelta).toBeGreaterThan(offDelta + 8);

    // Thumb shifts left in RTL when checked
    const rtlOffThumb = mustShadowQuery<HTMLElement>(rtlOff, "[part='thumb']");
    const rtlOnThumb = mustShadowQuery<HTMLElement>(rtlOn, "[part='thumb']");
    finishAnimations(rtlOffThumb);
    finishAnimations(rtlOnThumb);
    const rtlOffDelta =
      rtlOffThumb.getBoundingClientRect().left -
      mustShadowQuery<HTMLElement>(rtlOff, "[part='track']").getBoundingClientRect().left;
    const rtlOnDelta =
      rtlOnThumb.getBoundingClientRect().left -
      mustShadowQuery<HTMLElement>(rtlOn, "[part='track']").getBoundingClientRect().left;
    expect(rtlOnDelta).toBeLessThan(rtlOffDelta - 8);
  });

  it("keeps the hit target contained in-flow and supports --san-switch-target-size", async () => {
    const container = mount(`
      <san-switch id="first" label="First" style="display:block;margin:0"></san-switch>
      <san-switch id="second" label="Second" style="display:block;margin:0"></san-switch>
      <san-switch id="touch" size="sm" label="Touch" style="--san-switch-target-size: var(--san-size-target-min)"></san-switch>
    `);
    const first = mustQuery<SanSwitch>(container, "#first");
    const second = mustQuery<SanSwitch>(container, "#second");
    const touch = mustQuery<SanSwitch>(container, "#touch");
    await Promise.all([first.updateComplete, second.updateComplete, touch.updateComplete]);

    const firstHost = first.getBoundingClientRect();
    const secondHost = second.getBoundingClientRect();
    const trackRect = mustShadowQuery<HTMLElement>(first, "[part='track']").getBoundingClientRect();
    const x = trackRect.left + trackRect.width / 2;

    expect(document.elementFromPoint(x, firstHost.bottom - 1)).toBe(first);
    expect(document.elementFromPoint(x, secondHost.top + 1)).toBe(second);

    const rootFontSize = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    const target = 2.75 * rootFontSize;
    expect(touch.getBoundingClientRect().height).toBeGreaterThanOrEqual(target - 0.5);

    // Thumb remains centered inside the track even when hit target exceeds track width
    const touchTrack = mustShadowQuery<HTMLElement>(
      touch,
      "[part='track']",
    ).getBoundingClientRect();
    const touchThumb = mustShadowQuery<HTMLElement>(
      touch,
      "[part='thumb']",
    ).getBoundingClientRect();
    expect(touchThumb.left).toBeGreaterThan(touchTrack.left);
    expect(touchThumb.right).toBeLessThan(touchTrack.right);
  });

  it("tolerates programmatic null text and value assignments", async () => {
    const container = mount('<form><san-switch name="opt" label="L" checked></san-switch></form>');
    const form = mustQuery<HTMLFormElement>(container, "form");
    const sw = mustQuery<SanSwitch>(container, "san-switch");
    await sw.updateComplete;

    for (const key of ["label", "hint", "error", "value"] as const) {
      (sw as unknown as Record<string, unknown>)[key] = null;
    }
    await expect(sw.updateComplete).resolves.toBe(true);
    expect(new FormData(form).get("opt")).toBe("on");
  });

  it("delegates focus to the internal input", async () => {
    const container = mount('<san-switch label="Focus me"></san-switch>');
    const sw = mustQuery<SanSwitch>(container, "san-switch");
    await sw.updateComplete;

    sw.focus();
    expect(document.activeElement).toBe(sw);
    expect(sw.shadowRoot?.activeElement).toBe(getInput(sw));
  });

  it("maps track and thumb colors to system colors under forced-colors: active", async () => {
    await emulateMedia({ forcedColors: "active" });
    try {
      const container = mount(`
        <san-switch id="off" label="Off"></san-switch>
        <san-switch id="on" label="On" checked></san-switch>
        <san-switch id="dis-off" label="Disabled off" disabled></san-switch>
        <san-switch id="dis-on" label="Disabled on" disabled checked></san-switch>
      `);
      const off = mustQuery<SanSwitch>(container, "#off");
      const on = mustQuery<SanSwitch>(container, "#on");
      const disOff = mustQuery<SanSwitch>(container, "#dis-off");
      const disOn = mustQuery<SanSwitch>(container, "#dis-on");
      await Promise.all([
        off.updateComplete,
        on.updateComplete,
        disOff.updateComplete,
        disOn.updateComplete,
      ]);

      const systemColor = (keyword: string): string => {
        const probe = document.createElement("span");
        probe.style.forcedColorAdjust = "none";
        probe.style.color = keyword;
        container.append(probe);
        return getComputedStyle(probe).color;
      };

      const canvas = systemColor("Canvas");
      const buttonText = systemColor("ButtonText");
      const highlight = systemColor("Highlight");
      const highlightText = systemColor("HighlightText");
      const grayText = systemColor("GrayText");

      expect(getComputedStyle(getInput(off)).backgroundColor).toBe(canvas);
      expect(getComputedStyle(getInput(off)).borderTopColor).toBe(buttonText);
      expect(
        getComputedStyle(mustShadowQuery<HTMLElement>(off, "[part='thumb']")).backgroundColor,
      ).toBe(buttonText);

      expect(getComputedStyle(getInput(on)).backgroundColor).toBe(highlight);
      expect(getComputedStyle(getInput(on)).borderTopColor).toBe(highlight);
      expect(
        getComputedStyle(mustShadowQuery<HTMLElement>(on, "[part='thumb']")).backgroundColor,
      ).toBe(highlightText);

      expect(getComputedStyle(getInput(disOff)).borderTopColor).toBe(grayText);
      expect(
        getComputedStyle(mustShadowQuery<HTMLElement>(disOff, "[part='thumb']")).backgroundColor,
      ).toBe(grayText);

      expect(getComputedStyle(getInput(disOn)).backgroundColor).toBe(grayText);
      expect(getComputedStyle(getInput(disOn)).borderTopColor).toBe(grayText);
      expect(
        getComputedStyle(mustShadowQuery<HTMLElement>(disOn, "[part='thumb']")).backgroundColor,
      ).toBe(canvas);
    } finally {
      await emulateMedia({ forcedColors: null });
    }
  });

  it("suppresses track and thumb transitions under prefers-reduced-motion: reduce", async () => {
    await emulateMedia({ reducedMotion: "reduce" });
    try {
      const container = mount('<san-switch label="Reduced motion"></san-switch>');
      const sw = mustQuery<SanSwitch>(container, "san-switch");
      await sw.updateComplete;

      expect(getComputedStyle(getInput(sw)).transitionDuration).toBe("0s");
      expect(
        getComputedStyle(mustShadowQuery<HTMLElement>(sw, "[part='thumb']")).transitionDuration,
      ).toBe("0s");
    } finally {
      await emulateMedia({ reducedMotion: null });
    }
  });

  for (const flavor of ["lauds", "compline"]) {
    it(`passes axe-core in ${flavor} across states`, async () => {
      const container = mount(`
        <main data-san-flavor="${flavor}" style="background: var(--san-surface); color: var(--san-text); padding: 16px;">
          <form>
            <san-switch name="a" label="Unchecked" hint="Helper text"></san-switch>
            <san-switch name="b" label="Checked" checked></san-switch>
            <san-switch name="c" label="Label start" label-position="start" checked></san-switch>
            <san-switch name="d" label="Invalid" error="Required"></san-switch>
            <san-switch name="e" label="Disabled" disabled checked></san-switch>
            <san-switch name="f" aria-label="Unlabeled visually"></san-switch>
          </form>
        </main>
      `);
      const switches = Array.from(container.querySelectorAll<SanSwitch>("san-switch"));
      await Promise.all(switches.map((sw) => sw.updateComplete));
      await expectAccessible(container);
    });
  }
});
