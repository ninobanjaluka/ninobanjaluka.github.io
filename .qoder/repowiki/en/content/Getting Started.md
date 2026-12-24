# Getting Started

<cite>
**Referenced Files in This Document**
- [package.json](file://package.json)
- [README.md](file://README.md)
- [.npmrc](file://.npmrc)
- [.prettierrc](file://.prettierrc)
- [.editorconfig](file://.editorconfig)
- [astro.config.mjs](file://astro.config.mjs)
- [src/content.config.ts](file://src/content.config.ts)
- [src/utils/posts.ts](file://src/utils/posts.ts)
- [src/pages/index.astro](file://src/pages/index.astro)
- [src/content/code/breathwork-app.mdx](file://src/content/code/breathwork-app.mdx)
- [package-lock.json](file://package-lock.json)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Dependency Analysis](#dependency-analysis)
7. [Performance Considerations](#performance-considerations)
8. [Troubleshooting Guide](#troubleshooting-guide)
9. [Conclusion](#conclusion)

## Introduction
This guide explains how to set up the repository locally, run it for development, validate builds, and write your first blog post safely. The project is an Astro-based portfolio with four content collections: photography, code, art, and life. Content is written as MDX files validated by a Zod schema before build time.

The workflow is intentionally minimal:
- Install dependencies from the lockfile.
- Start the development server.
- Validate formatting.
- Preview or build.
- Commit changes that pass validation.

All commands below assume Node.js v20 LTS through v24, npm 10+, and Git are available on your machine.

## Project Structure
The repository follows a flat, feature-oriented layout:

- `package.json` declares scripts, runtime dependencies, and dev-only tools.
- `.npmrc` pins npm dependency-resolution behavior.
- `.prettierrc` and `.editorconfig` define shared formatting conventions.
- `astro.config.mjs` configures Astro, integrations, and markdown tooling.
- `src/` contains pages, components, layouts, content, utilities, and assets.
- `src/content/` holds MDX posts grouped by collection.
- `public/` holds static resources.
- `.github/workflows/` contains GitHub Actions for deployment and pull-request checks.

```mermaid
graph TB
  Developer["Developer"]
  NPM["npm scripts<br/>install / dev / build / preview"]
  Node["Node.js"]
  NPMRC[".npmrc"]
  Prettier[".prettierrc"]
  EditorConfig[".editorconfig"]
  Astro["Astro Runtime"]
  Config["astro.config.mjs"]
  Schema["Content schema<br/>src/content.config.ts"]
  Collections["Content collections<br/>src/content/*"]
  Pages["Pages<br/>src/pages/*"]
  Output["Static site"]

  Developer --> NPM
  NPM --> Node
  NPM --> NPMRC
  NPM --> Prettier
  NPM --> Astro
  Astro --> Config
  Config --> Schema
  Schema --> Collections
  Config --> Pages
  Pages --> Output
  NPM --> Output
```

**Diagram sources**
- [package.json:1-21](file://package.json#L1-L21)
- [.npmrc:1-1](file://.npmrc#L1-L1)
- [.prettierrc:1-7](file://.prettierrc#L1-L7)
- [.editorconfig:1-9](file://.editorconfig#L1-L9)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/index.astro:1-200](file://src/pages/index.astro#L1-L200)

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [README.md:1-36](file://README.md#L1-L36)

## Core Components
- **Package scripts**: `dev`, `build`, `preview`, and `format`. These wrap Astro’s dev server, production build, local preview, and Prettier formatting.
- **Content schema**: Defines required frontmatter fields and optional collection-specific fields, enforcing data integrity at build time.
- **Page composition**: Index page collects all non-draft posts, sorts pinned items first and then by date, and renders only the newest six entries.
- **Utility**: A companion-filter function removes Serbian-language duplicates when an English file also exists, ensuring consistent cross-collection handling across photography, code, life, and art.

Key responsibilities:
- `package.json`: entry points for developer workflows.
- `.npmrc`: ensures deterministic peer dependency resolution during install.
- `.prettierrc` + `.editorconfig`: unified indentation, quotes, trailing commas, line endings, and character encoding.
- `astro.config.mjs`: enables MDX, sitemap generation, base site URL, slug style, and syntax highlighting theme.
- `src/content.config.ts`: defines loaders and Zod schemas per collection.
- `src/utils/posts.ts`: filtering helpers used by index and collection pages.
- `src/pages/index.astro`: homepage post aggregation and sorting logic.

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [.npmrc:1-1](file://.npmrc#L1-L1)
- [.prettierrc:1-7](file://.prettierrc#L1-L7)
- [.editorconfig:1-9](file://.editorconfig#L1-L9)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/pages/index.astro:1-200](file://src/pages/index.astro#L1-L200)

## Architecture Overview
The setup flow connects your shell, npm, Node, and Astro into a predictable cycle.

```mermaid
sequenceDiagram
    participant Dev as "Developer"
    participant Shell as "Shell"
    participant NPM as "npm"
    participant Lock as "package-lock.json"
    participant NPMRC as ".npmrc"
    participant FS as "Filesystem"
    participant Astro as "Astro Runtime"
    participant Schema as "Zod Schema<br/>content.config.ts"
    participant Build as "Build Output"

    Dev->>Shell: npm ci
    Shell->>NPM: install --ignore-scripts
    NPM->>Lock: read lockfile hashes
    NPM->>NPMRC: apply peer dependency resolution
    NPM->>FS: create node_modules
    Dev->>Shell: npm run dev
    Shell->>NPM: astro dev
    NPM->>Astro: start dev server
    Astro->>Schema: load collections and validate frontmatter
    Schema-->>Astro: typed content or schema errors
    Dev->>Shell: npm run format
    Shell->>NPM: prettier --write src/
    Dev->>Shell: npm run build
    Shell->>NPM: astro build
    NPM->>Astro: compile pages and collect content
    Astro->>Schema: validate again
    Astro->>Build: generate static output
```

**Diagram sources**
- [package.json:1-21](file://package.json#L1-L21)
- [package-lock.json:1-50](file://package-lock.json#L1-L50)
- [.npmrc:1-1](file://.npmrc#L1-L1)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Detailed Component Analysis

### Development Scripts
| Script | Command | Purpose | Expected outcome |
|---|---:|---|---|
| `dev` | `astro dev` | Starts the interactive development server | A running preview server, hot reload, and console hints for local URLs |
| `build` | `astro build` | Compiles the full static site | A clean `dist/` directory produced by Astro |
| `preview` | `astro preview` | Serves the built output locally | A local server serving `dist/` for testing the production build |
| `format` | `prettier --write src/` | Applies Prettier rules under `src/` | Rewrites files using configuration in `.prettierrc` and `.editorconfig` |

These commands are declared in `package.json`. Use them from the repository root.

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)

### Installation and Dependency Resolution
Recommended installation order:

1. Verify Node.js. The repository ships a `package-lock.json` for exact installs and includes Astro ecosystem packages that declare supported Node ranges. The Node v24 environment can work when you choose compatible versions and let `package-lock.json` pin transitive builds.
2. Run `npm ci`. This installs exactly what the lockfile specifies. It fails if the lockfile differs from `package.json`, which protects against accidental drift.
3. If you must use `npm install`, add `--legacy-peer-deps` since `.npmrc` sets `legacy-peer-deps=true`. In modern npm, this setting applies automatically, but the flag makes the intent explicit when needed.

Notes:
- `.npmrc` enables legacy peer dependency resolution.
- `package-lock.json` records the resolved tree so `npm ci` can reproduce it deterministically.
- `node_modules/` is ignored, so do not commit generated folders.

Common issues:
- Missing dependencies: Re-run `npm ci` from the repository root and ensure no unrelated `package.json` or lockfile edits are staged.
- Peer dependency conflicts: Keep `.npmrc` untouched; do not override `legacy-peer-deps` unless you intentionally update peer constraints.
- Platform-specific native packages: Astro and its bindings ship optional platform binaries; allow npm to resolve them instead of forcing a specific engine beyond what is declared.

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [package-lock.json:1-50](file://package-lock.json#L1-L50)
- [.npmrc:1-1](file://.npmrc#L1-L1)

### Formatting and Linting Conventions
Prettier drives formatting. The rules live in `.prettierrc`:
- Semicolons enabled.
- Double quotes enforced.
- Two-space tab width.
- Trailing commas everywhere compatible syntax permits.
- Print width 100 columns.

`.editorconfig` augments editor behavior:
- Space-based indentation, size 2.
- LF end-of-line.
- UTF-8 charset.
- Trim trailing whitespace.
- Insert final newline.

Where formatting applies:
- The `format` script runs Prettier on every file under `src/`.
- `.prettierrc` controls JS, TS, JSON, Astro, Markdown, and MDX by default for many ecosystems, including Astro templates inside `.astro` files where applicable.
- CSS files under `src/` should follow Prettier defaults because CSS is included when formatted under `src/`.
- Configuration files directly under the repository root (such as `package.json` or `astro.config.mjs`) are not included by the current format command. To format those, call Prettier explicitly against those paths or adjust the pattern to include the repository root as needed.
- `.editorconfig` affects editors that respect EditorConfig; it does not change how Prettier formats files, but together they make editor saving consistent with automated formatting.

Before committing:
- Run `npm run format`.
- Inspect changes, especially quote styles and semicolons.
- Ensure line endings match LF across platforms.

Example format scope:
- `src/**` receives automatic formatting.
- Repository-root configs require explicit invocation outside the current script definition.

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [.prettierrc:1-7](file://.prettierrc#L1-L7)
- [.editorconfig:1-9](file://.editorconfig#L1-L9)

### First Post Checklist
Use this checklist to add a new post without breaking the build.

1. Choose the correct folder:
   - Photography: `src/content/photography/`
   - Code: `src/content/code/`
   - Art: `src/content/art/`
   - Life: `src/content/life/`

2. Create an MDX file named after the article. Example reference filename: `breathwork-app.mdx` under `src/content/code/`.

3. Define frontmatter that passes the schema:
   - Required base fields:
     - `title`: string
     - `date`: valid ISO date
     - `excerpt`: string
     - `tags`: array of strings, optional
     - `draft`: boolean, defaults to false
     - `pinned`: boolean, defaults to false
     - `coverImage`: string, optional
   - Collection-specific optional fields:
     - Photography: `camera`, `location`, `coverImage`
     - Code: `tech` array, `repo` URL, `coverImage`
     - Life: `camera`, `location`
     - Art: `medium`, `tools`

4. Confirm draft behavior:
   - When `draft` is true, collection queries filter it out.
   - The homepage excludes drafts and shows only non-draft posts.

5. Confirm pinned behavior:
   - `pinned: true` moves a post toward the top during homepage sorting.
   - After pinned entries, sorting falls back to descending `date`.

6. Validate and format:
   - Run `npm run format`.
   - Run `npm run build` to validate schema and page compilation.
   - Fix any schema errors reported during build before committing.

7. Preview:
   - Run `npm run dev` to confirm rendering, routing, and links.
   - Run `npm run preview` after `npm run build` to test the production bundle.

8. Commit:
   - Stage the new post and related changes.
   - Avoid editing `node_modules` or generated outputs.

Frontmatter example references:
- See `src/content/code/breathwork-app.mdx` for a working title, date, excerpt, tech tags, and body content.
- All other collections extend the same base schema and behave similarly.

```mermaid
flowchart TD
  Start(["Create MDX"]) --> Location["Choose section folder<br/>photography / code / art / life"]
  Location --> Frontmatter["Add required frontmatter<br/>title, date, excerpt, tags"]
  Frontmatter --> Draft{"Is draft?"}
  Draft -->|Yes| DraftBehavior["Post hidden from index<br/>and filtered by collection query"]
  Draft -->|No| Publish["Post visible in collections"]
  Publish --> Pins{"Is pinned?"}
  DraftBehavior --> Pins
  Pins -->|Yes| TopSort["Sorts near top, still by newest"]
  Pins -->|No| DateSort["Sorts by newest date"]
  TopSort --> FormatRun["Run npm run format"]
  DateSort --> FormatRun
  FormatRun --> Build["Run npm run build"]
  Build --> Valid{"Build passed?"}
  Valid -->|No| FixErrors["Fix schema or Astro errors"]
  FixErrors --> FormatRun
  Valid -->|Yes| Preview["npm run preview"]
  Preview --> Commit["Commit and push"]
```

**Diagram sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/index.astro:1-200](file://src/pages/index.astro#L1-L200)
- [src/content/code/breathwork-app.mdx:1-50](file://src/content/code/breathwork-app.mdx#L1-L50)

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/pages/index.astro:1-200](file://src/pages/index.astro#L1-L200)
- [src/content/code/breathwork-app.mdx:1-50](file://src/content/code/breathwork-app.mdx#L1-L50)

### Data Model for Posts
Posts share a base schema extended per collection. Optional fields vary by section.

```mermaid
erDiagram
  BASE_SCHEMA {
    string title PK
    date date PK
    string excerpt
    string[] tags
    boolean draft
    boolean pinned
    string coverImage
  }

  PHOTOGRAPHY_COLLECTION ||--|| BASE_SCHEMA : "extends"
  CODE_COLLECTION ||--|| BASE_SCHEMA : "extends"
  LIFE_COLLECTION ||--|| BASE_SCHEMA : "extends"
  ART_COLLECTION ||--|| BASE_SCHEMA : "extends"

  PHOTOGRAPHY_COLLECTION {
    string camera
    string location
    string coverImage
  }

  CODE_COLLECTION {
    string[] tech
    string repo_url
    string coverImage
  }

  LIFE_COLLECTION {
    string camera
    string location
  }

  ART_COLLECTION {
    string medium
    string[] tools
  }
```

**Diagram sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

### Sorting and Filtering Pipeline
The homepage collects all non-draft posts across sections, filters Serbian companions, sorts pinned entries before others, and then slices the newest six entries.

```mermaid
flowchart TD
  Load["Load collections"] --> FilterDraft["Exclude draft posts"]
  FilterDraft --> MapSection["Map each post to section and href"]
  MapSection --> FilterSr["Remove duplicate Serbian companions"]
  FilterSr --> SortPinned["Sort pinned entries first"]
  SortPinned --> SortDate["Sort remaining by newest date"]
  SortDate --> Slice["Keep latest six"]
  Slice --> Render["Render homepage cards"]
```

**Diagram sources**
- [src/pages/index.astro:1-200](file://src/pages/index.astro#L1-L200)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

**Section sources**
- [src/pages/index.astro:1-200](file://src/pages/index.astro#L1-L200)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

### Configuration Summary
| File | Role |
|---|---|
| `package.json` | Declares `dev`, `build`, `preview`, and `format` scripts plus runtime dependencies |
| `.npmrc` | Enables legacy peer dependency resolution for deterministic installs |
| `.prettierrc` | Sets quoting, semicolons, width, tabs, and trailing commas for Prettier |
| `.editorconfig` | Enforces spaces, indent size, line endings, and final newline in supported editors |
| `astro.config.mjs` | Configures Astro site URL, trailing slash behavior, integrations, and syntax highlight theme |
| `src/content.config.ts` | Defines collection loaders and Zod schemas for validation |

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [.npmrc:1-1](file://.npmrc#L1-L1)
- [.prettierrc:1-7](file://.prettierrc#L1-L7)
- [.editorconfig:1-9](file://.editorconfig#L1-L9)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Dependency Analysis
Runtime and tooling dependencies are centralized in `package.json`:
- `astro` powers page compilation and asset pipelines.
- `@astrojs/mdx` enables MDX content processing.
- `@astrojs/sitemap` generates sitemaps.
- `@astrojs/rss` supports RSS endpoints.
- `github-slugger` provides stable URL slugs.
- `prettier` is a development-only formatter.

```mermaid
graph TB
  App["Site"]
  Astro["astro"]
  MDX["@astrojs/mdx"]
  Sitemap["@astrojs/sitemap"]
  RSS["@astrojs/rss"]
  Slugger["github-slugger"]
  Prettier["prettier"]

  App --> Astro
  Astro --> MDX
  Astro --> Sitemap
  App --> RSS
  App --> Slugger
  App -.dev only .-> Prettier
```

**Diagram sources**
- [package.json:1-21](file://package.json#L1-L21)

## Performance Considerations
- Prefer `npm ci` in CI and fresh clones for deterministic, reproducible installs.
- Keep frontmatter minimal and accurate; schema validation happens eagerly during collection loading and builds.
- Pin content filenames consistently; duplicate names across languages are handled by the companion filter in `src/utils/posts.ts`.
- Limit large images under `src/` and place assets appropriately under `public/` when static resources are embedded via absolute routes.
- Build once and preview with `npm run preview` rather than repeatedly restarting `dev` for production-like results.
- Format once with `npm run format` and avoid mixed quotes or inconsistent widths.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Node version mismatch:
  - Symptom: Unexpected failures from native packages or engines.
  - Action: Use a Node version range compatible with the installed lockfile and ecosystem plugins. Check the Node declaration in relevant subdependencies if needed. Switch versions with a Node version manager if available.
- Missing dependencies:
  - Symptom: Module not found or stale `node_modules`.
  - Action: Delete nothing initially. Run `npm ci` from the repository root. If lockfile drift is suspected, compare staging changes to `package.json` and `package-lock.json`.
- Peer dependency conflicts:
  - Symptom: Warnings or errors about incompatible peers.
  - Action: Respect `.npmrc`; do not remove `legacy-peer-deps=true` unless updating package peer constraints. If installing manually, add `--legacy-peer-deps`.
- Build-time schema validation failure:
  - Symptom: Errors stating a missing or invalid frontmatter field.
  - Action: Compare your MDX frontmatter against the Zod schema in `src/content.config.ts`. Add the required `title`, `date`, and `excerpt` fields. Mark `draft: true` temporarily while fixing content, rebuild, then remove the draft flag.
- Formatting differences:
  - Symptom: Unexpected diffs for quotes or trailing commas.
  - Action: Run `npm run format`. Confirm `.prettierrc` and `.editorconfig` are unchanged. Remember that the `format` script currently targets `src/`; repository-root configurations may need explicit invocation.
- Local preview differences:
  - Symptom: Links or assets differ between `dev` and `preview`.
  - Action: Always run `npm run build` followed by `npm run preview` to verify production output. Check `astro.config.mjs` for trailing slash and site URL settings.

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [package-lock.json:1-50](file://package-lock.json#L1-L50)
- [.npmrc:1-1](file://.npmrc#L1-L1)
- [.prettierrc:1-7](file://.prettierrc#L1-L7)
- [.editorconfig:1-9](file://.editorconfig#L1-L9)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Conclusion
To get started quickly:
- Install dependencies with `npm ci`.
- Start the dev server with `npm run dev`.
- Format code with `npm run format`.
- Validate with `npm run build`.
- Test the output with `npm run preview`.
- Write MDX posts following the Zod schema in `src/content.config.ts`, check draft and pinned behavior, and commit only validated changes.

Following this sequence keeps development predictable and prevents common setup and validation errors.