import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html, nothing } from "lit";
import "../button/register.js";
import "../text-field/register.js";
import "./register.js";
import type { DialogClosedBy, DialogSize } from "./index.js";

interface DialogStoryArgs {
  open: boolean;
  heading: string;
  label: string;
  closedBy: DialogClosedBy;
  size: DialogSize;
  alert: boolean;
  hideCloseButton: boolean;
  closeLabel: string;
}

const meta: Meta<DialogStoryArgs> = {
  title: "Components/Dialog",
  component: "san-dialog",
  argTypes: {
    open: {
      control: "boolean",
      description:
        "Whether the dialog is shown. Setting it opens the dialog modally (Top Layer, page inert). Prefer `show()` from a trigger.",
      table: { category: "State" },
    },
    heading: {
      control: "text",
      description: "Visible heading text; also the accessible name (`aria-labelledby`).",
      table: { category: "Content" },
    },
    label: {
      control: "text",
      description:
        "Accessible name (`aria-label`) used when the dialog has no visible heading. Ignored when `heading` or the `heading` slot is present.",
      table: { category: "Accessibility" },
    },
    closedBy: {
      control: "select",
      options: ["closerequest", "any", "none"],
      description:
        "Attribute `closedby`. User actions that dismiss the dialog: `closerequest` (Escape and the close button), `any` (also a backdrop click), `none` (only explicit actions).",
      table: { category: "Behavior" },
    },
    size: {
      control: "select",
      options: ["sm", "md", "lg"],
      description:
        "Width preset: sets the default of `--san-dialog-width` (24, 32 or 48rem). Never exceeds the viewport.",
      table: { category: "Appearance" },
    },
    alert: {
      control: "boolean",
      description:
        'Uses `role="alertdialog"` for urgent messages that require a response. Combine with `closedby="none"`.',
      table: { category: "Accessibility" },
    },
    hideCloseButton: {
      control: "boolean",
      description:
        "Attribute `hide-close-button`. Omits the built-in close button; provide another way to close the dialog.",
      table: { category: "Appearance" },
    },
    closeLabel: {
      control: "text",
      description: "Attribute `close-label`. Accessible name of the built-in close button.",
      table: { category: "Accessibility" },
    },
  },
  args: {
    open: false,
    heading: "Discard draft?",
    label: "",
    closedBy: "closerequest",
    size: "md",
    alert: false,
    hideCloseButton: false,
    closeLabel: "Close",
  },
};

export default meta;

const BODY_STYLE = "margin: 0; font: var(--san-type-body-md); color: var(--san-text-muted);";
const STACK_STYLE = "display: grid; gap: var(--san-space-4); justify-items: start;";
const ROW_STYLE = "display: flex; flex-wrap: wrap; gap: var(--san-space-3);";
const OUTPUT_STYLE =
  "display: block; margin: 0; padding: var(--san-space-3); min-inline-size: 20rem; border: var(--san-border-width-sm) solid var(--san-border); border-radius: var(--san-radius-md); background: var(--san-surface-sunken); color: var(--san-text); font: var(--san-type-body-sm); font-family: var(--san-font-family-mono); white-space: pre-wrap;";

/** Opens the dialog matching `selector` inside the story that contains the trigger. */
function showDialog(event: Event, selector = "san-dialog"): void {
  const story = (event.currentTarget as Element).closest("[data-story]");
  story?.querySelector<HTMLElementTagNameMap["san-dialog"]>(selector)?.show();
}

export const Playground: StoryObj<DialogStoryArgs> = {
  render: (args) => html`
    <div data-story style=${STACK_STYLE}>
      <san-button @click=${showDialog}>Open dialog</san-button>
      <san-dialog
        ?open=${args.open}
        heading=${args.heading || nothing}
        label=${args.label || nothing}
        closedby=${args.closedBy}
        size=${args.size}
        ?alert=${args.alert}
        ?hide-close-button=${args.hideCloseButton}
        close-label=${args.closeLabel || nothing}
      >
        <p style=${BODY_STYLE}>
          Your unsaved changes will be lost. Escape, the close button and the footer actions close
          this dialog; focus returns to the trigger.
        </p>
        <san-button slot="footer" variant="ghost" data-dialog="close" value="cancel">
          Cancel
        </san-button>
        <san-button slot="footer" data-dialog="close" value="confirm">Confirm</san-button>
      </san-dialog>
    </div>
  `,
};

