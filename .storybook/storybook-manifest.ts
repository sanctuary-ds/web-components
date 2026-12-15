import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";

interface CemManifest {
  modules?: Array<{
    declarations?: Array<{
      members?: Array<{ name?: string }>;
      attributes?: Array<{ name?: string; fieldName?: string }>;
    }>;
  }>;
}

const configDir = import.meta.dirname;
const sourcePath = resolve(configDir, "../custom-elements.json");
const outputPath = resolve(configDir, "../node_modules/.cache/storybook/custom-elements.json");

/**
 * Deduplicates Storybook Controls when a component exposes both a camelCase JS
 * property (e.g. `formAction`) and its lowercase HTML attribute (`formaction`).
 * `custom-elements.json` on disk stays untouched for HTML/IDE autocompletion.
 */
export function prepareStorybookManifest(manifest: CemManifest): CemManifest {
  if (!Array.isArray(manifest.modules)) {
    return manifest;
  }

  return {
    ...manifest,
    modules: manifest.modules.map((mod) => {
      if (!Array.isArray(mod.declarations)) {
        return mod;
      }

      return {
        ...mod,
        declarations: mod.declarations.map((decl) => {
          if (!Array.isArray(decl.attributes) || !Array.isArray(decl.members)) {
            return decl;
          }
          const memberNames = new Set(decl.members.map((member) => member.name));
          return {
            ...decl,
            attributes: decl.attributes.filter(
              (attr) =>
                !(
                  attr.fieldName &&
                  attr.fieldName !== attr.name &&
                  memberNames.has(attr.fieldName)
                ),
            ),
          };
        }),
      };
    }),
  };
}

/**
 * Writes the Storybook-only manifest consumed by server-side docgen and returns
 * its path relative to the Storybook config directory. Requires `pnpm run cem`.
 */
export function writeStorybookManifest(): string {
  const manifest = JSON.parse(readFileSync(sourcePath, "utf8")) as CemManifest;
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, JSON.stringify(prepareStorybookManifest(manifest)));
  return relative(configDir, outputPath);
}
