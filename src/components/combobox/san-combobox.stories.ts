import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html, nothing } from "lit";
import "../button/register.js";
import "../dialog/register.js";
import "../option/register.js";
import "./register.js";
import type { ComboboxFilter, ComboboxSize, ComboboxVariant } from "./index.js";

interface ComboboxStoryArgs {
  variant: ComboboxVariant;
  size: ComboboxSize;
  value: string;
  name: string;
  label: string;
  hideLabel: boolean;
  placeholder: string;
  hint: string;
  error: string;
  multiple: boolean;
  allowCustom: boolean;
  filter: ComboboxFilter;
  emptyLabel: string;
  required: boolean;
  disabled: boolean;
}

const meta: Meta<ComboboxStoryArgs> = {
  title: "Components/Combobox",
  component: "san-combobox",
  parameters: {
    controls: { expanded: true },
  },
  argTypes: {
    variant: {
      control: "select",
      options: ["outlined", "filled"],
      description:
        "Visual style of the field: `outlined` (default) on surface or `filled` on recessed surface.",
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
      description: "Visible label text; also the accessible name of the input.",
      table: { category: "Content" },
    },
    placeholder: {
      control: "text",
      description: "Text shown in the input while it is empty.",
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
    emptyLabel: {
      control: "text",
      description: "Message shown in the open listbox when no option matches the typed text.",
      table: { category: "Content", defaultValue: { summary: "No results" } },
    },
    name: {
      control: "text",
      description: "Field name submitted with the owning `<form>` data.",
      table: { category: "Behavior" },
    },
    multiple: {
      control: "boolean",
      description:
        "Allows several selections shown as removable chips. The listbox stays open on selection and the name is repeated in `FormData`.",
      table: { category: "Behavior" },
    },
    allowCustom: {
      control: "boolean",
      description:
        "Accepts free text that matches no option as the value. By default the text reverts to the last selection on blur.",
      table: { category: "Behavior" },
    },
    filter: {
      control: "select",
      options: ["contains", "none"],
      description:
        "`contains` (default) hides options that do not contain the typed text (case- and accent-insensitive). `none` never hides options: filter them yourself by listening to `input`.",
      table: { category: "Behavior", defaultValue: { summary: "contains" } },
    },
    required: {
      control: "boolean",
      description: "Requires a value for native constraint validation (`valueMissing`).",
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
    placeholder: "Type to search",
    hint: "",
    error: "",
    multiple: false,
    allowCustom: false,
    filter: "contains",
    emptyLabel: "No results",
    required: false,
    disabled: false,
  },
};

export default meta;

const WRAP_STYLE = "max-width: 24rem; padding-block-end: 14rem;";
const GRID_STYLE =
  "display: grid; grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr)); gap: var(--san-space-5); max-width: 48rem;";
const BODY_STYLE = "margin: 0; font: var(--san-type-body-md); color: var(--san-text-muted);";
const OUTPUT_STYLE =
  "margin: 0; padding: var(--san-space-3); border-radius: var(--san-radius-md); background: var(--san-surface-sunken); font: var(--san-type-code-sm); color: var(--san-text-muted); overflow-x: auto;";

const FRUITS = ["Apple", "Banana", "Cherry", "Grape", "Mango", "Orange", "Pear", "Strawberry"];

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

export const Default: StoryObj<ComboboxStoryArgs> = {
  render: (args) => html`
    <div style=${WRAP_STYLE}>
      <san-combobox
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
        ?allow-custom=${args.allowCustom}
        filter=${args.filter}
        empty-label=${args.emptyLabel || nothing}
        ?required=${args.required}
        ?disabled=${args.disabled}
      >
        ${fruitOptions()}
      </san-combobox>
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
                <san-combobox
                  variant=${variant}
                  size=${size}
                  label=${`${variant} ${size}`}
                  placeholder="Type to search"
                >
                  ${fruitOptions()}
                </san-combobox>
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
      <san-combobox
        label="Country"
        placeholder="Search countries"
        hint="Used to calculate shipping costs."
      >
        <san-option value="ar">Argentina</san-option>
        <san-option value="es">Spain</san-option>
        <san-option value="mx">Mexico</san-option>
      </san-combobox>
      <san-combobox label="Country" placeholder="Search countries" error="Select a country to continue.">
        <san-option value="ar">Argentina</san-option>
        <san-option value="es">Spain</san-option>
        <san-option value="mx">Mexico</san-option>
      </san-combobox>
      <san-combobox label="Hidden label" hide-label placeholder="Visually hidden label">
        <san-option value="a">Option A</san-option>
        <san-option value="b">Option B</san-option>
      </san-combobox>
    </div>
  `,
};

export const Multiple: StoryObj = {
  render: () => html`
    <div style=${WRAP_STYLE}>
      <san-combobox
        multiple
        label="Toppings"
        placeholder="Search toppings"
        hint="Selections appear as chips. Backspace on an empty input removes the last one."
      >
        <san-option value="cheese" selected>Cheese</san-option>
        <san-option value="mushrooms" selected>Mushrooms</san-option>
        <san-option value="olives">Olives</san-option>
        <san-option value="onion">Onion</san-option>
        <san-option value="peppers">Peppers</san-option>
      </san-combobox>
    </div>
  `,
};

export const AllowCustom: StoryObj = {
  render: () => html`
    <div style=${`${GRID_STYLE} padding-block-end: 12rem;`}>
      <san-combobox
        allow-custom
        label="City"
        placeholder="Pick or type a city"
        hint="Text that matches no option becomes the value."
      >
        <san-option value="madrid">Madrid</san-option>
        <san-option value="lisbon">Lisbon</san-option>
        <san-option value="paris">Paris</san-option>
      </san-combobox>
      <san-combobox
        allow-custom
        multiple
        label="Tags"
        placeholder="Add tags"
        hint="Press Enter to add the typed text as a tag."
      >
        <san-option value="bug">bug</san-option>
        <san-option value="feature">feature</san-option>
        <san-option value="docs">docs</san-option>
      </san-combobox>
    </div>
  `,
};

const CITIES = [
  "Amsterdam",
  "Athens",
  "Barcelona",
  "Berlin",
  "Brussels",
  "Budapest",
  "Copenhagen",
  "Dublin",
  "Lisbon",
  "Madrid",
  "Oslo",
  "Paris",
  "Prague",
  "Rome",
  "Vienna",
];

const MIN_QUERY_LENGTH = 2;
const MAX_RESULTS = 5;
const SEARCH_DEBOUNCE_MS = 250;
const SEARCH_PROMPT = `Type at least ${MIN_QUERY_LENGTH} letters`;
const searchTimers = new WeakMap<HTMLElement, number>();

/** Simulated remote API: returns at most `limit` matches after a network delay. */
function searchCities(query: string, limit: number): Promise<string[]> {
  return new Promise((resolve) => {
    window.setTimeout(() => {
      resolve(CITIES.filter((city) => city.toLowerCase().includes(query)).slice(0, limit));
    }, 400);
  });
}

function handleManualInput(event: Event): void {
  const combobox = event.currentTarget as HTMLElementTagNameMap["san-combobox"];
  const query = combobox.inputValue.trim().toLowerCase();
  const token = String((Number(combobox.dataset.token) || 0) + 1);
  combobox.dataset.token = token;
  window.clearTimeout(searchTimers.get(combobox));

  // Too short: no request, no options, and the panel explains why.
  if (query.length < MIN_QUERY_LENGTH) {
    combobox.loading = false;
    combobox.emptyLabel = SEARCH_PROMPT;
    combobox.replaceChildren();
    return;
  }

  combobox.loading = true;
  // Debounce keystrokes, then ignore responses that arrive after a newer query.
  searchTimers.set(
    combobox,
    window.setTimeout(async () => {
      const results = await searchCities(query, MAX_RESULTS);
      if (combobox.dataset.token !== token) return;
      combobox.replaceChildren(
        ...results.map((city) => {
          const option = document.createElement("san-option");
          option.setAttribute("value", city.toLowerCase());
          option.textContent = city;
          return option;
        }),
      );
      combobox.emptyLabel = "No cities found";
      combobox.loading = false;
    }, SEARCH_DEBOUNCE_MS),
  );
}

export const ManualFiltering: StoryObj = {
  render: () => html`
    <div style=${WRAP_STYLE}>
      <san-combobox
        filter="none"
        label="City"
        placeholder="Search a city"
        empty-label=${SEARCH_PROMPT}
        loading-label="Searching…"
        @input=${handleManualInput}
      ></san-combobox>
      <p style=${`${BODY_STYLE} margin-block-start: var(--san-space-3);`}>
        Remote search pattern with <code>filter="none"</code>: the component never hides options,
        so the application reads <code>inputValue</code> on <code>input</code>, skips queries shorter
        than ${MIN_QUERY_LENGTH} letters, debounces, ignores stale responses, caps results at
        ${MAX_RESULTS}, sets <code>loading</code> while waiting and updates <code>empty-label</code>
        for each state.
      </p>
    </div>
  `,
};

export const OptionIcons: StoryObj = {
  render: () => html`
    <div style=${WRAP_STYLE}>
      <san-combobox label="Theme" value="system">
        <san-option value="light">${icon(ICON_SUN)} Light</san-option>
        <san-option value="dark">${icon(ICON_MOON)} Dark</san-option>
        <san-option value="system">${icon(ICON_MONITOR)} System</san-option>
      </san-combobox>
    </div>
  `,
};

export const Disabled: StoryObj = {
  render: () => html`
    <div style=${`${GRID_STYLE} padding-block-end: 8rem;`}>
      <san-combobox label="Disabled combobox" disabled placeholder="Not available">
        ${fruitOptions()}
      </san-combobox>
      <san-combobox label="Disabled options" placeholder="Choose a plan">
        <san-option value="free">Free</san-option>
        <san-option value="pro">Pro</san-option>
        <san-option value="team" disabled>Team (sold out)</san-option>
        <san-option value="enterprise" disabled>Enterprise (contact sales)</san-option>
      </san-combobox>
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
      <san-combobox name="role" label="Role" required placeholder="Search a role" hint="Required.">
        <san-option value="viewer">Viewer</san-option>
        <san-option value="editor">Editor</san-option>
        <san-option value="admin">Admin</san-option>
      </san-combobox>
      <san-combobox name="notify" label="Notify me about" multiple allow-custom placeholder="Add topics">
        <san-option value="mentions" selected>Mentions</san-option>
        <san-option value="replies">Replies</san-option>
        <san-option value="releases">Releases</san-option>
      </san-combobox>
      <div style="display: flex; flex-wrap: wrap; gap: var(--san-space-2);">
        <san-button type="submit">Submit form</san-button>
        <san-button type="reset" variant="outlined">Reset</san-button>
      </div>
      <pre data-form-output style=${OUTPUT_STYLE}>Submit the form to inspect FormData.</pre>
    </form>
  `,
};

function logEvent(event: Event): void {
  const combobox = event.currentTarget as HTMLElementTagNameMap["san-combobox"];
  const output = combobox.parentElement?.querySelector("[data-log]");
  if (!output) return;
  const detail =
    event.type === "input"
      ? `inputValue="${combobox.inputValue}"`
      : `values=${JSON.stringify(combobox.values)}`;
  const lines = (output.textContent ?? "").split("\n").filter((line) => line.includes(": "));
  lines.unshift(`${event.type}: ${detail}`);
  output.textContent = lines.slice(0, 8).join("\n");
}

export const Events: StoryObj = {
  render: () => html`
    <div style=${WRAP_STYLE}>
      <san-combobox label="Fruit" placeholder="Type or choose" @input=${logEvent} @change=${logEvent}>
        ${fruitOptions()}
      </san-combobox>
      <pre style=${`${OUTPUT_STYLE} margin-block-start: var(--san-space-3);`} data-log role="log">Type or pick an option. input fires on each text edit; change fires after each user change of the value.</pre>
    </div>
  `,
};

export const LongList: StoryObj = {
  render: () => html`
    <div style=${WRAP_STYLE}>
      <san-combobox
        label="Year"
        placeholder="Type a year"
        style="--san-combobox-max-height: 12rem;"
        hint="Type a few digits to filter the list."
      >
        ${Array.from({ length: 60 }, (_, index) => {
          const year = String(2025 - index);
          return html`<san-option value=${year}>${year}</san-option>`;
        })}
      </san-combobox>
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
      <san-dialog heading="Combobox in a dialog">
        <p style=${BODY_STYLE}>
          Open the listbox and press Escape: it closes first and the dialog stays open.
        </p>
        <san-combobox label="Fruit" placeholder="Type to search">${fruitOptions()}</san-combobox>
        <san-button slot="footer" data-dialog="close" value="done">Done</san-button>
      </san-dialog>
    </div>
  `,
};
