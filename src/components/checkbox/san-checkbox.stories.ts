import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html, nothing } from "lit";
import "../button/register.js";
import "./register.js";
import type { CheckboxSize } from "./index.js";

interface CheckboxStoryArgs {
  size: CheckboxSize;
  label: string;
  hint: string;
  value: string;
  name: string;
  checked: boolean;
  indeterminate: boolean;
  error: string;
  disabled: boolean;
  required: boolean;
}

const meta: Meta<CheckboxStoryArgs> = {
  title: "Components/Checkbox",
  component: "san-checkbox",
  parameters: {
    controls: { expanded: true },
  },
  argTypes: {
    size: {
      control: "select",
      options: ["sm", "md", "lg"],
      description: "Size preset controlling box size and label typography.",
      table: { category: "Appearance" },
    },
    label: {
      control: "text",
      description: "Visible label text associated with the internal checkbox.",
      table: { category: "Content" },
    },
    hint: {
      control: "text",
      description: "Helper text displayed below the checkbox and linked via `aria-describedby`.",
      table: { category: "Content" },
    },
    value: {
      control: "text",
      description: 'Value submitted with the owning `<form>` while checked. Defaults to "on".',
      table: { category: "Behavior" },
    },
    name: {
      control: "text",
      description: "Field name submitted with owning `<form>` data.",
      table: { category: "Behavior" },
    },
    checked: {
      control: "boolean",
      description:
        "Current checkedness. Does not reflect to the `checked` attribute; setting it marks the control dirty.",
      table: { category: "State" },
    },
    indeterminate: {
      control: "boolean",
      description:
        'Shows a mixed (dash) mark and exposes `aria-checked="mixed"`; cleared when the user toggles.',
      table: { category: "State" },
    },
    disabled: {
      control: "boolean",
      description: "Disables interaction and excludes the field from form submission.",
      table: { category: "State" },
    },
    required: {
      control: "boolean",
      description: "Marks the checkbox as required for native constraint validation.",
      table: { category: "Validation" },
    },
    error: {
      control: "text",
      description:
        "Explicit error message displayed immediately (e.g., from schema or server validation).",
      table: { category: "Validation" },
    },
  },
  args: {
    size: "md",
    label: "Accept the terms",
    hint: "You can change this later in settings.",
    value: "on",
    name: "terms",
    checked: false,
    indeterminate: false,
    error: "",
    disabled: false,
    required: false,
  },
};

export default meta;

export const Playground: StoryObj<CheckboxStoryArgs> = {
  render: (args) => html`
    <div style="max-width: 28rem;">
      <san-checkbox
        size=${args.size}
        .checked=${args.checked}
        ?indeterminate=${args.indeterminate}
        value=${args.value || nothing}
        name=${args.name || nothing}
        label=${args.label}
        hint=${args.hint || nothing}
        error=${args.error || nothing}
        ?disabled=${args.disabled}
        ?required=${args.required}
      ></san-checkbox>
    </div>
  `,
};

export const Sizes: StoryObj = {
  render: () => html`
    <div style="display: grid; gap: var(--san-space-4); max-width: 28rem;">
      <san-checkbox size="sm" label="Small" checked></san-checkbox>
      <san-checkbox size="md" label="Medium (default)" checked></san-checkbox>
      <san-checkbox size="lg" label="Large" checked></san-checkbox>
    </div>
  `,
};

export const States: StoryObj = {
  render: () => html`
    <div style="display: grid; gap: var(--san-space-4); max-width: 28rem;">
      <san-checkbox label="Unchecked"></san-checkbox>
      <san-checkbox label="Checked" checked></san-checkbox>
      <san-checkbox label="Indeterminate" indeterminate></san-checkbox>
      <san-checkbox
        label="Disabled unchecked"
        disabled
        hint="Disabled controls are excluded from form submission."
      ></san-checkbox>
      <san-checkbox label="Disabled checked" checked disabled></san-checkbox>

      <fieldset
        disabled
        style="margin: 0; padding: var(--san-space-3); border: 1px dashed var(--san-border-subtle); border-radius: var(--san-radius-md);"
      >
        <legend style="padding-inline: var(--san-space-1); font: var(--san-type-label-sm); color: var(--san-text-muted);">
          Disabled fieldset
        </legend>
        <san-checkbox label="Inherited disabled state" checked></san-checkbox>
      </fieldset>

      <san-checkbox aria-label="Select row 3"></san-checkbox>

      <san-checkbox>
        <span slot="label">
          Subscribe to updates <span style="color: var(--san-text-muted);">(optional)</span>
        </span>
        <span slot="hint">
          Rendered using <code>slot="label"</code> and <code>slot="hint"</code>.
        </span>
      </san-checkbox>
    </div>
  `,
};

function handleDemoFormSubmit(event: SubmitEvent): void {
  event.preventDefault();
  const form = event.currentTarget as HTMLFormElement;
  const output = form.querySelector<HTMLElement>("[data-form-output]");
  if (!output) {
    return;
  }
  const entries = Array.from(new FormData(form).entries());
  output.textContent = JSON.stringify(Object.fromEntries(entries), null, 2);
}

