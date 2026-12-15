import {
  type CSSResultGroup,
  html,
  nothing,
  type PropertyDeclarations,
  type PropertyValues,
  svg,
} from "lit";
import { SanctuaryElement } from "../../internal/sanctuary-element.js";
import { stateLayerStyles } from "../../internal/state-layer.styles.js";
import { focusStyles } from "../../styles/focus.js";
import { resetStyles } from "../../styles/reset.js";
import { dialogStyles } from "./san-dialog.styles.js";
import { lockPageScroll } from "./scroll-lock.js";

/** User actions that close `<san-dialog>` besides its explicit actions; mirrors the native `closedby`. */
export type DialogClosedBy = "any" | "closerequest" | "none";

/** Width preset of `<san-dialog>`. */
export type DialogSize = "sm" | "md" | "lg";

const CLOSED_BY_VALUES: ReadonlySet<string> = new Set(["any", "closerequest", "none"]);

function supportsNativeClosedBy(): boolean {
  return typeof HTMLDialogElement !== "undefined" && "closedBy" in HTMLDialogElement.prototype;
}

function deepActiveElement(): HTMLElement | null {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement;
  }
  return active instanceof HTMLElement ? active : null;
}

function closingValue(element: Element): string {
  const value = (element as { value?: unknown }).value;
  return typeof value === "string" ? value : (element.getAttribute("value") ?? "");
}

function hasFocus(element: Element): boolean {
  return element.matches(":focus, :focus-within");
}

const closeIcon = svg`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18" /></svg>`;

/**
 * Modal dialog following the WAI-ARIA APG Dialog (Modal) pattern, built on a native
 * `<dialog>` opened with `showModal()`: it renders in the Top Layer, makes the rest of the
 * page inert, and contains focus natively.
 *
 * Initial focus goes to the content element with `autofocus`, else the first focusable
 * content element, else the close button, else the dialog itself. Focus returns to the
 * previously focused element on close. Elements with `data-dialog="close"` and
 * `<form method="dialog">` submissions inside the dialog close it, using their `value` as
 * `returnValue`. Page scrolling is locked while open.
 *
 * Events mirror the native `<dialog>` and do not bubble.
 *
 * @tagname san-dialog
 * @summary Accessible modal dialog on the native `<dialog>` element and the Top Layer.
 *
 * @slot - Dialog body; scrolls when it overflows.
 * @slot heading - Rich heading content; overrides the `heading` property and names the dialog.
 * @slot footer - Actions, aligned to the inline end.
 *
 * @csspart dialog - The native `<dialog>` panel. Style its backdrop with `--san-dialog-backdrop`.
 * @csspart header - Container of the heading.
 * @csspart heading - The `<h2>` naming the dialog.
 * @csspart body - Scrollable content area.
 * @csspart footer - Actions container, hidden when nothing is slotted into `footer`.
 * @csspart close-button - Built-in close button.
 *
 * @fires beforetoggle - `ToggleEvent` before opening (cancelable: cancel to keep it closed) and before closing (not cancelable).
 * @fires toggle - `ToggleEvent` after the dialog opened or closed.
 * @fires cancel - Before a dismissal by Escape, backdrop click, the close button, or `requestClose()`. Cancel it to keep the dialog open.
 * @fires close - After the dialog closed. Read `returnValue` for the result.
 *
 * @cssprop [--san-dialog-width=32rem] - Panel width; `size` sets the default (sm 24rem, md 32rem, lg 48rem). Never exceeds the viewport minus the inline margins.
 * @cssprop [--san-dialog-max-height=calc(100dvh - 2 * var(--san-space-8))] - Maximum panel height; the body scrolls beyond it.
 * @cssprop [--san-dialog-padding=var(--san-space-6)] - Panel padding.
 * @cssprop [--san-dialog-radius=var(--san-radius-xl)] - Panel corner radius.
 * @cssprop [--san-dialog-surface=var(--san-surface-raised-3)] - Panel background.
 * @cssprop [--san-dialog-elevation=var(--san-elevation-5)] - Panel shadow.
 * @cssprop [--san-dialog-backdrop=var(--san-scrim)] - Backdrop color behind the dialog.
 */
