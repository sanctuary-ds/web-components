import { html, LitElement } from "lit";
import { afterEach, describe, expect, it } from "vitest";
import { AnchorPositionController } from "../src/internal/overlay/anchor-position-controller.js";
import { overlaySupport } from "../src/internal/overlay/support.js";
import { panelItemStyles, panelStyles } from "../src/internal/panel.styles.js";
import { emulateMedia } from "./helpers/media.js";

const SUPPORT = { ...overlaySupport };

/** Fixture: an inner `.panel` popover anchored to a trigger of the same shadow root. */
class PanelTestHost extends LitElement {
  static override styles = panelStyles;

  readonly #internals = this.attachInternals();

  readonly position = new AnchorPositionController(this, {
    prefix: "panel-test",
    element: () => this.panel,
    setState: (name, active) => {
      if (active) {
        this.#internals.states.add(name);
      } else {
        this.#internals.states.delete(name);
      }
    },
  });

  get panel(): HTMLElement {
    return this.renderRoot.querySelector(".panel") as HTMLElement;
  }

  get trigger(): HTMLElement {
    return this.renderRoot.querySelector("button") as HTMLElement;
  }

  open(): void {
    this.position.attach(this.trigger, "bottom", "start");
    this.panel.showPopover();
    this.position.update();
  }

  protected override render() {
    return html`
      <button style="margin: 0 0 0 120px">Trigger</button>
      <div class="panel" popover="manual"><slot></slot></div>
    `;
  }
}

class PanelTestItem extends LitElement {
  static override styles = panelItemStyles;

  protected override render() {
    return html`<slot name="start"></slot><span class="label"><slot></slot></span>`;
  }
}

customElements.define("panel-test-host", PanelTestHost);
customElements.define("panel-test-item", PanelTestItem);

async function render(markup = "Option"): Promise<PanelTestHost> {
  const wrapper = document.createElement("div");
  wrapper.style.padding = "40px";
  wrapper.innerHTML = `
    <panel-test-host><panel-test-item>${markup}</panel-test-item></panel-test-host>
    <div id="probe" style="
      background: var(--san-surface-raised-2);
      border: 1px solid var(--san-border-subtle);
      border-radius: var(--san-radius-md);
      box-shadow: var(--san-elevation-3);
      padding: var(--san-space-1);
      margin-top: var(--san-space-1);
      min-block-size: var(--san-size-control-md);
    "></div>
  `;
  document.body.append(wrapper);
  const host = wrapper.querySelector("panel-test-host") as PanelTestHost;
  await host.updateComplete;
  return host;
}

function probe(): CSSStyleDeclaration {
  return getComputedStyle(document.getElementById("probe") as HTMLElement);
}

afterEach(async () => {
  Object.assign(overlaySupport, SUPPORT);
  await emulateMedia({ forcedColors: null, reducedMotion: null });
  document.body.replaceChildren();
});

describe("panelStyles on an inner popover", () => {
  it("paints the raised surface from system tokens by default", async () => {
    const host = await render();
    host.open();
    const style = getComputedStyle(host.panel);
    const expected = probe();

    expect(style.backgroundColor).toBe(expected.backgroundColor);
    expect(style.borderTopColor).toBe(expected.borderTopColor);
    expect(style.borderTopStyle).toBe("solid");
    expect(style.borderTopLeftRadius).toBe(expected.borderTopLeftRadius);
    expect(style.boxShadow).toBe(expected.boxShadow);
    expect(style.paddingTop).toBe(expected.paddingTop);
    expect(style.overflowY).toBe("auto");
    expect(style.minInlineSize).toBe("160px");
    expect(style.maxInlineSize).toBe("320px");
    expect(style.maxBlockSize).toBe("384px");
  });

  it("reads the private hooks set by the component", async () => {
    const host = await render();
    host.style.setProperty("--_panel-surface", "rgb(1, 2, 3)");
    host.style.setProperty("--_panel-elevation", "none");
    host.style.setProperty("--_panel-border-color", "rgb(4, 5, 6)");
    host.style.setProperty("--_panel-radius", "3px");
    host.style.setProperty("--_panel-padding", "7px");
    host.style.setProperty("--_panel-min-width", "50px");
    host.style.setProperty("--_panel-max-width", "90px");
    host.style.setProperty("--_panel-max-height", "60px");
    host.open();
    const style = getComputedStyle(host.panel);

    expect(style.backgroundColor).toBe("rgb(1, 2, 3)");
    expect(style.boxShadow).toBe("none");
    expect(style.borderTopColor).toBe("rgb(4, 5, 6)");
    expect(style.borderTopLeftRadius).toBe("3px");
    expect(style.paddingTop).toBe("7px");
    expect(style.minInlineSize).toBe("50px");
    expect(style.maxInlineSize).toBe("90px");
    expect(style.maxBlockSize).toBe("60px");
  });

  it("leaves the gap on the side facing the trigger in the JS fallback", async () => {
    overlaySupport.anchorPositioning = false;
    const host = await render();
    host.open();
    const style = getComputedStyle(host.panel);

    expect(style.marginTop).toBe(probe().marginTop);
    expect(style.marginBottom).toBe("0px");
    expect(host.panel.getBoundingClientRect().left).toBe(host.trigger.getBoundingClientRect().left);

    host.style.setProperty("--_panel-offset", "9px");
    expect(getComputedStyle(host.panel).marginTop).toBe("9px");
  });

  it.skipIf(!SUPPORT.anchorPositioning)(
    "uses position-area with CSS Anchor Positioning",
    async () => {
      const host = await render();
      host.open();
      const style = getComputedStyle(host.panel);

      expect(style.getPropertyValue("position-area")).toBe("span-right bottom");
      expect(style.marginTop).toBe(probe().marginTop);
      expect(host.panel.getBoundingClientRect().left).toBe(
        host.trigger.getBoundingClientRect().left,
      );
    },
  );

  it("uses system colors in forced-colors mode", async () => {
    const host = await render();
    host.open();
    await emulateMedia({ forcedColors: "active" });
    const style = getComputedStyle(host.panel);

    expect(style.boxShadow).toBe("none");
    expect(style.borderTopStyle).toBe("solid");
  });

  it("drops the fade under reduced motion", async () => {
    const host = await render();
    await emulateMedia({ reducedMotion: "reduce" });
    host.open();

    expect(getComputedStyle(host.panel).transitionProperty).toBe("none");
    expect(getComputedStyle(host.panel).opacity).toBe("1");
  });
});

describe("panelItemStyles", () => {
  it("lays out the item from tokens and reads its private hooks", async () => {
    const host = await render('<svg slot="start" viewBox="0 0 1 1"></svg>Option');
    const item = host.querySelector("panel-test-item") as PanelTestItem;
    await item.updateComplete;
    const icon = item.querySelector("svg") as SVGElement;

    expect(getComputedStyle(item).display).toBe("flex");
    expect(getComputedStyle(item).minBlockSize).toBe(probe().minBlockSize);
    expect(getComputedStyle(icon).inlineSize).toBe("16px");

    item.style.setProperty("--_panel-item-height", "50px");
    item.style.setProperty("--_panel-item-radius", "2px");
    item.style.setProperty("--_panel-item-icon-size", "20px");
    expect(getComputedStyle(item).minBlockSize).toBe("50px");
    expect(getComputedStyle(item).borderTopLeftRadius).toBe("2px");
    expect(getComputedStyle(icon).inlineSize).toBe("20px");
  });
});