function handleDemoFormReset(event: Event): void {
  const form = event.currentTarget as HTMLFormElement;
  const output = form.querySelector<HTMLElement>("[data-form-output]");
  if (output) {
    output.textContent = "Form reset to initial values.";
  }
  // The `reset` event fires before controls restore their defaults (and form reset never
  // clears `indeterminate`), so re-derive the select-all state once the reset completes.
  setTimeout(() => syncSelectAll(form));
}

/** Drives the "select all" parent from its two children. */
function syncSelectAll(form: HTMLFormElement): void {
  const parent = form.querySelector<
    HTMLInputElement & { checked: boolean; indeterminate: boolean }
  >("[data-select-all]");
  const children = Array.from(
    form.querySelectorAll<HTMLInputElement & { checked: boolean }>("[data-select-child]"),
  );
  if (!parent) {
    return;
  }
  const checkedCount = children.filter((child) => child.checked).length;
  parent.checked = checkedCount === children.length;
  parent.indeterminate = checkedCount > 0 && checkedCount < children.length;
}

function handleSelectAllChange(event: Event): void {
  const form = (event.currentTarget as HTMLElement).closest("form");
  if (!form) {
    return;
  }
  const target = event.target as HTMLElement & { checked: boolean };
  if (target.hasAttribute("data-select-all")) {
    for (const child of form.querySelectorAll<HTMLElement & { checked: boolean }>(
      "[data-select-child]",
    )) {
      child.checked = target.checked;
    }
  }
  syncSelectAll(form);
}

export const ValidationAndForm: StoryObj = {
  render: () => html`
    <div style="display: grid; gap: var(--san-space-6); max-width: 28rem;">
      <form
        @submit=${handleDemoFormSubmit}
        @reset=${handleDemoFormReset}
        style="display: grid; gap: var(--san-space-4); padding: var(--san-space-4); border: 1px solid var(--san-border-subtle); border-radius: var(--san-radius-lg);"
      >
        <san-checkbox
          name="terms"
          label="I accept the terms"
          required
          hint="Required. Errors appear after interaction or a failed submit."
        ></san-checkbox>

        <san-checkbox
          name="newsletter"
          value="weekly"
          label="Weekly newsletter"
          hint="Submits the custom value 'weekly' while checked."
        ></san-checkbox>

        <div
          style="display: grid; gap: var(--san-space-2);"
          @change=${handleSelectAllChange}
        >
          <san-checkbox data-select-all label="Select all channels"></san-checkbox>
          <div style="display: grid; gap: var(--san-space-2); padding-inline-start: var(--san-space-6);">
            <san-checkbox data-select-child name="channel" value="email" label="Email"></san-checkbox>
            <san-checkbox data-select-child name="channel" value="sms" label="SMS"></san-checkbox>
          </div>
        </div>

        <div style="display: flex; flex-wrap: wrap; gap: var(--san-space-2);">
          <san-button type="submit">Submit form</san-button>
          <san-button type="reset" variant="outlined">Reset</san-button>
        </div>

        <pre
          data-form-output
          style="margin: 0; padding: var(--san-space-3); border-radius: var(--san-radius-md); background: var(--san-surface-sunken); font: var(--san-type-code-sm); color: var(--san-text-muted); overflow-x: auto;"
        >Submit the form to inspect FormData.</pre>
      </form>

      <div style="display: grid; gap: var(--san-space-4);">
        <san-checkbox
          label="Accept data processing"
          error="You must accept data processing to continue."
        ></san-checkbox>

        <san-checkbox label="Confirm identity">
          <span slot="error">
            Identity must be <strong>verified</strong> before continuing.
          </span>
        </san-checkbox>
      </div>
    </div>
  `,
};

export const Flavors: StoryObj = {
  render: () => html`
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(19rem, 1fr)); gap: var(--san-space-4);">
      <section
        data-san-flavor="lauds"
        style="display: grid; gap: var(--san-space-4); padding: var(--san-space-5); border-radius: var(--san-radius-lg); background: var(--san-surface); color: var(--san-text); border: 1px solid var(--san-border-subtle);"
      >
        <h3 style="margin: 0; font: var(--san-type-title-sm);">Lauds (Light)</h3>
        <san-checkbox label="Unchecked" hint="Helper text on light surface."></san-checkbox>
        <san-checkbox label="Checked" checked></san-checkbox>
        <san-checkbox label="Indeterminate" indeterminate></san-checkbox>
        <san-checkbox label="Disabled checked" checked disabled></san-checkbox>
        <san-checkbox label="Error state" error="Please accept to continue."></san-checkbox>
      </section>

      <section
        data-san-flavor="compline"
        style="display: grid; gap: var(--san-space-4); padding: var(--san-space-5); border-radius: var(--san-radius-lg); background: var(--san-surface); color: var(--san-text); border: 1px solid var(--san-border-subtle);"
      >
        <h3 style="margin: 0; font: var(--san-type-title-sm);">Compline (Dark)</h3>
        <san-checkbox label="Unchecked" hint="Helper text on dark surface."></san-checkbox>
        <san-checkbox label="Checked" checked></san-checkbox>
        <san-checkbox label="Indeterminate" indeterminate></san-checkbox>
        <san-checkbox label="Disabled checked" checked disabled></san-checkbox>
        <san-checkbox label="Error state" error="Please accept to continue."></san-checkbox>
      </section>
    </div>
  `,
};