export const Confirmation: StoryObj = {
  render: () => html`
    <div data-story style=${STACK_STYLE}>
      <san-button intent="danger" @click=${showDialog}>Delete project</san-button>
      <san-dialog
        alert
        closedby="none"
        heading="Delete this project?"
        hide-close-button
        size="sm"
        @close=${(event: Event) => {
          const dialog = event.currentTarget as HTMLElementTagNameMap["san-dialog"];
          const output = dialog.closest("[data-story]")?.querySelector("output");
          if (output) {
            output.textContent = `returnValue: "${dialog.returnValue}"`;
          }
        }}
      >
        <p style=${BODY_STYLE}>
          This permanently removes the project and its files. This action cannot be undone.
        </p>
        <san-button slot="footer" variant="outlined" autofocus data-dialog="close" value="cancel">
          Cancel
        </san-button>
        <san-button slot="footer" intent="danger" data-dialog="close" value="delete">
          Delete
        </san-button>
      </san-dialog>
      <output style=${OUTPUT_STYLE}>returnValue: (not closed yet)</output>
      <p style=${BODY_STYLE}>
        <code>alert</code> sets <code>role="alertdialog"</code>, <code>closedby="none"</code> blocks
        Escape, and initial focus lands on the least destructive action.
      </p>
    </div>
  `,
};

export const Form: StoryObj = {
  render: () => html`
    <div data-story style=${STACK_STYLE}>
      <san-button @click=${showDialog}>Rename project</san-button>
      <san-dialog
        heading="Rename project"
        @close=${(event: Event) => {
          const dialog = event.currentTarget as HTMLElementTagNameMap["san-dialog"];
          const story = dialog.closest("[data-story]");
          const form = story?.querySelector("form");
          const output = story?.querySelector("output");
          if (output && form) {
            const name = new FormData(form).get("name");
            output.textContent = `returnValue: ${JSON.stringify(dialog.returnValue)}\nname: ${JSON.stringify(name)}`;
          }
        }}
      >
        <form id="san-dialog-story-form" method="dialog">
          <san-text-field name="name" label="Project name" value="Sanctuary" required>
          </san-text-field>
        </form>
        <san-button slot="footer" variant="ghost" data-dialog="close" value="cancel">
          Cancel
        </san-button>
        <san-button slot="footer" type="submit" form="san-dialog-story-form">Save</san-button>
      </san-dialog>
      <output style=${OUTPUT_STYLE}>returnValue: (not closed yet)</output>
      <p style=${BODY_STYLE}>
        <code>&lt;form method="dialog"&gt;</code> inside the dialog closes it on submit. The footer
        button is associated with the form through its <code>form</code> attribute.
      </p>
    </div>
  `,
};

export const LightDismiss: StoryObj = {
  render: () => html`
    <div data-story style=${STACK_STYLE}>
      <san-button @click=${showDialog}>Open dialog</san-button>
      <san-dialog closedby="any" heading="Quick preview">
        <p style=${BODY_STYLE}>
          Click outside this panel, press Escape, or use the close button to dismiss it. Avoid
          <code>closedby="any"</code> when the dialog holds form data that could be lost.
        </p>
      </san-dialog>
    </div>
  `,
};

export const Sizes: StoryObj = {
  render: () => html`
    <div data-story style=${ROW_STYLE}>
      ${(["sm", "md", "lg"] as const).map(
        (size) => html`
          <san-button variant="outlined" @click=${(event: Event) => showDialog(event, `san-dialog[size="${size}"]`)}>
            Size ${size}
          </san-button>
          <san-dialog size=${size} heading=${`Size ${size}`}>
            <p style=${BODY_STYLE}>
              The <code>${size}</code> preset sets <code>--san-dialog-width</code> to its default
              and still shrinks to fit narrow viewports.
            </p>
          </san-dialog>
        `,
      )}
    </div>
  `,
};

