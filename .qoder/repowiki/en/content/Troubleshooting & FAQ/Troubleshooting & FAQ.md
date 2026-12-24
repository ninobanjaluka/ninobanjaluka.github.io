# Troubleshooting & FAQ

<cite>
**Referenced Files in This Document**   
- [src/content.config.ts](file://src/content.config.ts)
- [astro.config.mjs](file://astro.config.mjs)
- [package.json](file://package.json)
- [.github/workflows/deploy.yml](file://.github/workflows/deploy.yml)
- [.github/workflows/pr-check.yml](file://.github/workflows/pr-check.yml)
- [README.md](file://README.md)
- [PRODUCT.md](file://PRODUCT.md)
- [src/utils/posts.ts](file://src/utils/posts.ts)
- [src/components/PostCard.astro](file://src/components/PostCard.astro)
- [src/components/LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [src/components/StructuredData.astro](file://src/components/StructuredData.astro)
- [src/pages/rss.xml.js](file://src/pages/rss.xml.js)
- [src/pages/code/index.astro](file://src/pages/code/index.astro)
- [src/pages/code/[slug].astro](file://src/pages/code/[slug].astro)
- [src/layouts/BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [src/layouts/PostLayout.astro](file://src/layouts/PostLayout.astro)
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
10. [Appendices](#appendices)

## Introduction

This document is a practical troubleshooting guide and FAQ for `nino-portfolio`, a static personal portfolio and blog built with Astro 7, GitHub Pages, Markdown content (MDX), and a Zod schema layer. It covers real failures that occur when developing locally, reviewing pull requests, or running production deployments on GitHub Actions.

The site has four content sections — **Photography**, **Code**, **Art**, and **Life** — each declared as a collection in one schema file, plus a bilingual workflow where every English post is paired with a Serbian companion file named `<base>.sr.mdx`. A global Zod schema defines required frontmatter fields such as `title`, `date`, `excerpt`, and optional fields such as `draft`, `pinned`, tags, and `coverImage`. Because publishing is a build process rather than a database insert, most bugs surface loudly during `npm run build` before anything reaches the published site.

Two audiences should find this useful:

- **New contributors** who need to know how to add a post, create a translation, extend a collection schema, or debug a broken list page.
- **Maintainers** who need to rollback a bad commit, upgrade a dependency without breaking the build, or migrate the schema after changing frontmatter requirements.

The guide is organized by symptom. Every issue links back to the exact source file responsible so developers can navigate directly to the relevant code instead of guessing.

## Project Structure

```mermaid
graph TB
    Config["Content Schema<br/>src/content.config.ts"]
    AstroCfg["Astro Configuration<br/>astro.config.mjs"]
    Content["Content Directory<br/>src/content/{photography,code,life,art}"]
    Pages["Collection Pages<br/>src/pages/{code,life,art,photography}/{index,[slug]}.astro"]
    Layouts["Page Layouts<br/>src/layouts/BaseLayout.astro<br/>src/layouts/PostLayout.astro"]
    Components["Shared Components<br/>src/components/*.astro"]
    Utils["Shared Utilities<br/>src/utils/posts.ts"]
    Feed["Feed Route<br/>src/pages/rss.xml.js"]
    CI["GitHub Actions<br/>.github/workflows/*"]
    Dist["Build Output<br/>dist/"]

    Content --> Config
    Config --> AstroCfg
    AstroCfg --> Pages
    Pages --> Layouts
    Pages --> Components
    Pages --> Utils
    Pages --> Content
    Components --> Utils
    Layouts --> Components
    Feed --> Utils
    Feed --> Content
    AstroCfg --> Dist
    CI --> AstroCfg
    CI --> Dist
```

**Diagram sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/pages/code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [package.json:1-21](file://package.json#L1-L21)
- [README.md:1-36](file://README.md#L1-L36)
- [PRODUCT.md:1-60](file://PRODUCT.md#L1-L60)

## Core Components

| Component | Responsibility | Failure Mode if Broken |
|---|---|---|
| `src/content.config.ts` | Declares the shared Zod base schema and per-collection schemas; registers loaders under `src/content/*` | Build fails immediately; missing posts silently vanish; drafts may appear or disappear |
| `src/pages/code/index.astro` | Loads non-draft entries, removes duplicate companions via `filterSrCompanions`, sorts pinned first then newest last | Lists show duplicates or wrong order |
| `src/pages/code/[slug].astro` | Generates static paths from non-draft posts, eagerly loads companion translations, passes data to `PostLayout` | Paths fail to generate; toggle appears even with no translation |
| `src/components/PostCard.astro` | Renders individual cards including the pinned divider and `card--pinned` styling | Pinned posts render but do not sort above new ones |
| `src/components/LanguageToggle.astro` | Renders language buttons only when `hasTranslation` is true | Toggle appears without a working translation pair |
| `src/components/StructuredData.astro` | Serializes an array graph objects into JSON-LD | Open Graph or structured data does not appear in output HTML |
| `src/pages/rss.xml.js` | Aggregates all collections, filters drafts, deduplicates companions, and returns items sorted newest-first | RSS contains duplicates or draft posts |
| `src/utils/posts.ts` | Central deduplication helper that keeps the English version when both files exist | Companion pairs leak into lists and feeds |

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/components/PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [src/components/StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

## Architecture Overview

```mermaid
graph TB
    subgraph "Developer Workflow"
        MDX["Author MDX in src/content/*"]
        Zod["Zod Schema Validation<br/>src/content.config.ts"]
        Dev["npm run dev"]
        Build["npm run build"]
    end

    subgraph "Build Layer"
        AstroBuild["Astro Compiler"]
        Loader["glob Loader"]
        CollectionAPI["getCollection API"]
    end

    subgraph "Runtime Outputs"
        StaticPages["Static HTML Pages"]
        Sitemap["Sitemap"]
        RSS["RSS Feed"]
        JSONLD["JSON-LD Structured Data"]
        OG["Open Graph Tags"]
    end

    subgraph "GitHub Actions"
        PR["PR Check<br/>.github/workflows/pr-check.yml"]
        Deploy["Deploy<br/>.github/workflows/deploy.yml"]
    end

    MDX --> Zod
    Zod --> AstroBuild
    Loader --> AstroBuild
    AstroBuild --> StaticPages
    AstroBuild --> Sitemap
    AstroBuild --> RSS
    AstroBuild --> JSONLD
    StaticPages --> OG
    Dev --> StaticPages
    Build --> StaticPages
    PR --> Build
    Deploy --> StaticPages
    CollectionAPI --> RSS
    CollectionAPI --> StaticPages
```

**Diagram sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

## Detailed Component Analysis

### Post Ordering Logic

Pinned behavior depends on two layers working together. List pages implement explicit comparison logic, while cards apply visual styling based on the boolean prop. If either layer is changed without the other, pinned posts will look correct but be sorted incorrectly — or vice versa.

```mermaid
flowchart TD
    Start(["Load Non-Draft Posts"]) --> Deduplicate["Run filterSrCompanions"]
    Deduplicate --> HasPinned{"Any pinned=true?"}
    HasPinned -->|No| SortByDate["Sort newest first"]
    HasPinned -->|Yes| CompareA{"a.pinned > b.pinned?"}
    CompareA -->|Yes| APinFirst["Return -1"]
    CompareA -->|No| CompareB{"b.pinned > a.pinned?"}
    CompareB -->|Yes| BPinFirst["Return 1"]
    CompareB -->|No| SortDates["Compare dates descending"]
    APinFirst --> Render["Render PostCard"]
    BPinFirst --> Render
    SortDates --> Render
    SortByDate --> Render
    Render --> End(["HTML Output"])
```

**Diagram sources**
- [src/pages/code/index.astro:6-14](file://src/pages/code/index.astro#L6-L14)
- [src/components/PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)

**Section sources**
- [src/pages/code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)
- [src/components/PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)

### Duplicate Companion Filenames

Every English post lives at `<id>.mdx`, and its Serbian twin lives at `<id>.sr.mdx`. The shared utility derives the canonical identifier by removing an optional leading dot before `sr`, then rejects any entry whose normalized id already exists in the loaded set. This prevents the English copy of `breathwork-app.sr.mdx` and the sibling `breathwork-app.mdx` from appearing together.

```mermaid
flowchart TD
    Input(["Posts Array"]) --> Extract["Extract ids into Set"]
    Extract --> Filter["For Each Post"]
    Filter --> Normalize["Normalize id by removing '.sr'"]
    Normalize --> Compare{"Is normalized equal to original?"}
    Compare -->|Yes| Keep["Keep Entry"]
    Compare -->|No| Exists{"Does Set contain normalized id?"}
    Exists -->|Yes| Drop["Drop Entry"]
    Exists -->|No| Keep
    Keep --> Output["Filtered Posts"]
    Drop --> Output
```

**Diagram sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)

### Language Toggle and Translation Parity

Language parity is enforced through props rather than runtime checks. `PostLayout` computes `hasSr` by testing whether `SrContent` was provided, and only forwards it to the toggle component. If a contributor forgets to pass the translated title, excerpt, or default module, the toggle shows but clicking it reveals empty headings.

```mermaid
classDiagram
    class PostLayout {
        +string title
        +Date date
        +string excerpt
        +string section
        +any SrContent
        +string srExcerpt
        +string srTitle
        +boolean hasSr
    }

    class LanguageToggle {
        +boolean hasTranslation
    }

    class BaseLayout {
        +string title
        +string description
        +string image
        +string type
        +object[] jsonLd
    }

    class StructuredData {
        +object[] graph
    }

    PostLayout --> LanguageToggle : "renders when hasSr is true"
    PostLayout --> BaseLayout : "passes title, image, type, jsonLd"
    BaseLayout --> StructuredData : "serializes graph to JSON-LD"
```

**Diagram sources**
- [src/layouts/PostLayout.astro:1-80](file://src/layouts/PostLayout.astro#L1-L80)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [src/components/StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-11)

**Section sources**
- [src/layouts/PostLayout.astro:1-80](file://src/layouts/PostLayout.astro#L1-L80)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)

## Dependency Analysis

```mermaid
graph LR
    Z["zod"] --> C["src/content.config.ts"]
    G["astro/loaders glob"] --> C
    AC["astro:content getCollection"] --> P1["src/pages/code/index.astro"]
    AC --> P2["src/pages/code/[slug].astro"]
    AC --> R["src/pages/rss.xml.js"]
    U["src/utils/posts.ts"] --> P1
    U --> P2
    U --> R
    PL["src/layouts/PostLayout.astro"] --> BT["src/components/LanguageToggle.astro"]
    PL --> BD["src/components/StructuredData.astro"]
    BL["src/layouts/BaseLayout.astro"] --> ST["src/components/StructuredData.astro"]
    A["@astrojs/mdx"] --> ASTRO["astro.config.mjs"]
    S["@astrojs/sitemap"] --> ASTRO
    RS["@astrojs/rss"] --> R
```

**Diagram sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/pages/code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [package.json:1-21](file://package.json#L1-L21)

## Performance Considerations

- Collections are scanned once per request in development and once during static generation. Large numbers of posts increase loader time linearly.
- `filterSrCompanions` constructs an in-memory `Set` for fast lookup. Adding a third or fourth pass over the same posts remains efficient because the set lookup is O(1).
- `getStaticPaths` loads all non-draft entries before generating URLs. Any filtering applied inside the predicate runs once per entry.
- Companion modules use eager `import.meta.glob`, which pulls every `*.sr.mdx` into memory during path generation. If many translations are added, consider lazy loading later.
- JSON-LD and Open Graph arrays are stringified once per rendered page. There is no caching layer, but output is static so re-render cost is paid only during build.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Diagnostic Commands

| Task | Command | Where to Run | Notes |
|---|---|---|---|
| Start local dev server | `npm run dev` | Repository root | Reads `src/content.config.ts` and starts live preview |
| Run full production build | `npm run build` | Repository root | Exposes Zod validation errors and path-generation failures |
| Preview production output | `npm run preview` | Repository root | Serves `dist/` without hot reload |
| Format source files | `npm run format` | Repository root | Runs Prettier over `src/` |
| Inspect Action logs locally | Re-run `npm run build` | Terminal | Matches `pr-check.yml` and `deploy.yml` job steps |

If `npm ci --legacy-peer-deps` fails on GitHub Actions, first reproduce it with `npm ci` locally. Both workflows pass the same flag and lock `node-version: 22` in the runner.

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)

### Issue 1: Build Fails Due to Missing Required Frontmatter

**Symptom:** `astro build` aborts during collection loading with a message identifying a specific `.mdx` file and field name.

**Cause:** `title`, `date`, and `excerpt` are required in the base schema. Adding a file without these fields, using a wrong value type, or forgetting a trailing comma often causes immediate failure. Per-collection extensions also reject unexpected types; for example, `repo` must be a URL when present.

**Diagnostic Steps:**
1. Identify the file cited in the error output.
2. Confirm the required fields exist.
3. Confirm `date` parses as a date. A string like `"2024"` is coerced, but malformed strings are rejected.
4. If the field exists but is rejected, check whether the per-collection schema overrides or narrows it.
5. Verify spelling against `baseSchema` exactly; Zod is case-sensitive.

**Resolution Playbook:**
1. Add the missing required field.
2. If the field belongs only in certain posts, make it optional and give it a sensible default.
3. For collection-specific fields, add them to the matching `defineCollection` block instead of editing `baseSchema` wholesale.
4. Re-run `npm run build` and confirm the error disappears.
5. If multiple files share the mistake, fix the schema once and rebuild.

**Source File:** [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

### Issue 2: Draft Posts Leak Into Public Lists or Feeds

**Symptom:** A post marked as a draft appears in index pages, `[slug]` URLs, or `/rss.xml`.

**Cause:** The feed route calls `getCollection` with `{ data } => !data.draft` and then applies `filterSrCompanions`. Index pages do the same. If a new route reads collections without the same predicate, drafts escape into the published output. Similarly, `getStaticPaths` filters drafts explicitly.

**Diagnostic Steps:**
1. Open the index page or feed and confirm the post is listed.
2. Check whether the failing route uses the `!data.draft` predicate.
3. Check `getStaticPaths` to confirm it filters before generating URLs.
4. Confirm `draft` defaults to `false` so undeclared posts remain public unless explicitly hidden.

**Resolution Playbook:**
1. Add the `!data.draft` predicate to the new route.
2. Pass the filtered array through `filterSrCompanions` before sorting and rendering.
3. If you want drafts visible only in development, move draft detection behind a feature flag instead of deleting the posts.
4. Rebuild and verify the draft does not appear in lists, single post paths, or the feed.

**Source Files:**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/pages/code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)

### Issue 3: Pinned Posts Do Not Appear First

**Symptom:** `pinned: true` has no visible effect, or posts appear pinned but still sort below recent entries.

**Cause:** Sorting logic lives in list pages. The card component only renders a divider and adds the `card--pinned` class when the `pinned` prop is truthy. If a list page forgets to pass the property or omits the comparison function, nothing pins correctly. RSS aggregation sorts newest-first and does not apply pinned ordering.

**Diagnostic Steps:**
1. Confirm `pinned` exists in frontmatter.
2. Confirm the list page implements the explicit comparison: pinned first, then newest first.
3. Confirm `PostCard` receives `pinned={post.data.pinned}`.
4. Confirm the CSS selector for the pinned divider is not overriding display unexpectedly.
5. Verify that the same comparator is duplicated consistently across all collection index pages, not just one.

**Resolution Playbook:**
1. Update the comparator function to return `-1` when the left item is pinned and the right is not.
2. Update the reverse case to return `1`.
3. Fall back to date comparison only when neither is pinned.
4. Pass the boolean prop through to `PostCard`.
5. Rebuild and verify pinned posts appear before the newest unpinned item.

**Source Files:**
- [src/pages/code/index.astro:6-14](file://src/pages/code/index.astro#L6-L14)
- [src/components/PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)

### Issue 4: Duplicate Items Leak Into RSS Because of FilterGaps

**Symptom:** `/rss.xml` contains the same post twice, usually once as English and once as Serbian.

**Cause:** The feed imports `filterSrCompanions` and applies it to every collection result. However, if an author edits the helper incorrectly — for example, normalizing only when a filename ends in `.sr.mdx` instead of applying the regex everywhere — the normalization breaks and both variants survive. A second risk is adding a new collection without wrapping its result in the same helper call.

**Diagnostic Steps:**
1. Download `/rss.xml` and search for the duplicated slug.
2. Confirm each collection branch runs `filterSrCompanions`.
3. Confirm `filterSrCompanions` compares normalized ids against a previously constructed `Set`.
4. Confirm no alternative deduplication path exists elsewhere in the repository.
5. Check whether a recent refactor renamed the helper or changed the id normalization regex.

**Resolution Playbook:**
1. Normalize every post id using the shared strategy: strip a leading dot before `sr`.
2. Preserve the original id in the `Set`, not the normalized form.
3. Keep a single copy of the helper and import it everywhere.
4. Audit every `getCollection` call and wrap it through the helper.
5. Rebuild and compare the feed length before and after.

**Source Files:**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

### Issue 5: Bilingual Translations Are Missing or Mismatched

**Symptom:** The Serbian variant of a post is empty, missing entirely, or shows stale English text.

**Cause:** The dynamic `[slug].astro` page resolves the companion by locating the first eagerly imported module ending in `${baseId}.sr.mdx`. If the file is named differently, placed in a different folder, or lacks a `title` and `excerpt` frontmatter block, the derived variables are `undefined` and `hasSr` becomes falsy. The toggle then disappears, which is intentionally safer than showing a broken button.

**Diagnostic Steps:**
1. Check that the companion file shares the base id with its English counterpart except for the `.sr` suffix.
2. Confirm both frontmatter blocks include `title` and `excerpt` with matching structures.
3. Confirm the file matches the glob pattern searched by the dynamic page.
4. Confirm the dynamic route forwards `SrContent`, `srExcerpt`, and `srTitle` into `PostLayout`.
5. Confirm `PostLayout` does not suppress Serbian headings simply because the passed values are empty.

**Resolution Playbook:**
1. Rename or move the companion file so the base slug matches exactly.
2. Copy the structure of an existing translation pair.
3. Ensure both `title` and `excerpt` are filled.
4. Rebuild and open the post in both languages.
5. Verify the persisted `post-lang` value under `localStorage` survives a refresh.

**Source Files:**
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/layouts/PostLayout.astro:1-80](file://src/layouts/PostLayout.astro#L1-L80)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [PRODUCT.md:1-60](file://PRODUCT.md#L1-L60)

### Issue 6: Toggle Button Does Not Show

**Symptom:** A post with a valid Serbian file has no language toggle.

**Cause:** The toggle receives a single boolean prop. `PostLayout` computes it by checking whether `SrContent` is defined. If the translation exists but the variable is never assigned, `hasSr` evaluates to false and the button is skipped entirely. This deliberate behavior keeps the UI honest according to product parity expectations.

**Diagnostic Steps:**
1. Confirm the Serbian module resolves to a value in the dynamic page.
2. Confirm `SrContent` is part of the destructuring statement.
3. Confirm it is passed as the corresponding prop on `PostLayout`.
4. Inspect the computed `hasSr` value in the browser console.
5. Confirm no stylesheet hides `.lang-toggle` unconditionally.

**Resolution Playbook:**
1. Assign `SrContent` from the eagerly imported companion module.
2. Forward it to `PostLayout`.
3. Rebuild and verify the toggle appears alongside the heading.
4. Test the stored language preference in `localStorage`.

**Source Files:**
- [src/layouts/PostLayout.astro:1-80](file://src/layouts/PostLayout.astro#L1-L80)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)

### Issue 7: Structured Data Does Not Render

**Symptom:** No `application/ld+json` element appears in page source, or a validator reports invalid schema.

**Cause:** `BaseLayout` builds a base graph containing a `WebSite` and `Person` node, merges user-provided JSON-LD, and passes the combined array to `StructuredData`. `PostLayout` creates additional `WebPage`, `BlogPosting`, and `BreadcrumbList` nodes. If `jsonLd` is undefined anywhere along the chain, spreading it produces a runtime error during the build.

**Diagnostic Steps:**
1. Inspect the head section in the generated HTML.
2. Check the network response for `application/ld+json`.
3. Confirm `BaseLayout` initializes `jsonLd = []` as the default prop value.
4. Confirm the caller does not accidentally overwrite `jsonLd` with `undefined`.
5. Validate the merged object shape against Schema.org documentation.

**Resolution Playbook:**
1. Ensure every poster layout supplies a well-formed array.
2. Use the same base URL for `@id` and `url` fields to keep references resolvable.
3. Avoid placing conflicting `@id` identifiers across multiple graphs.
4. Rebuild and validate with a Schema.org tool.

**Source Files:**
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [src/layouts/PostLayout.astro:1-80](file://src/layouts/PostLayout.astro#L1-L80)
- [src/components/StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

### Issue 8: Canonical Tags Appear Twice

**Symptom:** Page source contains more than one `<link rel="canonical">`, confusing crawlers.

**Cause:** `BaseLayout` emits one canonical link constructed from `Astro.url.pathname` resolved against `Astro.site`. If a child page includes its own canonical declaration or an injected template renders another head block, both survive into the final markup.

**Diagnostic Steps:**
1. Search the generated HTML for `rel="canonical"`.
2. Trace each occurrence back to the layout or injected component.
3. Confirm the layout is only ever nested once.
4. Check third-party integrations or scripts that inject `<head>` elements.
5. Confirm `Astro.url.pathname` does not carry stray query parameters that alter the canonical href.

**Resolution Playbook:**
1. Remove manual canonical declarations from child pages.
2. Keep canonical generation centralized in `BaseLayout`.
3. Normalise trailing slashes using the `trailingSlash: "never"` setting currently configured in Astro.
4. Rebuild and verify exactly one canonical link per URL.

**Source Files:**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)

### Issue 9: OG Image Tags Fail to Load

**Symptom:** Share previews show a broken placeholder or fall back to a generic thumbnail.

**Cause:** `BaseLayout` resolves the image against `Astro.site` using `new URL(image, Astro.site)`. If the `image` prop is missing, it falls back to `/nino.jpg`. During build time this path is treated as relative to `Astro.site`. At publish time, the referenced asset must exist under the deployed base directory. If `public/nino.jpg` is absent, renamed, or moved to `src/assets/blog/`, the link resolves but the resource is missing.

**Diagnostic Steps:**
1. Check whether `/nino.jpg` exists at the repository root or under `public/`.
2. Confirm the `image` prop passed into the layout points to an existing asset.
3. Confirm the image path is included in the `public/` tree rather than only `src/assets/`.
4. Open the resolved absolute URL in a separate tab to test network access.
5. Rebuild and inspect the serialized OG meta properties.

**Resolution Playmap:**
1. Move the portrait into `public/` or change the default path in the layout.
2. Explicitly pass `image` when a post wants a custom cover.
3. Keep width and height metadata aligned with actual media dimensions.
4. Rebuild and test OG sharing in a service such as the Open Graph debugger.

**Source Files:**
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [src/layouts/PostLayout.astro:1-80](file://src/layouts/PostLayout.astro#L1-L80)

### Issue 10: GitHub Pages Permission Errors

**Symptom:** Deployment fails with messages about `write` permissions, `id-token: write`, or `pages` environment configuration.

**Cause:** The deployment workflow declares `contents: read`, `pages: write`, and `id-token: write`, and the deploy job requires an environment named `github-pages`. If the repository settings disable Actions Pages, lack the approved environment, or lack OIDC token approval, the step that publishes artifacts will be denied regardless of successful build results.

**Diagnostic Steps:**
1. Open the GitHub Actions run log and locate the failing step.
2. Verify the repository has Pages enabled.
3. Verify the `github-pages` environment exists and approves the required tokens.
4. Verify `id-token: write` is allowed for the project.
5. Confirm the upload step points at `dist/`, which is the Astro default output.

**Resolution Playbook:**
1. Enable GitHub Pages in repository Settings.
2. Create the `github-pages` environment if missing and grant `Required reviewers` or automatic approval depending on your policy.
3. Approve OIDC token usage for Pages deployments.
4. Leave `permissions` scoped exactly as needed: contents read, pages write, id-token write.
5. Trigger a rebuild with `workflow_dispatch` if you need to force a fresh publication.

**Source Files:**
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)

### Issue 11: Base Path Misconfiguration on GitHub Pages

**Symptom:** All assets load as 404, CSS and JS files return missing, but the homepage renders.

**Cause:** `astro.config.mjs` sets a fixed `site` value. When GitHub Pages hosts under a repository slug, the base path differs from the configured domain. Hard-coded absolute URLs in images, favicons, manifest links, and social meta will point at the wrong namespace.

**Diagnostic Steps:**
1. Confirm the deployed URL matches `astro.config.mjs` `site`.
2. Open the browser DevTools network tab and check which paths resolve as 404.
3. Confirm `<link rel="icon">` and `<link rel="manifest">` paths resolve under the correct base.
4. Check whether any asset is referenced from `src/assets/` without being copied into `public/`.

**Resolution Playbook:**
1. Align `Astro.site` with the actual GitHub Pages URL.
2. Reference static assets through Astro’s built-in resolution so they inherit the effective base path.
3. Move public files under `public/` so they are emitted unchanged.
4. Rebuild, redeploy, and verify every asset loads under the deployed host.

**Source Files:**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)

### Issue 12: Stale Cache After Rebuilds

**Symptom:** A bug fix or schema change builds successfully but the live site shows old content, and clearing browser cache alone does not help.

**Cause:** GitHub Pages serves cached versions of files until the artifact changes. If the new version produces identical hashed output for unchanged assets, browsers continue serving older blobs. Static sites built by Astro usually emit content hashes automatically, but custom filenames or inline assets bypass hashing.

**Diagnostic Steps:**
1. Confirm the build timestamp and revision in Action logs.
2. Request the latest artifact from the failed or succeeded run.
3. Clear browser cache forcefully.
4. Compare the file size or hash of a known-changed file between the old and new deployment.
5. Add a cache-busting query parameter only for debugging; avoid it permanently because it defeats CDN caching.

**Resolution Playbook:**
1. Change at least one deterministic asset reference to force new output.
2. Prefer renaming or regenerating the affected static resource over appending random query strings.
3. Force a rebuild with `workflow_dispatch` if the push did not redeploy.
4. Review `concurrency.cancel-in-progress: false` in the deploy workflow; it intentionally lets queued runs finish instead of silently discarding them, which can delay the expected output.

**Source Files:**
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [package.json:1-21](file://package.json#L1-L21)

### FAQ: New Contributors

**Q: How do I add a new post?**  
Create an MDX file under the appropriate collection directory with the required frontmatter fields. Then restart the dev server or rebuild to let Astro discover it. See [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49) for required and optional fields.

**Q: What minimum frontmatter must every post include?**  
`title`, `date`, and `excerpt`. Optional fields include `tags`, `draft`, `pinned`, and `coverImage`. Per-collection sections may add their own keys. See [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49).

**Q: How do I hide a post without deleting it?**  
Set `draft: true`. The filter predicate excludes draft posts from lists, single post paths, and the RSS feed. See [src/pages/code/index.astro:6-14](file://src/pages/code/index.astro#L6-L14) and [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30).

**Q: How do I add a Serbian translation?**  
Create a sibling file with the same base filename followed by `.sr.mdx`. Include a matching `title` and `excerpt`. The `[slug].astro` page auto-loads it and enables the language toggle. See [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41).

**Q: How do I make a post pinned?**  
Add `pinned: true` and let the list page sort comparator place it above newer entries. See [src/pages/code/index.astro:6-14](file://src/pages/code/index.astro#L6-L14).

**Q: How do I add a new content section?**  
Register a new collection under `src/content/<name>/`, declare its loader and extended schema in [src/content.config.ts](file://src/content.config.ts#L1-49), add the navigation entry in `BaseLayout`, and implement both an index and `[slug]` page under `src/pages/<name>/`.

**Q: How do I add a tag to a post?**  
Set `tags` to an array of strings. The PostLayout serializes tags as keywords in JSON-LD and the index passes section metadata to the card. See [src/layouts/PostLayout.astro:1-80](file://src/layouts/PostLayout.astro#L1-L80).

**Q: How do I add a repo link to a code post?**  
Set `tech` and `repo` frontmatter. `repo` must be a valid URL when present. See [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49).

### FAQ: Maintainers

**Q: How do I roll back a broken schema change?**  
Revert the schema commit and rerun the build locally with `npm run build`. The schema layer validates before content parsing completes, so a clean previous build confirms rollback success before pushing to `main`.

**Q: Should I bump major dependencies before merging?**  
Only after reproducing the upgrade with `npm ci` in a dedicated branch. The CI runners use Node 22 and install dependencies with `--legacy-peer-deps`. Pinning versions in `package.json` and re-running the PR check ensures reproducible results.

**Q: How do I migrate an existing collection to require a new field?**  
Add the field to the relevant per-collection schema first, run the build, identify offending files, and update them individually. Do not add cross-cutting requirements to `baseSchema` unless every section genuinely needs the field.

**Q: How do I verify that no RSS duplicates were introduced?**  
After changing frontmatter or deduplication logic, generate the feed and count entries by slug. Compare the count against the number of expected non-draft English posts. See [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30).

**Q: How do I safely remove a section?**  
Delete its directory, remove the collection definition, remove navigation links from `BaseLayout`, delete the corresponding index and `[slug]` routes, then rebuild. Finally run both `npm run dev` and `npm run build` and verify no orphaned imports remain.

**Q: How do I confirm a PR actually builds?**  
Run the local commands and then trigger the `PR Check` workflow. It performs the same checkout, Node setup, dependency install, and build steps that the main branch uses. See [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24).

**Q: How do I force a redeployment after fixing a build error?**  
Use `workflow_dispatch` on the `Deploy to GitHub Pages` workflow. It accepts the current branch input and recreates the Pages artifact from `dist/`.

**Q: Why does my staged change appear stale on the live site?**  
The Pages deployment caches built artifacts. Change a deterministic reference such as a filename, regenerate the file, and wait for the action to finish. See [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50).

## Conclusion

Most problems in this project are predictable and localized:

- Schema errors originate in one central file and fail fast.
- Visibility rules depend on three cooperating filters: the `draft` predicate, the companion deduplication helper, and the `getStaticPaths` gate.
- Visual ordering depends on comparator functions in list pages, not on the card component.
- SEO tags come exclusively from `BaseLayout` and `PostLayout`; adding a second canonical or malformed graph is the usual cause of duplication or invalid markup.
- Deployment failures are almost always configuration gaps in GitHub repositories, environments, or tokens — not build logic.

When diagnosing, follow the signal backward from the browser: HTML defects → layout or component props → static path generation → collection fetching → schema validation. This order avoids chasing red herrings in unrelated utilities.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Quick Reference: Responsible File per Symptom

| Symptom | Primary File | Secondary File |
|---|---|---|
| Missing frontmatter field | `src/content.config.ts` | N/A |
| Wrong type on a collection field | `src/content.config.ts` | `src/pages/code/[slug].astro` |
| Draft leaking into output | `src/pages/rss.xml.js` | `src/pages/code/index.astro` |
| Duplicate RSS entries | `src/utils/posts.ts` | `src/pages/rss.xml.js` |
| Pinned not sorting first | `src/pages/code/index.astro` | `src/components/PostCard.astro` |
| Toggle missing | `src/layouts/PostLayout.astro` | `src/components/LanguageToggle.astro` |
| Duplicate canonical links | `src/layouts/BaseLayout.astro` | N/A |
| Broken OG image | `src/layouts/BaseLayout.astro` | `src/layouts/PostLayout.astro` |
| Invalid JSON-LD | `src/components/StructuredData.astro` | `src/layouts/PostLayout.astro` |
| Pages permission error | `.github/workflows/deploy.yml` | N/A |
| Base path mismatch | `astro.config.mjs` | `src/layouts/BaseLayout.astro` |
| Stale cached build | `.github/workflows/deploy.yml` | `package.json` |

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/pages/code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [src/layouts/PostLayout.astro:1-80](file://src/layouts/PostLayout.astro#L1-L80)
- [src/components/StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [package.json:1-21](file://package.json#L1-L21)