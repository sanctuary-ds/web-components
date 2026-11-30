import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { SanTextarea } from "../src/components/textarea/index.js";
import "../src/components/textarea/register.js";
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

function getTextarea(field: SanTextarea): HTMLTextAreaElement {
  return mustShadowQuery<HTMLTextAreaElement>(field, "textarea[part='textarea']");
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("<san-textarea>", () => {
  it("registers the custom element with expected defaults", async () => {
    const container = mount('<san-textarea label="Bio"></san-textarea>');
    const field = mustQuery<SanTextarea>(container, "san-textarea");
    await field.updateComplete;

    expect(field).toBeInstanceOf(SanTextarea);
    expect(field.variant).toBe("outlined");
    expect(field.size).toBe("md");
    expect(field.value).toBe("");
    expect(field.defaultValue).toBe("");
    expect(field.disabled).toBe(false);
    expect(field.readOnly).toBe(false);
    expect(field.required).toBe(false);
    expect(field.rows).toBe(3);
    expect(field.resize).toBe("vertical");
    expect(field.wrap).toBe("soft");
    expect(field.showCounter).toBe(false);
    expect(field.hideLabel).toBe(false);
    expect(field.autofocus).toBe(false);
    expect(getTextarea(field).getAttribute("aria-invalid")).toBe("false");
  });

  it("wires label click to focus textarea, supports slot='label', hide-label, and reactive aria-label", async () => {
    const container = mount(`
      <san-textarea id="basic" label="Notes"></san-textarea>
      <san-textarea id="slotted" label="Fallback">
        <span slot="label">Custom <strong>Label</strong></span>
      </san-textarea>
      <san-textarea id="hidden" label="Hidden notes" hide-label></san-textarea>
      <san-textarea id="aria-only" aria-label="Quick notes"></san-textarea>
    `);
    const basic = mustQuery<SanTextarea>(container, "#basic");
    const slotted = mustQuery<SanTextarea>(container, "#slotted");
    const hidden = mustQuery<SanTextarea>(container, "#hidden");
    const ariaOnly = mustQuery<SanTextarea>(container, "#aria-only");
    await Promise.all([
      basic.updateComplete,
      slotted.updateComplete,
      hidden.updateComplete,
      ariaOnly.updateComplete,
    ]);

    const labelEl = mustShadowQuery<HTMLLabelElement>(basic, "label[part='label']");
    expect(labelEl.hidden).toBe(false);
    expect(labelEl.getAttribute("for")).toBe(getTextarea(basic).id);
    labelEl.click();
    expect(document.activeElement).toBe(basic);
    expect(basic.shadowRoot?.activeElement).toBe(getTextarea(basic));

    const slottedLabel = mustShadowQuery<HTMLLabelElement>(slotted, "label[part='label']");
    expect(slottedLabel.textContent).not.toContain("Fallback");

    const hiddenLabel = mustShadowQuery<HTMLLabelElement>(hidden, "label[part='label']");
    expect(hiddenLabel.classList.contains("sr-only")).toBe(true);
    expect(hiddenLabel.hidden).toBe(false);
    expect(hiddenLabel.getBoundingClientRect().width).toBeLessThanOrEqual(1);

    const ariaLabelEl = mustShadowQuery<HTMLLabelElement>(ariaOnly, "label[part='label']");
    expect(ariaLabelEl.hidden).toBe(true);
    expect(getTextarea(ariaOnly).getAttribute("aria-label")).toBe("Quick notes");

    ariaOnly.setAttribute("aria-label", "Updated notes");
    await ariaOnly.updateComplete;
    expect(getTextarea(ariaOnly).getAttribute("aria-label")).toBe("Updated notes");

    ariaOnly.removeAttribute("aria-label");
    await ariaOnly.updateComplete;
    expect(getTextarea(ariaOnly).hasAttribute("aria-label")).toBe(false);
  });

  it("supports outlined/filled variants and sm/md/lg size scale", async () => {
    const container = mount(`
      <san-textarea id="sm" size="sm" label="Small"></san-textarea>
      <san-textarea id="md" size="md" variant="filled" label="Medium"></san-textarea>
      <san-textarea id="lg" size="lg" label="Large"></san-textarea>
    `);
    const sm = mustQuery<SanTextarea>(container, "#sm");
    const md = mustQuery<SanTextarea>(container, "#md");
    const lg = mustQuery<SanTextarea>(container, "#lg");
    await Promise.all([sm.updateComplete, md.updateComplete, lg.updateComplete]);

    expect(sm.getAttribute("size")).toBe("sm");
    expect(md.getAttribute("variant")).toBe("filled");
    expect(lg.getAttribute("size")).toBe("lg");

    const smPadding = Number.parseFloat(getComputedStyle(getTextarea(sm)).paddingInlineStart);
    const mdPadding = Number.parseFloat(getComputedStyle(getTextarea(md)).paddingInlineStart);
    const lgPadding = Number.parseFloat(getComputedStyle(getTextarea(lg)).paddingInlineStart);
    expect(smPadding).toBeLessThan(mdPadding);
    expect(mdPadding).toBeLessThan(lgPadding);
  });

  it("forwards rows, wrap, and resize modes including auto-sizing with field-sizing: content", async () => {
    const container = mount(`
      <san-textarea id="vertical" label="Vertical" rows="4" wrap="hard" resize="vertical"></san-textarea>
      <san-textarea id="none" label="None" resize="none" wrap="off"></san-textarea>
      <san-textarea id="both" label="Both" resize="both"></san-textarea>
      <san-textarea id="auto" label="Auto" rows="2" resize="auto"></san-textarea>
    `);
    const vertical = mustQuery<SanTextarea>(container, "#vertical");
    const none = mustQuery<SanTextarea>(container, "#none");
    const both = mustQuery<SanTextarea>(container, "#both");
    const auto = mustQuery<SanTextarea>(container, "#auto");
    await Promise.all([
      vertical.updateComplete,
      none.updateComplete,
      both.updateComplete,
      auto.updateComplete,
    ]);

    const verticalTa = getTextarea(vertical);
    expect(verticalTa.rows).toBe(4);
    expect(verticalTa.wrap).toBe("hard");
    expect(getComputedStyle(verticalTa).resize).toBe("vertical");

    const noneTa = getTextarea(none);
    expect(noneTa.wrap).toBe("off");
    expect(getComputedStyle(noneTa).resize).toBe("none");

    expect(getComputedStyle(getTextarea(both)).resize).toBe("both");

    const autoTa = getTextarea(auto);
    const autoStyles = getComputedStyle(autoTa);
    expect(autoStyles.getPropertyValue("field-sizing")).toBe("content");
    expect(autoStyles.resize).toBe("none");

    const initialHeight = autoTa.getBoundingClientRect().height;
    auto.value = "Line 1\nLine 2\nLine 3\nLine 4\nLine 5\nLine 6";
    await auto.updateComplete;
    expect(autoTa.getBoundingClientRect().height).toBeGreaterThan(initialHeight);
  });

  it("inserts a newline on Enter without submitting the owning form", async () => {
    const container = mount(`
      <form id="f">
        <san-textarea name="notes" label="Notes"></san-textarea>
        <button type="submit">Submit</button>
      </form>
    `);
    const form = mustQuery<HTMLFormElement>(container, "#f");
    const field = mustQuery<SanTextarea>(container, "san-textarea");
    await field.updateComplete;

    const submitSpy = vi.fn((e: SubmitEvent) => e.preventDefault());
    form.addEventListener("submit", submitSpy);

    const ta = getTextarea(field);
    await userEvent.click(ta);
    await userEvent.keyboard("Line 1{Enter}Line 2");
    await field.updateComplete;

    expect(field.value).toBe("Line 1\nLine 2");
    expect(submitSpy).not.toHaveBeenCalled();

    // Failed form.requestSubmit() on an invalid required textarea reveals :state(user-invalid)
    const reqContainer = mount(`
      <form id="req-form">
        <san-textarea name="req" label="Required notes" required></san-textarea>
      </form>
    `);
    const reqForm = mustQuery<HTMLFormElement>(reqContainer, "#req-form");
    const reqField = mustQuery<SanTextarea>(reqContainer, "san-textarea");
    await reqField.updateComplete;

    const reqSubmitSpy = vi.fn((e: SubmitEvent) => e.preventDefault());
    reqForm.addEventListener("submit", reqSubmitSpy);
    reqForm.requestSubmit();
    await reqField.updateComplete;

    expect(reqSubmitSpy).not.toHaveBeenCalled();
    expect(reqField.matches(":state(user-invalid)")).toBe(true);
    expect(getTextarea(reqField).getAttribute("aria-invalid")).toBe("true");
  });

  it("dispatches composed input and change events and renders character counter", async () => {
    const container = mount(`
      <san-textarea label="Bio" maxlength="20" show-counter></san-textarea>
    `);
    const field = mustQuery<SanTextarea>(container, "san-textarea");
    await field.updateComplete;

    const inputEvents: Event[] = [];
    const changeEvents: Event[] = [];
    field.addEventListener("input", (e) => inputEvents.push(e));
    field.addEventListener("change", (e) => changeEvents.push(e));

    const counter = mustShadowQuery<HTMLElement>(field, "[part='counter']");
    expect(counter.textContent?.trim()).toBe("0 / 20");

    const ta = getTextarea(field);
    await userEvent.click(ta);
    await userEvent.keyboard("Hello");
    await field.updateComplete;

    expect(field.value).toBe("Hello");
    expect(inputEvents.length).toBeGreaterThan(0);
    expect(inputEvents[0]?.composed).toBe(true);
    expect(counter.textContent?.trim()).toBe("5 / 20");

    ta.blur();
    await field.updateComplete;
    expect(changeEvents.length).toBe(1);
    expect(changeEvents[0]?.composed).toBe(true);

    field.removeAttribute("maxlength");
    await field.updateComplete;
    expect(counter.textContent?.trim()).toBe("5");
    expect(counter.textContent?.trim()).not.toContain("null");
  });

  it("participates in FormData, form.reset(), dirty-safe defaultValue mirroring, and formStateRestoreCallback", async () => {
    const container = mount(`
      <form id="f">
        <san-textarea name="summary" label="Summary" value="Initial"></san-textarea>
      </form>
    `);
    const form = mustQuery<HTMLFormElement>(container, "#f");
    const field = mustQuery<SanTextarea>(container, "san-textarea");
    await field.updateComplete;

    expect(field.defaultValue).toBe("Initial");
    expect(field.value).toBe("Initial");
    expect(new FormData(form).get("summary")).toBe("Initial");

    // Attribute update while clean syncs both defaultValue and live value
    field.setAttribute("value", "Updated");
    await field.updateComplete;
    expect(field.defaultValue).toBe("Updated");
    expect(field.value).toBe("Updated");

    // Once user types, value attribute changes update defaultValue without discarding typed text
    await userEvent.click(getTextarea(field));
    await userEvent.keyboard(" typed");
    await field.updateComplete;
    expect(field.value).toBe("Updated typed");

    field.setAttribute("value", "ServerDefault");
    await field.updateComplete;
    expect(field.defaultValue).toBe("ServerDefault");
    expect(field.value).toBe("Updated typed");

    // Programmatic .value after connect also marks dirty without changing defaultValue
    field.value = "Programmatic";
    await field.updateComplete;
    expect(field.defaultValue).toBe("ServerDefault");
    expect(new FormData(form).get("summary")).toBe("Programmatic");

    // form.reset() clears dirty flag and restores defaultValue
    form.reset();
    await field.updateComplete;
    expect(field.value).toBe("ServerDefault");
    expect(getTextarea(field).value).toBe("ServerDefault");

    // Clean again: attribute change syncs live value
    field.setAttribute("value", "FreshDefault");
    await field.updateComplete;
    expect(field.value).toBe("FreshDefault");

    // Setting defaultValue while pristine updates live value (matching native <textarea>)
    field.defaultValue = "PristineDefault";
    await field.updateComplete;
    expect(field.value).toBe("PristineDefault");

    // form.reset() when value already equals defaultValue must not swallow a later programmatic .value dirty mark
    form.reset();
    await field.updateComplete;
    field.value = "CleanToProgrammatic";
    field.setAttribute("value", "LaterServerAttr");
    await field.updateComplete;
    expect(field.defaultValue).toBe("LaterServerAttr");
    expect(field.value).toBe("CleanToProgrammatic");

    // formStateRestoreCallback restores value
    field.formStateRestoreCallback("Restored from bfcache", "restore");
    await field.updateComplete;
    expect(field.value).toBe("Restored from bfcache");
  });

  it("honors fieldset disabled without mutating host disabled and bars validation on readonly", async () => {
    const container = mount(`
      <form id="f">
        <fieldset id="fs" disabled>
          <san-textarea id="in-fs" name="fs-notes" label="Fieldset notes" required></san-textarea>
        </fieldset>
        <san-textarea id="ro" name="ro-notes" label="Readonly notes" value="Fixed" readonly required></san-textarea>
      </form>
    `);
    const form = mustQuery<HTMLFormElement>(container, "#f");
    const fs = mustQuery<HTMLFieldSetElement>(container, "#fs");
    const inFs = mustQuery<SanTextarea>(container, "#in-fs");
    const ro = mustQuery<SanTextarea>(container, "#ro");
    await Promise.all([inFs.updateComplete, ro.updateComplete]);

    expect(inFs.hasAttribute("disabled")).toBe(false);
    expect(getTextarea(inFs).disabled).toBe(true);
    expect(inFs.willValidate).toBe(false);
    expect(new FormData(form).has("fs-notes")).toBe(false);

    fs.disabled = false;
    await inFs.updateComplete;
    expect(getTextarea(inFs).disabled).toBe(false);
    expect(inFs.willValidate).toBe(true);

    expect(getTextarea(ro).readOnly).toBe(true);
    expect(ro.willValidate).toBe(false);
    expect(ro.checkValidity()).toBe(true);
    expect(new FormData(form).get("ro-notes")).toBe("Fixed");
  });

  it("implements non-premature native validation, dynamic aria-invalid/aria-describedby, and live recovery", async () => {
    const container = mount(`
      <san-textarea label="Description" hint="At least 5 chars" required minlength="5"></san-textarea>
    `);
    const field = mustQuery<SanTextarea>(container, "san-textarea");
    await field.updateComplete;

    const ta = getTextarea(field);
    const errorEl = mustShadowQuery<HTMLElement>(field, "[part='error']");

    // Non-premature: invalid in background, but no visible error initially
    expect(field.checkValidity()).toBe(false);
    expect(field.matches(":state(user-invalid)")).toBe(false);
    expect(ta.getAttribute("aria-invalid")).toBe("false");
    expect(errorEl.hidden).toBe(true);
    expect(ta.getAttribute("aria-describedby")).toBe("hint");

    // Dirty + blur reveals validation error
    await userEvent.click(ta);
    await userEvent.keyboard("abc");
    ta.blur();
    await field.updateComplete;

    expect(field.matches(":state(user-invalid)")).toBe(true);
    expect(ta.getAttribute("aria-invalid")).toBe("true");
    expect(errorEl.hidden).toBe(false);
    expect(ta.getAttribute("aria-describedby")).toBe("error hint");

    // Live recovery on edit
    await userEvent.click(ta);
    await userEvent.keyboard("def");
    await field.updateComplete;

    expect(field.checkValidity()).toBe(true);
    expect(field.matches(":state(user-invalid)")).toBe(false);
    expect(ta.getAttribute("aria-invalid")).toBe("false");
    expect(errorEl.hidden).toBe(true);
    expect(ta.getAttribute("aria-describedby")).toBe("hint");
  });

  it("supports setCustomValidity, explicit error prop, and slot='error'", async () => {
    const container = mount(`
      <san-textarea id="custom" label="Custom"></san-textarea>
      <san-textarea id="prop-err" label="Prop error" error="Server rejected"></san-textarea>
      <san-textarea id="slot-err" label="Slot error">
        <span slot="error">Slotted error message</span>
      </san-textarea>
    `);
    const custom = mustQuery<SanTextarea>(container, "#custom");
    const propErr = mustQuery<SanTextarea>(container, "#prop-err");
    const slotErr = mustQuery<SanTextarea>(container, "#slot-err");
    await Promise.all([custom.updateComplete, propErr.updateComplete, slotErr.updateComplete]);

    custom.setCustomValidity("Must include a reason");
    expect(custom.checkValidity()).toBe(false);
    expect(custom.validationMessage).toBe("Must include a reason");
    expect(custom.reportValidity()).toBe(false);
    await custom.updateComplete;
    expect(custom.matches(":state(user-invalid)")).toBe(true);
    expect(mustShadowQuery<HTMLElement>(custom, "[part='error']").textContent).toContain(
      "Must include a reason",
    );

    custom.setCustomValidity("");
    await custom.updateComplete;
    expect(custom.checkValidity()).toBe(true);
    expect(custom.matches(":state(user-invalid)")).toBe(false);

    expect(propErr.matches(":state(error)")).toBe(true);
    expect(getTextarea(propErr).getAttribute("aria-invalid")).toBe("true");
    expect(getTextarea(propErr).getAttribute("aria-describedby")).toBe("error");
    expect(mustShadowQuery<HTMLElement>(propErr, "[part='error']").textContent).toContain(
      "Server rejected",
    );

    expect(slotErr.matches(":state(error)")).toBe(true);
    expect(getTextarea(slotErr).getAttribute("aria-invalid")).toBe("true");
    expect(getTextarea(slotErr).getAttribute("aria-describedby")).toBe("error");
  });

  it("handles removing string attributes without crashing", async () => {
    const container = mount(`
      <san-textarea
        label="Notes"
        hint="Helper"
        error="Invalid"
        value="abc"
        placeholder="Type"
        autocomplete="off"
        inputmode="text"
        enterkeyhint="enter"
        show-counter
      ></san-textarea>
    `);
    const field = mustQuery<SanTextarea>(container, "san-textarea");
    await field.updateComplete;

    field.removeAttribute("error");
    field.removeAttribute("hint");
    field.removeAttribute("label");
    field.removeAttribute("value");
    field.removeAttribute("placeholder");
    field.removeAttribute("autocomplete");
    field.removeAttribute("inputmode");
    field.removeAttribute("enterkeyhint");
    await field.updateComplete;

    expect(field.error).toBe("");
    expect(field.hint).toBe("");
    expect(field.label).toBe("");
    expect(field.value).toBe("");
    expect(field.placeholder).toBe("");
    expect(field.autocomplete).toBe("");
    expect(field.inputMode).toBe("");
    expect(field.enterKeyHint).toBe("");
    expect(field.matches(":state(error)")).toBe(false);
    expect(getTextarea(field).getAttribute("aria-invalid")).toBe("false");
    expect(mustShadowQuery<HTMLElement>(field, "[part='counter']").textContent?.trim()).toBe("0");
  });

  it("supports select() and setSelectionRange()", async () => {
    const container = mount('<san-textarea label="Code" value="alpha beta"></san-textarea>');
    const field = mustQuery<SanTextarea>(container, "san-textarea");
    await field.updateComplete;

    const ta = getTextarea(field);
    field.setSelectionRange(0, 5);
    expect(ta.selectionStart).toBe(0);
    expect(ta.selectionEnd).toBe(5);

    field.select();
    expect(ta.selectionStart).toBe(0);
    expect(ta.selectionEnd).toBe(10);
  });

  it("passes axe-core across lauds and compline flavors and interactive states", async () => {
    for (const flavor of ["lauds", "compline"] as const) {
      const container = mount(`
        <main data-san-flavor="${flavor}" style="background: var(--san-surface); color: var(--san-text); padding: 16px;">
          <san-textarea label="Default outlined" hint="Helper text" value="Hello"></san-textarea>
          <san-textarea variant="filled" label="Filled required" required placeholder="Type here"></san-textarea>
          <san-textarea label="With error" error="Invalid value" hint="Must be unique" value="bad"></san-textarea>
          <san-textarea label="Auto resize" resize="auto" rows="2" show-counter maxlength="120" value="Growing text"></san-textarea>
          <san-textarea label="Hidden label" hide-label placeholder="Search notes"></san-textarea>
          <san-textarea label="Read only" value="Immutable" readonly></san-textarea>
          <san-textarea label="Disabled" value="Locked" disabled></san-textarea>
        </main>
      `);
      const fields = Array.from(container.querySelectorAll<SanTextarea>("san-textarea"));
      await Promise.all(fields.map((f) => f.updateComplete));

      await expectAccessible(container);
      container.remove();
    }
  });
});
