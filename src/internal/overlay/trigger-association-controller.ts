import type { ReactiveController, ReactiveControllerHost } from "lit";

type IdRoot = Document | ShadowRoot;

interface RootObserverEntry {
  observer: MutationObserver;
  listeners: Set<() => void>;
}

const OBSERVER_OPTIONS: MutationObserverInit = {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ["id"],
};

const rootObservers = new WeakMap<Node, RootObserverEntry>();

function isIdRoot(node: Node): node is IdRoot {
  return typeof (node as Partial<IdRoot>).getElementById === "function";
}

function subscribeRoot(root: IdRoot, listener: () => void): void {
  let entry = rootObservers.get(root);
  if (!entry) {
    const listeners = new Set<() => void>();
    const observer = new MutationObserver(() => {
      for (const callback of [...listeners]) {
        if (listeners.has(callback)) {
          callback();
        }
      }
    });
    observer.observe(root, OBSERVER_OPTIONS);
    entry = { observer, listeners };
    rootObservers.set(root, entry);
  }
  entry.listeners.add(listener);
}

function unsubscribeRoot(root: IdRoot, listener: () => void): void {
  const entry = rootObservers.get(root);
  if (!entry) {
    return;
  }
  entry.listeners.delete(listener);
  if (entry.listeners.size === 0) {
    entry.observer.disconnect();
    rootObservers.delete(root);
  }
}

export interface TriggerAssociationOptions {
  /** Returns the host's current `for` ID. */
  getFor: () => string;
  /**
   * Called whenever the resolved trigger changes: on connect, `for`/`anchor`
   * updates, matching DOM mutations, and disconnect.
   */
  onChange: (trigger: HTMLElement | null, previous: HTMLElement | null) => void;
}

/**
 * Resolves and tracks an overlay host's trigger element from either an explicit
 * `anchor` property (takes precedence) or a `for` ID resolved in the host's root
 * node (`Document` or `ShadowRoot`).
 *
 * While connected with no explicit `anchor` and a non-empty `for` ID, observes the
 * root node via a shared per-root `MutationObserver` so late-inserted, removed,
 * replaced, or re-ID'd triggers stay in sync. Unsubscribes whenever disconnected,
 * when `for` is empty, or when an explicit `anchor` is set, disconnecting the
 * shared observer once the last listener on that root unsubscribes.
 */
export class TriggerAssociationController implements ReactiveController {
  readonly #host: ReactiveControllerHost & HTMLElement;
  readonly #options: TriggerAssociationOptions;
  #anchor: Element | null = null;
  #trigger: HTMLElement | null = null;
  #observedRoot: IdRoot | null = null;
  readonly #onMutation = (): void => {
    this.update();
  };

  constructor(host: ReactiveControllerHost & HTMLElement, options: TriggerAssociationOptions) {
    this.#host = host;
    this.#options = options;
    host.addController(this);
  }

  /** Programmatic trigger element; takes precedence over `for` and stops observation. */
  get anchor(): Element | null {
    return this.#anchor;
  }

  set anchor(value: Element | null) {
    if (this.#anchor === value) {
      return;
    }
    this.#anchor = value;
    if (this.#host.isConnected) {
      this.update();
    }
  }

  /** Currently associated trigger element, or `null` when unresolved. */
  get trigger(): HTMLElement | null {
    return this.#trigger;
  }

  hostConnected(): void {
    this.update();
  }

  hostDisconnected(): void {
    this.#disconnectObserver();
    this.#setTrigger(null);
  }

  /**
   * Re-evaluates observation state and trigger resolution (call when the host's
   * `for` property changes while connected).
   */
  update(): void {
    if (!this.#host.isConnected) {
      this.#disconnectObserver();
      this.#setTrigger(null);
      return;
    }
    const forId = this.#options.getFor();
    const root = this.#host.getRootNode();
    if (!this.#anchor && forId && isIdRoot(root)) {
      this.#observe(root);
    } else {
      this.#disconnectObserver();
    }
    const resolved = this.#anchor ?? (forId && isIdRoot(root) ? root.getElementById(forId) : null);
    this.#setTrigger(resolved instanceof HTMLElement ? resolved : null);
  }

  #observe(root: IdRoot): void {
    if (this.#observedRoot === root) {
      return;
    }
    this.#disconnectObserver();
    subscribeRoot(root, this.#onMutation);
    this.#observedRoot = root;
  }

  #disconnectObserver(): void {
    if (this.#observedRoot) {
      unsubscribeRoot(this.#observedRoot, this.#onMutation);
      this.#observedRoot = null;
    }
  }

  #setTrigger(trigger: HTMLElement | null): void {
    const previous = this.#trigger;
    if (previous === trigger) {
      return;
    }
    this.#trigger = trigger;
    this.#options.onChange(trigger, previous);
  }
}
