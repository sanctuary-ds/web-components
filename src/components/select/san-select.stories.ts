import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html, nothing } from "lit";
import "../button/register.js";
import "../dialog/register.js";
import "../option/register.js";
import "./register.js";
import type { SelectSize, SelectVariant } from "./index.js";

interface SelectStoryArgs {
  variant: SelectVariant;
  size: SelectSize;
  value: string;
  name: string;
  label: string;
  hideLabel: boolean;
  placeholder: string;
  hint: string;
  error: string;
  multiple: boolean;
  countLabel: string;
  required: boolean;
  disabled: boolean;
}

const meta: Meta<SelectStoryArgs> = {
  title: "Components/Select",
  component: "san-select",
  parameters: {
    controls: { expanded: true },
  },
  argTypes: {
    variant: {
      control: "select",
      options: ["outlined", "filled"],
      description:
        "Visual style of the trigger: `outlined` (default) on surface or `filled` on recessed surface.",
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
      description: "Visible label text; also the accessible name of the trigger.",
      table: { category: "Content" },
    },
    placeholder: {
      control: "text",
      description: "Text shown in the trigger while nothing is selected.",
      table: { category: "Content" },
    },
    hint: {
      control: "text",
      description: "Helper text displayed below the control and linked via `aria-describedby`.",
      table: { category: "Content" },
    },
    value: {
      control: "text",
      description:
        'Value of the first selected option (`""` when none). Setting it selects only that option. Use `values` for several.',
      table: { category: "Content" },
    },
    name: {
      control: "text",
      description: "Field name submitted with the owning `<form>` data.",
      table: { category: "Behavior" },
    },
    multiple: {
      control: "boolean",
      description:
        "Allows several selections. The panel stays open on selection and the name is repeated in `FormData`.",
      table: { category: "Behavior" },
    },
    countLabel: {
      control: "text",
      description:
        "Trigger text for three or more selections in `multiple` mode; `{count}` is replaced by the number selected.",
      table: { category: "Behavior", defaultValue: { summary: "{count} selected" } },
    },
    required: {
      control: "boolean",
      description: "Requires a selection for native constraint validation (`valueMissing`).",
      table: { category: "Validation" },
    },
    error: {
      control: "text",
      description: "Explicit error message displayed immediately (e.g. from server validation).",
      table: { category: "Validation" },
    },
    disabled: {
      control: "boolean",
      description: "Disables interaction and excludes the field from form submission.",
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
    value: "",
    name: "fruit",
    label: "Favorite fruit",
    hideLabel: false,
    placeholder: "Choose a fruit",
    hint: "",
    error: "",
    multiple: false,
    countLabel: "{count} selected",
    required: false,
    disabled: false,
  },
};

export default meta;

const WRAP_STYLE = "max-width: 24rem; padding-block-end: 12rem;";
const GRID_STYLE =
  "display: grid; grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr)); gap: var(--san-space-5); max-width: 48rem;";
const BODY_STYLE = "margin: 0; font: var(--san-type-body-md); color: var(--san-text-muted);";
const OUTPUT_STYLE =
  "margin: 0; padding: var(--san-space-3); border-radius: var(--san-radius-md); background: var(--san-surface-sunken); font: var(--san-type-code-sm); color: var(--san-text-muted); overflow-x: auto;";

const FRUITS = ["Apple", "Banana", "Cherry", "Grape", "Mango"];

function fruitOptions() {
  return FRUITS.map(
    (fruit) => html`<san-option value=${fruit.toLowerCase()}>${fruit}</san-option>`,
  );
}

function icon(path: string) {
  return html`
    <svg slot="start" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
      <path stroke-linecap="round" stroke-linejoin="round" d=${path} />
    </svg>
  `;
}

const ICON_SUN = "M10 6a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM10 2v2M10 16v2M2 10h2M16 10h2";
const ICON_MOON = "M16 11.5A6.5 6.5 0 0 1 8.5 4 6.5 6.5 0 1 0 16 11.5z";
const ICON_MONITOR = "M3 4h14v9H3zM7 17h6M10 13v4";

export const Default: StoryObj<SelectStoryArgs> = {
  render: (args) => html`
    <div style=${WRAP_STYLE}>
      <san-select
        variant=${args.variant}
        size=${args.size}
        .value=${args.value}
        name=${args.name || nothing}
        label=${args.label}
        ?hide-label=${args.hideLabel}
        placeholder=${args.placeholder || nothing}
        hint=${args.hint || nothing}
        error=${args.error || nothing}
        ?multiple=${args.multiple}
        count-label=${args.countLabel || nothing}
        ?required=${args.required}
        ?disabled=${args.disabled}
      >
        ${fruitOptions()}
      </san-select>
    </div>
  `,
};

export const VariantsAndSizes: StoryObj = {
  render: () => html`
    <div style=${`${GRID_STYLE} padding-block-end: 4rem;`}>
      ${(["outlined", "filled"] as const).map(
        (variant) => html`
          <div style="display: grid; gap: var(--san-space-4); align-content: start;">
            ${(["sm", "md", "lg"] as const).map(
              (size) => html`
                <san-select
                  variant=${variant}
                  size=${size}
                  label=${`${variant} ${size}`}
                  placeholder="Choose a fruit"
                >
                  ${fruitOptions()}
                </san-select>
              `,
            )}
          </div>
        `,
      )}
    </div>
  `,
};

export const LabelHintAndError: StoryObj = {
  render: () => html`
    <div style=${`${GRID_STYLE} padding-block-end: 4rem;`}>
      <san-select
        label="Country"
        placeholder="Select a country"
        hint="Used to calculate shipping costs."
      >
        <san-option value="ar">Argentina</san-option>
        <san-option value="es">Spain</san-option>
        <san-option value="mx">Mexico</san-option>
      </san-select>
      <san-select label="Country" placeholder="Select a country" error="Select a country to continue.">
        <san-option value="ar">Argentina</san-option>
        <san-option value="es">Spain</san-option>
        <san-option value="mx">Mexico</san-option>
      </san-select>
      <san-select label="Hidden label" hide-label placeholder="Visually hidden label">
        <san-option value="a">Option A</san-option>
        <san-option value="b">Option B</san-option>
      </san-select>
    </div>
  `,
};

export const Multiple: StoryObj = {
  render: () => html`
    <div style=${WRAP_STYLE}>
      <san-select
        multiple
        label="Toppings"
        placeholder="Choose toppings"
        count-label="{count} toppings"
        hint="One or two show their names; three or more show the count."
      >
        <san-option value="cheese" selected>Cheese</san-option>
        <san-option value="mushrooms">Mushrooms</san-option>
        <san-option value="olives">Olives</san-option>
        <san-option value="onion">Onion</san-option>
        <san-option value="peppers">Peppers</san-option>
      </san-select>
    </div>
  `,
};

export const Disabled: StoryObj = {
  render: () => html`
    <div style=${`${GRID_STYLE} padding-block-end: 8rem;`}>
      <san-select label="Disabled select" disabled placeholder="Not available">
        ${fruitOptions()}
      </san-select>
      <san-select label="Disabled options" placeholder="Choose a plan">
        <san-option value="free">Free</san-option>
        <san-option value="pro">Pro</san-option>
        <san-option value="team" disabled>Team (sold out)</san-option>
        <san-option value="enterprise" disabled>Enterprise (contact sales)</san-option>
      </san-select>
    </div>
  `,
};

export const OptionIcons: StoryObj = {
  render: () => html`
    <div style=${WRAP_STYLE}>
      <san-select label="Theme" value="system">
        <san-option value="light">${icon(ICON_SUN)} Light</san-option>
        <san-option value="dark">${icon(ICON_MOON)} Dark</san-option>
        <san-option value="system">${icon(ICON_MONITOR)} System</san-option>
      </san-select>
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
  const data = new FormData(form);
  const result: Record<string, string | string[]> = {};
  for (const key of new Set(data.keys())) {
    const all = data.getAll(key).map(String);
    result[key] = all.length > 1 ? all : (all[0] ?? "");
  }
  output.textContent = JSON.stringify(result, null, 2);
}

function handleDemoFormReset(event: Event): void {
  const output = (event.currentTarget as HTMLFormElement).querySelector<HTMLElement>(
    "[data-form-output]",
  );
  if (output) {
    output.textContent = "Form reset to initial values.";
  }
}

export const FormIntegration: StoryObj = {
  render: () => html`
    <form
      @submit=${handleDemoFormSubmit}
      @reset=${handleDemoFormReset}
      style="display: grid; gap: var(--san-space-4); max-width: 26rem; padding: var(--san-space-4); border: 1px solid var(--san-border-subtle); border-radius: var(--san-radius-lg);"
    >
      <san-select name="role" label="Role" required placeholder="Select a role" hint="Required.">
        <san-option value="viewer">Viewer</san-option>
        <san-option value="editor">Editor</san-option>
        <san-option value="admin">Admin</san-option>
      </san-select>
      <san-select name="notify" label="Notify me about" multiple placeholder="Nothing">
        <san-option value="mentions" selected>Mentions</san-option>
        <san-option value="replies">Replies</san-option>
        <san-option value="releases">Releases</san-option>
      </san-select>
      <div style="display: flex; flex-wrap: wrap; gap: var(--san-space-2);">
        <san-button type="submit">Submit form</san-button>
        <san-button type="reset" variant="outlined">Reset</san-button>
      </div>
      <pre data-form-output style=${OUTPUT_STYLE}>Submit the form to inspect FormData.</pre>
    </form>
  `,
};

export const SelectionEvents: StoryObj = {
  render: () => html`
    <div style=${WRAP_STYLE}>
      <san-select
        label="Fruit"
        placeholder="Choose a fruit"
        @change=${(event: Event) => {
          const select = event.currentTarget as HTMLElementTagNameMap["san-select"];
          const output = select.parentElement?.querySelector("[data-output]");
          if (output) output.textContent = `change: value="${select.value}"`;
        }}
      >
        ${fruitOptions()}
      </san-select>
      <p style=${`${BODY_STYLE} margin-block-start: var(--san-space-3);`} data-output role="status">
        Pick an option. <code>input</code> and <code>change</code> fire after each user selection.
      </p>
    </div>
  `,
};

export const LongList: StoryObj = {
  render: () => html`
    <div style=${WRAP_STYLE}>
      <san-select
        label="Year"
        placeholder="Pick a year"
        style="--san-select-max-height: 12rem;"
        hint="Open it and type a few digits to jump to a match."
      >
        ${Array.from({ length: 60 }, (_, index) => {
          const year = String(2025 - index);
          return html`<san-option value=${year}>${year}</san-option>`;
        })}
      </san-select>
    </div>
  `,
};

export const InsideDialog: StoryObj = {
  render: () => html`
    <div data-story style="padding: var(--san-space-8); display: grid; justify-items: center;">
      <san-button
        @click=${(event: Event) => {
          (event.currentTarget as Element)
            .closest("[data-story]")
            ?.querySelector<HTMLElementTagNameMap["san-dialog"]>("san-dialog")
            ?.show();
        }}
      >
        Open dialog
      </san-button>
      <san-dialog heading="Select in a dialog">
        <p style=${BODY_STYLE}>
          Open the select and press Escape: the listbox closes first and the dialog stays open.
        </p>
        <san-select label="Fruit" placeholder="Choose a fruit">${fruitOptions()}</san-select>
        <san-button slot="footer" data-dialog="close" value="done">Done</san-button>
      </san-dialog>
    </div>
  `,
};
