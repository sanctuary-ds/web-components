import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import "../button/register.js";
import "../dialog/register.js";
import "../icon-button/register.js";
import "./register.js";
import type { MenuPlacement } from "./index.js";

interface MenuStoryArgs {
  placement: MenuPlacement;
}

const meta: Meta<MenuStoryArgs> = {
  title: "Components/Menu",
  component: "san-menu",
  argTypes: {
    placement: {
      control: "select",
      options: [
        "bottom-start",
        "bottom-end",
        "top-start",
        "top-end",
        "start-start",
        "start-end",
        "end-start",
        "end-end",
        "bottom",
        "top",
        "start",
        "end",
      ],
      description:
        "Preferred side and alignment, such as `bottom-start`. `start` and `end` are logical and follow the writing direction. Flips to the opposite side when it does not fit in the viewport.",
      table: { category: "Layout", defaultValue: { summary: "bottom-start" } },
    },
  },
  args: {
    placement: "bottom-start",
  },
};

export default meta;

const ROW_STYLE =
  "display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--san-space-8); padding: var(--san-space-12) var(--san-space-8);";
const STACK_STYLE =
  "display: grid; gap: var(--san-space-4); justify-items: center; padding: var(--san-space-12) var(--san-space-8);";
const BODY_STYLE = "margin: 0; font: var(--san-type-body-md); color: var(--san-text-muted);";
const KBD_STYLE = "font: var(--san-type-body-sm); color: var(--san-text-muted);";

function icon(path: string) {
  return html`
    <svg slot="start" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
      <path stroke-linecap="round" stroke-linejoin="round" d=${path} />
    </svg>
  `;
}

const ICON_EDIT = "M4 16l1-4 8-8 3 3-8 8zM12 5l3 3";
const ICON_COPY = "M7 7h9v9H7zM4 13V4h9";
const ICON_TRASH = "M4 6h12M8 6V4h4v2M6 6l1 10h6l1-10";

function kebab() {
  return html`
    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <circle cx="10" cy="4" r="1.5" />
      <circle cx="10" cy="10" r="1.5" />
      <circle cx="10" cy="16" r="1.5" />
    </svg>
  `;
}

export const Default: StoryObj<MenuStoryArgs> = {
  render: (args) => html`
    <div style=${STACK_STYLE}>
      <san-button id="san-menu-default" variant="outlined">Actions</san-button>
      <san-menu for="san-menu-default" placement=${args.placement}>
        <san-menu-item value="edit">Edit</san-menu-item>
        <san-menu-item value="duplicate">Duplicate</san-menu-item>
        <san-menu-separator></san-menu-separator>
        <san-menu-item value="delete">Delete</san-menu-item>
      </san-menu>
      <p style=${BODY_STYLE}>
        Click the button, or press Enter, Space or the arrow keys while it is focused.
      </p>
    </div>
  `,
};

export const IconsAndShortcuts: StoryObj = {
  render: () => html`
    <div style=${STACK_STYLE}>
      <san-button id="san-menu-icons" variant="outlined">Edit</san-button>
      <san-menu for="san-menu-icons">
        <san-menu-item value="edit">
          ${icon(ICON_EDIT)} Edit <span slot="end" style=${KBD_STYLE}>Ctrl+E</span>
        </san-menu-item>
        <san-menu-item value="copy">
          ${icon(ICON_COPY)} Copy <span slot="end" style=${KBD_STYLE}>Ctrl+C</span>
        </san-menu-item>
        <san-menu-separator></san-menu-separator>
        <san-menu-item value="delete">
          ${icon(ICON_TRASH)} Delete <span slot="end" style=${KBD_STYLE}>Del</span>
        </san-menu-item>
      </san-menu>
    </div>
  `,
};

export const DisabledItems: StoryObj = {
  render: () => html`
    <div style=${STACK_STYLE}>
      <san-button id="san-menu-disabled" variant="outlined">File</san-button>
      <san-menu for="san-menu-disabled">
        <san-menu-item value="open">Open</san-menu-item>
        <san-menu-item value="save" disabled>Save (nothing to save)</san-menu-item>
        <san-menu-item value="export">Export</san-menu-item>
        <san-menu-item value="print" disabled>Print</san-menu-item>
      </san-menu>
      <p style=${BODY_STYLE}>
        Disabled items are skipped by arrow keys and typeahead and never fire <code>select</code>.
      </p>
    </div>
  `,
};

export const IconButtonTrigger: StoryObj = {
  render: () => html`
    <div style=${STACK_STYLE}>
      <san-icon-button id="san-menu-kebab" label="More actions" variant="outlined">
        ${kebab()}
      </san-icon-button>
      <san-menu for="san-menu-kebab" placement="bottom-end">
        <san-menu-item value="rename">Rename</san-menu-item>
        <san-menu-item value="move">Move</san-menu-item>
        <san-menu-separator></san-menu-separator>
        <san-menu-item value="archive">Archive</san-menu-item>
      </san-menu>
    </div>
  `,
};

const PLACEMENTS: MenuPlacement[] = [
  "bottom-start",
  "bottom-end",
  "top-start",
  "top-end",
  "end-start",
  "start-start",
];

