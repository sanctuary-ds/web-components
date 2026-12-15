import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html, nothing } from "lit";
import "./register.js";
import type { TabsActivation, TabsOrientation, TabsSize } from "./index.js";

interface TabsStoryArgs {
  value: string;
  activation: TabsActivation;
  orientation: TabsOrientation;
  size: TabsSize;
  label: string;
}

const meta: Meta<TabsStoryArgs> = {
  title: "Components/Tabs",
  component: "san-tabs",
  argTypes: {
    value: {
      control: "select",
      options: ["overview", "activity", "settings"],
      description:
        "`value` of the selected tab. Falls back to the first enabled tab when it matches no enabled tab.",
      table: { category: "Selection" },
    },
    activation: {
      control: "select",
      options: ["automatic", "manual"],
      description:
        "`automatic` selects a tab as arrow keys move focus; `manual` only moves focus and selects on `Enter`, `Space` or click.",
      table: { category: "Behavior" },
    },
    orientation: {
      control: "select",
      options: ["horizontal", "vertical"],
      description:
        "Layout axis of the tablist and arrow-key direction. `vertical` places the tablist on the inline-start side.",
      table: { category: "Layout" },
    },
    size: {
      control: "select",
      options: ["sm", "md", "lg"],
      description: "Tab size preset (`sm`, `md`, `lg`).",
      table: { category: "Appearance" },
    },
    label: {
      control: "text",
      description: 'Accessible name applied to the internal `role="tablist"` element.',
      table: { category: "Accessibility" },
    },
  },
  args: {
    value: "overview",
    activation: "automatic",
    orientation: "horizontal",
    size: "md",
    label: "Project sections",
  },
};

export default meta;

function iconHome(slot?: "start" | "end") {
  return html`
    <svg
      slot=${slot ?? nothing}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      aria-hidden="true"
    >
      <path stroke-linecap="round" stroke-linejoin="round" d="M3.5 9 10 3.5 16.5 9v7.5h-13z" />
    </svg>
  `;
}

function iconActivity(slot?: "start" | "end") {
  return html`
    <svg
      slot=${slot ?? nothing}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      aria-hidden="true"
    >
      <path stroke-linecap="round" stroke-linejoin="round" d="M2.5 10h3.5l2.5-6 3 12 2.5-6h3.5" />
    </svg>
  `;
}

function iconSettings(slot?: "start" | "end") {
  return html`
    <svg
      slot=${slot ?? nothing}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      aria-hidden="true"
    >
      <path stroke-linecap="round" d="M3.5 5.5h6M13.5 5.5h3M3.5 10h2M9.5 10h7M3.5 14.5h8M15.5 14.5h1" />
      <circle cx="11.5" cy="5.5" r="1.75" />
      <circle cx="7.5" cy="10" r="1.75" />
      <circle cx="13.5" cy="14.5" r="1.75" />
    </svg>
  `;
}

const badgeStyle =
  "display: inline-block; min-width: 1.25em; padding: 0 0.4em; border-radius: var(--san-radius-full); background: var(--san-accent); color: var(--san-accent-on); font-size: 0.75em; line-height: 1.5; text-align: center;";

export const Playground: StoryObj<TabsStoryArgs> = {
  render: (args) => html`
    <san-tabs
      value=${args.value || nothing}
      activation=${args.activation}
      orientation=${args.orientation}
      size=${args.size}
      label=${args.label || nothing}
    >
      <san-tab slot="tab" value="overview">Overview</san-tab>
      <san-tab slot="tab" value="activity">Activity</san-tab>
      <san-tab slot="tab" value="settings">Settings</san-tab>
      <san-tab-panel value="overview">Summary of the project at a glance.</san-tab-panel>
      <san-tab-panel value="activity">Recent changes made by the team.</san-tab-panel>
      <san-tab-panel value="settings">Configuration options for the project.</san-tab-panel>
    </san-tabs>
  `,
};

