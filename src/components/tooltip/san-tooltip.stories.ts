import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import "../button/register.js";
import "../dialog/register.js";
import "../icon-button/register.js";
import "../toggle-button/register.js";
import "./register.js";
import type { TooltipPlacement } from "./index.js";

interface TooltipStoryArgs {
  placement: TooltipPlacement;
  showDelay: number;
  hideDelay: number;
  disabled: boolean;
}

const meta: Meta<TooltipStoryArgs> = {
  title: "Components/Tooltip",
  component: "san-tooltip",
  argTypes: {
    placement: {
      control: "select",
      options: ["top", "bottom", "start", "end"],
      description:
        "Preferred side of the trigger. `start` and `end` are logical and follow the writing direction. Flips to the opposite side when it does not fit in the viewport.",
      table: { category: "Layout" },
    },
    showDelay: {
      control: { type: "number", min: 0, step: 100 },
      description:
        "Attribute `show-delay`. Milliseconds the pointer rests on the trigger before the tooltip shows. Keyboard focus shows it immediately.",
      table: { category: "Behavior", defaultValue: { summary: "500" } },
    },
    hideDelay: {
      control: { type: "number", min: 0, step: 100 },
      description:
        "Attribute `hide-delay`. Milliseconds before hiding once the pointer leaves both the trigger and the tooltip.",
      table: { category: "Behavior", defaultValue: { summary: "100" } },
    },
    disabled: {
      control: "boolean",
      description: "Never shows the tooltip and hides it when set while open.",
      table: { category: "State" },
    },
  },
  args: {
    placement: "top",
    showDelay: 500,
    hideDelay: 100,
    disabled: false,
  },
};

export default meta;

const ROW_STYLE =
  "display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--san-space-8); padding: var(--san-space-12) var(--san-space-8);";
const STACK_STYLE =
  "display: grid; gap: var(--san-space-4); justify-items: center; padding: var(--san-space-12) var(--san-space-8);";
const BODY_STYLE = "margin: 0; font: var(--san-type-body-md); color: var(--san-text-muted);";

function iconSave() {
  return html`
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
      <path stroke-linecap="round" stroke-linejoin="round" d="M4 4h9l3 3v9H4zM7 4v4h5V4M7 16v-5h6v5" />
    </svg>
  `;
}

function iconBold() {
  return html`
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
      <path stroke-linecap="round" stroke-linejoin="round" d="M6 4h5a3 3 0 0 1 0 6H6zM6 10h6a3 3 0 0 1 0 6H6z" />
    </svg>
  `;
}

function iconStar() {
  return html`
    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d="M10 2l2.4 5 5.6.8-4 3.9.9 5.5L10 14.6 5.1 17.2 6 11.7 2 7.8l5.6-.8L10 2z" />
    </svg>
  `;
}

export const Default: StoryObj<TooltipStoryArgs> = {
  render: (args) => html`
    <div style=${STACK_STYLE}>
      <san-icon-button id="san-tooltip-default" label="Save" variant="outlined">
        ${iconSave()}
      </san-icon-button>
      <san-tooltip
        for="san-tooltip-default"
        placement=${args.placement}
        show-delay=${args.showDelay}
        hide-delay=${args.hideDelay}
        ?disabled=${args.disabled}
      >
        Save changes (Ctrl+S)
      </san-tooltip>
      <p style=${BODY_STYLE}>Hover or focus the button with the keyboard to see the tooltip.</p>
    </div>
  `,
};

export const Placements: StoryObj = {
  render: () => html`
    <div style=${ROW_STYLE}>
      ${(["top", "bottom", "start", "end"] as const).map(
        (placement) => html`
          <san-button id=${`san-tooltip-placement-${placement}`} variant="outlined">
            ${placement}
          </san-button>
          <san-tooltip
            for=${`san-tooltip-placement-${placement}`}
            placement=${placement}
            show-delay="0"
          >
            Placed ${placement}
          </san-tooltip>
        `,
      )}
    </div>
    <p style=${`${BODY_STYLE} text-align: center;`}>
      <code>start</code> and <code>end</code> are logical and follow the writing direction. The
      tooltip flips to the opposite side when it does not fit.
    </p>
  `,
};

export const NativeTrigger: StoryObj = {
  render: () => html`
    <div style=${STACK_STYLE}>
      <button id="san-tooltip-native" type="button" aria-describedby="san-tooltip-native-existing">
        Native button
      </button>
      <san-tooltip for="san-tooltip-native">Works with any native element</san-tooltip>
      <span id="san-tooltip-native-existing" hidden>Existing description</span>
      <p style=${BODY_STYLE}>
        The tooltip id is appended to the trigger's <code>aria-describedby</code>, preserving
        existing ids, so it is the accessible description even while closed.
      </p>
    </div>
  `,
};

