import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html, nothing } from "lit";
import "../button/register.js";
import "./register.js";
import type { SwitchLabelPosition, SwitchSize } from "./index.js";

interface SwitchStoryArgs {
  size: SwitchSize;
  labelPosition: SwitchLabelPosition;
  label: string;
  hint: string;
  value: string;
  name: string;
  checked: boolean;
  error: string;
  disabled: boolean;
  required: boolean;
}

const meta: Meta<SwitchStoryArgs> = {
  title: "Components/Switch",
  component: "san-switch",
  tags: ["autodocs"],
  parameters: {
    controls: { expanded: true },
  },
  argTypes: {
    size: {
      control: "select",
      options: ["sm", "md", "lg"],
      description: "Size preset controlling track dimensions and label typography.",
      table: { category: "Appearance" },
    },
    labelPosition: {
      control: "inline-radio",
      options: ["end", "start"],
      description: 'Placement of the label relative to the switch track ("end" or "start").',
      table: { category: "Appearance" },
    },
    label: {
      control: "text",
      description: "Visible label text associated with the internal switch.",
      table: { category: "Content" },
    },
    hint: {
      control: "text",
      description: "Helper text displayed below the switch and linked via `aria-describedby`.",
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
    disabled: {
      control: "boolean",
      description: "Disables interaction and excludes the field from form submission.",
      table: { category: "State" },
    },
    required: {
      control: "boolean",
      description: "Marks the switch as required for native constraint validation.",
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
    labelPosition: "end",
    label: "Enable notifications",
    hint: "Receive alerts for account activity.",
    value: "on",
    name: "notifications",
    checked: false,
    error: "",
    disabled: false,
    required: false,
  },
};

export default meta;

export const Playground: StoryObj<SwitchStoryArgs> = {
  render: (args) => html`
    <div style="max-width: 28rem;">
      <san-switch
        size=${args.size}
        label-position=${args.labelPosition}
        .checked=${args.checked}
        value=${args.value || nothing}
        name=${args.name || nothing}
        label=${args.label}
        hint=${args.hint || nothing}
        error=${args.error || nothing}
        ?disabled=${args.disabled}
        ?required=${args.required}
      ></san-switch>
    </div>
  `,
};

export const Sizes: StoryObj = {
  render: () => html`
    <div style="display: grid; gap: var(--san-space-4); max-width: 28rem;">
      <div style="display: flex; flex-wrap: wrap; align-items: center; gap: var(--san-space-6);">
        <san-switch size="sm" label="Small"></san-switch>
        <san-switch size="sm" label="Small checked" checked></san-switch>
      </div>
      <div style="display: flex; flex-wrap: wrap; align-items: center; gap: var(--san-space-6);">
        <san-switch size="md" label="Medium (default)"></san-switch>
        <san-switch size="md" label="Medium checked" checked></san-switch>
      </div>
      <div style="display: flex; flex-wrap: wrap; align-items: center; gap: var(--san-space-6);">
        <san-switch size="lg" label="Large"></san-switch>
        <san-switch size="lg" label="Large checked" checked></san-switch>
      </div>
    </div>
  `,
};

export const LabelPosition: StoryObj = {
  render: () => html`
    <div style="display: grid; gap: var(--san-space-5); max-width: 28rem;">
      <san-switch
        label-position="end"
        label="Label at end (default)"
        hint="Footer aligns under the label at the end of the track."
      ></san-switch>

      <san-switch
        label-position="start"
        checked
        label="Label at start"
        hint="Footer aligns under the leading label."
      ></san-switch>

      <div
        style="display: grid; gap: var(--san-space-3); padding: var(--san-space-4); border: 1px solid var(--san-border-subtle); border-radius: var(--san-radius-lg);"
      >
        <san-switch
          style="display: block; inline-size: 100%;"
          label-position="start"
          checked
          label="Automatic backups"
          hint="Run encrypted snapshots every night at 02:00 UTC."
        ></san-switch>

        <san-switch
          style="display: block; inline-size: 100%;"
          label-position="start"
          label="Two-factor authentication"
          hint="Require a hardware key or authenticator app on sign-in."
        ></san-switch>
      </div>
    </div>
  `,
};

export const States: StoryObj = {
  render: () => html`
    <div style="display: grid; gap: var(--san-space-4); max-width: 28rem;">
      <san-switch label="Unchecked"></san-switch>
      <san-switch label="Checked" checked></san-switch>
      <san-switch
        label="Disabled unchecked"
        disabled
        hint="Disabled controls are excluded from form submission."
      ></san-switch>
      <san-switch label="Disabled checked" checked disabled></san-switch>

      <fieldset
        disabled
        style="margin: 0; padding: var(--san-space-3); border: 1px dashed var(--san-border-subtle); border-radius: var(--san-radius-md);"
      >
        <legend
          style="padding-inline: var(--san-space-1); font: var(--san-type-label-sm); color: var(--san-text-muted);"
        >
          Disabled fieldset
        </legend>
        <san-switch label="Inherited disabled state" checked></san-switch>
      </fieldset>

      <san-switch aria-label="Toggle dark mode"></san-switch>

      <san-switch>
        <span slot="label">
          Public profile <span style="color: var(--san-text-muted);">(optional)</span>
        </span>
        <span slot="hint">
          Rendered using <code>slot="label"</code> and <code>slot="hint"</code>.
        </span>
      </san-switch>

      <div
        style="display: grid; gap: var(--san-space-3); padding: var(--san-space-4); border: 1px solid var(--san-border-subtle); border-radius: var(--san-radius-lg);"
      >
        <div data-san-glazing="pot-metal">
          <san-switch label="Pot-metal glazing" checked></san-switch>
        </div>
        <div data-san-glazing="flashed">
          <san-switch label="Flashed glazing" checked></san-switch>
        </div>
        <div data-san-glazing="grisaille">
          <san-switch label="Grisaille glazing" checked></san-switch>
        </div>
      </div>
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
  if (!output) {
    return;
  }
  // Native reset fires before FACE formResetCallback restores defaults, so read DOM state on the next tick.
  setTimeout(() => {
    const entries = Array.from(new FormData(form).entries());
    output.textContent = `Form reset to defaults:\n${JSON.stringify(Object.fromEntries(entries), null, 2)}`;
  }, 0);
}

export const ValidationAndForm: StoryObj = {
  render: () => html`
    <div style="display: grid; gap: var(--san-space-6); max-width: 28rem;">
      <form
        @submit=${handleDemoFormSubmit}
        @reset=${handleDemoFormReset}
        style="display: grid; gap: var(--san-space-4); padding: var(--san-space-4); border: 1px solid var(--san-border-subtle); border-radius: var(--san-radius-lg);"
      >
        <san-switch
          name="terms"
          label="Accept terms of service"
          required
          hint="Required. Errors appear after interaction or a failed submit."
        ></san-switch>

        <san-switch
          name="telemetry"
          value="minimal"
          label="Share anonymous diagnostics"
          checked
          hint="Defaults to checked and submits the custom value 'minimal'."
        ></san-switch>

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
        <san-switch
          label="Enable billing alerts"
          error="A verified payment method is required before enabling alerts."
        ></san-switch>

        <san-switch label="Enforce SSO login">
          <span slot="error">
            Configure an <strong>identity provider</strong> before enabling SSO.
          </span>
        </san-switch>
      </div>
    </div>
  `,
};

export const Flavors: StoryObj = {
  render: () => html`
    <div
      style="display: grid; grid-template-columns: repeat(auto-fit, minmax(19rem, 1fr)); gap: var(--san-space-4);"
    >
      <section
        data-san-flavor="lauds"
        style="display: grid; gap: var(--san-space-4); padding: var(--san-space-5); border-radius: var(--san-radius-lg); background: var(--san-surface); color: var(--san-text); border: 1px solid var(--san-border-subtle);"
      >
        <h3 style="margin: 0; font: var(--san-type-title-sm);">Lauds (Light)</h3>
        <san-switch label="Unchecked" hint="Helper text on light surface."></san-switch>
        <san-switch label="Checked" checked></san-switch>
        <san-switch label="Disabled checked" checked disabled></san-switch>
        <san-switch label="Error state" error="Please enable to continue."></san-switch>
      </section>

      <section
        data-san-flavor="compline"
        style="display: grid; gap: var(--san-space-4); padding: var(--san-space-5); border-radius: var(--san-radius-lg); background: var(--san-surface); color: var(--san-text); border: 1px solid var(--san-border-subtle);"
      >
        <h3 style="margin: 0; font: var(--san-type-title-sm);">Compline (Dark)</h3>
        <san-switch label="Unchecked" hint="Helper text on dark surface."></san-switch>
        <san-switch label="Checked" checked></san-switch>
        <san-switch label="Disabled checked" checked disabled></san-switch>
        <san-switch label="Error state" error="Please enable to continue."></san-switch>
      </section>
    </div>
  `,
};
