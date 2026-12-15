import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import "../src/components/tabs/register.js";
import { SanTab } from "../src/components/tab/index.js";
import { SanTabPanel } from "../src/components/tab-panel/index.js";
import { SanTabs } from "../src/components/tabs/index.js";
import {
  SanTab as RootSanTab,
  SanTabPanel as RootSanTabPanel,
  SanTabs as RootSanTabs,
} from "../src/index.js";
import { expectAccessible } from "./helpers/a11y.js";
import { axNodes } from "./helpers/ax.js";
import { emulateMedia } from "./helpers/media.js";

const BASIC = `
  <san-tabs label="Project settings">
    <san-tab slot="tab" value="general">General</san-tab>
    <san-tab slot="tab" value="members">Members</san-tab>
    <san-tab slot="tab" value="billing">Billing</san-tab>
    <san-tab-panel value="general">General panel</san-tab-panel>
    <san-tab-panel value="members">Members panel</san-tab-panel>
    <san-tab-panel value="billing">Billing panel</san-tab-panel>
  </san-tabs>
`;

const WITH_DISABLED = `
  <san-tabs label="Project settings">
    <san-tab slot="tab" value="general">General</san-tab>
    <san-tab slot="tab" value="members" disabled>Members</san-tab>
    <san-tab slot="tab" value="billing">Billing</san-tab>
    <san-tab-panel value="general">General panel</san-tab-panel>
    <san-tab-panel value="members">Members panel</san-tab-panel>
    <san-tab-panel value="billing">Billing panel</san-tab-panel>
  </san-tabs>
`;

async function render(markup: string, attrs: Record<string, string> = {}): Promise<SanTabs> {
  const wrapper = document.createElement("div");
  wrapper.innerHTML = markup.trim();
  const tabs = wrapper.firstElementChild as SanTabs;
  for (const [name, value] of Object.entries(attrs)) {
    tabs.setAttribute(name, value);
  }
  document.body.append(tabs);
  await flush(tabs);
  return tabs;
}

async function flush(tabs: SanTabs): Promise<void> {
  await tabs.updateComplete;
  await Promise.all(
    [...tabs.querySelectorAll<SanTab | SanTabPanel>("san-tab, san-tab-panel")].map(
      (el) => el.updateComplete,
    ),
  );
  // Let slotchange / mutation observer callbacks settle.
  await new Promise((resolve) => setTimeout(resolve, 0));
  await tabs.updateComplete;
}

function tabsOf(tabs: SanTabs): SanTab[] {
  return [...tabs.querySelectorAll<SanTab>("san-tab")];
}

function panelsOf(tabs: SanTabs): SanTabPanel[] {
  return [...tabs.querySelectorAll<SanTabPanel>("san-tab-panel")];
}

function at<T>(items: readonly T[], index: number): T {
  const item = items[index];
  if (!item) {
    throw new Error(`Expected item at index ${index}`);
  }
  return item;
}

function visiblePanelValues(tabs: SanTabs): string[] {
  return panelsOf(tabs)
    .filter((panel) => !panel.hidden)
    .map((panel) => panel.value);
}

function countChanges(tabs: SanTabs): { count: number } {
  const counter = { count: 0 };
  tabs.addEventListener("change", () => {
    counter.count += 1;
  });
  return counter;
}