export const ButtonFamily: StoryObj = {
  render: () => html`
    <div style=${ROW_STYLE} role="toolbar" aria-label="Formatting">
      <san-button id="san-tooltip-family-button" variant="outlined">Publish</san-button>
      <san-tooltip for="san-tooltip-family-button">Publish to the site (Ctrl+Enter)</san-tooltip>

      <san-icon-button id="san-tooltip-family-icon" label="Save" variant="outlined">
        ${iconSave()}
      </san-icon-button>
      <san-tooltip for="san-tooltip-family-icon">Save (Ctrl+S)</san-tooltip>

      <san-toggle-button id="san-tooltip-family-toggle" label="Bold">
        ${iconBold()}
      </san-toggle-button>
      <san-tooltip for="san-tooltip-family-toggle">Bold (Ctrl+B)</san-tooltip>
    </div>
    <p style=${`${BODY_STYLE} text-align: center;`}>
      <code>san-button</code>, <code>san-icon-button</code> and <code>san-toggle-button</code>
      describe their inner control, so the accessible name stays unchanged.
    </p>
  `,
};

export const Delays: StoryObj = {
  render: () => html`
    <div style=${ROW_STYLE}>
      <san-button id="san-tooltip-delay-instant" variant="outlined">Instant</san-button>
      <san-tooltip for="san-tooltip-delay-instant" show-delay="0">No show delay</san-tooltip>

      <san-button id="san-tooltip-delay-default" variant="outlined">Default</san-button>
      <san-tooltip for="san-tooltip-delay-default">500 ms show, 100 ms hide</san-tooltip>

      <san-button id="san-tooltip-delay-slow" variant="outlined">Slow</san-button>
      <san-tooltip for="san-tooltip-delay-slow" show-delay="1200" hide-delay="600">
        1200 ms show, 600 ms hide
      </san-tooltip>
    </div>
    <p style=${`${BODY_STYLE} text-align: center;`}>
      Delays apply to pointer hover only. Keyboard focus always shows the tooltip immediately.
    </p>
  `,
};

export const Disabled: StoryObj = {
  render: () => html`
    <div style=${STACK_STYLE}>
      <san-button id="san-tooltip-disabled" variant="outlined">No tooltip</san-button>
      <san-tooltip for="san-tooltip-disabled" disabled>This tooltip never shows</san-tooltip>
      <p style=${BODY_STYLE}>
        A <code>disabled</code> tooltip never shows and hides itself when disabled while open.
      </p>
    </div>
  `,
};

export const LongText: StoryObj = {
  render: () => html`
    <div style=${STACK_STYLE}>
      <san-button id="san-tooltip-long" variant="outlined">Archive project</san-button>
      <san-tooltip for="san-tooltip-long" show-delay="0">
        Archiving hides the project from your dashboard and stops notifications. You can restore it
        at any time from the archive, and nothing is deleted.
      </san-tooltip>
      <p style=${BODY_STYLE}>
        Text wraps at <code>--san-tooltip-max-width</code> (20rem). Keep tooltips to a short phrase.
      </p>
    </div>
  `,
};

export const RightToLeft: StoryObj = {
  render: () => html`
    <div dir="rtl" style=${ROW_STYLE}>
      ${(["start", "end"] as const).map(
        (placement) => html`
          <san-button id=${`san-tooltip-rtl-${placement}`} variant="outlined">
            ${placement}
          </san-button>
          <san-tooltip for=${`san-tooltip-rtl-${placement}`} placement=${placement} show-delay="0">
            Logical ${placement}
          </san-tooltip>
        `,
      )}
    </div>
    <p style=${`${BODY_STYLE} text-align: center;`}>
      With <code>dir="rtl"</code>, <code>start</code> opens on the right and <code>end</code> on the
      left.
    </p>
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
      <san-dialog heading="Tooltip in a dialog">
        <p style=${BODY_STYLE}>
          Focus the star button, then press Escape: the tooltip closes first and the dialog stays
          open. Press Escape again to close the dialog.
        </p>
        <san-icon-button
          id="san-tooltip-dialog-trigger"
          slot="footer"
          label="Favorite"
          variant="ghost"
        >
          ${iconStar()}
        </san-icon-button>
        <san-tooltip for="san-tooltip-dialog-trigger" slot="footer">Add to favorites</san-tooltip>
        <san-button slot="footer" data-dialog="close" value="done">Done</san-button>
      </san-dialog>
    </div>
  `,
};

export const CustomProperties: StoryObj = {
  render: () => html`
    <div style=${STACK_STYLE}>
      <san-button id="san-tooltip-custom" variant="outlined">Themed</san-button>
      <san-tooltip
        for="san-tooltip-custom"
        show-delay="0"
        style="--san-tooltip-background: var(--san-accent); --san-tooltip-color: var(--san-accent-on); --san-tooltip-radius: var(--san-radius-lg); --san-tooltip-max-width: 14rem; --san-tooltip-offset: var(--san-space-4);"
      >
        Tier-5 properties change background, color, radius, width and offset.
      </san-tooltip>
    </div>
  `,
};
