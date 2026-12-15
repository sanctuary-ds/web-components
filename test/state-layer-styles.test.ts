import { css, html, LitElement } from "lit";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { hostStateLayerStyles, stateLayerStyles } from "../src/internal/state-layer.styles.js";
import { emulateMedia } from "./helpers/media.js";
import { mouseHover, mousePress, mouseReset } from "./helpers/mouse.js";

/**
 * Unit tests of the shared internal state layer, through two fixture elements: one with
 * the layer on an inner `.state-layer` element and one with the layer on `:host`.
 */

const TRANSPARENT = "rgba(0, 0, 0, 0)";

class StateLayerFixture extends LitElement {
  static override properties = { disabled: { type: Boolean, reflect: true } };
  declare disabled: boolean;
  readonly internals = this.attachInternals();

  constructor() {
    super();
    this.disabled = false;
  }

  set highlighted(value: boolean) {
    if (value) {
      this.internals.states.add("highlighted");
    } else {
      this.internals.states.delete("highlighted");
    }
  }
}

class InnerFixture extends StateLayerFixture {
  static override styles = [
    stateLayerStyles,
    css`
      .state-layer {
        position: relative;
        display: block;
        inline-size: 6rem;
        block-size: 2rem;
        color: rgb(20, 40, 160);
      }
    `,
  ];

  protected override render() {
    return html`<div class="state-layer"></div>
      <button class="state-layer native" disabled>Native</button>`;
  }
}

class HostFixture extends StateLayerFixture {
  static override styles = [
    hostStateLayerStyles,
    css`
      :host {
        position: relative;
        display: block;
        inline-size: 6rem;
        block-size: 2rem;
        color: rgb(20, 40, 160);
      }
    `,
  ];
}

customElements.define("test-state-layer-inner", InnerFixture);
customElements.define("test-state-layer-host", HostFixture);

function token(name: "hover" | "pressed", color: string): string {
  const probe = document.createElement("span");
  probe.style.color = color;
  probe.style.backgroundColor = `var(--san-state-layer-${name})`;
  document.body.append(probe);
  const value = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return value;
}

