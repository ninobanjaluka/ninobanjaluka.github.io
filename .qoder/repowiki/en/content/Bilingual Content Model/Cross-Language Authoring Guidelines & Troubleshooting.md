# Cross-Language Authoring Guidelines & Troubleshooting

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [package.json](file://package.json)
- [src/content.config.ts](file://src/content.config.ts)
- [src/utils/posts.ts](file://src/utils/posts.ts)
- [src/components/LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [src/layouts/PostLayout.astro](file://src/layouts/PostLayout.astro)
- [src/pages/code/[slug].astro](file://src/pages/code/[slug].astro)
- [src/pages/photography/[slug].astro](file://src/pages/photography/[slug].astro)
- [src/pages/life/[slug].astro](file://src/pages/life/[slug].astro)
- [src/pages/art/[slug].astro](file://src/pages/art/[slug].astro)
- [src/pages/photography/index.astro](file://src/pages/photography/index.astro)
- [src/pages/rss.xml.js](file://src/pages/rss.xml.js)
- [.github/workflows/pr-check.yml](file://.github/workflows/pr-check.yml)
- [.github/workflows/deploy.yml](file://.github/workflows/deploy.yml)
- [src/content/photography/golden-hour-vrbas.mdx](file://src/content/photography/golden-hour-vrbas.mdx)
- [src/content/photography/golden-hour-vrbas.sr.mdx](file://src/content/photography/golden-hour-vrbas.sr.mdx)
- [src/content/code/banjaluka-trees.mdx](file://src/content/code/banjaluka-trees.mdx)
- [src/content/code/banjaluka-trees.sr.mdx](file://src/content/code/banjaluka-trees.sr.mdx)
- [src/content/life/camera-death.mdx](file://src/content/life/camera-death.mdx)
- [src/content/art/flow-fields.mdx](file://src/content/art/flow-fields.mdx)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Dependency Analysis](#dependency-analysis)
7. [Performance Considerations](#performance-considerations)
8. [Pre-Commit Checklist](#pre-commit-checklist)
9. [Troubleshooting Guide](#troubleshooting-guide)
10. [Conclusion](#conclusion)

## Introduction
This guide explains how to author and maintain paired English and Serbian posts in this Astro-based portfolio. It focuses on keeping companion files in sync, validating against the site’s content schemas, correctly enabling the language toggle, managing drafts per-language, preventing drift between locales, adhering to the sibling-file naming convention, and testing behavior locally with the development server.

You will find a practical pre-commit checklist and a concise troubleshooting matrix mapped to real symptoms and resolutions grounded in the repository’s implementation.

## Project Structure
The repository organizes content by section and enforces locale pairing through explicit file naming:
- English originals live at `<id>.mdx`.
- Serbian companions live alongside as `<id>.sr.mdx`.

At build and dev time, each section’s `[slug].astro` page loads its English entry, discovers the matching Serbian module via a dynamic import, and wires both into a shared post layout that conditionally reveals translation-aware UI.

```mermaid
graph TB
  subgraph "Content"
    EN["English .mdx"]
    SR["Serbian .sr.mdx"]
  end

  subgraph "Pages"
    PCode["pages/code/[slug].astro"]
    PPhoto["pages/photography/[slug].astro"]
    PLife["pages/life/[slug].astro"]
    PA["pages/art/[slug].astro"]
  end

  subgraph "Rendering"
    Layout["layouts/PostLayout.astro"]
    Toggle["components/LanguageToggle.astro"]
  end

  EN --> PCode
  EN --> PPhoto
  EN --> PLife
  EN --> PA
  SR --> PCode
  SR --> PPhoto
  SR --> PLife
  SR --> PA

  PCode --> Layout
  PPhoto --> Layout
  PLife --> Layout
  PA --> Layout

  Layout --> Toggle
```

**Diagram sources**
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/pages/life/[slug].astro:1-41](file://src/pages/life/[slug].astro#L1-L41)
- [src/pages/art/[slug].astro:1-41](file://src/pages/art/[slug].astro#L1-L41)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

**Section sources**
- [README.md:1-36](file://README.md#L1-L36)
- [package.json:1-21](file://package.json#L1-L21)

## Core Components
- Content Collections and Schemas
  - A single base schema defines core fields for all posts.
  - Each collection extends this base with section-specific fields:
    - Photography: camera, location
    - Code: tech, repo
    - Art: medium, tools
    - Life: camera, location
  - Validation happens when Astro parses MDX frontmatter against these Zod schemas during build.

- Pair Resolution and Rendering
  - Each section page loads its English entry via Astro content collections and eagerly collects `.sr.mdx` modules for the same section using dynamic import globs.
  - The page computes the base identifier by normalizing ids and then finds the exact matching Serbian module ending in “/{baseId}.sr.mdx”.
  - When found, it passes the Serbian content component, excerpt, and title into the shared layout.

- Shared Layout and Toggle
  - PostLayout decides whether to show the toggle based on the presence of Serbian content.
  - LanguageToggle renders a small button that swaps between languages using data attributes consumed elsewhere in the site.

- De-duplication Utilities
  - A helper filters out companion (.sr) entries wherever lists or feeds are built so SR posts do not appear twice.

- Build Automation
  - Pull requests run a full build job that exercises schema validation and static generation.
  - Deployments also perform builds on push to main.

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/pages/life/[slug].astro:1-41](file://src/pages/life/[slug].astro#L1-L41)
- [src/pages/art/[slug].astro:1-41](file://src/pages/art/[slug].astro#L1-L41)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)

## Architecture Overview
This section maps the runtime sequence when a user requests a post page, and how the site detects and surfaces a matching translation.

```mermaid
sequenceDiagram
  participant U as "User Browser"
  participant Page as "Section [slug].astro"
  participant CC as "Astro Collections"
  participant Glob as "Dynamic SR Import Glob"
  participant PL as "PostLayout.astro"
  participant T as "LanguageToggle.astro"

  U->>Page: "Request /section/slug"
  Page->>CC: "getCollection(section)"
  CC-->>Page: "English Entry"
  Page->>Glob: "Collect '*.sr.mdx' for section"
  Glob-->>Page: "SR Modules Map"
  Page->>Page: "Compute baseId, find '/{baseId}.sr.mdx'"
  alt Found SR
    Page->>PL: "Pass SrContent, srTitle, srExcerpt"
    PL->>T: "Render toggle (hasTranslation=true)"
  else Not Found
    Page->>PL: "No SrContent"
    PL->>T: "Do not render toggle"
  end
  PL-->>U: "HTML with optional language switcher"
```

**Diagram sources**
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/pages/life/[slug].astro:1-41](file://src/pages/life/[slug].astro#L1-L41)
- [src/pages/art/[slug].astro:1-41](file://src/pages/art/[slug].astro#L1-L41)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

## Detailed Component Analysis

### 1) Keeping Frontmatter Fields Identical Between Pairs
When editing a post, you should treat the following frontmatter fields as cross-locale constants except where explicitly noted:

- Always identical between the English and Serbian files:
  - date
  - tags
  - coverImage
  - Section-specific metadata that represents facts or references:
    - camera and location (Photography, Life)
    - tech and repo (Code)
    - medium and tools (Art)
- Translated naturally:
  - title
  - excerpt
  - body content

Use a working pair for reference patterns:
- Photography pair demonstrating identical technical metadata such as camera and location:
  - [src/content/photography/golden-hour-vrbas.mdx:1-35](file://src/content/photography/golden-hour-vrbas.mdx#L1-L35)
  - [src/content/photography/golden-hour-vrbas.sr.mdx:1-35](file://src/content/photography/golden-hour-vrbas.sr.mdx#L1-L35)
- Code pair demonstrating tags and repo identity:
  - [src/content/code/banjaluka-trees.mdx:1-9](file://src/content/code/banjaluka-trees.mdx#L1-L9)
  - [src/content/code/banjaluka-trees.sr.mdx:1-9](file://src/content/code/banjaluka-trees.sr.mdx#L1-L9)
- Other examples of section fields present in content:
  - Life frontmatter with location: [src/content/life/camera-death.mdx:1-7](file://src/content/life/camera-death.mdx#L1-L7)
  - Art frontmatter with medium and tools: [src/content/art/flow-fields.mdx:1-9](file://src/content/art/flow-fields.mdx#L1-L9)

Practical rule: after editing any frontmatter, diff the pair and verify only title/excerpt/body differ while all identifiers and metadata above remain byte-identical.

**Section sources**
- [src/content/photography/golden-hour-vrbas.mdx:1-35](file://src/content/photography/golden-hour-vrbas.mdx#L1-L35)
- [src/content/photography/golden-hour-vrbas.sr.mdx:1-35](file://src/content/photography/golden-hour-vrbas.sr.mdx#L1-L35)
- [src/content/code/banjaluka-trees.mdx:1-9](file://src/content/code/banjaluka-trees.mdx#L1-L9)
- [src/content/code/banjaluka-trees.sr.mdx:1-9](file://src/content/code/banjaluka-trees.sr.mdx#L1-L9)
- [src/content/life/camera-death.mdx:1-7](file://src/content/life/camera-death.mdx#L1-L7)
- [src/content/art/flow-fields.mdx:1-9](file://src/content/art/flow-fields.mdx#L1-L9)

### 2) Ensuring Both Variants Satisfy the Schema
Each collection declares a schema derived from a shared base and adds section-specific fields. Both the English and Serbian files must conform to the same collection schema. If either fails validation, the build will abort with a clear frontmatter error pointing to the offending field.

Validation points:
- Local: running a production build triggers collection parsing and schema enforcement.
- CI: pull requests run a build job that performs the same checks.

Recommended command:
- Validate changes locally before opening a pull request.

Automation references:
- Build scripts and commands: [package.json:4-9](file://package.json#L4-L9)
- PR CI: [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- Deployment pipeline also builds on main: [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)

Note: Do not add undeclared properties beyond your collection’s schema. Stick to fields defined for the collection to avoid surprises and keep parity simple.

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [package.json:4-9](file://package.json#L4-L9)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)

### 3) Drafts Are Per-Variant
Draft status is set per file. Filtering is applied per collection query so only non-draft entries enter the public build. That means you can safely mark one locale as draft while another remains published—each is processed independently.

- Draft filtering occurs when fetching collection entries for both individual pages and list views.
- Companion filtering ensures that when both variants exist, only one canonical entry (the base English id) shows up in listings and feeds.

Examples:
- Single-page fetch with draft exclusion and companion filtering for a section:
  - [src/pages/photography/[slug].astro:6-11](file://src/pages/photography/[slug].astro#L6-L11)
- List page deduplication with the companion filter:
  - [src/pages/photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)

Authoring tip: when preparing translations, consider marking the Serbian file draft until it is ready, keeping the English post discoverable in the meantime. Verify behavior locally using the dev server.

**Section sources**
- [src/pages/photography/[slug].astro:6-11](file://src/pages/photography/[slug].astro#L6-L11)
- [src/pages/code/[slug].astro:6-11](file://src/pages/code/[slug].astro#L6-L11)
- [src/pages/life/[slug].astro:6-11](file://src/pages/life/[slug].astro#L6-L11)
- [src/pages/art/[slug].astro:6-11](file://src/pages/art/[slug].astro#L6-L11)
- [src/pages/photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

### 4) Avoiding Drift Over Time
Because pairing relies on exact filenames and matching frontmatter fields, small edits can silently diverge:
- Renaming a file breaks discovery.
- Editing only one locale’s frontmatter can misalign tags, dates, or metadata.
- Adding undeclared frontmatter fields creates inconsistency and maintenance burden.

To mitigate:
- Perform periodic diffs of paired files focusing on the invariants listed earlier.
- Review PRs where frontmatter changes touch multiple sections.
- Optionally consider a lightweight comparison script or workflow step to flag mismatches before merge; the current CI validates build integrity but does not yet enforce cross-locale parity automatically.

### 5) Naming Discipline
Strict conventions:
- English: `{id}.mdx`
- Serbian: `{id}.sr.mdx`
- Place both files in the correct section folder (photography, code, life, art).

Why this matters:
- Page templates compute the base id from the entry and search specifically for a module ending in “/{baseId}.sr.mdx” to wire up the toggle and localized title/excerpt.
- Any deviation (for example, `-sr.mdx`, `sr-foo.mdx`, or placing the companion under a different folder) prevents discovery and leaves the toggle hidden.

### 6) Toggle Behavior and How It Appears
- The toggle is rendered only when a Serbian counterpart is successfully resolved and passed to the layout.
- Its visibility derives from the boolean value computed in the layout based on the resolved SR content.
- The toggle component itself renders nothing when the prop is false, avoiding broken UI affordances.

Verification steps:
- Open the English post URL and confirm the toggle appears only if a properly named Serbian file exists.
- After adding or renaming the SR file, restart or refresh the dev server to pick up module changes reliably.

**Section sources**
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/pages/life/[slug].astro:1-41](file://src/pages/life/[slug].astro#L1-L41)
- [src/pages/art/[slug].astro:1-41](file://src/pages/art/[slug].astro#L1-L41)

### Conceptual Overview
Authoring lifecycle for bilingual posts:
- Create or update the English post first.
- Create or update the Serbian companion next.
- Align identifiers and metadata fields to be identical between the two.
- Verify drafts and toggling locally.
- Run a build to catch schema errors early.

[No sources needed since this section provides general guidance]

## Dependency Analysis
The components involved in localization have focused responsibilities and predictable coupling:
- Section pages depend on Astro content collections for the English post and on dynamic imports for the Serbian module.
- The layout depends on the presence of SR content to enable the toggle.
- A small utility centralizes companion deduplication for lists and feeds.
- CI workflows depend on build success to validate schema conformance before deploying.

```mermaid
graph LR
  Pages["Section [slug].astro"] --> CC["Astro Collections"]
  Pages --> Glob["*.sr.mdx Dynamic Import"]
  Pages --> PL["PostLayout.astro"]
  PL --> LT["LanguageToggle.astro"]
  Feeds["rss.xml.js"] --> Util["posts.ts (companion filter)"]
  Lists["Section index.astro"] --> Util
  CI["PR Check / Deploy Workflows"] --> Build["Build Step"]
```

**Diagram sources**
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/pages/life/[slug].astro:1-41](file://src/pages/life/[slug].astro#L1-L41)
- [src/pages/art/[slug].astro:1-41](file://src/pages/art/[slug].astro#L1-L41)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/pages/photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)

**Section sources**
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/pages/photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)

## Performance Considerations
- Dynamic imports for SR modules are collected eagerly at build time per section. While convenient for static generation, this implies all SR modules in a section are included in the build graph. Keep content counts reasonable.
- Deduplication utilities prevent duplicate rendering and feed items, avoiding wasted output.
- Running builds in CI ensures schema issues surface early instead of failing late on deploys.

[No sources needed since this section provides general guidance]

## Pre-Commit Checklist
Run through this table before opening a pull request. Mark only items you actively checked.

| Area | Check | How to verify | Why it matters |
|---|---|---|---|
| Naming | English id and SR id match exactly with `.sr` suffix | Compare filenames visually or via terminal list | Ensures SR lookup succeeds and toggle appears |
| Placement | Both files located in the correct section folder | Confirm directory path matches collection loader patterns | Prevents “no translation” discovery |
| Frontmatter invariants | `date`, `tags`, `coverImage` identical across pair | Diff frontmatter sections side-by-side | Maintains consistency and avoids sorting/filtering drift |
| Section metadata | `camera`, `location`, `tech`, `repo`, `medium`, `tools` identical when present | Inspect frontmatter lines | Keeps factual/reference data aligned across locales |
| Schema compliance | Both files validate with build | Run production build locally | Catches malformed frontmatter and type errors early |
| Draft policy | Only one variant marked draft intentionally | Check `draft` booleans per file | Controls public visibility independently per locale |
| Toggle visible | Language switch appears when SR exists | Open English post in browser | Confirms SR module was resolved correctly |
| No duplicates | SR post not listed separately | View list pages and RSS | Companion filtering prevents double entries |
| Formatting | Files formatted consistently | Run formatter script | Reduces noisy diffs and accidental whitespace changes |

Tip: prefer the smallest set of necessary edits and re-run build before commit.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Use this matrix to diagnose common symptoms and resolve them quickly. References point to the relevant source files.

| Symptom | Likely cause | What you might see | Resolution | Source(s) |
|---|---|---|---|---|
| Toggle missing on English post | No SR companion found | Language switch absent | Ensure SR filename ends with `.sr.mdx` and is in the correct folder | [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)<br>[src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)<br>[src/pages/life/[slug].astro:1-41](file://src/pages/life/[slug].astro#L1-L41)<br>[src/pages/art/[slug].astro:1-41](file://src/pages/art/[slug].astro#L1-L41) |
| Mismatched pair causing routing conflict | Two files resolve to the same slug/id | Duplicate slug warnings during build or preview | Rename or remove conflicting file; make sure names follow `{id}.mdx` vs `{id}.sr.mdx` strictly | [src/pages/photography/[slug].astro:6-11](file://src/pages/photography/[slug].astro#L6-L11) |
| Malformed frontmatter | Invalid field type or missing required field | Build-time Zod error identifying field and file | Fix the flagged field in the specified file and rerun build | [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)<br>[.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24) |
| Toggle not appearing despite `.sr.mdx` existing | Wrong filename or misplaced directory | Switch never shown | Correct filename to include `.sr` immediately before extension and place under the right section folder | [src/pages/*/​[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41) |
| RSS duplicates SR entries | Missing companion filter call in feed builder | Repeated entries for same post id in XML feed | Apply the companion filter before producing feed items | [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30) |
| Layout breaks after adding locale CSS | Selector typo targeting language containers | Elements unexpectedly visible/hidden or overlapping | Audit selectors for language attributes/classes used in the template; fix typos and re-test | [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)<br>[src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14) |

Additional debugging hints:
- Restart the dev server after renaming files; static analysis sometimes caches modules until restart.
- Use a local build to reproduce CI failures deterministically.
- When unsure about field validity, inspect the collection schemas first to know the allowed types and optionality.

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/pages/life/[slug].astro:1-41](file://src/pages/life/[slug].astro#L1-L41)
- [src/pages/art/[slug].astro:1-41](file://src/pages/art/[slug].astro#L1-L41)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)

## Conclusion
Bilingual content here hinges on three principles: precise sibling naming, schema-clean frontmatter, and deliberate control of drafts and toggle visibility. By treating identifiers and metadata as constants across locales, validating locally and in CI, and using the provided troubleshooting matrix, you can keep paired posts robust and consistent. Test everything with the development server and, whenever you change structure or naming, run a build to confirm compatibility.