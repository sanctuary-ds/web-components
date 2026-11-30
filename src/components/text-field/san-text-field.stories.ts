import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html, nothing } from "lit";
import "../button/register.js";
import "./register.js";
import type { TextFieldSize, TextFieldType, TextFieldVariant } from "./index.js";

interface TextFieldStoryArgs {
  variant: TextFieldVariant;
  size: TextFieldSize;
  type: TextFieldType;
  value: string;
  name: string;
  label: string;
  hideLabel: boolean;
  placeholder: string;
  hint: string;
  error: string;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  minLength: number | undefined;
  maxLength: number | undefined;
  pattern: string;
  autocomplete: string;
  inputMode: string;
  enterKeyHint: string;
  autofocus: boolean;
  clearable: boolean;
  clearLabel: string;
  passwordToggle: boolean;
  showCounter: boolean;
}

const meta: Meta<TextFieldStoryArgs> = {
  title: "Components/Text Field",
  component: "san-text-field",
  parameters: {
    controls: { expanded: true },
  },
  argTypes: {
    variant: {
      control: "select",
      options: ["outlined", "filled"],
      description:
        "Visual style of the input container: `outlined` (default) on surface or `filled` on recessed surface.",
      table: { category: "Appearance" },
    },
    size: {
      control: "select",
      options: ["sm", "md", "lg"],
      description: "Size preset controlling height, padding, radius, typography, and icon scale.",
      table: { category: "Appearance" },
    },
    label: {
      control: "text",
      description: "Visible label text associated with the internal `<input>`.",
      table: { category: "Content" },
    },
    placeholder: {
      control: "text",
      description: "Placeholder hint shown inside the `<input>` when empty.",
      table: { category: "Content" },
    },
    hint: {
      control: "text",
      description: "Helper text displayed below the control and linked via `aria-describedby`.",
      table: { category: "Content" },
    },
    value: {
      control: "text",
      description: "Current text value of the field. Does not reflect to the `value` attribute.",
      table: { category: "Content" },
    },
    type: {
      control: "select",
      options: ["text", "email", "password", "url", "tel", "search"],
      description:
        "Native single-line input type (`text`, `email`, `password`, `url`, `tel`, `search`).",
      table: { category: "Behavior" },
    },
    name: {
      control: "text",
      description: "Field name submitted with owning `<form>` data.",
      table: { category: "Behavior" },
    },
    clearable: {
      control: "boolean",
      description: "Displays a clear button whenever the field has a value and is editable.",
      table: { category: "Behavior" },
    },
    passwordToggle: {
      control: "boolean",
      description: 'Displays a visibility toggle button when `type="password"`.',
      table: { category: "Behavior" },
    },
    showCounter: {
      control: "boolean",
      description: "Displays a live character counter in the footer (`len` or `len / maxLength`).",
      table: { category: "Behavior" },
    },
    autocomplete: {
      control: "text",
      description: "Browser autofill hint forwarded to the internal `<input>`.",
      table: { category: "Behavior" },
    },
    inputMode: {
      control: "text",
      description: "Virtual keyboard hint forwarded to the internal `<input>`.",
      table: { category: "Behavior" },
    },
    enterKeyHint: {
      control: "text",
      description: "Virtual keyboard action key hint forwarded to the internal `<input>`.",
      table: { category: "Behavior" },
    },
    autofocus: {
      control: "boolean",
      description: "Requests focus on the internal `<input>` when rendered.",
      table: { category: "Behavior" },
    },
    required: {
      control: "boolean",
      description: "Marks the field as required for native constraint validation.",
      table: { category: "Validation" },
    },
    minLength: {
      control: "number",
      description: "Minimum allowed character count for native constraint validation.",
      table: { category: "Validation" },
    },
    maxLength: {
      control: "number",
      description: "Maximum allowed character count enforced by the native `<input>`.",
      table: { category: "Validation" },
    },
    pattern: {
      control: "text",
      description: "Regular expression pattern for native constraint validation.",
      table: { category: "Validation" },
    },
    error: {
      control: "text",
      description:
        "Explicit error message displayed immediately (e.g., from schema or server validation).",
      table: { category: "Validation" },
    },
    disabled: {
      control: "boolean",
      description: "Disables interaction and excludes the field from form submission.",
      table: { category: "State" },
    },
    readOnly: {
      control: "boolean",
      description:
        "Makes the field read-only, preserving value submission while barring constraint validation.",
      table: { category: "State" },
    },
    hideLabel: {
      control: "boolean",
      description: "Visually hides the label while keeping it accessible to screen readers.",
      table: { category: "Accessibility" },
    },
    clearLabel: {
      control: "text",
      description: "Accessible label for the built-in clear button.",
      table: { category: "Accessibility" },
    },
  },
  args: {
    variant: "outlined",
    size: "md",
    type: "text",
    value: "",
    name: "email",
    label: "Email address",
    hideLabel: false,
    placeholder: "you@sanctuary.dev",
    hint: "We will never share your email.",
    error: "",
    disabled: false,
    readOnly: false,
    required: false,
    minLength: undefined,
    maxLength: undefined,
    pattern: "",
    autocomplete: "",
    inputMode: "",
    enterKeyHint: "",
    autofocus: false,
    clearable: false,
    clearLabel: "Clear",
    passwordToggle: false,
    showCounter: false,
  },
};

