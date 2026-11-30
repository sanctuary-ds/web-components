import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { SanTextField } from "../src/components/text-field/index.js";
import "../src/components/text-field/register.js";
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

function getInput(field: SanTextField): HTMLInputElement {
  return mustShadowQuery<HTMLInputElement>(field, "input[part='input']");
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("<san-text-field>", () => {
  it("registers the custom element with expected defaults", async () => {
    const container = mount('<san-text-field label="Full name"></san-text-field>');
    const field = mustQuery<SanTextField>(container, "san-text-field");
    await field.updateComplete;

    expect(field).toBeInstanceOf(SanTextField);
    expect(field.variant).toBe("outlined");
    expect(field.size).toBe("md");
    expect(field.type).toBe("text");
    expect(field.value).toBe("");
    expect(field.defaultValue).toBe("");
    expect(field.disabled).toBe(false);
    expect(field.readOnly).toBe(false);
    expect(field.required).toBe(false);
    expect(field.clearable).toBe(false);
    expect(field.passwordToggle).toBe(false);
    expect(field.showCounter).toBe(false);
    expect(field.hideLabel).toBe(false);
    expect(getInput(field).getAttribute("aria-invalid")).toBe("false");
  });

  it("wires label click to focus input, supports slot='label', hide-label, and aria-label fallback", async () => {
    const container = mount(`
      <san-text-field id="basic" label="Email address"></san-text-field>
      <san-text-field id="slotted" label="Fallback">
        <span slot="label">Custom <strong>Label</strong></span>
      </san-text-field>
      <san-text-field id="hidden" label="Search query" hide-label></san-text-field>
      <san-text-field id="aria-only" aria-label="Quick filter"></san-text-field>
    `);
    const basic = mustQuery<SanTextField>(container, "#basic");
    const slotted = mustQuery<SanTextField>(container, "#slotted");
    const hidden = mustQuery<SanTextField>(container, "#hidden");
    const ariaOnly = mustQuery<SanTextField>(container, "#aria-only");
    await Promise.all([
      basic.updateComplete,
      slotted.updateComplete,
      hidden.updateComplete,
      ariaOnly.updateComplete,
    ]);

    const labelEl = mustShadowQuery<HTMLLabelElement>(basic, "label[part='label']");
    expect(labelEl.hidden).toBe(false);
    expect(labelEl.getAttribute("for")).toBe(getInput(basic).id);
    labelEl.click();
    expect(document.activeElement).toBe(basic);
    expect(basic.shadowRoot?.activeElement).toBe(getInput(basic));

    const slottedLabel = mustShadowQuery<HTMLLabelElement>(slotted, "label[part='label']");
    expect(slottedLabel.textContent).not.toContain("Fallback");

    const hiddenLabel = mustShadowQuery<HTMLLabelElement>(hidden, "label[part='label']");
    expect(hiddenLabel.classList.contains("sr-only")).toBe(true);
    expect(hiddenLabel.hidden).toBe(false);
    expect(hiddenLabel.getBoundingClientRect().width).toBeLessThanOrEqual(1);

    const ariaLabelEl = mustShadowQuery<HTMLLabelElement>(ariaOnly, "label[part='label']");
    expect(ariaLabelEl.hidden).toBe(true);
    expect(getInput(ariaOnly).getAttribute("aria-label")).toBe("Quick filter");
  });

  it("renders size scale (32/40/48px), variants, and sizes slotted start/end icons", async () => {
    const container = mount(`
      <san-text-field id="sm" size="sm" label="Small">
        <svg slot="start" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6"></circle></svg>
        <svg slot="end" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6"></circle></svg>
      </san-text-field>
      <san-text-field id="md" size="md" variant="filled" label="Medium">
        <svg slot="start" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6"></circle></svg>
      </san-text-field>
      <san-text-field id="lg" size="lg" label="Large"></san-text-field>
    `);
    const sm = mustQuery<SanTextField>(container, "#sm");
    const md = mustQuery<SanTextField>(container, "#md");
    const lg = mustQuery<SanTextField>(container, "#lg");
    await Promise.all([sm.updateComplete, md.updateComplete, lg.updateComplete]);

    const smControl = mustShadowQuery<HTMLElement>(sm, "[part='control']");
    const mdControl = mustShadowQuery<HTMLElement>(md, "[part='control']");
    const lgControl = mustShadowQuery<HTMLElement>(lg, "[part='control']");

    expect(Math.round(smControl.getBoundingClientRect().height)).toBe(32);
    expect(Math.round(mdControl.getBoundingClientRect().height)).toBe(40);
    expect(Math.round(lgControl.getBoundingClientRect().height)).toBe(48);

    const smStartIcon = mustQuery<SVGSVGElement>(sm, "svg[slot='start']");
    const mdStartIcon = mustQuery<SVGSVGElement>(md, "svg[slot='start']");
    expect(Math.round(smStartIcon.getBoundingClientRect().width)).toBe(16);
    expect(Math.round(mdStartIcon.getBoundingClientRect().width)).toBe(20);
  });

  it("emits composed input and change events and updates value live", async () => {
    const container = mount(`
      <san-text-field label="Username" name="username"></san-text-field>
      <button type="button" id="outside">Outside</button>
    `);
    const field = mustQuery<SanTextField>(container, "san-text-field");
    const outside = mustQuery<HTMLButtonElement>(container, "#outside");
    await field.updateComplete;

    const inputValues: string[] = [];
    const changeValues: string[] = [];
    field.addEventListener("input", () => inputValues.push(field.value));
    field.addEventListener("change", () => changeValues.push(field.value));

    await userEvent.click(getInput(field));
    await userEvent.keyboard("sanctuary");
    expect(field.value).toBe("sanctuary");
    expect(inputValues.at(-1)).toBe("sanctuary");
    expect(changeValues).toHaveLength(0);

    await userEvent.click(outside);
    expect(changeValues).toEqual(["sanctuary"]);
  });

  it("supports clearable button without submitting the owning form", async () => {
    const container = mount(`
      <form id="f">
        <san-text-field name="q" label="Search" value="vespers" clearable clear-label="Clear search"></san-text-field>
      </form>
    `);
    const form = mustQuery<HTMLFormElement>(container, "#f");
    const field = mustQuery<SanTextField>(container, "san-text-field");
    await field.updateComplete;

    const onSubmit = vi.fn((e: Event) => e.preventDefault());
    const onInput = vi.fn();
    const onChange = vi.fn();
    form.addEventListener("submit", onSubmit);
    field.addEventListener("input", onInput);
    field.addEventListener("change", onChange);

    const clearBtn = mustShadowQuery<HTMLButtonElement>(field, "[part='clear-button']");
    expect(clearBtn.getAttribute("aria-label")).toBe("Clear search");

    await userEvent.click(clearBtn);
    await field.updateComplete;

    expect(field.value).toBe("");
    expect(new FormData(form).get("q")).toBe("");
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onInput).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(field.shadowRoot?.activeElement).toBe(getInput(field));
    expect(field.shadowRoot?.querySelector("[part='clear-button']")).toBeNull();

    field.value = "kept";
    field.readOnly = true;
    await field.updateComplete;
    expect(field.shadowRoot?.querySelector("[part='clear-button']")).toBeNull();
  });

  it("toggles password visibility with password-toggle and resets to masked on form reset", async () => {
    const container = mount(`
      <form id="f">
        <san-text-field name="pw" label="Password" type="password" value="secret" password-toggle></san-text-field>
      </form>
    `);
    const form = mustQuery<HTMLFormElement>(container, "#f");
    const field = mustQuery<SanTextField>(container, "san-text-field");
    await field.updateComplete;

    const toggleBtn = mustShadowQuery<HTMLButtonElement>(field, "[part='password-toggle']");
    expect(getInput(field).type).toBe("password");
    expect(toggleBtn.getAttribute("aria-pressed")).toBe("false");

    await userEvent.click(toggleBtn);
    await field.updateComplete;
    expect(getInput(field).type).toBe("text");
    expect(toggleBtn.getAttribute("aria-pressed")).toBe("true");

    form.reset();
    await field.updateComplete;
    expect(getInput(field).type).toBe("password");
    expect(toggleBtn.getAttribute("aria-pressed")).toBe("false");
  });

  it("renders live character counter when show-counter is enabled", async () => {
    const container = mount(`
      <san-text-field label="Bio" maxlength="20" show-counter value="Hello"></san-text-field>
    `);
    const field = mustQuery<SanTextField>(container, "san-text-field");
    await field.updateComplete;

    const counter = mustShadowQuery<HTMLElement>(field, "[part='counter']");
    expect(counter.textContent?.trim()).toBe("5 / 20");

    await userEvent.click(getInput(field));
    await userEvent.keyboard(" world");
    await field.updateComplete;
    expect(counter.textContent?.trim()).toBe("11 / 20");
  });

  it("participates in FormData, form.reset(), formStateRestoreCallback, fieldset disabled, and readonly", async () => {
    const container = mount(`
      <form id="f">
        <fieldset id="fs">
          <san-text-field id="tf" name="title" label="Title" value="Initial"></san-text-field>
        </fieldset>
        <san-text-field id="ro" name="code" label="Code" value="FIXED" readonly required></san-text-field>
      </form>
    `);
    const form = mustQuery<HTMLFormElement>(container, "#f");
    const fieldset = mustQuery<HTMLFieldSetElement>(container, "#fs");
    const field = mustQuery<SanTextField>(container, "#tf");
    const roField = mustQuery<SanTextField>(container, "#ro");
    await Promise.all([field.updateComplete, roField.updateComplete]);

    expect(field.form).toBe(form);
    expect(new FormData(form).get("title")).toBe("Initial");
    expect(new FormData(form).get("code")).toBe("FIXED");
    expect(roField.willValidate).toBe(false);

    await userEvent.click(getInput(field));
    await userEvent.keyboard(" draft");
    await field.updateComplete;
    expect(field.value).toBe("Initial draft");
    expect(new FormData(form).get("title")).toBe("Initial draft");

    form.reset();
    await field.updateComplete;
    expect(field.value).toBe("Initial");
    expect(getInput(field).value).toBe("Initial");
    expect(new FormData(form).get("title")).toBe("Initial");

    field.formStateRestoreCallback("Restored title", "restore");
    await field.updateComplete;
    expect(field.value).toBe("Restored title");
    expect(new FormData(form).get("title")).toBe("Restored title");

    fieldset.disabled = true;
    await field.updateComplete;
    expect(field.disabled).toBe(false);
    expect(field.hasAttribute("disabled")).toBe(false);
    expect(getInput(field).disabled).toBe(true);
    expect(new FormData(form).has("title")).toBe(false);

    fieldset.disabled = false;
    await field.updateComplete;
    expect(getInput(field).disabled).toBe(false);
    expect(new FormData(form).get("title")).toBe("Restored title");
  });

  it("enforces non-premature native validation (required, email, minlength, pattern) with dynamic ARIA sync", async () => {
    const container = mount(`
      <form id="f">
        <san-text-field
          id="email"
          name="email"
          label="Email"
          type="email"
          hint="Use your work address"
          required
        ></san-text-field>
        <san-text-field
          id="slug"
          name="slug"
          label="Slug"
          minlength="4"
          pattern="[a-z0-9]+"
        ></san-text-field>
        <button type="submit" id="submit">Submit</button>
        <button type="button" id="outside">Outside</button>
      </form>
    `);
    const form = mustQuery<HTMLFormElement>(container, "#f");
    const field = mustQuery<SanTextField>(container, "#email");
    const slugField = mustQuery<SanTextField>(container, "#slug");
    const outside = mustQuery<HTMLButtonElement>(container, "#outside");
    await Promise.all([field.updateComplete, slugField.updateComplete]);

    const input = getInput(field);
    const hintEl = mustShadowQuery<HTMLElement>(field, "[part='hint']");
    const errorEl = mustShadowQuery<HTMLElement>(field, "[part='error']");

    // Initial invalid state is NOT prematurely revealed
    expect(field.validity.valueMissing).toBe(true);
    expect(field.matches(":state(invalid)")).toBe(true);
    expect(field.matches(":state(user-invalid)")).toBe(false);
    expect(input.getAttribute("aria-invalid")).toBe("false");
    expect(errorEl.hidden).toBe(true);
    expect(input.getAttribute("aria-describedby")).toBe(hintEl.id);

    // Programmatic checkValidity() does not reveal UI
    expect(field.checkValidity()).toBe(false);
    await field.updateComplete;
    expect(field.matches(":state(user-invalid)")).toBe(false);
    expect(errorEl.hidden).toBe(true);

    // Typing invalid email stays unrevealed until blur
    await userEvent.click(input);
    await userEvent.keyboard("not-an-email");
    await field.updateComplete;
    expect(field.validity.typeMismatch).toBe(true);
    expect(field.matches(":state(user-invalid)")).toBe(false);
    expect(input.getAttribute("aria-invalid")).toBe("false");
    expect(errorEl.hidden).toBe(true);

    // Blur reveals validation error and links aria-describedby
    await userEvent.click(outside);
    await field.updateComplete;
    expect(field.matches(":state(user-invalid)")).toBe(true);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(errorEl.hidden).toBe(false);
    expect(errorEl.textContent?.trim()).toBe(field.validationMessage);
    expect(input.getAttribute("aria-describedby")).toBe(`${errorEl.id} ${hintEl.id}`);

    // Fixing input clears error live and unlinks error from aria-describedby
    await userEvent.click(input);
    field.select();
    await userEvent.keyboard("ada@sanctuary.dev");
    await field.updateComplete;
    expect(field.validity.valid).toBe(true);
    expect(field.matches(":state(user-invalid)")).toBe(false);
    expect(field.matches(":state(user-valid)")).toBe(true);
    expect(input.getAttribute("aria-invalid")).toBe("false");
    expect(errorEl.hidden).toBe(true);
    expect(input.getAttribute("aria-describedby")).toBe(hintEl.id);

    // minlength and pattern constraints
    await userEvent.click(getInput(slugField));
    await userEvent.keyboard("ab");
    await userEvent.click(outside);
    await slugField.updateComplete;
    expect(slugField.validity.tooShort).toBe(true);
    expect(slugField.matches(":state(user-invalid)")).toBe(true);

    await userEvent.click(getInput(slugField));
    slugField.select();
    await userEvent.keyboard("BAD_SLUG!");
    await slugField.updateComplete;
    expect(slugField.validity.patternMismatch).toBe(true);

    await userEvent.click(getInput(slugField));
    slugField.select();
    await userEvent.keyboard("validslug");
    await slugField.updateComplete;
    expect(slugField.validity.valid).toBe(true);

    // Reset + form.requestSubmit() reveals untouched required field and blocks submission
    form.reset();
    await field.updateComplete;
    expect(field.matches(":state(user-invalid)")).toBe(false);

    const onSubmit = vi.fn((e: Event) => e.preventDefault());
    form.addEventListener("submit", onSubmit);
    form.requestSubmit();
    await field.updateComplete;

    expect(onSubmit).not.toHaveBeenCalled();
    expect(field.matches(":state(user-invalid)")).toBe(true);
    expect(errorEl.hidden).toBe(false);
    expect(input.getAttribute("aria-invalid")).toBe("true");
  });

  it("supports setCustomValidity, explicit error prop, and slot='error' overrides", async () => {
    const container = mount(`
      <san-text-field id="custom" label="Handle" value="ada"></san-text-field>
      <san-text-field id="prop-err" label="Email" value="a@b.com" error="Email is already registered"></san-text-field>
      <san-text-field id="slot-err" label="Domain" value="bad">
        <span slot="error">Domain must end with <code>.dev</code></span>
      </san-text-field>
    `);
    const custom = mustQuery<SanTextField>(container, "#custom");
    const propErr = mustQuery<SanTextField>(container, "#prop-err");
    const slotErr = mustQuery<SanTextField>(container, "#slot-err");
    await Promise.all([custom.updateComplete, propErr.updateComplete, slotErr.updateComplete]);

    custom.setCustomValidity("Handle is taken");
    expect(custom.validity.customError).toBe(true);
    expect(custom.reportValidity()).toBe(false);
    await custom.updateComplete;
    expect(mustShadowQuery<HTMLElement>(custom, "[part='error']").textContent?.trim()).toBe(
      "Handle is taken",
    );
    custom.setCustomValidity("");
    await custom.updateComplete;
    expect(custom.validity.valid).toBe(true);
    expect(mustShadowQuery<HTMLElement>(custom, "[part='error']").hidden).toBe(true);

    const propErrEl = mustShadowQuery<HTMLElement>(propErr, "[part='error']");
    expect(propErr.matches(":state(error)")).toBe(true);
    expect(getInput(propErr).getAttribute("aria-invalid")).toBe("true");
    expect(propErrEl.hidden).toBe(false);
    expect(propErrEl.textContent?.trim()).toBe("Email is already registered");
    expect(getInput(propErr).getAttribute("aria-describedby")).toBe(propErrEl.id);

    propErr.error = "";
    await propErr.updateComplete;
    expect(propErr.matches(":state(error)")).toBe(false);
    expect(getInput(propErr).getAttribute("aria-invalid")).toBe("false");
    expect(propErrEl.hidden).toBe(true);

    const slotErrEl = mustShadowQuery<HTMLElement>(slotErr, "[part='error']");
    expect(slotErr.matches(":state(error)")).toBe(true);
    expect(getInput(slotErr).getAttribute("aria-invalid")).toBe("true");
    expect(slotErrEl.hidden).toBe(false);
  });

  it("supports select() and setSelectionRange()", async () => {
    const container = mount('<san-text-field label="Code" value="sanctuary"></san-text-field>');
    const field = mustQuery<SanTextField>(container, "san-text-field");
    await field.updateComplete;

    const input = getInput(field);
    field.focus();
    field.setSelectionRange(0, 4);
    expect(input.selectionStart).toBe(0);
    expect(input.selectionEnd).toBe(4);

    field.select();
    expect(input.selectionStart).toBe(0);
    expect(input.selectionEnd).toBe(9);
  });

  it("passes axe-core across lauds and compline flavors and interactive states", async () => {
    for (const flavor of ["lauds", "compline"] as const) {
      const container = mount(`
        <main data-san-flavor="${flavor}" style="background: var(--san-surface); color: var(--san-text); padding: 16px;">
          <san-text-field label="Default outlined" hint="Helper text" value="Hello"></san-text-field>
          <san-text-field variant="filled" label="Filled required" required placeholder="Type here"></san-text-field>
          <san-text-field label="With error" error="Invalid value" hint="Must be unique" value="bad"></san-text-field>
          <san-text-field label="Clearable password" type="password" value="secret" clearable password-toggle></san-text-field>
          <san-text-field label="Hidden label" hide-label placeholder="Search"></san-text-field>
          <san-text-field label="Read only" value="Immutable" readonly></san-text-field>
          <san-text-field label="Disabled" value="Locked" disabled></san-text-field>
        </main>
      `);
      const fields = Array.from(container.querySelectorAll<SanTextField>("san-text-field"));
      await Promise.all(fields.map((f) => f.updateComplete));

      await expectAccessible(container);
      container.remove();
    }
  });

  it("renders bare character length when maxlength attribute is removed while show-counter is set", async () => {
    const container = mount(`
      <san-text-field label="Bio" maxlength="20" show-counter value="Hello"></san-text-field>
    `);
    const field = mustQuery<SanTextField>(container, "san-text-field");
    await field.updateComplete;

    const counter = mustShadowQuery<HTMLElement>(field, "[part='counter']");
    expect(counter.textContent?.trim()).toBe("5 / 20");

    field.removeAttribute("maxlength");
    await field.updateComplete;

    expect(counter.textContent?.trim()).toBe("5");
    expect(counter.textContent?.trim()).not.toContain("null");
  });

  it("updates defaultValue when the value attribute changes after mount without mutating it on .value writes", async () => {
    const container = mount(`
      <form id="f">
        <san-text-field name="title" label="Title" value="Initial"></san-text-field>
      </form>
    `);
    const form = mustQuery<HTMLFormElement>(container, "#f");
    const field = mustQuery<SanTextField>(container, "san-text-field");
    await field.updateComplete;

    expect(field.defaultValue).toBe("Initial");

    field.setAttribute("value", "Updated");
    await field.updateComplete;
    expect(field.defaultValue).toBe("Updated");

    await userEvent.click(getInput(field));
    await userEvent.keyboard(" typed");
    await field.updateComplete;
    expect(field.value).toBe("Updated typed");
    expect(field.defaultValue).toBe("Updated");

    field.value = "Programmatic";
    await field.updateComplete;
    expect(field.defaultValue).toBe("Updated");

    form.reset();
    await field.updateComplete;
    expect(field.value).toBe("Updated");
    expect(getInput(field).value).toBe("Updated");
  });

  it("reactively updates inner input aria-label when host aria-label changes after initial render", async () => {
    const container = mount('<san-text-field aria-label="Initial filter"></san-text-field>');
    const field = mustQuery<SanTextField>(container, "san-text-field");
    await field.updateComplete;

    expect(getInput(field).getAttribute("aria-label")).toBe("Initial filter");

    field.setAttribute("aria-label", "Updated filter");
    await field.updateComplete;
    expect(getInput(field).getAttribute("aria-label")).toBe("Updated filter");

    field.removeAttribute("aria-label");
    await field.updateComplete;
    expect(getInput(field).hasAttribute("aria-label")).toBe(false);
  });

  it("handles removing string attributes (error, hint, label, value) without crashing", async () => {
    const container = mount(`
      <san-text-field
        label="Email"
        hint="Work address"
        error="Already taken"
        value="ada"
        show-counter
      ></san-text-field>
    `);
    const field = mustQuery<SanTextField>(container, "san-text-field");
    await field.updateComplete;

    field.removeAttribute("error");
    field.removeAttribute("hint");
    field.removeAttribute("label");
    field.removeAttribute("value");
    await field.updateComplete;

    expect(field.error).toBe("");
    expect(field.hint).toBe("");
    expect(field.label).toBe("");
    expect(field.value).toBe("");
    expect(field.matches(":state(error)")).toBe(false);
    expect(getInput(field).getAttribute("aria-invalid")).toBe("false");
    expect(mustShadowQuery<HTMLElement>(field, "[part='counter']").textContent?.trim()).toBe("0");
  });
});
