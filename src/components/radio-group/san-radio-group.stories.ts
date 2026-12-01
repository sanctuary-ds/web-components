import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html, nothing } from "lit";
import "../button/register.js";
import "./register.js";
import type { RadioGroupOrientation, RadioGroupSize } from "./index.js";

interface RadioGroupStoryArgs {
  size: RadioGroupSize;
  orientation: RadioGroupOrientation;
  label: string;
  hint: string;
  name: string;
  value: string;
  error: string;
  disabled: boolean;
  required: boolean;
}

const PLANS = html`
  <san-radio value="free">Free</san-radio>
  <san-radio value="pro">Pro</san-radio>
  <san-radio value="team">Team</san-radio>
`;

const meta: Meta<RadioGroupStoryArgs> = {
  title: "Components/Radio Group",
  component: "san-radio-group",
  subcomponents: { "san-radio": "san-radio" },
  parameters: {
    controls: { expanded: true },
  },
  argTypes: {
    size: {
      control: "select",
      options: ["sm", "md", "lg"],
      description: "Size preset applied to the label typography and every child radio.",
      table: { category: "Appearance" },
    },
    orientation: {
      control: "inline-radio",
      options: ["vertical", "horizontal"],
      description:
        "Layout axis of the options; `horizontal` wraps. Arrow keys navigate on either axis.",
      table: { category: "Appearance" },
    },
    label: {
      control: "text",
      description: "Visible group label referenced by the radiogroup.",
      table: { category: "Content" },
    },
    hint: {
      control: "text",
      description: "Helper text displayed below the options and linked via `aria-describedby`.",
      table: { category: "Content" },
    },
    name: {
      control: "text",
      description: "Field name submitted with owning `<form>` data.",
      table: { category: "Behavior" },
    },
    value: {
      control: "select",
      options: ["", "free", "pro", "team"],
      description:
        "Value of the selected option. Does not reflect to the `value` attribute; setting it marks the group dirty.",
      table: { category: "State" },
    },
    disabled: {
      control: "boolean",
      description: "Disables every option and excludes the group from form submission.",
      table: { category: "State" },
    },
    required: {
      control: "boolean",
      description: "Requires a selection before the owning `<form>` can be submitted.",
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
    orientation: "vertical",
    label: "Plan",
    hint: "You can switch plans at any time.",
    name: "plan",
    value: "pro",
    error: "",
    disabled: false,
    required: false,
  },
};

export default meta;

export const Playground: StoryObj<RadioGroupStoryArgs> = {
  render: (args) => html`
    <div style="max-width: 28rem;">
      <san-radio-group
        size=${args.size}
        orientation=${args.orientation}
        .value=${args.value}
        name=${args.name || nothing}
        label=${args.label}
        hint=${args.hint || nothing}
        error=${args.error || nothing}
        ?disabled=${args.disabled}
        ?required=${args.required}
      >
        ${PLANS}
      </san-radio-group>
    </div>
  `,
};

export const Sizes: StoryObj = {
  render: () => html`
    <div style="display: grid; gap: var(--san-space-6); max-width: 28rem;">
      <san-radio-group size="sm" label="Small" value="pro">${PLANS}</san-radio-group>
      <san-radio-group size="md" label="Medium (default)" value="pro">${PLANS}</san-radio-group>
      <san-radio-group size="lg" label="Large" value="pro">${PLANS}</san-radio-group>
    </div>
  `,
};

export const Orientation: StoryObj = {
  render: () => html`
    <div style="display: grid; gap: var(--san-space-6); max-width: 36rem;">
      <san-radio-group label="Vertical (default)" value="email">
        <san-radio value="email">Email</san-radio>
        <san-radio value="sms">SMS</san-radio>
        <san-radio value="push">Push notification</san-radio>
      </san-radio-group>

      <san-radio-group
        label="Horizontal"
        orientation="horizontal"
        value="weekly"
        hint="Options wrap when space runs out. Arrow keys work in both directions."
      >
        <san-radio value="daily">Daily</san-radio>
        <san-radio value="weekly">Weekly</san-radio>
        <san-radio value="monthly">Monthly</san-radio>
        <san-radio value="never">Never</san-radio>
      </san-radio-group>
    </div>
  `,
};

export const States: StoryObj = {
  render: () => html`
    <div style="display: grid; gap: var(--san-space-6); max-width: 28rem;">
      <san-radio-group label="No selection">${PLANS}</san-radio-group>
      <san-radio-group label="Selected" value="team">${PLANS}</san-radio-group>

      <san-radio-group label="Disabled option" value="free" hint="Disabled options are skipped by arrow keys.">
        <san-radio value="free">Free</san-radio>
        <san-radio value="pro" disabled>Pro (sold out)</san-radio>
        <san-radio value="team">Team</san-radio>
      </san-radio-group>

      <san-radio-group
        label="Disabled group"
        value="pro"
        disabled
        hint="Disabled groups are excluded from form submission."
      >
        ${PLANS}
      </san-radio-group>

      <fieldset
        disabled
        style="margin: 0; padding: var(--san-space-3); border: 1px dashed var(--san-border-subtle); border-radius: var(--san-radius-md);"
      >
        <legend style="padding-inline: var(--san-space-1); font: var(--san-type-label-sm); color: var(--san-text-muted);">
          Disabled fieldset
        </legend>
        <san-radio-group label="Inherited disabled state" value="free">${PLANS}</san-radio-group>
      </fieldset>

      <san-radio-group aria-label="Billing cycle" orientation="horizontal" value="monthly">
        <san-radio value="monthly">Monthly</san-radio>
        <san-radio value="yearly">Yearly</san-radio>
      </san-radio-group>

      <san-radio-group>
        <span slot="label">
          Delivery speed <span style="color: var(--san-text-muted);">(optional)</span>
        </span>
        <san-radio value="standard">Standard</san-radio>
        <san-radio value="express">Express</san-radio>
        <span slot="hint">
          Rendered using <code>slot="label"</code> and <code>slot="hint"</code>.
        </span>
      </san-radio-group>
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
        <san-radio-group
          name="plan"
          label="Plan"
          required
          hint="Required. Errors appear after interaction or a failed submit."
        >
          ${PLANS}
        </san-radio-group>

        <san-radio-group
          name="billing"
          label="Billing cycle"
          orientation="horizontal"
          value="monthly"
          hint="Reset restores the initial value attribute."
        >
          <san-radio value="monthly">Monthly</san-radio>
          <san-radio value="yearly">Yearly</san-radio>
        </san-radio-group>

        <div style="display: flex; flex-wrap: wrap; gap: var(--san-space-2);">
          <san-button type="submit">Submit form</san-button>
          <san-button type="reset" variant="outlined">Reset</san-button>
        </div>

        <pre
          data-form-output
          style="margin: 0; padding: var(--san-space-3); border-radius: var(--san-radius-md); background: var(--san-surface-sunken); font: var(--san-type-code-sm); color: var(--san-text-muted); overflow-x: auto;"
        >Submit the form to inspect FormData.</pre>
      </form>

      <san-radio-group label="Region" error="Choose a region supported by your account.">
        <san-radio value="eu">Europe</san-radio>
        <san-radio value="us">United States</san-radio>
      </san-radio-group>

      <san-radio-group label="Shipping method">
        <san-radio value="pickup">Store pickup</san-radio>
        <san-radio value="courier">Courier</san-radio>
        <span slot="error">
          Courier delivery is <strong>unavailable</strong> for this address.
        </span>
      </san-radio-group>
    </div>
  `,
};

function flavorSection(flavor: "lauds" | "compline", title: string, surface: string) {
  return html`
    <section
      data-san-flavor=${flavor}
      style="display: grid; gap: var(--san-space-5); padding: var(--san-space-5); border-radius: var(--san-radius-lg); background: var(--san-surface); color: var(--san-text); border: 1px solid var(--san-border-subtle);"
    >
      <h3 style="margin: 0; font: var(--san-type-title-sm);">${title}</h3>
      <san-radio-group label="Plan" value="pro" hint=${`Helper text on ${surface} surface.`}>
        <san-radio value="free">Free</san-radio>
        <san-radio value="pro">Pro</san-radio>
        <san-radio value="team" disabled>Team (disabled)</san-radio>
      </san-radio-group>
      <san-radio-group label="Disabled group" value="free" disabled>${PLANS}</san-radio-group>
      <san-radio-group label="Error state" error="Please choose a plan.">${PLANS}</san-radio-group>
    </section>
  `;
}

export const Flavors: StoryObj = {
  render: () => html`
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(19rem, 1fr)); gap: var(--san-space-4);">
      ${flavorSection("lauds", "Lauds (Light)", "light")}
      ${flavorSection("compline", "Compline (Dark)", "dark")}
    </div>
  `,
};