export const Activation: StoryObj = {
  render: () => html`
    <div style="display: grid; gap: var(--san-space-6);">
      <section>
        <p>
          <strong>Automatic</strong> (default): arrow keys move focus and select the tab. Best when
          panels show without latency.
        </p>
        <san-tabs activation="automatic" value="overview" label="Automatic activation">
          <san-tab slot="tab" value="overview">Overview</san-tab>
          <san-tab slot="tab" value="activity">Activity</san-tab>
          <san-tab slot="tab" value="settings">Settings</san-tab>
          <san-tab-panel value="overview">Overview panel.</san-tab-panel>
          <san-tab-panel value="activity">Activity panel.</san-tab-panel>
          <san-tab-panel value="settings">Settings panel.</san-tab-panel>
        </san-tabs>
      </section>

      <section>
        <p>
          <strong>Manual</strong>: arrow keys only move focus; press <kbd>Enter</kbd> or
          <kbd>Space</kbd> (or click) to select. Manual activation suits heavy panels that are
          expensive to show.
        </p>
        <san-tabs activation="manual" value="overview" label="Manual activation">
          <san-tab slot="tab" value="overview">Overview</san-tab>
          <san-tab slot="tab" value="activity">Activity</san-tab>
          <san-tab slot="tab" value="settings">Settings</san-tab>
          <san-tab-panel value="overview">Overview panel.</san-tab-panel>
          <san-tab-panel value="activity">Activity panel.</san-tab-panel>
          <san-tab-panel value="settings">Settings panel.</san-tab-panel>
        </san-tabs>
      </section>
    </div>
  `,
};

export const Orientation: StoryObj = {
  render: () => html`
    <div style="display: grid; gap: var(--san-space-6);">
      <san-tabs orientation="horizontal" value="overview" label="Horizontal tabs">
        <san-tab slot="tab" value="overview">Overview</san-tab>
        <san-tab slot="tab" value="activity">Activity</san-tab>
        <san-tab slot="tab" value="settings">Settings</san-tab>
        <san-tab-panel value="overview">Horizontal overview panel.</san-tab-panel>
        <san-tab-panel value="activity">Horizontal activity panel.</san-tab-panel>
        <san-tab-panel value="settings">Horizontal settings panel.</san-tab-panel>
      </san-tabs>

      <san-tabs orientation="vertical" value="overview" label="Vertical tabs">
        <san-tab slot="tab" value="overview">Overview</san-tab>
        <san-tab slot="tab" value="activity">Activity</san-tab>
        <san-tab slot="tab" value="settings">Settings</san-tab>
        <san-tab-panel value="overview">Vertical overview panel.</san-tab-panel>
        <san-tab-panel value="activity">Vertical activity panel.</san-tab-panel>
        <san-tab-panel value="settings">Vertical settings panel.</san-tab-panel>
      </san-tabs>
    </div>
  `,
};

export const Sizes: StoryObj = {
  render: () => html`
    <div style="display: grid; gap: var(--san-space-6);">
      ${(["sm", "md", "lg"] as const).map(
        (size) => html`
          <san-tabs size=${size} value="overview" label=${`${size} tabs`}>
            <san-tab slot="tab" value="overview">Overview</san-tab>
            <san-tab slot="tab" value="activity">Activity</san-tab>
            <san-tab slot="tab" value="settings">Settings</san-tab>
            <san-tab-panel value="overview">Size ${size}: overview panel.</san-tab-panel>
            <san-tab-panel value="activity">Size ${size}: activity panel.</san-tab-panel>
            <san-tab-panel value="settings">Size ${size}: settings panel.</san-tab-panel>
          </san-tabs>
        `,
      )}
    </div>
  `,
};

