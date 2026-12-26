# Changelog

## [0.5.0](https://github.com/sanctuary-ds/web-components/compare/v0.4.0...v0.5.0) (2026-12-26)


### ⚠ BREAKING CHANGES

* **select:** <san-select> trigger now exposes role="combobox" (without aria-haspopup="listbox") and keeps DOM focus on the trigger using ariaActiveDescendantElement when supported, falling back to real DOM focus on <san-option> in older browsers.

### Features

* **select:** adopt WAI-ARIA APG select-only combobox pattern ([c557e0e](https://github.com/sanctuary-ds/web-components/commit/c557e0e0c6469166d8d5735f6ee0e7850755c682))


### Bug Fixes

* **overlay:** re-resolve trigger associations dynamically for tooltip and menu ([d7ba50b](https://github.com/sanctuary-ds/web-components/commit/d7ba50b561c13845efba6604cb174b1d5ff2bf7a))

## [0.4.0](https://github.com/sanctuary-ds/web-components/compare/v0.3.0...v0.4.0) (2026-12-21)


### Features

* **combobox:** add san-combobox ([6f65483](https://github.com/sanctuary-ds/web-components/commit/6f65483bc0d8b12b1e4983b1cc36b49b18ab2e35))
* **select:** add san-select and san-option ([a47a4d6](https://github.com/sanctuary-ds/web-components/commit/a47a4d62d0ff0ad1e75e934bf50b7e8b115dfab9))


### Miscellaneous

* release 0.4.0 ([8920daa](https://github.com/sanctuary-ds/web-components/commit/8920daace4abb3cb148a2d2538907e822250208f))

## [0.3.0](https://github.com/sanctuary-ds/web-components/compare/v0.2.1...v0.3.0) (2026-12-18)


### Features

* **dialog:** add san-dialog on the native dialog and top layer ([26e7114](https://github.com/sanctuary-ds/web-components/commit/26e7114738f090663bdd57f712a1eab05dcdde83))
* **internal:** add roving focus typeahead and overlay edge alignment ([038a813](https://github.com/sanctuary-ds/web-components/commit/038a813afeb73b89d02e9c9938abfb98b695c531))
* **menu:** add san-menu, san-menu-item and san-menu-separator ([7faec0d](https://github.com/sanctuary-ds/web-components/commit/7faec0d8fa57ee15b95dea53e42ff1f09d26a381))
* **tabs:** add san-tabs, san-tab and san-tab-panel ([c8107e3](https://github.com/sanctuary-ds/web-components/commit/c8107e3b732167f3caa7ceeeb1ca2a9a51008b61))
* **tooltip:** add san-tooltip on the popover and anchor positioning overlay base ([d2d3958](https://github.com/sanctuary-ds/web-components/commit/d2d3958b7aaf34b7970bfa2c0c56fdee166b2812))


### Bug Fixes

* **button, chip:** show the pressed state layer while the pointer hovers ([ae83480](https://github.com/sanctuary-ds/web-components/commit/ae83480b401a30f7224fa6fc446f37ec2417b31c))
* **menu:** handle late trigger upgrades, removed items and stale typeahead ([a16fff9](https://github.com/sanctuary-ds/web-components/commit/a16fff9fea72285dbd67ec0bb5908453f3e493d2))
* **styles:** limit hover state layers to hover-capable pointers ([5415f22](https://github.com/sanctuary-ds/web-components/commit/5415f22088fa610c69e3b1e90d70357b0ffcbf5d))
* **tab:** keep accent text on the selected tab while hovered ([82e53f2](https://github.com/sanctuary-ds/web-components/commit/82e53f21507d76e7121cc5c07d8997508f942b72))


### Miscellaneous

* release 0.3.0 ([81a78b8](https://github.com/sanctuary-ds/web-components/commit/81a78b810e9754dd2e0c9dd26d0e8218a23dd2c2))

## [0.2.1](https://github.com/sanctuary-ds/web-components/compare/v0.2.0...v0.2.1) (2026-12-15)


### Bug Fixes

* **toggle-button-group:** use JS roving focus in every browser ([243d83e](https://github.com/sanctuary-ds/web-components/commit/243d83e993359c4a8baafa68c465d25e318a68ea))

## [0.2.0](https://github.com/sanctuary-ds/web-components/compare/v0.1.0...v0.2.0) (2026-12-02)


### ⚠ BREAKING CHANGES

* **release:** Requires `@sanctuary-ds/tokens >= 0.5.0` (raised from `>= 0.4.0` after migrating all components to the 0.5.0 semantic token surface).

### Features

* **checkbox:** add &lt;san-checkbox&gt; form-associated checkbox ([372e4b3](https://github.com/sanctuary-ds/web-components/commit/372e4b3298ba75f2f1802a6ba68c9f8d086dd04f))
* **face:** add shared form-associated custom element controller ([afff365](https://github.com/sanctuary-ds/web-components/commit/afff365c36ed3d72186286d3f5a38c9ce3cdf30f))
* **radio:** add &lt;san-radio-group&gt; form-associated group and &lt;san-radio&gt; option ([9a6c291](https://github.com/sanctuary-ds/web-components/commit/9a6c291458059fbf1c0222e4653de47905fa908e))
* **switch:** add form-associated san-switch component ([4d35f64](https://github.com/sanctuary-ds/web-components/commit/4d35f6471817fe0e247fbebec2cf32f7e431610f))
* **text-field:** add &lt;san-text-field&gt; and shared internal field shell ([947a084](https://github.com/sanctuary-ds/web-components/commit/947a084274678a46a1832f36ddd9ddf5e34ff2fa))
* **textarea:** add &lt;san-textarea&gt; form-associated multi-line control ([8a32d17](https://github.com/sanctuary-ds/web-components/commit/8a32d17a4cd112fdb91389066a5246f08e5fcb6f))
* **tokens:** migrate to @sanctuary-ds/tokens 0.5.0 ([a4f1534](https://github.com/sanctuary-ds/web-components/commit/a4f1534d5e1d6b9702814240f8b2e82c827fce72))


### Bug Fixes

* **checkbox:** contain hit target in flow and clarify checked lifecycle ([3a77447](https://github.com/sanctuary-ds/web-components/commit/3a7744784c75a73a781c47f543c3b55a7a590102))
* **face:** refine anchor fallback, sync guards, and constraint test coverage ([81fdb2d](https://github.com/sanctuary-ds/web-components/commit/81fdb2d345809ea96ee6851d27b2781436736661))
* **radio:** default radio value to "on" and pin runtime form sync ([dba4229](https://github.com/sanctuary-ds/web-components/commit/dba422922c2847c226f1223479e7e00444112be3))
* **radio:** resolve review advisories for focus, hover border, and upgrade order ([d4fbeef](https://github.com/sanctuary-ds/web-components/commit/d4fbeef6f715dd81f3248c078f1a8fac0e641182))
* **radio:** submit and validate only a value that matches an option ([a0407f6](https://github.com/sanctuary-ds/web-components/commit/a0407f6dffbbc0f222c2ae0f4d3f31578261e81d))
* **text-field:** align with tokens 0.5.0 and apply review polish ([8fbb65e](https://github.com/sanctuary-ds/web-components/commit/8fbb65ef2583b243306afbe42638e52cdaf51a8d))
* **text-field:** prevent crash when removing string attributes ([db75dc4](https://github.com/sanctuary-ds/web-components/commit/db75dc41fe9cf3426618adc37fedd6b7bdace18a))
* **textarea:** eliminate stale dirty-value flag and sync defaultValue ([81d33a2](https://github.com/sanctuary-ds/web-components/commit/81d33a25f9fcd011b0ced09aca912dcbd1206a02))


### Miscellaneous

* **release:** prepare 0.2.0 for Phase 2 form controls ([e6978f6](https://github.com/sanctuary-ds/web-components/commit/e6978f655278737f77dc5d82859855a71b1cc67c))

## 0.1.0 (2026-11-22)


### Features

* **badge:** add &lt;san-badge&gt; component, subpath exports, and browser a11y tests ([b69e221](https://github.com/sanctuary-ds/web-components/commit/b69e221ff72d760707951ebeb5d624e88195b705))
* **button:** add &lt;san-button&gt; component, FACE support, and browser a11y tests ([72fc4a7](https://github.com/sanctuary-ds/web-components/commit/72fc4a708225d78ce66c6342baf2a251f3119799))
* **card:** add &lt;san-card&gt; component, subpath exports, and browser a11y tests ([a594c48](https://github.com/sanctuary-ds/web-components/commit/a594c4848227f82ee0d75c4316c2de282615fc67))
* **chip:** add &lt;san-chip&gt; component, subpath exports, and browser a11y tests ([b96b71d](https://github.com/sanctuary-ds/web-components/commit/b96b71d0bb4806fc49d9c4eba4d466845d2f3ee7))
* **core:** add SanctuaryElement base primitive, styles, and browser a11y tests ([40d95ae](https://github.com/sanctuary-ds/web-components/commit/40d95aea7e468ee1b521eaa33d86b877f824c6df))
* **icon-button:** add &lt;san-icon-button&gt; component, subpath exports, and browser a11y tests ([52d2ad6](https://github.com/sanctuary-ds/web-components/commit/52d2ad6b214a2e0d73fcd80139fc8d7284d50770))
* **toggle-button-group:** add &lt;san-toggle-button-group&gt; component, exports, and browser a11y tests ([6be471e](https://github.com/sanctuary-ds/web-components/commit/6be471e71d79b42469847ef4ef1586d87115e896))
* **toggle-button:** add &lt;san-toggle-button&gt; component, subpath exports, and browser a11y tests ([75b8eef](https://github.com/sanctuary-ds/web-components/commit/75b8eeff0d906c9b67724ea32d145e0f22b94501))


### Bug Fixes

* **button:** handle removed href and form override attributes with nullish checks ([3de37d6](https://github.com/sanctuary-ds/web-components/commit/3de37d67ee214cf3b05f3bd059976e7110afe8d2))
* **chip:** flush styles before finishing CSS transitions in browser test ([d808063](https://github.com/sanctuary-ds/web-components/commit/d8080638c453c49b291fc2a1b22391253833ad2b))
* **icon-button:** guard null and undefined label values ([46ba4c3](https://github.com/sanctuary-ds/web-components/commit/46ba4c30d5ea45baf1063428489bd826c8060c4a))