export default meta;

function iconSearch(slot?: "start" | "end") {
  return html`
    <svg
      slot=${slot ?? nothing}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      aria-hidden="true"
    >
      <circle cx="9" cy="9" r="5.5"></circle>
      <path stroke-linecap="round" d="m13.2 13.2 3.3 3.3"></path>
    </svg>
  `;
}

function iconMail(slot?: "start" | "end") {
  return html`
    <svg
      slot=${slot ?? nothing}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      aria-hidden="true"
    >
      <rect x="2.75" y="4.5" width="14.5" height="11" rx="2"></rect>
      <path stroke-linecap="round" stroke-linejoin="round" d="m3.5 5.5 6.5 5 6.5-5"></path>
    </svg>
  `;
}

function iconGlobe(slot?: "start" | "end") {
  return html`
    <svg
      slot=${slot ?? nothing}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      aria-hidden="true"
    >
      <circle cx="10" cy="10" r="7"></circle>
      <path d="M3.5 10h13M10 3a10.5 10.5 0 0 1 0 14M10 3a10.5 10.5 0 0 0 0 14"></path>
    </svg>
  `;
}

function iconCheckCircle(slot?: "start" | "end") {
  return html`
    <svg
      slot=${slot ?? nothing}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      aria-hidden="true"
    >
      <circle cx="10" cy="10" r="7"></circle>
      <path stroke-linecap="round" stroke-linejoin="round" d="m7 10.2 2 2 4-4.2"></path>
    </svg>
  `;
}

export const Playground: StoryObj<TextFieldStoryArgs> = {
  render: (args) => html`
    <div style="max-width: 24rem;">
      <san-text-field
        variant=${args.variant}
        size=${args.size}
        type=${args.type}
        .value=${args.value}
        name=${args.name || nothing}
        label=${args.label}
        ?hide-label=${args.hideLabel}
        placeholder=${args.placeholder || nothing}
        hint=${args.hint || nothing}
        error=${args.error || nothing}
        ?disabled=${args.disabled}
        ?readonly=${args.readOnly}
        ?required=${args.required}
        minlength=${args.minLength ?? nothing}
        maxlength=${args.maxLength ?? nothing}
        pattern=${args.pattern || nothing}
        autocomplete=${args.autocomplete || nothing}
        inputmode=${args.inputMode || nothing}
        enterkeyhint=${args.enterKeyHint || nothing}
        ?autofocus=${args.autofocus}
        ?clearable=${args.clearable}
        clear-label=${args.clearLabel || nothing}
        ?password-toggle=${args.passwordToggle}
        ?show-counter=${args.showCounter}
      ></san-text-field>
    </div>
  `,
};

export const VariantsAndSizes: StoryObj = {
  render: () => html`
    <div
      style="display: grid; grid-template-columns: repeat(auto-fit, minmax(17rem, 1fr)); gap: var(--san-space-5); max-width: 44rem;"
    >
      <div style="display: grid; gap: var(--san-space-4);">
        <san-text-field
          variant="outlined"
          size="sm"
          label="Outlined small"
          placeholder="Compact input"
        ></san-text-field>
        <san-text-field
          variant="outlined"
          size="md"
          label="Outlined medium"
          placeholder="Default input"
        ></san-text-field>
        <san-text-field
          variant="outlined"
          size="lg"
          label="Outlined large"
          placeholder="Prominent input"
        ></san-text-field>
      </div>

      <div style="display: grid; gap: var(--san-space-4);">
        <san-text-field
          variant="filled"
          size="sm"
          label="Filled small"
          placeholder="Compact input"
        ></san-text-field>
        <san-text-field
          variant="filled"
          size="md"
          label="Filled medium"
          placeholder="Default input"
        ></san-text-field>
        <san-text-field
          variant="filled"
          size="lg"
          label="Filled large"
          placeholder="Prominent input"
        ></san-text-field>
      </div>
    </div>
  `,
};

