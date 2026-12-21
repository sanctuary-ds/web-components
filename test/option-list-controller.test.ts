import { html, LitElement } from "lit";
import { afterEach, describe, expect, it } from "vitest";
import "../src/components/option/register.js";
import type { SanOption } from "../src/components/option/san-option.js";
import { OptionListController } from "../src/internal/option-list-controller.js";

class OptionListTestHost extends LitElement {
  multiple = false;
  changes = 0;
  mutations = 0;

  readonly list = new OptionListController(this, {
    multiple: () => this.multiple,
    onChange: () => {
      this.changes += 1;
    },
    onMutations: () => {
      this.mutations += 1;
    },
  });

  protected override render() {
    return html`<slot></slot>`;
  }
}

customElements.define("option-list-test-host", OptionListTestHost);

async function render(markup: string): Promise<OptionListTestHost> {
  document.body.innerHTML = markup;
  const host = document.querySelector("option-list-test-host") as OptionListTestHost;
  await host.updateComplete;
  host.list.sync();
  return host;
}

function settle(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function optionAt(host: OptionListTestHost, index: number): SanOption {
  const option = host.list.options()[index];
  if (!option) {
    throw new Error(`missing option ${index}`);
  }
  return option;
}

function labels(options: SanOption[]): string[] {
  return options.map((option) => option.label);
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("OptionListController", () => {
  it("lists nested options, enabled options and selected options in document order", async () => {
    const host = await render(`
      <option-list-test-host>
        <san-option>Apple</san-option>
        <div><san-option disabled>Banana</san-option></div>
        <san-option selected>Cherry</san-option>
      </option-list-test-host>`);

    expect(labels(host.list.options())).toEqual(["Apple", "Banana", "Cherry"]);
    expect(labels(host.list.enabledOptions())).toEqual(["Apple", "Cherry"]);
    expect(labels(host.list.selectedOptions)).toEqual(["Cherry"]);
    expect(host.list.values).toEqual(["Cherry"]);
  });

  it("selects exactly the given values, keeping only the first match when single", async () => {
    const host = await render(`
      <option-list-test-host>
        <san-option value="a">A</san-option>
        <san-option value="b">B</san-option>
        <san-option value="c">C</san-option>
      </option-list-test-host>`);
    const before = host.changes;

    host.list.values = ["c", "b"];
    expect(host.list.values).toEqual(["b"]);

    host.multiple = true;
    host.list.values = ["c", "a", "zzz"];
    expect(host.list.values).toEqual(["a", "c"]);
    expect(host.changes).toBe(before + 2);
  });

  it("keeps values pending until options exist", async () => {
    const host = await render(`<option-list-test-host></option-list-test-host>`);
    host.list.values = ["b"];
    expect(host.list.values).toEqual([]);

    host.innerHTML = `<san-option value="a">A</san-option><san-option value="b">B</san-option>`;
    host.list.sync();

    expect(host.list.values).toEqual(["b"]);
  });

  it("enforces a single selection, keeping the preferred option or else the last", async () => {
    const host = await render(`
      <option-list-test-host>
        <san-option selected>A</san-option>
        <san-option selected>B</san-option>
        <san-option selected>C</san-option>
      </option-list-test-host>`);

    expect(labels(host.list.selectedOptions)).toEqual(["C"]);

    const a = optionAt(host, 0);
    a.selected = true;
    optionAt(host, 1).selected = true;
    host.list.enforceSingle(a);
    expect(labels(host.list.selectedOptions)).toEqual(["A"]);
  });

  it("reconciles on option mutations, preferring a newly selected option", async () => {
    const host = await render(`
      <option-list-test-host>
        <san-option selected>A</san-option>
        <san-option>B</san-option>
      </option-list-test-host>`);
    const mutationsBefore = host.mutations;

    optionAt(host, 1).setAttribute("selected", "");
    await settle();

    expect(labels(host.list.selectedOptions)).toEqual(["B"]);
    expect(host.mutations).toBeGreaterThan(mutationsBefore);
  });

  it("stops observing while disconnected", async () => {
    const host = await render(`
      <option-list-test-host>
        <san-option>A</san-option>
      </option-list-test-host>`);
    const option = optionAt(host, 0);
    host.remove();
    const before = host.mutations;

    option.setAttribute("disabled", "");
    await settle();

    expect(host.mutations).toBe(before);
  });

  it("resumes observing when re-attached", async () => {
    const host = await render(`
      <option-list-test-host>
        <san-option selected>A</san-option>
        <san-option>B</san-option>
      </option-list-test-host>`);
    host.remove();
    document.body.append(host);
    const before = host.mutations;

    optionAt(host, 1).setAttribute("selected", "");
    await settle();

    expect(labels(host.list.selectedOptions)).toEqual(["B"]);
    expect(host.mutations).toBeGreaterThan(before);
  });

  it("resets to the options selected at first connection", async () => {
    const host = await render(`
      <option-list-test-host>
        <san-option value="a" selected>A</san-option>
        <san-option value="b">B</san-option>
      </option-list-test-host>`);

    host.list.values = ["b"];
    host.list.reset();

    expect(host.list.values).toEqual(["a"]);
  });

  it("builds form value and state for single and multiple selections", async () => {
    const host = await render(`
      <option-list-test-host>
        <san-option value="a" selected>A</san-option>
        <san-option value="b">B</san-option>
      </option-list-test-host>`);

    expect(host.list.formValue("fruit")).toBe("a");
    expect(host.list.formState("fruit")).toBe("a");

    host.multiple = true;
    host.list.values = ["a", "b"];
    const value = host.list.formValue("fruit") as FormData;
    expect(value.getAll("fruit")).toEqual(["a", "b"]);
    expect(host.list.formValue("")).toBeNull();
    const state = host.list.formState("") as FormData;
    expect(state.getAll("value")).toEqual(["a", "b"]);

    host.list.values = [];
    expect(host.list.formValue("fruit")).toBeNull();
    expect(host.list.formState("fruit")).toBeNull();
  });

  it("restores a string or FormData state", async () => {
    const host = await render(`
      <option-list-test-host>
        <san-option value="a">A</san-option>
        <san-option value="b">B</san-option>
      </option-list-test-host>`);

    host.list.restore("b", "fruit");
    expect(host.list.values).toEqual(["b"]);

    host.multiple = true;
    const data = new FormData();
    data.append("fruit", "a");
    data.append("fruit", "b");
    host.list.restore(data, "fruit");
    expect(host.list.values).toEqual(["a", "b"]);

    const changes = host.changes;
    host.list.restore(null, "fruit");
    host.list.restore(new File(["a"], "a.txt"), "fruit");
    expect(host.list.values).toEqual(["a", "b"]);
    expect(host.changes).toBe(changes);
  });
});
