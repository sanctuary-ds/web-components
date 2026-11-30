import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html, nothing } from "lit";
import "../button/register.js";
import "./register.js";
import type { TextareaResize, TextareaSize, TextareaVariant, TextareaWrap } from "./index.js";

interface TextareaStoryArgs {
  variant: TextareaVariant;
  size: TextareaSize;
  rows: number;
  resize: TextareaResize;
  wrap: TextareaWrap;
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
  autocomplete: string;
  inputMode: string;
  enterKeyHint: string;
  autofocus: boolean;
  showCounter: boolean;
}

const meta: Meta<TextareaStoryArgs> = {
  title: "Components/Textarea",
  component: "san-textarea",
  parameters: {
    controls: { expanded: true },
  },
  argTypes: {
    variant: {
      control: "select",
      options: ["outlined", "filled"],
      description: 'Visual style of the textarea container ("outlined" or "filled").',
      table: { category: "Appearance" },
    },
    size: {
      control: "select",
      options: ["sm", "md", "lg"],
      description: "Size preset controlling padding, radius, and typography scale.",
      table: { category: "Appearance" },
    },
    rows: {
      control: { type: "number", min: 1, max: 12, step: 1 },
      description:
        'Visible row count of the native `<textarea>` and minimum height basis for `resize="auto"`.',
      table: { category: "Appearance" },
    },
    resize: {
      control: "select",
      options: ["vertical", "none", "both", "auto"],
      description:
        "Resize behavior (`vertical`, `none`, `both`, or `auto` using `field-sizing: content`).",
      table: { category: "Appearance" },
    },
    wrap: {
      control: "select",
      options: ["soft", "hard", "off"],
      description:
        "Line wrapping mode forwarded to the native `<textarea>` (`soft`, `hard`, or `off`).",
      table: { category: "Appearance" },
    },
    label: {
      control: "text",
      description: "Visible label text associated with the internal `<textarea>`.",
      table: { category: "Content" },
    },
    placeholder: {
      control: "text",
      description: "Placeholder hint shown inside the `<textarea>` when empty.",
      table: { category: "Content" },
    },
    hint: {
      control: "text",
      description: "Helper text displayed below the control and linked via `aria-describedby`.",
      table: { category: "Content" },
    },
    value: {
      control: "text",
      description: "Current text value of the textarea. Does not reflect to the `value` attribute.",
      table: { category: "Content" },
    },
    name: {
      control: "text",
      description: "Field name submitted with owning `<form>` data.",
      table: { category: "Behavior" },
    },
    showCounter: {
      control: "boolean",
      description: "Displays a live character counter in the footer (`len` or `len / maxLength`).",
      table: { category: "Behavior" },
    },
    autocomplete: {
      control: "text",
      description: "Browser autofill hint forwarded to the internal `<textarea>`.",
      table: { category: "Behavior" },
    },
    inputMode: {
      control: "text",
      description: "Virtual keyboard hint forwarded to the internal `<textarea>`.",
      table: { category: "Behavior" },
    },
    enterKeyHint: {
      control: "text",
      description: "Virtual keyboard action key hint forwarded to the internal `<textarea>`.",
      table: { category: "Behavior" },
    },
    autofocus: {
      control: "boolean",
      description: "Requests focus on the internal `<textarea>` when rendered.",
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
      description: "Maximum allowed character count enforced by the native `<textarea>`.",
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
        "Makes the textarea read-only, preserving value submission while barring constraint validation.",
      table: { category: "State" },
    },
    hideLabel: {
      control: "boolean",
      description: "Visually hides the label while keeping it accessible to screen readers.",
      table: { category: "Accessibility" },
    },
  },
  args: {
    variant: "outlined",
    size: "md",
    rows: 3,
    resize: "vertical",
    wrap: "soft",
    value: "",
    name: "notes",
    label: "Release notes",
    hideLabel: false,
    placeholder: "Summarize the key changes in this release...",
    hint: "Supports multi-line plain text. Press Enter to insert a new line.",
    error: "",
    disabled: false,
    readOnly: false,
    required: false,
    minLength: undefined,
    maxLength: undefined,
    autocomplete: "",
    inputMode: "",
    enterKeyHint: "",
    autofocus: false,
    showCounter: false,
  },
};

export default meta;

export const Playground: StoryObj<TextareaStoryArgs> = {
  render: (args) => html`
    <div style="max-width: 28rem;">
      <san-textarea
        variant=${args.variant}
        size=${args.size}
        rows=${args.rows}
        resize=${args.resize}
        wrap=${args.wrap}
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
        autocomplete=${args.autocomplete || nothing}
        inputmode=${args.inputMode || nothing}
        enterkeyhint=${args.enterKeyHint || nothing}
        ?autofocus=${args.autofocus}
        ?show-counter=${args.showCounter}
      ></san-textarea>
    </div>
  `,
};

export const VariantsAndSizes: StoryObj = {
  render: () => html`
    <div
      style="display: grid; grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr)); gap: var(--san-space-5); max-width: 46rem;"
    >
      <div style="display: grid; gap: var(--san-space-4);">
        <san-textarea
          variant="outlined"
          size="sm"
          label="Outlined small"
          placeholder="Compact multi-line input"
          rows="2"
        ></san-textarea>
        <san-textarea
          variant="outlined"
          size="md"
          label="Outlined medium"
          placeholder="Default multi-line input"
          rows="3"
        ></san-textarea>
        <san-textarea
          variant="outlined"
          size="lg"
          label="Outlined large"
          placeholder="Prominent multi-line input"
          rows="3"
        ></san-textarea>
      </div>

      <div style="display: grid; gap: var(--san-space-4);">
        <san-textarea
          variant="filled"
          size="sm"
          label="Filled small"
          placeholder="Compact multi-line input"
          rows="2"
        ></san-textarea>
        <san-textarea
          variant="filled"
          size="md"
          label="Filled medium"
          placeholder="Default multi-line input"
          rows="3"
        ></san-textarea>
        <san-textarea
          variant="filled"
          size="lg"
          label="Filled large"
          placeholder="Prominent multi-line input"
          rows="3"
        ></san-textarea>
      </div>
    </div>
  `,
};