export const TypesAndAffordances: StoryObj = {
  render: () => html`
    <div style="display: grid; gap: var(--san-space-4); max-width: 24rem;">
      <san-text-field
        type="email"
        label="Work email"
        placeholder="name@company.com"
        autocomplete="email"
      >
        ${iconMail("start")}
      </san-text-field>

      <san-text-field
        type="password"
        label="Password"
        value="sanctuary-secret"
        password-toggle
        hint="Toggle visibility to inspect the current value."
      ></san-text-field>

      <san-text-field
        type="search"
        label="Search components"
        value="text-field"
        clearable
        clear-label="Clear search"
        placeholder="Filter by name..."
      >
        ${iconSearch("start")}
      </san-text-field>

      <san-text-field
        type="url"
        label="Documentation URL"
        value="https://sanctuary.dev/docs"
        placeholder="https://example.com"
      >
        ${iconGlobe("start")}
        ${iconCheckCircle("end")}
      </san-text-field>

      <san-text-field
        label="Release summary"
        value="Phase 2 text field"
        maxlength="40"
        show-counter
        hint="Short summary shown in the changelog."
      ></san-text-field>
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
}

export const ValidationAndForm: StoryObj = {
  render: () => html`
    <div style="display: grid; gap: var(--san-space-6); max-width: 26rem;">
      <form
        @submit=${handleDemoFormSubmit}
        @reset=${handleDemoFormReset}
        style="display: grid; gap: var(--san-space-4); padding: var(--san-space-4); border: 1px solid var(--san-border-subtle); border-radius: var(--san-radius-lg);"
      >
        <san-text-field
          name="username"
          label="Username"
          required
          minlength="3"
          pattern="^[a-z0-9-]+$"
          placeholder="sanctuary-user"
          hint="Lowercase letters, numbers, and hyphens (min 3 characters)."
        ></san-text-field>

        <san-text-field
          name="email"
          type="email"
          label="Email"
          required
          value="team@sanctuary.dev"
          placeholder="you@sanctuary.dev"
          hint="Errors appear after blur or submit, and clear live when fixed."
        ></san-text-field>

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
        <san-text-field
          label="API token"
          value="sk_live_expired"
          error="This token has expired. Generate a new key."
        ></san-text-field>

        <san-text-field label="Workspace slug" value="sanctuary">
          <span slot="error">
            Workspace slug <strong>sanctuary</strong> is already taken.
          </span>
        </san-text-field>
      </div>
    </div>
  `,
};

export const States: StoryObj = {
  render: () => html`
    <div style="display: grid; gap: var(--san-space-4); max-width: 24rem;">
      <san-text-field
        label="Disabled field"
        value="Cannot edit"
        disabled
        hint="Disabled fields are excluded from form submission."
      ></san-text-field>

      <san-text-field
        label="Read-only field"
        value="https://sanctuary.dev/invite/abc123"
        readonly
        hint="Read-only values remain focusable and submittable."
      ></san-text-field>

      <fieldset
        disabled
        style="margin: 0; padding: var(--san-space-3); border: 1px dashed var(--san-border-subtle); border-radius: var(--san-radius-md);"
      >
        <legend style="padding-inline: var(--san-space-1); font: var(--san-type-label-sm); color: var(--san-text-muted);">
          Disabled fieldset
        </legend>
        <san-text-field
          label="Inherited disabled state"
          value="Disabled by ancestor fieldset"
        ></san-text-field>
      </fieldset>

      <san-text-field
        label="Quick filter"
        hide-label
        placeholder="Visually hidden label (screen-reader accessible)"
      >
        ${iconSearch("start")}
      </san-text-field>

      <san-text-field placeholder="Custom label and hint slots">
        <span slot="label">
          Recovery phrase <span style="color: var(--san-text-muted);">(optional)</span>
        </span>
        <span slot="hint">
          Stored locally using <code>slot="hint"</code>.
        </span>
      </san-text-field>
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
        <san-text-field
          variant="outlined"
          label="Outlined"
          placeholder="Enter value..."
          hint="Helper text on light surface."
        ></san-text-field>
        <san-text-field
          variant="filled"
          label="Filled"
          value="Sanctuary DS"
          clearable
        ></san-text-field>
        <san-text-field
          label="Error state"
          value="invalid"
          error="Please provide a valid value."
        ></san-text-field>
      </section>

      <section
        data-san-flavor="compline"
        style="display: grid; gap: var(--san-space-4); padding: var(--san-space-5); border-radius: var(--san-radius-lg); background: var(--san-surface); color: var(--san-text); border: 1px solid var(--san-border-subtle);"
      >
        <h3 style="margin: 0; font: var(--san-type-title-sm);">Compline (Dark)</h3>
        <san-text-field
          variant="outlined"
          label="Outlined"
          placeholder="Enter value..."
          hint="Helper text on dark surface."
        ></san-text-field>
        <san-text-field
          variant="filled"
          label="Filled"
          value="Sanctuary DS"
          clearable
        ></san-text-field>
        <san-text-field
          label="Error state"
          value="invalid"
          error="Please provide a valid value."
        ></san-text-field>
      </section>
    </div>
  `,
};