export const Placements: StoryObj = {
  render: () => html`
    <div style=${`${ROW_STYLE} padding-block: 14rem;`}>
      ${PLACEMENTS.map(
        (placement) => html`
          <san-button id=${`san-menu-placement-${placement}`} variant="outlined">
            ${placement}
          </san-button>
          <san-menu for=${`san-menu-placement-${placement}`} placement=${placement}>
            <san-menu-item value="one">First</san-menu-item>
            <san-menu-item value="two">Second</san-menu-item>
            <san-menu-item value="three">Third</san-menu-item>
          </san-menu>
        `,
      )}
    </div>
  `,
};

export const SelectEvent: StoryObj = {
  render: () => html`
    <div style=${STACK_STYLE}>
      <san-button id="san-menu-select" variant="outlined">Choose</san-button>
      <san-menu
        for="san-menu-select"
        @select=${(event: CustomEvent<{ value: string }>) => {
          const output = (event.currentTarget as Element)
            .closest("div")
            ?.querySelector("[data-output]");
          if (output) output.textContent = `select: value="${event.detail.value}"`;
        }}
      >
        <san-menu-item value="alpha">Alpha</san-menu-item>
        <san-menu-item value="beta">Beta</san-menu-item>
        <san-menu-item value="gamma">Gamma</san-menu-item>
      </san-menu>
      <p style=${BODY_STYLE} data-output role="status">Activate an item.</p>
    </div>
  `,
};

export const CancelSelect: StoryObj = {
  render: () => html`
    <div style=${STACK_STYLE}>
      <san-button id="san-menu-cancel" variant="outlined">Stay open</san-button>
      <san-menu
        for="san-menu-cancel"
        @select=${(event: CustomEvent<{ value: string }>) => {
          event.preventDefault();
          const output = (event.currentTarget as Element)
            .closest("div")
            ?.querySelector("[data-output]");
          if (output) output.textContent = `Canceled select: value="${event.detail.value}"`;
        }}
      >
        <san-menu-item value="one">One</san-menu-item>
        <san-menu-item value="two">Two</san-menu-item>
      </san-menu>
      <p style=${BODY_STYLE} data-output role="status">
        The handler calls <code>preventDefault()</code>, so the menu stays open.
      </p>
    </div>
  `,
};

export const LongList: StoryObj = {
  render: () => html`
    <div style=${STACK_STYLE}>
      <san-button id="san-menu-long" variant="outlined">Countries</san-button>
      <san-menu for="san-menu-long" style="--san-menu-max-height: 12rem;">
        ${Array.from(
          { length: 30 },
          (_, index) => html`
            <san-menu-item value=${`item-${index + 1}`}>Option ${index + 1}</san-menu-item>
          `,
        )}
      </san-menu>
      <p style=${BODY_STYLE}>
        The panel scrolls once it reaches <code>--san-menu-max-height</code>.
      </p>
    </div>
  `,
};

export const InsideDialog: StoryObj = {
  render: () => html`
    <div style=${STACK_STYLE} data-story>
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
      <san-dialog heading="Menu in a dialog">
        <p style=${BODY_STYLE}>
          Open the menu and press Escape: the menu closes first and the dialog stays open. Press
          Escape again to close the dialog.
        </p>
        <san-button id="san-menu-dialog" variant="outlined">Actions</san-button>
        <san-menu for="san-menu-dialog">
          <san-menu-item value="edit">Edit</san-menu-item>
          <san-menu-item value="share">Share</san-menu-item>
        </san-menu>
        <san-button slot="footer" data-dialog="close" value="done">Done</san-button>
      </san-dialog>
    </div>
  `,
};

export const CustomProperties: StoryObj = {
  render: () => html`
    <div style=${STACK_STYLE}>
      <san-button id="san-menu-custom" variant="outlined">Themed</san-button>
      <san-menu
        for="san-menu-custom"
        style="--san-menu-background: var(--san-surface-raised-3, var(--san-surface-raised-2)); --san-menu-border-color: var(--san-accent); --san-menu-radius: var(--san-radius-lg); --san-menu-min-width: 14rem; --san-menu-padding: var(--san-space-2); --san-menu-offset: var(--san-space-4);"
      >
        <san-menu-item value="one">First</san-menu-item>
        <san-menu-item value="two">Second</san-menu-item>
        <san-menu-item value="three">Third</san-menu-item>
      </san-menu>
      <p style=${BODY_STYLE}>Tier-5 properties change surface, border, radius, width and offset.</p>
    </div>
  `,
};

export const Rtl: StoryObj = {
  render: () => html`
    <div dir="rtl" style=${STACK_STYLE}>
      <san-button id="san-menu-rtl" variant="outlined">Actions</san-button>
      <san-menu for="san-menu-rtl" placement="bottom-start">
        <san-menu-item value="edit">Edit</san-menu-item>
        <san-menu-item value="copy">
          Copy <span slot="end" style=${KBD_STYLE}>Ctrl+C</span>
        </san-menu-item>
        <san-menu-item value="delete">Delete</san-menu-item>
      </san-menu>
      <p style=${BODY_STYLE}>
        With <code>dir="rtl"</code>, <code>bottom-start</code> aligns to the right edge of the
        trigger.
      </p>
    </div>
  `,
};
