import { type CSSResultGroup, html, type PropertyDeclarations, type PropertyValues } from "lit";
import { SanctuaryElement } from "../../internal/sanctuary-element.js";
import { focusStyles } from "../../styles/focus.js";
import { resetStyles } from "../../styles/reset.js";
import type { SanRadioGroup } from "../radio-group/san-radio-group.js";
import { radioStyles } from "./san-radio.styles.js";

/** Size scale of `<san-radio>`; set by the parent `<san-radio-group>`. */
export type RadioSize = "sm" | "md" | "lg";

const supportsInternalsAria =
  typeof ElementInternals !== "undefined" && "role" in ElementInternals.prototype;

const DEFAULT_VALUE = "on";

// Converters only run for attribute changes. Programmatic assignment of `null`/`undefined`
// bypasses them, so the `?? "on"` guard in `value` readers is intentional.
const valueOrDefault = {
  fromAttribute: (value: string | null): string => value ?? DEFAULT_VALUE,
};

/**
 * Single option of a `<san-radio-group>`.
 *
 * Not form-associated: the parent `<san-radio-group>` owns `name`, `value`,
 * validation, the submitted form entry, roving focus, and checked state.
 * A `<san-radio>` outside a `<san-radio-group>` is not supported.
 *
 * Like native radios, `value` defaults to `"on"`. A radio without a `value` attribute logs one
 * `console.warn`, since value-less radios of a group share `"on"` and only the first is an option.
 *
 * @tagname san-radio
 * @summary Glazed radio option driven by its parent `<san-radio-group>`.
 *
 * @slot - Label content (accessible name of the radio).
 *
 * @csspart control - Inline row wrapping the box and label.
 * @csspart box - Container sizing the circle and its minimum hit target.
 * @csspart indicator - Dot rendered inside the circle while checked.
 * @csspart label - Label text container.
 *
 * @cssprop [--san-radio-size=var(--san-size-icon-md)] - Circle size (`--san-size-icon-sm` on `sm`, `--san-size-icon-lg` on `lg`).
 * @cssprop [--san-radio-target-size=var(--san-size-control-xs)] - Minimum in-flow hit target around the circle; raise to var(--san-size-target-min) for touch-first layouts.
 * @cssprop [--san-radio-gap=var(--san-space-2)] - Gap between circle and label text.
 * @cssprop [--san-radio-bg=var(--san-surface)] - Unchecked circle background.
 * @cssprop [--san-radio-border=var(--san-border-strong)] - Unchecked circle border color.
 * @cssprop [--san-radio-border-hover=var(--san-text-muted)] - Unchecked circle border color on hover.
 * @cssprop [--san-radio-checked-bg=var(--san-glaze-bg)] - Checked circle fill.
 * @cssprop [--san-radio-checked-bg-hover=var(--san-glaze-bg-hover)] - Checked circle fill on hover.
 * @cssprop [--san-radio-checked-border=var(--san-radio-checked-bg)] - Checked circle border color.
 * @cssprop [--san-radio-checked-fg=var(--san-glaze-fg)] - Checked dot color.
 * @cssprop [--san-radio-label-font=var(--san-type-body-md)] - Typography shorthand for the label text.
 * @cssprop [--san-radio-label-color=var(--san-text)] - Label text color.
 */
export class SanRadio extends SanctuaryElement {
  static override styles: CSSResultGroup = [resetStyles, focusStyles, radioStyles];

  static override properties: PropertyDeclarations = {
    value: { type: String, converter: valueOrDefault },
    checked: { type: Boolean, attribute: false },
    disabled: { type: Boolean, reflect: true },
    size: { type: String, reflect: true },
  };

  /** Value the parent group adopts when this radio is selected. Defaults to `"on"`, like native radios. */
  declare value: string;

  /** Whether this radio is the selected option. Owned by the parent `<san-radio-group>`. */
  declare checked: boolean;

  /** Disables this option; the parent group skips it for selection and keyboard focus. */
  declare disabled: boolean;

  /** Size preset controlling circle size and label typography. Set by the parent group. */
  declare size: RadioSize;

  constructor() {
    super();
    this.value = DEFAULT_VALUE;
    this.checked = false;
    this.disabled = false;
    this.size = "md";
  }

  /**
   * Whether the radio is unavailable: its own `disabled`, or its parent group is
   * disabled (including through an ancestor `<fieldset disabled>`).
   */
  get effectivelyDisabled(): boolean {
    if (this.disabled) {
      return true;
    }
    const group = this.#group;
    return Boolean(group && (group.hasAttribute("disabled") || group.matches(":disabled")));
  }

  get #group(): SanRadioGroup | null {
    return this.parentElement?.closest<SanRadioGroup>("san-radio-group") ?? null;
  }

  protected override willUpdate(changedProperties: PropertyValues<this>): void {
    super.willUpdate(changedProperties);
    const disabled = this.effectivelyDisabled;
    this.setCustomState("checked", Boolean(this.checked));
    this.setCustomState("disabled", disabled);
    this.#syncSemantics(disabled);
  }

  protected override firstUpdated(changedProperties: PropertyValues<this>): void {
    super.firstUpdated(changedProperties);
    // A programmatic `value` (set before the first update) counts as explicit.
    if (!this.hasAttribute("value") && this.value === DEFAULT_VALUE) {
      console.warn(
        '<san-radio> has no `value` attribute, so it defaults to "on". Radios without a value share "on" and only the first one in a group is an option; set a distinct `value` on each radio.',
      );
    }
  }

  protected override updated(changedProperties: PropertyValues<this>): void {
    super.updated(changedProperties);
    // Selection, tab stop, and validity depend on option values and availability.
    // The first update also reports `value`/`disabled` (set in the constructor), which is
    // intended: a radio added or upgraded later must be picked up by its group.
    // This cannot loop: the group only writes `checked`, `size`, and `tabindex` back, none
    // of which is a trigger here, so the radio's follow-up update does not notify the group.
    // `requestUpdate?.()` also covers a group element that is not upgraded yet.
    if (changedProperties.has("value") || changedProperties.has("disabled")) {
      this.#group?.requestUpdate?.();
    }
  }

  #syncSemantics(disabled: boolean): void {
    const checked = this.checked ? "true" : "false";
    if (supportsInternalsAria && this.internals) {
      this.internals.role = "radio";
      this.internals.ariaChecked = checked;
      this.internals.ariaDisabled = disabled ? "true" : null;
      return;
    }

    if (!this.hasAttribute("role")) {
      this.setAttribute("role", "radio");
    }
    this.setAttribute("aria-checked", checked);
    if (disabled) {
      this.setAttribute("aria-disabled", "true");
    } else {
      this.removeAttribute("aria-disabled");
    }
  }

  protected override render() {
    return html`
      <span class="row" part="control">
        <span class="box" part="box" aria-hidden="true">
          <span class="circle"></span>
          <span class="indicator" part="indicator"></span>
        </span>
        <span class="label" part="label"><slot></slot></span>
      </span>
    `;
  }
}