export class SanDialog extends SanctuaryElement {
  static override styles: CSSResultGroup = [
    resetStyles,
    focusStyles,
    stateLayerStyles,
    dialogStyles,
  ];

  static override properties: PropertyDeclarations = {
    open: { type: Boolean, reflect: true },
    heading: { type: String },
    label: { type: String },
    closedBy: { type: String, attribute: "closedby", reflect: true },
    size: { type: String, reflect: true },
    alert: { type: Boolean, reflect: true },
    hideCloseButton: { type: Boolean, attribute: "hide-close-button", reflect: true },
    closeLabel: { type: String, attribute: "close-label" },
  };

  /** Whether the dialog is shown. Setting it opens (modally) or closes the dialog. */
  declare open: boolean;

  /** Visible heading text; also the accessible name. */
  declare heading: string;

  /** Accessible name when the dialog has no visible heading. */
  declare label: string;

  /**
   * Which user actions dismiss the dialog: `"closerequest"` (default; Escape and the close
   * button), `"any"` (also a backdrop click), or `"none"` (only explicit actions).
   */
  declare closedBy: DialogClosedBy;

  /** Width preset. */
  declare size: DialogSize;

  /** Uses `role="alertdialog"` for urgent messages that require a response. */
  declare alert: boolean;

  /** Omits the built-in close button. Provide another way to close the dialog. */
  declare hideCloseButton: boolean;

  /** Accessible name of the close button. */
  declare closeLabel: string;

  /** Result of the last close: the closing action's `value`, or the argument of `close()`. Reset on open. */
  returnValue = "";

  #releaseScrollLock: (() => void) | null = null;
  #returnFocus: HTMLElement | null = null;
  #ignoredNativeCloses = 0;
  #pointerDownOnBackdrop = false;
  #warnedMissingName = false;

  constructor() {
    super();
    this.open = false;
    this.heading = "";
    this.label = "";
    this.closedBy = "closerequest";
    this.size = "md";
    this.alert = false;
    this.hideCloseButton = false;
    this.closeLabel = "Close";
  }

  get #dialog(): HTMLDialogElement | null {
    return this.renderRoot?.querySelector?.("dialog") ?? null;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("click", this.#handleHostClick);
    this.addEventListener("submit", this.#handleSubmit);
    if (this.hasUpdated && this.open) {
      this.#openDialog();
    }
  }

  override disconnectedCallback(): void {
    this.removeEventListener("click", this.#handleHostClick);
    this.removeEventListener("submit", this.#handleSubmit);
    const dialog = this.#dialog;
    if (dialog?.open) {
      // Leave `open` set so the dialog reopens if the element is reinserted.
      this.#ignoredNativeCloses += 1;
      dialog.close();
    }
    this.#releaseScrollLock?.();
    this.#releaseScrollLock = null;
    super.disconnectedCallback();
  }

  /** Opens the dialog modally. Does nothing when already open or when `beforetoggle` is canceled. */
  show(): void {
    if (!this.hasUpdated || !this.isConnected) {
      this.open = true;
      return;
    }
    this.#openDialog();
  }

  /** Closes the dialog without a `cancel` event, optionally setting `returnValue`. */
  close(returnValue?: string): void {
    if (!this.#dialog?.open) {
      this.open = false;
      return;
    }
    if (returnValue !== undefined) {
      this.returnValue = returnValue;
    }
    this.#closeDialog();
  }

  /**
   * Requests closing as a user dismissal would: dispatches a cancelable `cancel` event and
   * closes unless it is canceled. Works regardless of `closedby`.
   */
  requestClose(returnValue?: string): void {
    if (!this.#dialog?.open) {
      return;
    }
    if (!this.dispatchEvent(new Event("cancel", { cancelable: true }))) {
      return;
    }
    this.close(returnValue);
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    if (!changed.has("open")) {
      return;
    }
    const dialog = this.#dialog;
    if (this.open && !dialog?.open) {
      this.#openDialog();
    } else if (!this.open && dialog?.open) {
      this.#closeDialog();
    }
  }

  get #effectiveClosedBy(): DialogClosedBy {
    return CLOSED_BY_VALUES.has(this.closedBy) ? this.closedBy : "closerequest";
  }

  get #hasHeading(): boolean {
    const heading = typeof this.heading === "string" ? this.heading.trim() : "";
    return heading !== "" || Array.from(this.children).some((child) => child.slot === "heading");
  }

  get #hasFooter(): boolean {
    return Array.from(this.children).some((child) => child.slot === "footer");
  }

