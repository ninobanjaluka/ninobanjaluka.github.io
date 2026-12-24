# Top-Level Files & Configuration

<cite>
**Referenced Files in This Document **
- [astro.config.mjs](file://astro.config.mjs)
- [package.json](file://package.json)
- [.prettierrc](file://.prettierrc)
- [.editorconfig](file://.editorconfig)
- [.npmrc](file://.npmrc)
- [PRODUCT.md](file://PRODUCT.md)
- [README.md](file://README.md)
- [.github/workflows/deploy.yml](file://.github/workflows/deploy.yml)
- [.github/workflows/pr-check.yml](file://.github/workflows/pr-check.yml)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Configuration Files](#core-configuration-files)
4. [Build and Toolchain Mapping](#build-and-toolchain-mapping)
5. [Impact on `npm run dev` and `npm run build`](#impact-on-npm-run-dev-and-npm-run-build)
6. [Dependency Analysis](#dependency-analysis)
7. [Troubleshooting Guide](#troubleshooting-guide)
8. [Conclusion](#conclusion)

## Introduction

This document describes the top-level files that define the shape of the portfolio project: its runtime package manifest, Astro configuration, formatting guarantees, npm behavior, and product documentation used by maintainers. The mental model is that these seven root artifacts form an outer shell around the content source tree under `src/`. They answer three questions before any code executes:

1. Which framework versions are installed.
2. How that framework should render Markdown and MDX.
3. How formatting and CI should interpret the same files consistently.

Changing a single file can change what a developer sees locally, how PR checks behave, or where the generated site points at. This document connects each file to the toolchain step it influences so those consequences are predictable rather than surprising.

[No sources needed since this section introduces context without analyzing specific code]

## Project Structure

The repository root contains only configuration and documentation. All application code, page routes, layouts, content collections, and public assets live under `src/`, `public/`, and `.github/workflows/`.

```mermaid
graph TB
  Config["Top-Level Configuration"]
  Package["package.json<br/>manifest and scripts"]
  Prettier[".prettierrc<br/>Prettier defaults"]
  Editor[".editorconfig<br/>Editor guarantees"]
  Npm[".npmrc<br/>install behavior"]
  Product["PRODUCT.md<br/>product contract"]
  Readme["README.md<br/>onboarding entry point"]
  Workflows[".github/workflows/*<br/>CI automation"]
  Source["src/<br/>Astro application"]
  Public["public/<br/>static assets"]

  Config --> Source
  Package --> Config
  Package --> Workflows
  Prettier --> Source
  Editor --> Source
  Npm --> Package
  Product --> Readme
  Workflows --> Package
  Source --> Public
```

**Diagram sources **
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [package.json:1-21](file://package.json#L1-L21)
- [.prettierrc:1-7](file://.prettierrc#L1-L7)
- [.editorconfig:1-9](file://.editorconfig#L1-L9)
- [.npmrc:1-1](file://.npmrc#L1-L1)
- [PRODUCT.md:1-60](file://PRODUCT.md#L1-L60)
- [README.md:1-36](file://README.md#L1-L36)

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

## Core Configuration Files

### astro.config.mjs

This file is the primary control surface for the Astro build. It defines the site identity, URL routing rules, integrations, and Markdown rendering options.

Key responsibilities:

| Aspect | Configuration value | Effect |
|---|---|---|
| Site origin | `https://ninobanjaluka.github.io` | Every generated link, sitemap entry, and canonical reference uses this base URL instead of a relative default. |
| Routing format | `trailingSlash: "never"` | Post URLs end without a trailing slash, which keeps links compact and consistent with static hosting expectations. |
| Integrations | `mdx()` and `sitemap()` | Enables `.mdx` frontmatter posts and automatic sitemap generation during builds. |
| Code highlighting theme | `shikiConfig.theme: "github-dark"` | Syntax-highlighted blocks use the GitHub dark palette regardless of reader browser preferences. |
| Code block wrapping | `shikiConfig.wrap: true` | Long highlighted lines wrap inside the rendered card rather than overflowing horizontally. |
| Module system | `defineConfig` from `astro/config` | Provides TypeScript-aware validation of the entire object schema. |

Runtime integration decisions also have consequences beyond styling: adding a third integration changes what the CLI understands as a valid configuration, while changing `trailingSlash` alters every generated path and requires attention if external links point to old URLs.

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

### package.json

The manifest declares the module type, version, scripts, runtime dependencies, and development-only tools.

Script behavior:

| Script | Shell command | Typical use |
|---|---|---|
| `dev` | `astro dev` | Starts the local development server with hot reload. |
| `build` | `astro build` | Produces the static output directory consumed by deployment. |
| `preview` | `astro preview` | Serves the built output locally to inspect final assets before committing. |
| `format` | `prettier --write src/` | Formats all tracked source code under `src/` in place. |

Operational characteristics worth noting:

- `"type": "module"` makes `.mjs` and ESM imports standard; `.astro` files consume packages as ES modules.
- Runtime dependencies include the core framework (`astro`), MDX support, RSS feed generation, sitemap generation, and slug creation utilities. These affect both install size and available page functionality.
- Prettier lives under `devDependencies`, meaning production deployments do not require its binary unless formatting runs explicitly.

The workflow files bind directly to `npm run dev`, `npm run build`, and `npm ci --legacy-peer-deps`. Updating script names breaks CI silently at runtime; keeping command names stable preserves the integration boundary.

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)

### .prettierrc

Prettier reads this JSON configuration whenever invoked through the script or an editor plugin.

Current settings and their consequences:

| Key | Value | Impact |
|---|---|---|
| `semi` | `true` | Statements end with semicolons. |
| `singleQuote` | `false` | Strings use double quotes. |
| `tabWidth` | `2` | Indentation width matches the editor configuration. |
| `trailingComma` | `all` | Trailing commas appear even in single-line collections. |
| `printWidth` | `100` | Lines exceeding 100 characters are wrapped during `npm run format`. |

Because the format command targets only `src/`, configuration drift into untracked directories does not produce noise. Consistent line length matters most for collaborative diffs across editors that previously formatted differently.

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [.prettierrc:1-7](file://.prettierrc#L1-L7)

### .editorconfig

This file establishes baseline whitespace and encoding assumptions for any compatible editor.

| Property | Value | Meaning |
|---|---|---|
| `root` | `true` | Stops ancestor directories from layering additional configuration. |
| `indent_style` | `space` | Forbids raw tabs everywhere in the repository. |
| `indent_size` | `2` | Two spaces represent one indentation level. |
| `end_of_line` | `lf` | Forces Unix line endings. |
| `charset` | `utf-8` | Non-ASCII content, including Serbian diacritics, is preserved without conversion. |
| `trim_trailing_whitespace` | `true` | Removes invisible whitespace at line ends. |
| `insert_final_newline` | `true` | Prevents commits caused by missing terminal newlines. |

These guarantees matter more for PR reviews than for compilation: two collaborators using different editors can otherwise introduce unrelated newline or tab differences across many files before anything fails to build.

**Section sources**
- [.editorconfig:1-9](file://.editorconfig#L1-L9)

### .npmrc

A single flag controls peer dependency resolution behavior:

| Setting | Value | Behavior |
|---|---|---|
| `legacy-peer-deps` | `true` | npm installs according to Node 15-era logic rather than strict peer validation. |

This setting is intentionally mirrored in both workflow scripts. Because it relaxes peer resolution, some package graphs resolve successfully here that might fail under stricter resolution or on other tools relying on peer constraints. Any future removal would make `npm ci` reject incompatible dependency graphs immediately during installation.

**Section sources**
- [.npmrc:1-1](file://.npmrc#L1-L1)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)

### PRODUCT.md

`PRODUCT.md` is the authoritative product contract. It is not executable, but it constrains implementation decisions made elsewhere in the repository.

Representative areas:

- Platform is described as a static Astro site on GitHub Pages with no server, database, authentication, contact form, or metrics.
- English is canonical, and Serbian translations must remain fully present wherever offered by the language toggle.
- Content is authored as MDX under `src/content/`, divided among photography, code, art, and life sections.
- Shared metadata fields such as date, excerpt, tags, draft, pinned status, and cover image define post structure indirectly referenced by the content utilities and pages.
- Brand voice and copyright restrictions guide copy writing and media handling.
- Success is measured by reading depth across the archive, not visitor acquisition.

Maintainers should treat unresolved open questions in the document—such as whether a fifth section justifies itself—as scope guards rather than immediate tasks.

**Section sources**
- [PRODUCT.md:1-60](file://PRODUCT.md#L1-L60)

### README.md

The README is the first human-facing document. It summarizes the four content sections, explains the migration from WordPress, provides the published URL, and states the license.

It complements `PRODUCT.md` by offering onboarding guidance intended for visitors and collaborators who have not yet read the deeper product document. It deliberately avoids embedding build instructions so operational details stay near `package.json` and the workflows instead of fragmenting across prose.

**Section sources**
- [README.md:1-36](file://README.md#L1-L36)

## Build and Toolchain Mapping

The table below maps each top-level configuration area to the concrete toolchain steps affected by local development and continuous integration.

| Configuration area | Affected toolchain step | Change typically affects |
|---|---|---|
| `astro.config.mjs` `site` | Deployment URL, sitemap paths | Generated links and SEO metadata. |
| `astro.config.mjs` `trailingSlash` | Route resolution | All internal and generated links. |
| `astro.config.mjs` integrations | Astro build pipeline | Enabled features such as MDX and sitemap generation. |
| `astro.config.mjs` Shiki options | Markdown rendering | Highlighting theme and wrapped code blocks. |
| `package.json` `scripts` | Local CLI and CI jobs | Commands available to developers and GitHub Actions runners. |
| `package.json` dependencies | Dependency installation, feature availability | Runtime capabilities and lockfile contents. |
| `package.json` devDependencies | Formatting pass | Whether Prettier exists in automated environments. |
| `.prettierrc` | `npm run format` and editor integration | Line length, semicolons, quotes, and indentation applied to `src/`. |
| `.editorconfig` | Editor normalization | Tabs, spaces, line endings, UTF-8 encoding, and trailing whitespace. |
| `.npmrc` | `npm install`, `npm ci`, and workflow installs | Peer dependency compatibility during dependency resolution. |
| `PRODUCT.md` | Review judgment | Acceptance of new sections, translations, branding, and capability changes. |
| `README.md` | First contact and navigation | External understanding of the project purpose and hosted location. |
| Workflow build job | `npm ci --legacy-peer-deps` then `npm run build` | Artifact upload under `dist/`. |
| Workflow deploy job | GitHub Pages publish | Target environment and published endpoint. |
| PR check workflow | Same install plus build | Merge gate for pull requests targeting `main`. |

```mermaid
flowchart TD
  Developer["Developer edits config"]
  Install["npm ci or install"]
  Resolve["Peer resolution<br/>affected by .npmrc"]
  Format["Format source tree<br/>driven by .prettierrc"]
  LintChecks["Editor normalization<br/>driven by .editorconfig"]
  Dev["npm run dev"]
  Build["npm run build"]
  CIGate["PR check workflow"]
  Deploy["Deploy workflow"]
  Pages["GitHub Pages artifact"]

  Developer --> Install
  Install --> Resolve
  Developer --> Format
  Format --> LintChecks
  Developer --> Dev
  Developer --> Build
  Build --> CIGate
  Build --> Deploy
  CIGate --> Pages
  Deploy --> Pages
```

**Diagram sources **
- [.npmrc:1-1](file://.npmrc#L1-L1)
- [.prettierrc:1-7](file://.prettierrc#L1-L7)
- [.editorconfig:1-9](file://.editorconfig#L1-L9)
- [package.json:1-21](file://package.json#L1-L21)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)

**Section sources**
- [.npmrc:1-1](file://.npmrc#L1-L1)
- [.prettierrc:1-7](file://.prettierrc#L1-L7)
- [.editorconfig:1-9](file://.editorconfig#L1-L9)
- [package.json:1-21](file://package.json#L1-L21)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)

## Impact on `npm run dev` and `npm run build`

The following flow shows how a configuration change propagates through the development and build paths.

```mermaid
sequenceDiagram
  participant Dev as "Developer"
  participant NPM as "NPM runtime"
  participant Astro as "Astro CLI"
  participant Pkg as "Integrations and plugins"
  participant Output as "dist output"

  Dev->>NPM: Run dev or build script
  NPM->>Astro: Invoke Astro with current working directory
  Astro->>Pkg: Load configured integrations
  Pkg-->>Astro: MDX + sitemap adapters ready
  Astro->>Astro: Apply site URL and trailing slash policy
  Astro->>Output: Write rendered files
  Note over Output: Preview and deployment depend on this artifact
```

**Diagram sources **
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

Practical implications:

| File changed | Effect on `npm run dev` | Effect on `npm run build` |
|---|---|---|
| `astro.config.mjs` site or `trailingSlash` | Server may serve unexpected paths after restart. | Generated links and sitemap shift to new addresses. |
| `astro.config.mjs` integrations | New or missing build-time features. | A removed integration breaks asset or route generation. |
| `astro.config.mjs` Shiki options | Live previews show different syntax highlighting. | Final markdown output reflects updated theme or wrapping. |
| `package.json` scripts | Changes command discovery for the whole repository. | CI stops recognizing renamed or removed commands. |
| `package.json` dependencies | Version mismatch appears during install or import. | Lockfile and output may differ across machines without re-locking. |
| `.prettierrc` | No effect until formatting runs. | No build failure; only formatting-pass output differs. |
| `.editorconfig` | Editors normalize newly edited files differently. | No direct build impact, but reduces noisy diffs. |
| `.npmrc` | Installs or rejects incompatible peers differently. | `npm ci` may succeed locally but fail elsewhere if flags diverge from CI. |
| `PRODUCT.md` | Silent until a reviewer compares against the contract. | Potentially changes scope acceptance without triggering code failures. |
| `README.md` | Only visible to readers. | Zero functional impact on toolchain execution. |

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [package.json:1-21](file://package.json#L1-L21)
- [.prettierrc:1-7](file://.prettierrc#L1-L7)
- [.editorconfig:1-9](file://.editorconfig#L1-L9)
- [.npmrc:1-1](file://.npmrc#L1-L1)
- [PRODUCT.md:1-60](file://PRODUCT.md#L1-L60)
- [README.md:1-36](file://README.md#L1-L36)

## Dependency Analysis

Top-level configuration files create a layered dependency chain. Manifest declarations drive installation; workspace configuration shapes installation behavior; editor and formatter files shape review friction; workflow files bind everything together; and documentation sets behavioral expectations.

```mermaid
graph LR
  Package["package.json"]
  Config["astro.config.mjs"]
  Runtime["@astrojs/mdx"]
  Sitemap["@astrojs/sitemap"]
  RSS["@astrojs/rss"]
  Slugger["github-slugger"]
  PrettierCfg[".prettierrc"]
  EditorCfg[".editorconfig"]
  NpmCfg[".npmrc"]
  PR["pr-check.yml"]
  Deploy["deploy.yml"]
  Docs["PRODUCT.md and README.md"]

  Package --> Config
  Config --> Runtime
  Config --> Sitemap
  Package --> RSS
  Package --> Slugger
  Package --> PrettierCfg
  Package --> EditorCfg
  NpmCfg --> Package
  PR --> Package
  Deploy --> Package
  Docs --> Package
```

**Diagram sources **
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [.npmrc:1-1](file://.npmrc#L1-L1)
- [.prettierrc:1-7](file://.prettierrc#L1-L7)
- [.editorconfig:1-9](file://.editorconfig#L1-L9)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)

The most significant coupling is between `package.json`, `.npmrc`, and the workflow files. Each commit touching the manifest should be tested with `npm ci`, because CI does not simulate an interactive developer install. Similarly, changing `package.json` without updating `package-lock.json` risks divergent outputs between machines. Documentation files have lower technical coupling but higher semantic coupling: a change that violates a stated principle can still merge successfully if reviewers miss `PRODUCT.md`.

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [.npmrc:1-1](file://.npmrc#L1-L1)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [PRODUCT.md:1-60](file://PRODUCT.md#L1-L60)

## Troubleshooting Guide

Common issues and their likely origins in this configuration layer:

| Symptom | Likely configuration cause | Verification approach |
|---|---|---|
| `npm ci` fails with peer dependency errors | Incompatible peer graph outside `.npmrc` allowance, or a flag mismatch with CI. | Run the exact workflow command `npm ci --legacy-peer-deps`. |
| Code blocks use a different highlight palette | `shikiConfig.theme` changed or omitted. | Inspect the Markdown renderer section of the Astro config. |
| Links generate incorrectly in deployed output | `site` or `trailingSlash` changed without updating references. | Compare the built site’s actual URLs against the configured `site` value. |
| Prettier formats unexpectedly differently | `printWidth`, quoting, semicolons, or indent settings altered. | Re-run `npm run format` and compare with previous committed formatting. |
| Editors reintroduce tabs or Windows line endings | Missing or misapplied `.editorconfig` in the editing environment. | Open a file’s inspector and confirm space indentation, LF endings, and UTF-8. |
| MDX posts fail to process | `@astrojs/mdx` not listed under dependencies or the integration removed. | Confirm both dependency and integration entries exist. |
| Sitemap omits pages | Sitemap integration missing or generated output excluded from the artifact path. | Ensure the integration is enabled and the workflow uploads `dist/`. |
| PR check passes locally but fails in CI | Dependency or lockfile divergence. | Replicate `setup-node`, `npm ci --legacy-peer-deps`, and `npm run build` exactly. |
| `npm run format` modifies unwanted files | Glob pattern in the format script expanded beyond expectations. | Confirm the command targets `src/` and not a broader directory. |

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [package.json:1-21](file://package.json#L1-L21)
- [.npmrc:1-1](file://.npmrc#L1-L1)
- [.prettierrc:1-7](file://.prettierrc#L1-L7)
- [.editorconfig:1-9](file://.editorconfig#L1-L9)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)

## Conclusion

These top-level files separate three concerns cleanly:

- `package.json` defines what the project depends on and what commands the platform exposes.
- `astro.config.mjs` defines how Astro interprets content and produces URLs.
- `.prettierrc`, `.editorconfig`, and `.npmrc` ensure people and machines agree about whitespace and dependency resolution.
- `PRODUCT.md` and `README.md` define intent and first-entry behavior.
- The workflow files anchor the local experience to a repeatable CI path.

Because the build itself depends primarily on the manifest and Astro configuration, most breaking changes cluster there. Formatting and documentation changes rarely fail builds but frequently improve long-term maintainability and cross-editor consistency. When extending the portfolio, the safest sequence is to update the manifest or configuration, run both `npm run dev` and `npm run build`, verify the resulting URLs and generated artifacts, and then keep formatting and CI commands synchronized with the change.

[No sources needed since this section summarizes findings]