export const ResizeModes: StoryObj = {
  render: () => html`
    <div style="display: grid; gap: var(--san-space-5); max-width: 30rem;">
      <san-textarea
        resize="vertical"
        label="Vertical resize (default)"
        placeholder="Drag the bottom-right grip vertically..."
        hint="Allows vertical resizing while keeping inline width fixed."
      ></san-textarea>

      <san-textarea
        resize="none"
        label="Fixed size (none)"
        placeholder="Resize handle is disabled..."
        hint="Maintains a fixed height based on rows."
      ></san-textarea>

      <san-textarea
        resize="both"
        label="Free resize (both)"
        placeholder="Drag horizontally or vertically..."
        hint="Allows both horizontal and vertical resizing."
      ></san-textarea>

      <san-textarea
        resize="auto"
        rows="2"
        maxlength="240"
        show-counter
        label="Auto-growing (field-sizing: content)"
        value="Line 1: Type more lines to watch the control grow automatically.
Line 2: Uses CSS field-sizing: content with a 2-row minimum."
        hint="Progressively grows with content up to --san-textarea-max-height."
      ></san-textarea>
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
    <div style="display: grid; gap: var(--san-space-6); max-width: 28rem;">
      <form
        @submit=${handleDemoFormSubmit}
        @reset=${handleDemoFormReset}
        style="display: grid; gap: var(--san-space-4); padding: var(--san-space-4); border: 1px solid var(--san-border-subtle); border-radius: var(--san-radius-lg);"
      >
        <san-textarea
          name="summary"
          label="Change summary"
          required
          minlength="10"
          maxlength="160"
          show-counter
          placeholder="Describe what changed and why..."
          hint="Required (10-160 characters). Pressing Enter inserts a newline without submitting."
        ></san-textarea>

        <san-textarea
          name="notes"
          label="Reviewer notes"
          value="Checked tokens and keyboard focus."
          hint="Errors appear after blur or submit, and clear live when fixed."
        ></san-textarea>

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
        <san-textarea
          label="Deployment manifest"
          value="invalid: [unclosed"
          error="YAML syntax error on line 1."
        ></san-textarea>

        <san-textarea label="Release announcement" value="Draft message">
          <span slot="error">
            Announcement must include a <strong>changelog link</strong> before publishing.
          </span>
        </san-textarea>
      </div>
    </div>
  `,
};

export const States: StoryObj = {
  render: () => html`
    <div style="display: grid; gap: var(--san-space-4); max-width: 28rem;">
      <san-textarea
        label="Disabled textarea"
        value="Cannot edit or submit this text."
        disabled
        hint="Disabled controls are excluded from form submission."
      ></san-textarea>

      <san-textarea
        label="Read-only textarea"
        value="SHA256: 9f86d081884c7d659a2feaa0c55ad015"
        readonly
        rows="2"
        hint="Read-only values remain focusable and submittable."
      ></san-textarea>

      <fieldset
        disabled
        style="margin: 0; padding: var(--san-space-3); border: 1px dashed var(--san-border-subtle); border-radius: var(--san-radius-md);"
      >
        <legend style="padding-inline: var(--san-space-1); font: var(--san-type-label-sm); color: var(--san-text-muted);">
          Disabled fieldset
        </legend>
        <san-textarea
          label="Inherited disabled state"
          value="Disabled by ancestor fieldset"
          rows="2"
        ></san-textarea>
      </fieldset>

      <san-textarea
        label="Internal comment"
        hide-label
        rows="2"
        placeholder="Visually hidden label (screen-reader accessible)"
      ></san-textarea>

      <san-textarea placeholder="Custom label and hint slots" rows="2">
        <span slot="label">
          Migration notes <span style="color: var(--san-text-muted);">(optional)</span>
        </span>
        <span slot="hint">
          Rendered using <code>slot="label"</code> and <code>slot="hint"</code>.
        </span>
      </san-textarea>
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
        <san-textarea
          variant="outlined"
          label="Outlined"
          placeholder="Enter multi-line text..."
          hint="Helper text on light surface."
        ></san-textarea>
        <san-textarea
          variant="filled"
          label="Filled"
          value="Sanctuary DS"
          maxlength="120"
          show-counter
        ></san-textarea>
        <san-textarea
          label="Error state"
          value="Incomplete entry"
          error="Please provide additional details."
        ></san-textarea>
      </section>

      <section
        data-san-flavor="compline"
        style="display: grid; gap: var(--san-space-4); padding: var(--san-space-5); border-radius: var(--san-radius-lg); background: var(--san-surface); color: var(--san-text); border: 1px solid var(--san-border-subtle);"
      >
        <h3 style="margin: 0; font: var(--san-type-title-sm);">Compline (Dark)</h3>
        <san-textarea
          variant="outlined"
          label="Outlined"
          placeholder="Enter multi-line text..."
          hint="Helper text on dark surface."
        ></san-textarea>
        <san-textarea
          variant="filled"
          label="Filled"
          value="Sanctuary DS"
          maxlength="120"
          show-counter
        ></san-textarea>
        <san-textarea
          label="Error state"
          value="Incomplete entry"
          error="Please provide additional details."
        ></san-textarea>
      </section>
    </div>
  `,
};
