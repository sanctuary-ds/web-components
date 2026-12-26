# Roadmap

The Lit 3 Web Components library for Sanctuary, published as [`@sanctuary-ds/web-components`](https://www.npmjs.com/package/@sanctuary-ds/web-components). Every component consumes [`@sanctuary-ds/tokens`](https://github.com/sanctuary-ds/tokens) through inherited CSS custom properties without requiring a JavaScript theme provider.

Cross-repository contracts live in [`tokens/docs/ecosystem.md`](https://github.com/sanctuary-ds/tokens/blob/main/docs/ecosystem.md).

## Scope

| In this repository                                                                                     | Elsewhere                                                                                                                       |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Lit 3 custom elements (`<san-*>`) and shared styles/controllers in `src/`                              | Color maths, palette, DTCG tokens and `sanctuary.css`: [`tokens`](https://github.com/sanctuary-ds/tokens)                       |
| Custom Elements Manifest (`custom-elements.json`) and public API report (`api/web-components.api.txt`) | Public docs, playground and design language: [`sanctuary-ds.github.io`](https://github.com/sanctuary-ds/sanctuary-ds.github.io) |
| Browser tests (Vitest + Playwright + `axe-core`) and Storybook workbench                               | Desktop application themes: [`ports`](https://github.com/sanctuary-ds/ports)                                                    |

## Principles

- **Single package, tree-shakable subpaths.** Components ship from `@sanctuary-ds/web-components/<component>` (side-effect-free class export) and `@sanctuary-ds/web-components/<component>/register` (idempotent custom element registration).
- **Semantic tokens only.** Components read semantic, glazing, cast, and focus tokens (`--san-accent`, `--san-glaze-*`, `--san-<status>-glaze-*`, `--san-focus-ring`, `--san-surface-*`, `--san-type-*`). Pigments are never read directly.
- **Tier-5 component tokens.** Each component exposes local custom properties (for example `--san-button-radius`) defaulting to Sanctuary system tokens so consumers can customize without forking.
- **Browser support.** Baseline _Widely available_ is the floor. _Newly available_ platform features (for example `closedby` and `overlay` on `<dialog>`, Invoker Commands, Anchor Positioning) are feature-detected progressive enhancements with a working fallback, never requirements.
- **Glazing is a system axis.** Components honor the active `data-san-glazing` (`pot-metal`, `flashed`, `grisaille`), `data-san-flavor` (`lauds`, `vespers`, `compline`, `matins`), and `data-san-accent` from the host or any ancestor.
- **Accessibility is part of the contract.** Every component uses `:focus-visible` with `--san-focus-ring` and `--san-focus-ring-offset` (preserving `forced-colors: active`), honors `prefers-reduced-motion`, wraps native controls or uses `ElementInternals` ARIA/FACE APIs properly, never conveys status by color alone, and passes `axe-core` in real Chromium.
- **The contract is written down.** `custom-elements.json` and `api/web-components.api.txt` guard the public surface in CI.
- **Poetic craft, universal API.** Keep Sanctuary's poetic vocabulary in tokens and visual craft (stone, glass, light, cast glow, physical `translate: 0 1px` press, `--san-radius-sm`/`--san-radius-md` geometry), while component props use universal self-descriptive industry names (`filled`, `soft`, `outlined`, `ghost`; `accent`, `danger`, `warning`, `success`, `info`) with expanded, categorized, documented Storybook controls.

## Contract with `@sanctuary-ds/tokens`

- `devDependencies` pins an exact `@sanctuary-ds/tokens` version (`0.5.0`), updated in a dedicated commit.
- `peerDependencies` declares the compatible `@sanctuary-ds/tokens` range (`>=0.5.0 <1.0.0`) so applications load `sanctuary.css` once at the document root.
- Missing tokens are proposed and added in `sanctuary-ds/tokens`, never patched locally. Patching means redefining a system `--san-*` property or inventing a value that should be global (a color, spacing step, radius, or duration).
- A component-specific default is not a missing token: a value only that component decides (for example `--san-card-media-size: 14rem` or the `<san-dialog>` widths behind `--san-dialog-width`) stays a tier-5 default in the component. Promote to `@sanctuary-ds/tokens` only when the value or recipe must vary per flavor, is needed outside web-components, or repeats across components that cannot share an internal style module.

## Phases

### Phase 0: Foundation (internal)

- [x] Single-package architecture with strict TypeScript (TC39 standard decorators), Lit 3, Node 26 Active LTS, and `pnpm`.
- [x] Base primitives (`SanctuaryElement`, idempotent `defineElement`, shared `resetStyles` and `focusStyles`) validated against `@sanctuary-ds/tokens@0.5.0`.
- [x] Quality gates: Biome, minimal ESLint (`lit`/`wc`), Vitest Browser Mode (Playwright Chromium) + `axe-core`, CEM analyzer, committed API report (`api/web-components.api.txt`), and Storybook workbench.
- [x] CI, plain-sentence PR title check, and `release-please` + npm OIDC Trusted Publishing workflows aligned with `sanctuary-ds/tokens`.

### Phase 1: Actions & feedback (`0.1.0`)

- [x] `<san-button>` (actions, intents, glazing, native form integration)
- [x] `<san-icon-button>`
- [x] `<san-toggle-button>` / `<san-toggle-button-group>` (stateful pressed button supporting text, icon+text, and icon-only)
- [x] `<san-chip>` / `<san-badge>`
- [x] `<san-card>`

### Phase 2: Form controls (`0.2.0`)

- [x] Shared Form-Associated Custom Element (FACE) controller (`ElementInternals`, constraint validation, form reset/disable)
- [x] `<san-text-field>`
- [x] `<san-textarea>`
- [x] `<san-checkbox>`
- [x] `<san-radio>` / `<san-radio-group>`
- [x] `<san-switch>`

### Phase 3: Navigation & overlays (`0.3.0`)

- [x] Shared internal `RovingFocusController` (arrow-key roving focus reused by radio group, toggle button group, tabs, and menu)
- [x] `<san-tabs>` / `<san-tab>` / `<san-tab-panel>`
- [x] `<san-dialog>` (native `<dialog>` + Top Layer)
- [x] `<san-tooltip>` (Popover `hint` + accessible fallback; establishes the shared Popover / Anchor Positioning overlay base)
- [x] Shared internal state-layer styles (`src/internal/state-layer.styles.ts`, not part of the public API: one `::before` layer over `--san-state-layer-*` with internal `--_state-layer-color` / `--_state-layer-hover` / `--_state-layer-pressed` hooks, pointer and `:state(highlighted)` parity, hover only under `@media (hover: hover)`, forced-colors fallbacks; migrates button, chip, text-field, tab, and the dialog close button)
- [x] `<san-menu>` / `<san-menu-item>` / `<san-menu-separator>` (reuses the tooltip overlay base and the roving focus controller)

### Phase 4: Composite controls (`0.4.0`)

Built on top of Phase 2 FACE primitives and Phase 3 Popover / Anchor Positioning overlays:

- [x] Shared internal panel style module extracted from `<san-menu>` (`src/internal/panel.styles.ts`: floating surface, item layout, highlight) with private values (`--_panel-surface`, `--_panel-elevation`, `--_panel-max-height`), reused by select and combobox while each component keeps its own tier-5 properties (`--san-menu-background`, `--san-select-background`, ...); when they land, review against the promotion rule whether the surface and panel widths deserve `--san-surface-popover` / `--san-elevation-popover` and `--san-size-panel-*` tokens in `@sanctuary-ds/tokens`
- [x] `<san-select>` / `<san-option>` (form-associated single/multiple selection; reuses the roving focus typeahead and the overlay edge alignment)
- [x] Shared internal option list core (`src/internal/option-list-controller.ts`, not part of the public API: `<san-option>` discovery, single/multiple selection with pending values, reconciliation on option changes, form value/state/reset/restore), extracted from `<san-select>` and reused by `<san-combobox>`
- [x] `<san-combobox>` (filterable ARIA combobox + listbox: editable input with `aria-autocomplete="list"`, built-in case/diacritic-insensitive filtering or `filter="none"` for application-driven results, strict value or `allow-custom` free text, `multiple` with removable chips)

### Phase 5: Stabilization & `1.0.0`

- [ ] Proven in `sanctuary-ds.github.io` `/components` documentation and live interactive demos.
- [ ] Full Playwright + `axe-core` matrix across `lauds` and `compline` flavors, `forced-colors: active`, and keyboard navigation.
- [ ] Visual regression screenshots (Vitest browser `toMatchScreenshot`) for component states, so style refactors prove zero visual change beyond computed-style assertions.
- [x] Overlay trigger re-resolution: `<san-tooltip>` and `<san-menu>` re-resolve `for` when the trigger is inserted after the overlay or replaced with the same id (shared internal `TriggerAssociationController`).
- [x] Move `<san-select>`'s trigger to the WAI-ARIA APG select-only combobox pattern (`role="combobox"` with feature-detected `ariaActiveDescendantElement` and real-focus fallback on `<san-option>`).
- [ ] Stable public API report with zero unannounced breaking changes.

### Beyond `1.0.0`: Advanced data entry & display (to evaluate)

High-complexity components to design and scope once the core primitives and overlay architecture are proven:

- [ ] `<san-data-table>` / `<san-table>` (sorting, row selection, sticky headers, pagination/virtualization strategy)
- [ ] `<san-date-picker>` / `<san-calendar>` / `<san-date-field>` (`Intl` locale handling, time zones, ranges, accessible grid navigation)
- [ ] `<san-number-field>` (locale-aware formatting, stepping)
- [ ] `<san-slider>` (single and range selection)
- [ ] `<san-file-upload>` (dropzone, native file input integration)
- [ ] `<san-menu>` extensions: checkable items (`menuitemcheckbox` / `menuitemradio`), labeled groups, and submenus
- [ ] `<san-drawer>` (side sheet on the `<san-dialog>` base; when it or `<san-select>` lands, review whether panel widths repeat and deserve a shared `--san-size-panel-*` scale in `@sanctuary-ds/tokens`)

## Working agreement

- Commits are signed and follow Conventional Commits (`type(scope): subject`), with no emoji.
- Work happens on a branch per phase or work unit and merges through a pull request with a plain-sentence title.
- Feature pull requests never raise the package version; the `release-please` pull request does.
- Before `1.0.0`, `release-please` bumps the patch version for features (`bump-patch-for-minor-pre-major`), so closing a phase pins its minor version with an empty commit carrying a `Release-As: 0.<phase>.0` footer.