describe("<san-tabs>", () => {
  beforeEach(() => {
    document.body.style.background = "var(--san-surface)";
    document.body.style.color = "var(--san-text)";
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = "";
    document.body.style.removeProperty("background");
    document.body.style.removeProperty("color");
    document.documentElement.removeAttribute("dir");
  });

  it("exports the three classes from root and subpaths and registers their tags", () => {
    expect(RootSanTabs).toBe(SanTabs);
    expect(RootSanTab).toBe(SanTab);
    expect(RootSanTabPanel).toBe(SanTabPanel);
    expect(customElements.get("san-tabs")).toBe(SanTabs);
    expect(customElements.get("san-tab")).toBe(SanTab);
    expect(customElements.get("san-tab-panel")).toBe(SanTabPanel);
  });

  it("defaults to automatic activation, horizontal orientation, md size and the first tab", async () => {
    const tabs = await render(BASIC);
    expect(tabs.activation).toBe("automatic");
    expect(tabs.orientation).toBe("horizontal");
    expect(tabs.size).toBe("md");
    expect(tabs.value).toBe("general");
    expect(tabsOf(tabs).map((tab) => tab.selected)).toEqual([true, false, false]);
    expect(visiblePanelValues(tabs)).toEqual(["general"]);
  });

  it("selects the tab and panel matching the value attribute", async () => {
    const tabs = await render(BASIC, { value: "members" });
    expect(tabsOf(tabs).map((tab) => tab.selected)).toEqual([false, true, false]);
    expect(visiblePanelValues(tabs)).toEqual(["members"]);
    expect(tabs.getAttribute("value")).toBe("members");
  });

  it("links each tab and panel by id references and gives the active panel tabindex 0", async () => {
    const tabs = await render(BASIC, { value: "members" });
    const tabEls = tabsOf(tabs);
    const panels = panelsOf(tabs);
    tabEls.forEach((tab, index) => {
      const panel = at(panels, index);
      expect(tab.id).not.toBe("");
      expect(panel.id).not.toBe("");
      expect(tab.getAttribute("aria-controls")).toBe(panel.id);
      expect(panel.getAttribute("aria-labelledby")).toBe(tab.id);
    });
    expect(panels.map((panel) => panel.getAttribute("tabindex"))).toEqual([null, "0", null]);
  });

  it("keeps author-provided ids", async () => {
    const tabs = await render(`
      <san-tabs label="Docs">
        <san-tab slot="tab" value="a" id="my-tab">A</san-tab>
        <san-tab-panel value="a" id="my-panel">A panel</san-tab-panel>
      </san-tabs>
    `);
    const tab = at(tabsOf(tabs), 0);
    expect(tab.id).toBe("my-tab");
    expect(tab.getAttribute("aria-controls")).toBe("my-panel");
    expect(at(panelsOf(tabs), 0).getAttribute("aria-labelledby")).toBe("my-tab");
  });

  it("exposes tablist, tab and tabpanel semantics in the accessibility tree", async () => {
    await render(WITH_DISABLED, { value: "billing" });
    const nodes = await axNodes(["tablist", "tab", "tabpanel"]);
    const byRole = (role: string) => nodes.filter((node) => node.role === role);
    expect(byRole("tablist")).toEqual([
      {
        role: "tablist",
        name: "Project settings",
        description: "",
        selected: null,
        disabled: false,
        orientation: "horizontal",
      },
    ]);
    expect(byRole("tab")).toEqual([
      {
        role: "tab",
        name: "General",
        description: "",
        selected: "false",
        disabled: false,
        orientation: null,
      },
      {
        role: "tab",
        name: "Members",
        description: "",
        selected: "false",
        disabled: true,
        orientation: null,
      },
      {
        role: "tab",
        name: "Billing",
        description: "",
        selected: "true",
        disabled: false,
        orientation: null,
      },
    ]);
    // Hidden panels are not exposed; the active one is named by its tab.
    expect(byRole("tabpanel")).toEqual([
      {
        role: "tabpanel",
        name: "Billing",
        description: "",
        selected: null,
        disabled: false,
        orientation: null,
      },
    ]);
  });

  it("exposes vertical orientation on the tablist", async () => {
    await render(BASIC, { orientation: "vertical" });
    const [tablist] = await axNodes(["tablist"]);
    expect(tablist?.orientation).toBe("vertical");
  });

  it("puts the only tab stop on the selected tab", async () => {
    const tabs = await render(BASIC, { value: "members" });
    expect(tabsOf(tabs).map((tab) => tab.tabIndex)).toEqual([-1, 0, -1]);

    const before = document.createElement("button");
    before.textContent = "before";
    document.body.prepend(before);
    before.focus();
    await userEvent.tab();
    expect(document.activeElement).toBe(at(tabsOf(tabs), 1));
    await userEvent.tab();
    expect(document.activeElement).toBe(at(panelsOf(tabs), 1));
  });

  it("falls back to the first enabled tab when value is missing or disabled, without change", async () => {
    const tabs = await render(WITH_DISABLED, { value: "members" });
    const changes = countChanges(tabs);
    expect(tabs.value).toBe("general");
    expect(visiblePanelValues(tabs)).toEqual(["general"]);

    tabs.value = "nope";
    await flush(tabs);
    expect(tabs.value).toBe("general");
    expect(changes.count).toBe(0);
  });

  it("falls back when the selected tab becomes disabled or is removed", async () => {
    const tabs = await render(BASIC, { value: "members" });
    at(tabsOf(tabs), 1).disabled = true;
    await flush(tabs);
    expect(tabs.value).toBe("general");

    tabs.value = "billing";
    await flush(tabs);
    at(tabsOf(tabs), 2).remove();
    await flush(tabs);
    expect(tabs.value).toBe("general");
    expect(visiblePanelValues(tabs)).toEqual(["general"]);
  });

  it("links tabs and panels added later", async () => {
    const tabs = await render(BASIC);
    const tab = document.createElement("san-tab");
    tab.slot = "tab";
    tab.value = "audit";
    tab.textContent = "Audit";
    const panel = document.createElement("san-tab-panel");
    panel.value = "audit";
    panel.textContent = "Audit panel";
    tabs.append(tab, panel);
    await flush(tabs);

    expect(tab.getAttribute("aria-controls")).toBe(panel.id);
    expect(panel.hidden).toBe(true);
    tabs.value = "audit";
    await flush(tabs);
    expect(visiblePanelValues(tabs)).toEqual(["audit"]);
  });

  it("selects on click and dispatches one bubbling composed change", async () => {
    const tabs = await render(BASIC);
    const events: Event[] = [];
    tabs.addEventListener("change", (event) => events.push(event));

    await userEvent.click(at(tabsOf(tabs), 2));
    await flush(tabs);

    expect(tabs.value).toBe("billing");
    expect(visiblePanelValues(tabs)).toEqual(["billing"]);
    expect(events).toHaveLength(1);
    expect(events[0]).not.toBeInstanceOf(CustomEvent);
    expect(events[0]?.bubbles).toBe(true);
    expect(events[0]?.composed).toBe(true);

    await userEvent.click(at(tabsOf(tabs), 2));
    expect(events).toHaveLength(1);
  });

  it("ignores clicks on disabled tabs", async () => {
    const tabs = await render(WITH_DISABLED);
    const changes = countChanges(tabs);
    await userEvent.click(at(tabsOf(tabs), 1), { force: true });
    await flush(tabs);
    expect(tabs.value).toBe("general");
    expect(changes.count).toBe(0);
  });

  it("does not dispatch change for programmatic value changes", async () => {
    const tabs = await render(BASIC);
    const changes = countChanges(tabs);
    tabs.value = "billing";
    await flush(tabs);
    expect(visiblePanelValues(tabs)).toEqual(["billing"]);
    expect(tabsOf(tabs).map((tab) => tab.tabIndex)).toEqual([-1, -1, 0]);
    expect(changes.count).toBe(0);
  });

  it("automatic activation selects on arrows with wrap, Home/End, skipping disabled tabs", async () => {
    const tabs = await render(WITH_DISABLED);
    const changes = countChanges(tabs);
    const [general, , billing] = tabsOf(tabs);
    general?.focus();

    await userEvent.keyboard("{ArrowRight}");
    await flush(tabs);
    expect(document.activeElement).toBe(billing);
    expect(tabs.value).toBe("billing");

    await userEvent.keyboard("{ArrowRight}");
    await flush(tabs);
    expect(document.activeElement).toBe(general);
    expect(tabs.value).toBe("general");

    await userEvent.keyboard("{End}");
    await flush(tabs);
    expect(tabs.value).toBe("billing");
    await userEvent.keyboard("{Home}");
    await flush(tabs);
    expect(tabs.value).toBe("general");

    await userEvent.keyboard("{ArrowDown}");
    await flush(tabs);
    expect(tabs.value).toBe("general");
    expect(changes.count).toBe(4);
  });

  it("manual activation moves focus with arrows and selects with Enter or Space", async () => {
    const tabs = await render(BASIC, { activation: "manual" });
    const changes = countChanges(tabs);
    const [general, members, billing] = tabsOf(tabs);
    general?.focus();

    await userEvent.keyboard("{ArrowRight}");
    await flush(tabs);
    expect(document.activeElement).toBe(members);
    expect(tabs.value).toBe("general");
    expect(changes.count).toBe(0);

    await userEvent.keyboard("{Enter}");
    await flush(tabs);
    expect(tabs.value).toBe("members");

    await userEvent.keyboard("{ArrowRight}");
    await userEvent.keyboard(" ");
    await flush(tabs);
    expect(document.activeElement).toBe(billing);
    expect(tabs.value).toBe("billing");
    expect(changes.count).toBe(2);
  });

  it("vertical orientation navigates with Up/Down and ignores Left/Right", async () => {
    const tabs = await render(BASIC, { orientation: "vertical" });
    at(tabsOf(tabs), 0).focus();
    await userEvent.keyboard("{ArrowRight}");
    await flush(tabs);
    expect(tabs.value).toBe("general");
    await userEvent.keyboard("{ArrowDown}");
    await flush(tabs);
    expect(tabs.value).toBe("members");
    await userEvent.keyboard("{ArrowUp}");
    await flush(tabs);
    expect(tabs.value).toBe("general");
  });

  it("flips Left/Right under RTL", async () => {
    document.documentElement.setAttribute("dir", "rtl");
    const tabs = await render(BASIC);
    at(tabsOf(tabs), 0).focus();
    await userEvent.keyboard("{ArrowLeft}");
    await flush(tabs);
    expect(tabs.value).toBe("members");
  });

  it("focus() moves focus to the selected tab", async () => {
    const tabs = await render(BASIC, { value: "billing" });
    tabs.focus();
    expect(document.activeElement).toBe(at(tabsOf(tabs), 2));
  });

  it("warns once when a tab or panel has no value or no matching pair", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const tabs = await render(`
      <san-tabs label="Docs">
        <san-tab slot="tab" value="a">A</san-tab>
        <san-tab slot="tab">No value</san-tab>
        <san-tab slot="tab" value="orphan">Orphan</san-tab>
        <san-tab-panel value="a">A panel</san-tab-panel>
        <san-tab-panel value="lonely">Lonely panel</san-tab-panel>
      </san-tabs>
    `);
    tabs.value = "a";
    await flush(tabs);

    const messages = warn.mock.calls.map((call) => String(call[0]));
    expect(
      messages.filter((m) => m.includes("<san-tab> requires a non-empty `value`")),
    ).toHaveLength(1);
    expect(messages.filter((m) => m.includes('no <san-tab-panel value="orphan">'))).toHaveLength(1);
    expect(messages.filter((m) => m.includes('no <san-tab value="lonely">'))).toHaveLength(1);
    expect(at(tabsOf(tabs), 2).hasAttribute("aria-controls")).toBe(false);
    expect(at(panelsOf(tabs), 1).hidden).toBe(true);
  });

  it("warns when the tablist has no accessible name", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await render(BASIC.replace(' label="Project settings"', ""));
    expect(
      warn.mock.calls.some((call) =>
        String(call[0]).includes("<san-tabs> requires a non-empty `label`"),
      ),
    ).toBe(true);
  });

  it("shows the indicator only on the selected tab", async () => {
    const tabs = await render(BASIC);
    const opacities = tabsOf(tabs).map((tab) => {
      const indicator = tab.shadowRoot?.querySelector<HTMLElement>("[part='indicator']");
      if (!indicator) {
        throw new Error("Expected [part='indicator']");
      }
      return getComputedStyle(indicator).opacity;
    });
    expect(opacities).toEqual(["1", "0", "0"]);
  });

  it("keeps the accent text color on the selected tab while hovered", async () => {
    const tabs = await render(BASIC);
    const [general, members] = tabsOf(tabs);
    if (!general || !members) {
      throw new Error("Expected two tabs");
    }
    const probe = document.createElement("span");
    probe.style.color = "var(--san-accent-text)";
    document.body.append(probe);
    const accentText = getComputedStyle(probe).color;

    // Reduced motion removes the color transition, so computed colors are final.
    await emulateMedia({ reducedMotion: "reduce" });
    try {
      await userEvent.hover(general);
      expect(getComputedStyle(general).color).toBe(accentText);

      await userEvent.hover(members);
      expect(getComputedStyle(members).color).not.toBe(accentText);
    } finally {
      await emulateMedia({ reducedMotion: null });
    }
  });

  it("scales tab height with size", async () => {
    const tabs = await render(BASIC, { size: "sm" });
    const tab = at(tabsOf(tabs), 0);
    const sm = tab.getBoundingClientRect().height;
    tabs.size = "lg";
    await flush(tabs);
    expect(tab.getBoundingClientRect().height).toBeGreaterThan(sm);
  });

  it("paints the indicator with Highlight in forced colors", async () => {
    const tabs = await render(BASIC);
    await emulateMedia({ forcedColors: "active" });
    try {
      const probe = document.createElement("span");
      probe.style.cssText = "forced-color-adjust: none; color: Highlight";
      document.body.append(probe);
      const highlight = getComputedStyle(probe).color;
      const indicator = at(tabsOf(tabs), 0).shadowRoot?.querySelector<HTMLElement>(
        "[part='indicator']",
      );
      expect(indicator && getComputedStyle(indicator).backgroundColor).toBe(highlight);
    } finally {
      await emulateMedia({ forcedColors: null });
    }
  });

  it("disables the indicator transition under reduced motion", async () => {
    const tabs = await render(BASIC);
    await emulateMedia({ reducedMotion: "reduce" });
    try {
      const indicator = at(tabsOf(tabs), 0).shadowRoot?.querySelector<HTMLElement>(
        "[part='indicator']",
      );
      expect(indicator && getComputedStyle(indicator).transitionDuration).toBe("0s");
    } finally {
      await emulateMedia({ reducedMotion: null });
    }
  });

  it("sizes unsized start and end icons by tab size", async () => {
    const icon = (slot: string) =>
      `<svg slot="${slot}" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" /></svg>`;
    const markup = `
      <san-tabs label="Views">
        <san-tab slot="tab" value="a">${icon("start")}Overview${icon("end")}</san-tab>
        <san-tab-panel value="a">Panel</san-tab-panel>
      </san-tabs>
    `;
    const expected: Record<string, number> = { sm: 16, md: 20, lg: 24 };
    for (const [size, px] of Object.entries(expected)) {
      const tabs = await render(markup, { size });
      for (const svg of tabs.querySelectorAll("svg")) {
        const rect = svg.getBoundingClientRect();
        expect([size, rect.width, rect.height]).toEqual([size, px, px]);
      }
      tabs.remove();
    }

    const custom = await render(markup, { style: "--san-tab-icon-size: 2rem" });
    expect(custom.querySelector("svg")?.getBoundingClientRect().width).toBe(32);
  });

  it("leaves non-icon start and end content, such as counters, at its own size", async () => {
    const counter = `<span style="display: inline-block; padding: 0 6px; font: 12px/16px sans-serif; letter-spacing: 0">12</span>`;
    const reference = document.createElement("div");
    reference.innerHTML = counter;
    document.body.append(reference);
    const expected = (reference.firstElementChild as HTMLElement).getBoundingClientRect();

    const tabs = await render(`
      <san-tabs label="Views">
        <san-tab slot="tab" value="a">Activity${counter.replace("<span", '<span slot="end"')}</san-tab>
        <san-tab-panel value="a">Panel</san-tab-panel>
      </san-tabs>
    `);
    const slotted = (tabs.querySelector('[slot="end"]') as HTMLElement).getBoundingClientRect();
    expect([slotted.width, slotted.height]).toEqual([expected.width, expected.height]);
  });

  for (const flavor of ["lauds", "compline"]) {
    it(`has no axe violations in ${flavor}`, async () => {
      const container = document.createElement("main");
      container.dataset.sanFlavor = flavor;
      container.style.cssText = "background: var(--san-surface); color: var(--san-text)";
      container.innerHTML = WITH_DISABLED;
      document.body.append(container);
      const tabs = container.querySelector<SanTabs>("san-tabs");
      if (!tabs) {
        throw new Error("Expected san-tabs");
      }
      await flush(tabs);
      await expectAccessible(container);
      tabs.setAttribute("orientation", "vertical");
      await flush(tabs);
      await expectAccessible(container);
    });
  }
});
