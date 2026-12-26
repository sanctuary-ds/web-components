import { html, LitElement, type PropertyDeclarations, type PropertyValues } from "lit";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TriggerAssociationController } from "../src/internal/overlay/trigger-association-controller.js";

interface ChangeEntry {
  trigger: HTMLElement | null;
  previous: HTMLElement | null;
}

class TriggerTestOverlay extends LitElement {
  static override properties: PropertyDeclarations = {
    for: { type: String, reflect: true },
  };

  declare for: string;

  readonly changes: ChangeEntry[] = [];

  readonly association = new TriggerAssociationController(this, {
    getFor: () => this.for,
    onChange: (trigger, previous) => {
      this.changes.push({ trigger, previous });
    },
  });

  constructor() {
    super();
    this.for = "";
  }

  get anchor(): Element | null {
    return this.association.anchor;
  }

  set anchor(value: Element | null) {
    this.association.anchor = value;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has("for") && this.isConnected) {
      this.association.update();
    }
  }

  protected override render() {
    return html`<slot></slot>`;
  }
}

customElements.define("trigger-test-overlay", TriggerTestOverlay);

async function settle(): Promise<void> {
  await Promise.resolve();
  await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
}

function trackObservers() {
  const Original = globalThis.MutationObserver;
  const instances: {
    observeCalls: Array<{ target: Node; options?: MutationObserverInit | undefined }>;
    disconnectCalls: number;
  }[] = [];

  class TrackingObserver extends Original {
    readonly record = {
      observeCalls: [] as Array<{ target: Node; options?: MutationObserverInit | undefined }>,
      disconnectCalls: 0,
    };

    constructor(callback: MutationCallback) {
      super(callback);
      instances.push(this.record);
    }

    override observe(target: Node, options?: MutationObserverInit): void {
      this.record.observeCalls.push({ target, options });
      super.observe(target, options);
    }

    override disconnect(): void {
      this.record.disconnectCalls += 1;
      super.disconnect();
    }
  }

  vi.stubGlobal("MutationObserver", TrackingObserver);

  return {
    instances,
    activeCount: () =>
      instances.filter((item) => item.observeCalls.length > item.disconnectCalls).length,
    totalObserveCalls: () => instances.reduce((sum, item) => sum + item.observeCalls.length, 0),
    restore: () => {
      vi.unstubAllGlobals();
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

describe("TriggerAssociationController (S1–S3)", () => {
  it("resolves an existing trigger by id in Document", async () => {
    const wrapper = document.createElement("div");
    wrapper.innerHTML = `<button id="t1">Trigger</button><trigger-test-overlay for="t1"></trigger-test-overlay>`;
    document.body.append(wrapper);
    const overlay = wrapper.querySelector("trigger-test-overlay") as TriggerTestOverlay;
    const button = wrapper.querySelector("#t1") as HTMLElement;
    await settle();

    expect(overlay.association.trigger).toBe(button);
    expect(overlay.changes).toEqual([{ trigger: button, previous: null }]);
  });

  it("resolves and dynamically re-resolves inside a ShadowRoot", async () => {
    const host = document.createElement("div");
    const shadow = host.attachShadow({ mode: "open" });
    document.body.append(host);

    const light = document.createElement("button");
    light.id = "shadow-btn";
    document.body.append(light);

    const overlay = document.createElement("trigger-test-overlay") as TriggerTestOverlay;
    overlay.for = "shadow-btn";
    shadow.append(overlay);
    await settle();

    // Must not leak to the light DOM element with the same id.
    expect(overlay.association.trigger).toBeNull();

    const inside = document.createElement("button");
    inside.id = "shadow-btn";
    shadow.append(inside);
    await settle();

    expect(overlay.association.trigger).toBe(inside);
    expect(overlay.changes).toEqual([{ trigger: inside, previous: null }]);
  });

  it("associates when a matching trigger is inserted after connect", async () => {
    const overlay = document.createElement("trigger-test-overlay") as TriggerTestOverlay;
    overlay.for = "late";
    document.body.append(overlay);
    await settle();

    expect(overlay.association.trigger).toBeNull();

    const button = document.createElement("button");
    button.id = "late";
    document.body.append(button);
    await settle();

    expect(overlay.association.trigger).toBe(button);
    expect(overlay.changes).toEqual([{ trigger: button, previous: null }]);
  });

  it("clears association when the current trigger is removed", async () => {
    const button = document.createElement("button");
    button.id = "removable";
    const overlay = document.createElement("trigger-test-overlay") as TriggerTestOverlay;
    overlay.for = "removable";
    document.body.append(button, overlay);
    await settle();

    expect(overlay.association.trigger).toBe(button);

    button.remove();
    await settle();

    expect(overlay.association.trigger).toBeNull();
    expect(overlay.changes).toEqual([
      { trigger: button, previous: null },
      { trigger: null, previous: button },
    ]);
  });

  it("rebinds cleanly when the trigger is replaced by another element with the same id", async () => {
    const first = document.createElement("button");
    first.id = "dup";
    const overlay = document.createElement("trigger-test-overlay") as TriggerTestOverlay;
    overlay.for = "dup";
    document.body.append(first, overlay);
    await settle();

    const second = document.createElement("button");
    second.id = "dup";
    first.replaceWith(second);
    await settle();

    expect(overlay.association.trigger).toBe(second);
    expect(overlay.changes).toEqual([
      { trigger: first, previous: null },
      { trigger: second, previous: first },
    ]);
  });

  it("re-resolves when an element's id attribute changes to or from for", async () => {
    const first = document.createElement("button");
    first.id = "other";
    const overlay = document.createElement("trigger-test-overlay") as TriggerTestOverlay;
    overlay.for = "target";
    document.body.append(first, overlay);
    await settle();

    expect(overlay.association.trigger).toBeNull();

    first.id = "target";
    await settle();
    expect(overlay.association.trigger).toBe(first);

    first.id = "moved";
    await settle();
    expect(overlay.association.trigger).toBeNull();

    expect(overlay.changes).toEqual([
      { trigger: first, previous: null },
      { trigger: null, previous: first },
    ]);
  });

  it("gives explicit anchor precedence and runs zero observers when anchor is set", async () => {
    const tracker = trackObservers();
    const byFor = document.createElement("button");
    byFor.id = "from-for";
    const explicit = document.createElement("button");

    const overlay = document.createElement("trigger-test-overlay") as TriggerTestOverlay;
    overlay.for = "from-for";
    overlay.anchor = explicit;
    document.body.append(byFor, explicit, overlay);
    await settle();

    expect(overlay.association.trigger).toBe(explicit);
    expect(tracker.totalObserveCalls()).toBe(0);
    expect(tracker.activeCount()).toBe(0);

    // Clearing anchor re-enables observation and falls back to `for`.
    overlay.anchor = null;
    await settle();
    expect(overlay.association.trigger).toBe(byFor);
    expect(tracker.activeCount()).toBe(1);

    // Setting anchor again disconnects the observer.
    overlay.anchor = explicit;
    await settle();
    expect(overlay.association.trigger).toBe(explicit);
    expect(tracker.activeCount()).toBe(0);
  });

  it("runs zero observers when for is empty or when disconnected, and reconnects cleanly", async () => {
    const tracker = trackObservers();
    const overlay = document.createElement("trigger-test-overlay") as TriggerTestOverlay;
    document.body.append(overlay);
    await settle();

    expect(tracker.totalObserveCalls()).toBe(0);
    expect(tracker.activeCount()).toBe(0);

    overlay.for = "later";
    await overlay.updateComplete;
    await settle();
    expect(tracker.activeCount()).toBe(1);

    overlay.for = "";
    await overlay.updateComplete;
    await settle();
    expect(tracker.activeCount()).toBe(0);

    overlay.for = "later";
    await overlay.updateComplete;
    await settle();
    expect(tracker.activeCount()).toBe(1);

    overlay.remove();
    await settle();
    expect(tracker.activeCount()).toBe(0);
    expect(overlay.association.trigger).toBeNull();

    // Reconnecting re-establishes observation and resolves newly inserted triggers.
    document.body.append(overlay);
    await settle();
    expect(tracker.activeCount()).toBe(1);

    const late = document.createElement("button");
    late.id = "later";
    document.body.append(late);
    await settle();
    expect(overlay.association.trigger).toBe(late);
  });

  it("moves observation to the new root node when moved into a ShadowRoot", async () => {
    const tracker = trackObservers();
    const overlay = document.createElement("trigger-test-overlay") as TriggerTestOverlay;
    overlay.for = "shared-id";
    document.body.append(overlay);
    await settle();

    expect(tracker.instances[0]?.observeCalls[0]?.target).toBe(document);

    const host = document.createElement("div");
    const shadow = host.attachShadow({ mode: "open" });
    document.body.append(host);
    shadow.append(overlay);
    await settle();

    expect(tracker.activeCount()).toBe(1);
    const active = tracker.instances.find(
      (item) => item.observeCalls.length > item.disconnectCalls,
    );
    expect(active?.observeCalls[0]?.target).toBe(shadow);

    const shadowBtn = document.createElement("button");
    shadowBtn.id = "shared-id";
    shadow.append(shadowBtn);
    await settle();
    expect(overlay.association.trigger).toBe(shadowBtn);
  });

  it("treats non-HTMLElement explicit anchors as null trigger without starting an observer", async () => {
    const tracker = trackObservers();
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const byFor = document.createElement("button");
    byFor.id = "fallback";
    const overlay = document.createElement("trigger-test-overlay") as TriggerTestOverlay;
    overlay.for = "fallback";
    overlay.anchor = svg;
    document.body.append(svg, byFor, overlay);
    await settle();

    expect(overlay.association.trigger).toBeNull();
    expect(tracker.totalObserveCalls()).toBe(0);
  });

  it("resumes observing for after explicit anchor is cleared back to null", async () => {
    const tracker = trackObservers();
    const explicit = document.createElement("button");
    const overlay = document.createElement("trigger-test-overlay") as TriggerTestOverlay;
    overlay.for = "late-after-anchor";
    overlay.anchor = explicit;
    document.body.append(explicit, overlay);
    await settle();

    expect(overlay.association.trigger).toBe(explicit);
    expect(tracker.activeCount()).toBe(0);

    overlay.anchor = null;
    await settle();

    expect(overlay.association.trigger).toBeNull();
    expect(tracker.activeCount()).toBe(1);

    const late = document.createElement("button");
    late.id = "late-after-anchor";
    document.body.append(late);
    await settle();
    expect(overlay.association.trigger).toBe(late);
  });

  it("shares a single MutationObserver per root across overlays and disconnects when the last unsubscribes", async () => {
    const tracker = trackObservers();
    const first = document.createElement("trigger-test-overlay") as TriggerTestOverlay;
    first.for = "shared-first";
    const second = document.createElement("trigger-test-overlay") as TriggerTestOverlay;
    second.for = "shared-second";
    document.body.append(first, second);
    await settle();

    expect(tracker.totalObserveCalls()).toBe(1);
    expect(tracker.activeCount()).toBe(1);

    const firstTrigger = document.createElement("button");
    firstTrigger.id = "shared-first";
    const secondTrigger = document.createElement("button");
    secondTrigger.id = "shared-second";
    document.body.append(firstTrigger, secondTrigger);
    await settle();

    expect(first.association.trigger).toBe(firstTrigger);
    expect(second.association.trigger).toBe(secondTrigger);

    first.remove();
    await settle();

    expect(first.association.trigger).toBeNull();
    expect(tracker.activeCount()).toBe(1);

    // The remaining overlay continues tracking mutations on the shared observer.
    secondTrigger.remove();
    await settle();
    expect(second.association.trigger).toBeNull();

    second.remove();
    await settle();

    expect(tracker.activeCount()).toBe(0);
    expect(tracker.totalObserveCalls()).toBe(1);
  });
});