function systemColor(keyword: string): string {
  const probe = document.createElement("span");
  probe.style.cssText = `forced-color-adjust: none; color: ${keyword}`;
  document.body.append(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}

const variants = [
  {
    name: "inner .state-layer",
    tag: "test-state-layer-inner",
    layerOf: (el: StateLayerFixture) => {
      const node = el.shadowRoot?.querySelector<HTMLElement>("div.state-layer");
      if (!node) throw new Error("Expected div.state-layer");
      return node;
    },
  },
  {
    name: ":host",
    tag: "test-state-layer-host",
    layerOf: (el: StateLayerFixture) => el,
  },
] as const;

let fixture: HTMLElement;

beforeEach(async () => {
  fixture = document.createElement("div");
  fixture.style.padding = "2rem";
  document.body.append(fixture);
  await emulateMedia({ reducedMotion: "reduce" });
});

afterEach(async () => {
  await mouseReset();
  await emulateMedia({ reducedMotion: null, forcedColors: null });
  fixture.remove();
});

for (const variant of variants) {
  describe(`state layer on ${variant.name}`, () => {
    async function render(attrs = "", style = ""): Promise<StateLayerFixture> {
      fixture.innerHTML = `<${variant.tag} ${attrs} style="${style}"></${variant.tag}>`;
      const el = fixture.firstElementChild as StateLayerFixture;
      await el.updateComplete;
      return el;
    }

    const layer = (el: StateLayerFixture) =>
      getComputedStyle(variant.layerOf(el), "::before").backgroundColor;
    const color = (el: StateLayerFixture) => getComputedStyle(variant.layerOf(el)).color;

    it("paints no layer at rest", async () => {
      const el = await render();
      expect(layer(el)).toBe(TRANSPARENT);
    });

    it("paints the hover token in the current color on hover", async () => {
      const el = await render();
      await mouseHover(variant.layerOf(el));
      expect(layer(el)).toBe(token("hover", color(el)));
    });

    it("paints the hover token while :state(highlighted), without a pointer", async () => {
      const el = await render();
      el.highlighted = true;
      expect(layer(el)).toBe(token("hover", color(el)));
      el.highlighted = false;
      expect(layer(el)).toBe(TRANSPARENT);
    });

    it("paints the pressed token while pressed, over hover and highlighted", async () => {
      const el = await render();
      el.highlighted = true;
      await mousePress(variant.layerOf(el));
      expect(layer(el)).toBe(token("pressed", color(el)));
    });

    it("retints the layer through --_state-layer-color", async () => {
      const el = await render("", "--_state-layer-color: rgb(200, 0, 0)");
      await mouseHover(variant.layerOf(el));
      expect(layer(el)).toBe(token("hover", "rgb(200, 0, 0)"));
      await mousePress(variant.layerOf(el));
      expect(layer(el)).toBe(token("pressed", "rgb(200, 0, 0)"));
    });

    it("drops only the hover layer through --_state-layer-hover", async () => {
      const el = await render("", "--_state-layer-hover: transparent");
      await mouseHover(variant.layerOf(el));
      expect(layer(el)).toBe(TRANSPARENT);
      el.highlighted = true;
      expect(layer(el)).toBe(TRANSPARENT);
      await mousePress(variant.layerOf(el));
      expect(layer(el)).toBe(token("pressed", color(el)));
    });

    it("drops only the pressed layer through --_state-layer-pressed", async () => {
      const el = await render("", "--_state-layer-pressed: transparent");
      await mousePress(variant.layerOf(el));
      expect(layer(el)).toBe(TRANSPARENT);
    });

    it("never inherits the hooks from an enclosing element", async () => {
      fixture.style.cssText +=
        "--_state-layer-color: rgb(200, 0, 0); --_state-layer-hover: transparent";
      const el = await render();
      await mouseHover(variant.layerOf(el));
      expect(layer(el)).toBe(token("hover", color(el)));
    });

    it("paints no layer on a disabled host", async () => {
      const el = await render("disabled");
      el.highlighted = true;
      await mousePress(variant.layerOf(el));
      expect(layer(el)).toBe(TRANSPARENT);
    });

    it("removes the layer transition under reduced motion", async () => {
      const el = await render();
      expect(getComputedStyle(variant.layerOf(el), "::before").transitionDuration).toBe("0s");
    });

    it("hides the layer and paints highlighted with Highlight in forced colors", async () => {
      const el = await render();
      await emulateMedia({ forcedColors: "active" });
      await mouseHover(variant.layerOf(el));
      expect(getComputedStyle(variant.layerOf(el), "::before").display).toBe("none");
      el.highlighted = true;
      const target = getComputedStyle(variant.layerOf(el));
      expect(target.backgroundColor).toBe(systemColor("Highlight"));
      expect(target.color).toBe(systemColor("HighlightText"));
    });
  });
}

describe("state layer on a disabled inner native control", () => {
  it("paints no layer", async () => {
    fixture.innerHTML = `<test-state-layer-inner></test-state-layer-inner>`;
    const el = fixture.firstElementChild as StateLayerFixture;
    await el.updateComplete;
    const native = el.shadowRoot?.querySelector<HTMLElement>(".native");
    if (!native) throw new Error("Expected .native");
    await mousePress(native);
    expect(getComputedStyle(native, "::before").backgroundColor).toBe(TRANSPARENT);
  });
});

/*
 * Playwright cannot emulate `hover: none`, so hover gating is pinned structurally over the
 * CSSOM instead of behaviorally.
 */
describe("hover gating", () => {
  function flatten(
    rules: CSSRuleList,
    media?: string,
  ): { rule: CSSStyleRule; media?: string | undefined }[] {
    const out: { rule: CSSStyleRule; media?: string | undefined }[] = [];
    for (const rule of Array.from(rules)) {
      if (rule instanceof CSSMediaRule) {
        out.push(...flatten(rule.cssRules, rule.conditionText));
      } else if (rule instanceof CSSStyleRule) {
        out.push({ rule, media });
      }
    }
    return out;
  }

  for (const [name, styles] of [
    ["stateLayerStyles", stateLayerStyles],
    ["hostStateLayerStyles", hostStateLayerStyles],
  ] as const) {
    describe(name, () => {
      const rules = flatten(
        styles.styleSheet?.cssRules ?? ({ length: 0 } as unknown as CSSRuleList),
      );

      it("applies :hover only inside @media (hover: hover)", () => {
        const hover = rules.filter(({ rule }) => rule.selectorText.includes(":hover"));
        expect(hover.length).toBeGreaterThan(0);
        for (const { media } of hover) {
          expect(media).toBe("(hover: hover)");
        }
      });

      it("keeps :state(highlighted) and :active unconditional", () => {
        for (const needle of [":state(highlighted)", ":active"]) {
          const found = rules.filter(
            ({ rule }) => rule.selectorText.includes(needle) && rule.style.backgroundColor !== "",
          );
          expect(found.length).toBeGreaterThan(0);
          expect(found.some(({ media }) => media === undefined)).toBe(true);
          for (const { media } of found) {
            expect(media).not.toBe("(hover: hover)");
          }
        }
      });
    });
  }
});
