import {
  type CSSResultGroup,
  html,
  nothing,
  type PropertyDeclarations,
  type PropertyValues,
} from "lit";
import { RovingFocusController } from "../../internal/roving-focus-controller.js";
import { SanctuaryElement } from "../../internal/sanctuary-element.js";
import { ensureId } from "../../internal/unique-id.js";
import { resetStyles } from "../../styles/reset.js";
import { SanTab } from "../tab/san-tab.js";
import { SanTabPanel } from "../tab-panel/san-tab-panel.js";
import { tabsStyles } from "./san-tabs.styles.js";

/** When a focused tab becomes selected: on arrow-key focus (`automatic`) or on `Enter`/`Space` (`manual`). */
export type TabsActivation = "automatic" | "manual";

/** Tablist layout and arrow-key axis of `<san-tabs>`. */
export type TabsOrientation = "horizontal" | "vertical";

/** Size preset of `<san-tabs>`. */
export type TabsSize = "sm" | "md" | "lg";

/**
 * Tabs following the WAI-ARIA APG Tabs pattern. `<san-tab slot="tab">` children form the
 * tablist and each one controls the `<san-tab-panel>` with the same `value`.
 *
 * Arrow keys move between enabled tabs (with wrap-around, `Home`/`End`, and RTL-aware
 * left/right). With `activation="automatic"` (default) focusing a tab selects it; with
 * `activation="manual"` arrows only move focus and `Enter`/`Space` select. The selected
 * tab is the single tab stop; inactive panels are `hidden`.
 *
 * @tagname san-tabs
 * @summary Accessible tabs with automatic or manual activation, linking tabs to panels by `value`.
 *
 * @slot tab - `<san-tab>` elements forming the tablist.
 * @slot - `<san-tab-panel>` elements.
 *
 * @csspart tablist - Container with `role="tablist"` wrapping the tabs.
 * @csspart panels - Container wrapping the panels.
 *
 * @fires change - Dispatched when user interaction selects a different tab. Read `value` for the new selection.
 *
 * @cssprop [--san-tabs-indicator-color=var(--san-accent)] - Active-tab indicator color.
 * @cssprop [--san-tabs-indicator-thickness=var(--san-border-width-md)] - Active-tab indicator thickness.
 * @cssprop [--san-tabs-divider-color=var(--san-border-subtle)] - Line separating the tablist from the panels.
 * @cssprop [--san-tabs-gap=var(--san-space-1)] - Space between tabs.
 */
export class SanTabs extends SanctuaryElement {
  static override styles: CSSResultGroup = [resetStyles, tabsStyles];

  static override properties: PropertyDeclarations = {
    value: { type: String, reflect: true },
    activation: { type: String, reflect: true },
    orientation: { type: String, reflect: true },
    size: { type: String, reflect: true },
    label: { type: String },
  };

  /**
   * `value` of the selected tab. Falls back to the first enabled tab when it matches no
   * enabled tab. Setting it programmatically does not dispatch `change`.
   */
  declare value: string;

  /** Whether arrow-key focus selects (`"automatic"`) or `Enter`/`Space` is required (`"manual"`). */
  declare activation: TabsActivation;

  /** Tablist layout and arrow-key axis; `"vertical"` places the tablist on the inline-start side. */
  declare orientation: TabsOrientation;

  /** Tab size preset. */
  declare size: TabsSize;

  /** Accessible name of the tablist. Required. */
  declare label: string;