  #openDialog(): void {
    const dialog = this.#dialog;
    if (!dialog || dialog.open || !this.isConnected) {
      return;
    }
    const proceed = this.dispatchEvent(
      new ToggleEvent("beforetoggle", { cancelable: true, oldState: "closed", newState: "open" }),
    );
    if (!proceed || !this.isConnected || dialog.open) {
      if (!dialog.open) {
        this.open = false;
      }
      return;
    }

    this.#warnIfNameless();
    this.returnValue = "";
    this.#returnFocus = deepActiveElement();
    try {
      dialog.showModal();
    } catch (error) {
      this.open = false;
      console.warn("<san-dialog> could not open.", error);
      return;
    }
    this.open = true;
    this.#releaseScrollLock = lockPageScroll();
    this.#focusInitial(dialog);
    this.dispatchEvent(new ToggleEvent("toggle", { oldState: "closed", newState: "open" }));
  }

  #closeDialog(): void {
    const dialog = this.#dialog;
    if (!dialog?.open) {
      return;
    }
    this.dispatchEvent(new ToggleEvent("beforetoggle", { oldState: "open", newState: "closed" }));
    const focusInside = this.#focusIsInside();
    this.#ignoredNativeCloses += 1;
    dialog.close();
    this.#afterClose(focusInside);
  }

  #afterClose(focusInside: boolean): void {
    this.open = false;
    this.#releaseScrollLock?.();
    this.#releaseScrollLock = null;
    const returnFocus = this.#returnFocus;
    this.#returnFocus = null;
    if (focusInside && returnFocus?.isConnected) {
      returnFocus.focus();
    }
    this.dispatchEvent(new ToggleEvent("toggle", { oldState: "open", newState: "closed" }));
    this.dispatchEvent(new Event("close"));
  }

  #focusIsInside(): boolean {
    const active = document.activeElement;
    return !active || active === document.body || active === this || this.contains(active);
  }

  #focusInitial(dialog: HTMLDialogElement): void {
    const autofocus = Array.from(this.querySelectorAll<HTMLElement>("[autofocus]")).find(
      (element) => element.closest("san-dialog") === this,
    );
    if (autofocus) {
      autofocus.focus();
      if (hasFocus(autofocus)) {
        return;
      }
    }

    for (const slot of this.renderRoot.querySelectorAll("slot")) {
      for (const assigned of slot.assignedElements({ flatten: true })) {
        for (const candidate of [assigned, ...assigned.querySelectorAll("*")]) {
          if (this.#tryFocus(candidate)) {
            return;
          }
        }
      }
    }

    const closeButton = this.renderRoot.querySelector<HTMLButtonElement>(".close");
    if (closeButton) {
      closeButton.focus();
      return;
    }
    dialog.focus();
  }

  #tryFocus(candidate: Element): boolean {
    if (!(candidate instanceof HTMLElement || candidate instanceof SVGElement)) {
      return false;
    }
    const delegates = candidate.shadowRoot?.delegatesFocus === true;
    if (candidate.tabIndex < 0 && !delegates) {
      return false;
    }
    if (candidate.matches(":disabled") || candidate.closest("[inert]")) {
      return false;
    }
    candidate.focus();
    return hasFocus(candidate);
  }

  #isBackdropEvent(event: MouseEvent): boolean {
    const dialog = this.#dialog;
    if (!dialog || event.target !== dialog) {
      return false;
    }
    const rect = dialog.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  }

  #warnIfNameless(): void {
    const label = typeof this.label === "string" ? this.label.trim() : "";
    if (!this.#warnedMissingName && !this.#hasHeading && !label) {
      this.#warnedMissingName = true;
      console.warn(
        "<san-dialog> requires an accessible name: set `heading`, slot a `heading`, or set `label` (WCAG 4.1.2).",
      );
    }
  }

  readonly #handleNativeCancel = (event: Event): void => {
    if (this.#effectiveClosedBy === "none") {
      event.preventDefault();
      return;
    }
    const proceed = this.dispatchEvent(new Event("cancel", { cancelable: event.cancelable }));
    if (!proceed) {
      event.preventDefault();
    }
  };

  readonly #handleNativeClose = (): void => {
    if (this.#ignoredNativeCloses > 0) {
      this.#ignoredNativeCloses -= 1;
      return;
    }
    if (this.#dialog?.open) {
      return;
    }
    // Closed by the platform (Escape or a backdrop light dismiss).
    this.dispatchEvent(new ToggleEvent("beforetoggle", { oldState: "open", newState: "closed" }));
    this.#afterClose(this.#focusIsInside());
  };

  readonly #handlePointerDown = (event: PointerEvent): void => {
    this.#pointerDownOnBackdrop = this.#isBackdropEvent(event);
  };

  readonly #handleDialogClick = (event: MouseEvent): void => {
    const onBackdrop = this.#pointerDownOnBackdrop && this.#isBackdropEvent(event);
    this.#pointerDownOnBackdrop = false;
    if (onBackdrop && this.#effectiveClosedBy === "any" && !supportsNativeClosedBy()) {
      this.requestClose();
    }
  };

  readonly #handleHostClick = (event: MouseEvent): void => {
    for (const node of event.composedPath()) {
      if (node === this) {
        return;
      }
      if (!(node instanceof Element) || node.getAttribute("data-dialog") !== "close") {
        continue;
      }
      if (
        node.closest("san-dialog") !== this ||
        node.matches(":disabled") ||
        node.getAttribute("aria-disabled") === "true"
      ) {
        return;
      }
      this.close(closingValue(node));
      return;
    }
  };

  readonly #handleSubmit = (event: SubmitEvent): void => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || form.closest("san-dialog") !== this) {
      return;
    }
    const submitter = event.submitter as HTMLButtonElement | HTMLInputElement | null;
    const method = submitter?.hasAttribute("formmethod") ? submitter.formMethod : form.method;
    if (method !== "dialog") {
      return;
    }
    // The native method="dialog" lookup cannot reach a <dialog> inside a shadow root.
    event.preventDefault();
    this.close(submitter ? submitter.value : undefined);
  };

  readonly #handleClose = (): void => {
    this.requestClose();
  };

  readonly #handleSlotChange = (): void => {
    this.requestUpdate();
  };

  protected override render() {
    const hasHeading = this.#hasHeading;
    const label = typeof this.label === "string" ? this.label.trim() : "";
    const heading = typeof this.heading === "string" ? this.heading : "";
    const hasFooter = this.#hasFooter;
    const closeLabel =
      typeof this.closeLabel === "string" && this.closeLabel.trim() ? this.closeLabel : "Close";
    return html`
      <dialog
        part="dialog"
        class="dialog"
        tabindex="-1"
        role=${this.alert ? "alertdialog" : nothing}
        aria-labelledby=${hasHeading ? "heading" : nothing}
        aria-label=${!hasHeading && label ? label : nothing}
        closedby=${supportsNativeClosedBy() ? this.#effectiveClosedBy : nothing}
        @cancel=${this.#handleNativeCancel}
        @close=${this.#handleNativeClose}
        @pointerdown=${this.#handlePointerDown}
        @click=${this.#handleDialogClick}
      >
        <header part="header" class="header">
          <h2 part="heading" id="heading" class="heading" ?hidden=${!hasHeading}>
            <slot name="heading" @slotchange=${this.#handleSlotChange}>${heading}</slot>
          </h2>
        </header>
        <div part="body" class=${hasFooter ? "body" : "body body--last"}>
          <slot></slot>
        </div>
        <footer part="footer" class="footer" ?hidden=${!hasFooter}>
          <slot name="footer" @slotchange=${this.#handleSlotChange}></slot>
        </footer>
        ${
          this.hideCloseButton
            ? nothing
            : html`<button
                part="close-button"
                class="close state-layer"
                type="button"
                aria-label=${closeLabel}
                @click=${this.#handleClose}
              >
                ${closeIcon}
              </button>`
        }
      </dialog>
    `;
  }
}