export const ScrollingContent: StoryObj = {
  render: () => html`
    <div data-story style=${STACK_STYLE}>
      <san-button @click=${showDialog}>Read terms</san-button>
      <san-dialog heading="Terms of service">
        ${Array.from(
          { length: 14 },
          (_, index) => html`
            <p style=${`${BODY_STYLE} margin-block-end: var(--san-space-4);`}>
              Section ${index + 1}. Long content scrolls inside the body while the heading and the
              footer actions stay fixed and visible. The page behind the dialog does not scroll.
            </p>
          `,
        )}
        <san-button slot="footer" variant="ghost" data-dialog="close" value="decline">
          Decline
        </san-button>
        <san-button slot="footer" data-dialog="close" value="accept">Accept</san-button>
      </san-dialog>
    </div>
  `,
};

export const RichHeading: StoryObj = {
  render: () => html`
    <div data-story style=${STACK_STYLE}>
      <san-button @click=${showDialog}>Open dialog</san-button>
      <san-dialog>
        <span slot="heading">
          Release <code>v1.4.0</code>
          <span
            style="margin-inline-start: var(--san-space-2); padding: 0 var(--san-space-2); border-radius: var(--san-radius-full); background: var(--san-accent-container); color: var(--san-accent-on-container); font: var(--san-type-label-md);"
          >
            Latest
          </span>
        </span>
        <p style=${BODY_STYLE}>
          Content in the <code>heading</code> slot replaces the <code>heading</code> property and
          names the dialog for assistive technology.
        </p>
      </san-dialog>
    </div>
  `,
};

function logEvent(event: Event): void {
  const dialog = event.currentTarget as HTMLElementTagNameMap["san-dialog"];
  const log = dialog.closest("[data-story]")?.querySelector("output");
  if (!log) {
    return;
  }
  const parts = [event.type];
  if (event instanceof ToggleEvent) {
    parts.push(`${event.oldState} -> ${event.newState}`);
  }
  if (event.type === "close") {
    parts.push(`returnValue=${JSON.stringify(dialog.returnValue)}`);
  }
  if (event.cancelable) {
    parts.push("(cancelable)");
  }
  const line = parts.join(" ");
  log.textContent = log.textContent?.startsWith("No events") ? line : `${log.textContent}\n${line}`;
}

export const Events: StoryObj = {
  render: () => html`
    <div data-story style=${STACK_STYLE}>
      <san-button @click=${showDialog}>Open dialog</san-button>
      <san-dialog
        heading="Event log"
        @beforetoggle=${logEvent}
        @toggle=${logEvent}
        @cancel=${logEvent}
        @close=${logEvent}
      >
        <p style=${BODY_STYLE}>
          Close it with Escape, the close button or an action to see the event order.
        </p>
        <san-button slot="footer" data-dialog="close" value="done">Done</san-button>
      </san-dialog>
      <output style=${OUTPUT_STYLE}>No events yet.</output>
    </div>
  `,
};

export const CustomStyling: StoryObj = {
  render: () => html`
    <div data-story style=${STACK_STYLE}>
      <san-button @click=${showDialog}>Open dialog</san-button>
      <san-dialog
        heading="Custom styling"
        style="--san-dialog-width: 28rem; --san-dialog-max-height: 24rem; --san-dialog-padding: var(--san-space-8); --san-dialog-radius: var(--san-radius-sm); --san-dialog-surface: var(--san-surface-raised-1); --san-dialog-elevation: var(--san-elevation-2); --san-dialog-backdrop: color-mix(in srgb, var(--san-accent) 40%, transparent);"
      >
        <p style=${BODY_STYLE}>
          Tier-5 custom properties adjust width, maximum height, padding, radius, surface,
          elevation and backdrop without touching internals.
        </p>
        <san-button slot="footer" data-dialog="close" value="ok">OK</san-button>
      </san-dialog>
    </div>
  `,
};