  readonly #observer = new MutationObserver((records) => {
    if (records.some((record) => record.target !== this)) {
      this.requestUpdate();
    }
  });
  readonly #warned = new WeakSet<Element>();
  #warnedMissingLabel = false;
  #awaitingDefinitions = false;

  constructor() {
    super();
    this.value = "";
    this.activation = "automatic";
    this.orientation = "horizontal";
    this.size = "md";
    this.label = "";
    new RovingFocusController<SanTab>(this, {
      getItems: () => this.#getTabs().filter((tab) => !tab.disabled),
      findItem: (event) => this.#findTab(event),
      orientation: () => (this.orientation === "vertical" ? "vertical" : "horizontal"),
      homeEnd: true,
      onNavigate: (tab) => {
        if (this.activation !== "manual") {
          this.#selectByUser(tab);
        }
      },
    });
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#observer.observe(this, {
      subtree: true,
      attributes: true,
      attributeFilter: ["value", "disabled", "slot"],
    });
    this.addEventListener("click", this.#handleClick);
    this.addEventListener("keydown", this.#handleKeyDown);
  }

  override disconnectedCallback(): void {
    this.#observer.disconnect();
    this.removeEventListener("click", this.#handleClick);
    this.removeEventListener("keydown", this.#handleKeyDown);
    super.disconnectedCallback();
  }

  /** Focuses the selected tab (or the first enabled one). */
  override focus(options?: FocusOptions): void {
    const tabs = this.#getTabs();
    const target = tabs.find((tab) => tab.selected) ?? tabs.find((tab) => !tab.disabled);
    if (target) {
      target.focus(options);
    } else {
      super.focus(options);
    }
  }

  protected override willUpdate(_changed: PropertyValues<this>): void {
    this.#sync();
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.#warnIfUnlabelled();
  }

  #getTabs(): SanTab[] {
    return Array.from(this.children).filter(
      (child): child is SanTab => child instanceof SanTab && child.slot === "tab",
    );
  }

  #getPanels(): SanTabPanel[] {
    return Array.from(this.children).filter(
      (child): child is SanTabPanel => child instanceof SanTabPanel && child.slot === "",
    );
  }

  #findTab(event: Event): SanTab | null {
    const tabs = this.#getTabs();
    for (const node of event.composedPath()) {
      if (node === this) {
        break;
      }
      if (node instanceof SanTab && tabs.includes(node)) {
        return node;
      }
    }
    return null;
  }

  /** Re-syncs once the child elements upgrade when they were parsed before registration. */
  #resyncWhenDefined(): void {
    if (this.#awaitingDefinitions) {
      return;
    }
    const pending = Array.from(this.children).some((child) => {
      const tag = child.localName;
      return (tag === "san-tab" || tag === "san-tab-panel") && !customElements.get(tag);
    });
    if (!pending) {
      return;
    }
    this.#awaitingDefinitions = true;
    void Promise.all([
      customElements.whenDefined("san-tab"),
      customElements.whenDefined("san-tab-panel"),
    ]).then(() => {
      this.#awaitingDefinitions = false;
      this.requestUpdate();
    });
  }

  #sync(): void {
    this.#resyncWhenDefined();
    const tabs = this.#getTabs();
    const panels = this.#getPanels();

    const panelsByValue = new Map<string, SanTabPanel>();
    for (const panel of panels) {
      if (!panel.value) {
        this.#warnOnce(
          panel,
          "<san-tab-panel> requires a non-empty `value` matching a <san-tab> inside <san-tabs>.",
        );
      } else if (!panelsByValue.has(panel.value)) {
        panelsByValue.set(panel.value, panel);
      }
    }

    const enabled = tabs.filter((tab) => !tab.disabled && tab.value);
    const selected = enabled.find((tab) => tab.value === this.value) ?? enabled[0] ?? null;
    const nextValue = selected?.value ?? "";
    if (this.value !== nextValue) {
      this.value = nextValue;
    }

    const linkedPanels = new Set<SanTabPanel>();
    const tabValues = new Set<string>();
    for (const tab of tabs) {
      const isSelected = tab === selected;
      tab.selected = isSelected;
      tab.tabIndex = isSelected ? 0 : -1;

      if (!tab.value) {
        this.#warnOnce(
          tab,
          "<san-tab> requires a non-empty `value` matching a <san-tab-panel> inside <san-tabs>.",
        );
        tab.removeAttribute("aria-controls");
        continue;
      }
      tabValues.add(tab.value);
      const panel = panelsByValue.get(tab.value);
      if (!panel || linkedPanels.has(panel)) {
        this.#warnOnce(
          tab,
          `<san-tabs>: no <san-tab-panel value="${tab.value}"> for <san-tab value="${tab.value}">.`,
        );
        tab.removeAttribute("aria-controls");
        continue;
      }
      linkedPanels.add(panel);
      tab.setAttribute("aria-controls", ensureId(panel, "san-tab-panel"));
      panel.setAttribute("aria-labelledby", ensureId(tab, "san-tab"));
    }

    for (const panel of panels) {
      const linked = linkedPanels.has(panel);
      if (!linked) {
        panel.removeAttribute("aria-labelledby");
        if (panel.value && !tabValues.has(panel.value)) {
          this.#warnOnce(
            panel,
            `<san-tabs>: no <san-tab value="${panel.value}"> for <san-tab-panel value="${panel.value}">.`,
          );
        }
      }
      const active = linked && selected !== null && panel.value === selected.value;
      panel.hidden = !active;
      if (active) {
        panel.tabIndex = 0;
      } else {
        panel.removeAttribute("tabindex");
      }
    }
  }

  #selectByUser(tab: SanTab): void {
    if (tab.disabled || !tab.value || tab.value === this.value) {
      return;
    }
    this.value = tab.value;
    this.#sync();
    this.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
  }

  #warnOnce(element: Element, message: string): void {
    if (!this.#warned.has(element)) {
      this.#warned.add(element);
      console.warn(message);
    }
  }

  #warnIfUnlabelled(): void {
    if (!this.#warnedMissingLabel && !(typeof this.label === "string" && this.label.trim())) {
      this.#warnedMissingLabel = true;
      console.warn("<san-tabs> requires a non-empty `label` naming its tablist (WCAG 4.1.2).");
    }
  }

  readonly #handleClick = (event: MouseEvent): void => {
    const tab = this.#findTab(event);
    if (tab) {
      this.#selectByUser(tab);
    }
  };

  readonly #handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }
    const tab = this.#findTab(event);
    if (!tab) {
      return;
    }
    event.preventDefault();
    this.#selectByUser(tab);
  };

  readonly #handleSlotChange = (): void => {
    this.requestUpdate();
  };

  protected override render() {
    const label = typeof this.label === "string" ? this.label.trim() : "";
    return html`
      <div
        part="tablist"
        class="tablist"
        role="tablist"
        aria-orientation=${this.orientation === "vertical" ? "vertical" : "horizontal"}
        aria-label=${label || nothing}
      >
        <slot name="tab" @slotchange=${this.#handleSlotChange}></slot>
      </div>
      <div part="panels" class="panels">
        <slot @slotchange=${this.#handleSlotChange}></slot>
      </div>
    `;
  }
}