export const WithIcons: StoryObj = {
  render: () => html`
    <san-tabs value="overview" label="Tabs with icons and badges">
      <san-tab slot="tab" value="overview">
        ${iconHome("start")}
        Overview
      </san-tab>
      <san-tab slot="tab" value="activity">
        ${iconActivity("start")}
        Activity
        <span slot="end" style=${badgeStyle}>12</span>
      </san-tab>
      <san-tab slot="tab" value="settings">
        ${iconSettings("start")}
        Settings
      </san-tab>
      <san-tab-panel value="overview">Overview panel.</san-tab-panel>
      <san-tab-panel value="activity">Activity panel with 12 new items.</san-tab-panel>
      <san-tab-panel value="settings">Settings panel.</san-tab-panel>
    </san-tabs>
  `,
};

export const DisabledTab: StoryObj = {
  render: () => html`
    <san-tabs value="overview" label="Tabs with a disabled tab">
      <san-tab slot="tab" value="overview">Overview</san-tab>
      <san-tab slot="tab" value="activity" disabled>Activity</san-tab>
      <san-tab slot="tab" value="settings">Settings</san-tab>
      <san-tab-panel value="overview">
        Arrow keys skip the disabled Activity tab, and it cannot be selected.
      </san-tab-panel>
      <san-tab-panel value="activity">Activity panel.</san-tab-panel>
      <san-tab-panel value="settings">Settings panel.</san-tab-panel>
    </san-tabs>
  `,
};

export const LazyPanel: StoryObj = {
  render: () => {
    const loaded = new Set<string>();
    const handleChange = (event: Event) => {
      const tabs = event.currentTarget as HTMLElement & { value: string };
      const panel = tabs.querySelector<HTMLElement>(`san-tab-panel[value="${tabs.value}"]`);
      if (!panel || loaded.has(tabs.value)) return;
      loaded.add(tabs.value);
      panel.textContent = `Content for "${tabs.value}" was created on first activation.`;
    };

    return html`
      <p>
        Inactive panels are only <code>hidden</code>. Listen to <code>change</code> and fill the
        panel the first time its tab is activated.
      </p>
      <san-tabs value="overview" label="Lazy loaded panels" @change=${handleChange}>
        <san-tab slot="tab" value="overview">Overview</san-tab>
        <san-tab slot="tab" value="reports">Reports</san-tab>
        <san-tab slot="tab" value="audit">Audit log</san-tab>
        <san-tab-panel value="overview">The initial panel is rendered up front.</san-tab-panel>
        <san-tab-panel value="reports"></san-tab-panel>
        <san-tab-panel value="audit"></san-tab-panel>
      </san-tabs>
    `;
  },
};

export const Overflow: StoryObj = {
  render: () => html`
    <div style="max-inline-size: 22rem;">
      <san-tabs value="tab-1" label="Many tabs in a narrow container">
        ${Array.from(
          { length: 12 },
          (_, index) => html`
            <san-tab slot="tab" value=${`tab-${index + 1}`}>Section ${index + 1}</san-tab>
          `,
        )}
        ${Array.from(
          { length: 12 },
          (_, index) => html`
            <san-tab-panel value=${`tab-${index + 1}`}>
              Panel for section ${index + 1}. The tablist scrolls horizontally when it overflows.
            </san-tab-panel>
          `,
        )}
      </san-tabs>
    </div>
  `,
};

export const CustomIndicator: StoryObj = {
  render: () => html`
    <san-tabs
      value="overview"
      label="Tabs with a custom indicator"
      style="--san-tabs-indicator-color: var(--san-danger); --san-tabs-indicator-thickness: var(--san-border-width-lg);"
    >
      <san-tab slot="tab" value="overview">Overview</san-tab>
      <san-tab slot="tab" value="activity">Activity</san-tab>
      <san-tab slot="tab" value="settings">Settings</san-tab>
      <san-tab-panel value="overview">Overview panel.</san-tab-panel>
      <san-tab-panel value="activity">Activity panel.</san-tab-panel>
      <san-tab-panel value="settings">Settings panel.</san-tab-panel>
    </san-tabs>
  `,
};
