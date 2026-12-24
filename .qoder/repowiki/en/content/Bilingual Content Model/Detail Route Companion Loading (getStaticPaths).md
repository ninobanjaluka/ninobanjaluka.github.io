# Detail Route Companion Loading (getStaticPaths)

<cite>
**Referenced Files in This Document **
- [src/pages/photography/[slug].astro](file://src/pages/photography/[slug].astro)
- [src/pages/code/[slug].astro](file://src/pages/code/[slug].astro)
- [src/pages/life/[slug].astro](file://src/pages/life/[slug].astro)
- [src/pages/art/[slug].astro](file://src/pages/art/[slug].astro)
- [src/utils/posts.ts](file://src/utils/posts.ts)
- [src/layouts/PostLayout.astro](file://src/layouts/PostLayout.astro)
- [src/layouts/BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [src/content.config.ts](file://src/content.config.ts)
- [src/components/LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [src/pages/photography/index.astro](file://src/pages/photography/index.astro)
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

This document explains how per-section detail routes (`photography`, `code`, `life`, `art`) eagerly import Serbian companion MDX files and forward them into the shared `PostLayout` alongside canonical English props. The design relies on three Astro primitives working together:

- `import.meta.glob(..., { eager: true })` — a module registration that compiles every Serbian MDX companion at build time and exposes them as a map keyed by their source path.
- `getCollection` + `filterSrCompanions` — a content-collection query filtered against drafts, then deduplicated so that only the "dominant" entry of each slug pair is emitted as a route.
- `render(post)` — the runtime MDX compiler invoked per post during static build, which resolves both the English content (from `Astro.props.post`) and pairs it with the already-loaded Serbian module.

The end result is a single generated page per slug that serves either language based on a client-side preference, without any network request to fetch the companion at runtime.

## Project Structure

The relevant files are organized by feature rather than by layer: each section has its own content directory under `src/content/{section}`, its own index list page and dynamic `[slug].astro` route, and all four share one layout and one utility.

```mermaid
graph TB
    subgraph "Content Sources"
        PH["content/photography/*.mdx<br/>+ *.sr.mdx"]
        CO["content/code/*.mdx<br/>+ *.sr.mdx"]
        LI["content/life/*.mdx<br/>+ *.sr.mdx"]
        AR["content/art/*.mdx<br/>+ *.sr.mdx"]
    end

    subgraph "Route Layers"
        PS["pages/photography/[slug].astro"]
        CS["pages/code/[slug].astro"]
        LS["pages/life/[slug].astro"]
        AS["pages/art/[slug].astro"]
    end

    subgraph "Shared Layers"
        UT["utils/posts.ts<br/>filterSrCompanions"]
        PL["layouts/PostLayout.astro"]
        BL["layouts/BaseLayout.astro"]
        LT["components/LanguageToggle.astro"]
    end

    PH --> PS
    CO --> CS
    LI --> LS
    AR --> AS

    PS --> UT
    CS --> UT
    LS --> UT
    AS --> UT

    PS --> PL
    CS --> PL
    LS --> PL
    AS --> PL

    PL --> BL
    PL --> LT
```

**Diagram sources **
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/life/[slug].astro:1-41](file://src/pages/life/[slug].astro#L1-L41)
- [src/pages/art/[slug].astro:1-41](file://src/pages/art/[slug].astro#L1-L41)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/layouts/PostLayout.astro:1-30](file://src/layouts/PostLayout.astro#L1-L30)
- [src/layouts/BaseLayout.astro:1-20](file://src/layouts/BaseLayout.astro#L1-L20)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

**Section sources**
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Core Components

Four nearly identical detail-route components form the backbone of this system. Each follows the same template and differs only in three places: the glob pattern for its section's `.sr.mdx` files, the literal `section` prop value passed to `PostLayout`, and the section-specific metadata fields.

| Aspect | photography | code | life | art |
| --- | --- | --- | --- | --- |
| Glob module scope | `content/photography/*.sr.mdx` | `content/code/*.sr.mdx` | `content/life/*.sr.mdx` | `content/art/*.sr.mdx` |
| Collection key | `photography` | `code` | `life` | `art` |
| Section label prop | `photography` | `code` | `life` | `art` |
| Extra metadata props | `camera`, `location` | `tech`, `repo` | `camera`, `location` | `medium`, `tools` |
| Shared companion props | `SrContent`, `srExcerpt`, `srTitle` | same | same | same |

All four routes import `filterSrCompanions` from `../../utils/posts`, register an eager glob for their section's Serbian companions, call `getCollection` in `getStaticPaths`, render via `render(post)`, strip the optional `.sr` suffix to compute `baseId`, and look up the matching Serbian module.

**Section sources**
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/life/[slug].astro:1-41](file://src/pages/life/[slug].astro#L1-L41)
- [src/pages/art/[slug].astro:1-41](file://src/pages/art/[slug].astro#L1-L41)

## Architecture Overview

The rendering pipeline for a single detail page flows through five stages: content collection → `getStaticPaths` emission → eager glob resolution → per-post MDX rendering → layout rendering.

```mermaid
sequenceDiagram
    participant Build as "Astro Build"
    participant Route as "[slug].astro route"
    participant Content as "astro:content"
    participant Utils as "utils/posts.ts"
    participant Glob as "eager sr.mdx modules"
    participant Layout as "PostLayout.astro"
    participant Base as "BaseLayout.astro"

    Build->>Route: execute getStaticPaths()
    Route->>Content: getCollection("photography", filter)
    Content-->>Route: posts[]
    Route->>Utils: filterSrCompanions(posts)
    Utils-->>Route: posts[]
    Route->>Glob: import.meta.glob "*.sr.mdx" (eager)
    Glob-->>Route: srModules map
    Route-->>Build: [{ params, props: { post } }]

    Note over Build,Glob: Build-time phase

    Build->>Route: resolve route for /photography/<id>
    Route->>Content: render(post)
    Content-->>Route: { Content }
    Route->>Route: baseId = post.id.replace(/\.?sr$/, "")
    Route->>Glob: srKey = find by endsWith("/baseId.sr.mdx")
    Glob-->>Route: srData or undefined
    Route->>Layout: <PostLayout title date excerpt tags camera location coverImage SrContent srExcerpt srTitle />
    Layout->>Base: <BaseLayout title description image type jsonLd />
    Base-->>Build: HTML with inline data-lang blocks
```

**Diagram sources **
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/layouts/PostLayout.astro:1-30](file://src/layouts/PostLayout.astro#L1-L30)
- [src/layouts/BaseLayout.astro:1-20](file://src/layouts/BaseLayout.astro#L1-L20)

### Data flow breakdown

1. **Content collection** — `getCollection(collectionName, filterFn)` returns typed entries for the given collection. Each entry carries `post.id` (which may include a trailing `.sr`) and `post.data` (the validated frontmatter).
2. **Path emission** — `filterSrCompanions` removes duplicate slugs; `.map` turns each surviving post into `{ params: { slug: post.id }, props: { post } }`.
3. **Eager glob** — the module-scoped `srModules` map holds every Serbian companion compiled into the bundle. Its keys are absolute-ish module IDs ending in `/filename.sr.mdx`.
4. **Companion resolution** — `baseId` strips the optional `.sr` suffix, and `Object.keys(srModules).find(...)` locates the exact Serbian module for that slug. If no match exists, `srData` is `undefined` and all derived values become `undefined`.
5. **Prop forwarding** — the route passes both canonical English props and the Serbian companions into `PostLayout`.

**Section sources**
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)

## Detailed Component Analysis

### `src/pages/photography/[slug].astro` — line-by-line walkthrough

#### Module-level registration and imports

The file begins by importing `getCollection`, `render`, the shared `PostLayout`, and `filterSrCompanions`. Immediately after, it declares `const srModules = import.meta.glob("../../content/photography/*.sr.mdx", { eager: true });`. Because `eager: true` is set, Astro compiles every matched file into the build output and binds a module object to `srModules`, where each key is the resolved module ID and each value is the module's default export plus its `frontmatter`. No dynamic `import()` happens at runtime — everything is known at compile time.

#### `getStaticPaths` implementation

The async function performs three steps:

- Calls `getCollection("photography", ({ data }) => !data.draft)` to retrieve all non-draft photography entries.
- Pipes the result into `filterSrCompanions(posts)`, which deduplicates slug pairs.
- Maps each surviving post into a static path descriptor: `{ params: { slug: post.id }, props: { post } }`. Note that `props.post` carries the full MDX data object, including the original `id`, not just `id` itself.

Because the route file is named `[slug].astro`, Astro uses `params.slug` as the URL segment. Passing `post.id` means URLs can technically contain the `.sr` suffix when the Serbian version is the dominant file, though the normal case is the English slug.

#### Post-render computation

After `Astro.props` destructuring, the component:

1. Awaits `render(post)` to obtain `{ Content }`, the compiled Markdown/MDX component for the English entry.
2. Computes `baseId = post.id.replace(/\\.?sr$/, "")`, stripping an optional trailing `.sr`.
3. Finds `srKey` by scanning `Object.keys(srModules)` for a key that ends with `` `/${baseId}.sr.mdx` ``.
4. Looks up `srData = srKey ? srModules[srKey] : undefined`.
5. Derives `SrContent = srData?.default`, `srExcerpt = srData?.frontmatter?.excerpt`, and `srTitle = srData?.frontmatter?.title`.

This is a defensive chain: if no Serbian companion exists, every derived value is safely `undefined`, and the layout renders without Serbian UI elements.

#### Prop forwarding to `PostLayout`

The component spreads two groups of props. The first group is the canonical English payload: `title`, `date`, `excerpt`, `section="photography"`, `tags`, `camera`, `location`, and `coverImage`, all sourced from `post.data`. The second group is the Serbian companion payload: `SrContent`, `srExcerpt`, `srTitle`. These are forwarded directly into `PostLayout`, whose TypeScript interface accepts both sets.

**Section sources**
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)

### `filterSrCompanions` — the deduplication invariant

The shared utility is the heart of the route-matching logic. It builds a `Set` of all post IDs, then filters each post keeping it only when either (a) its `id` equals its stripped `base`, or (b) the stripped `base` is *not* present elsewhere in the collection.

In practice this means: if both `shooting-full-frame-2026.mdx` (id `shooting-full-frame-2026`) and `shooting-full-frame-2026.sr.mdx` (id `shooting-full-frame-2026.sr`) exist, the `.sr` variant is dropped because its stripped base exists as another id. Only the English variant survives. If only the `.sr` variant exists, its stripped base does not appear in `ids`, so it survives too — but note that in that case `baseId` will not resolve a sibling module, so companion values will be `undefined`.

```mermaid
flowchart TD
    Start([receive posts array]) --> BuildSet["Build Set of all post ids"]
    BuildSet --> Loop["Iterate each post"]
    Loop --> Strip["base = post.id.replace(/\\.?sr$/, '')"]
    Strip --> Decide{"base === post.id OR<br/>!ids.has(base)?"}
    Decide -->|Yes| Keep["Keep post"]
    Decide -->|No| Drop["Drop post (duplicate companion)"]
    Keep --> Next{"More posts?"}
    Drop --> Next
    Next -->|Yes| Loop
    Next -->|No| Return([return filtered posts])
```

**Diagram sources **
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

### `PostLayout.astro` — prop contract and Serbian rendering

`PostLayout` defines a single `Props` interface listing every accepted field: `title`, `date`, `excerpt`, `section`, optional `tags`, `camera`, `location`, `tech`, `repo`, `medium`, `tools`, `coverImage`, plus the Serbian trio `SrContent`, `srExcerpt`, `srTitle`.

It computes `hasSr = !!SrContent`, which gates every Serbian-related branch. The layout maps the `section` string to a human-readable label and a base href, formats the date in `en-GB`, derives structured data (JSON-LD) for `BlogPosting`, and renders the hero, header, body slot, and tag footer.

Serbian content appears in two forms:
- A secondary `<h1>` block with `data-lang="sr"` and `style="display:none"`, gated on `hasSr && srTitle`.
- A secondary excerpt paragraph gated on `hasSr && srExcerpt`.
- A sibling `<div class="prose">` containing `<SrContent />`, also gated on `hasSr`.

A client-side `initLangToggle` script then swaps visibility between `data-lang="en"` and `data-lang="sr"` nodes, persisting the choice in `localStorage` under `post-lang` and writing/removing `data-lang-pref` on the `<html>` element.

**Section sources**
- [src/layouts/PostLayout.astro:1-30](file://src/layouts/PostLayout.astro#L1-L30)
- [src/layouts/PostLayout.astro:201-260](file://src/layouts/PostLayout.astro#L201-L260)

### `BaseLayout.astro` — head, hreflang, and the inline preference stylesheet

`BaseLayout` receives generic page-level props (`title`, `description`, `image`, `type`, `jsonLd`) and injects SEO markup into `<head>`. Crucially for the companion feature it emits paired `rel="alternate" hreflang` links for `en` and `sr` pointing at the same URL, since both languages share one route. It also includes an inline `<script is:inline>` that reads `post-lang` from `localStorage` and sets `data-lang-pref` synchronously before paint, along with an inline `<style>` rule that enforces the toggle purely through CSS selectors — this guarantees the initially-saved preference is applied before JavaScript runs.

**Section sources**
- [src/layouts/BaseLayout.astro:1-20](file://src/layouts/BaseLayout.astro#L1-L20)
- [src/layouts/BaseLayout.astro:95-140](file://src/layouts/BaseLayout.astro#L95-L140)

### `LanguageToggle.astro` — the gate control

This tiny component renders a single button with `data-toggle-lang` only when `hasTranslation` is truthy. Inside are two `<span>` children, `SR` and `EN`, styled so the inactive label is hidden. `hasTranslation` is derived from `!!SrContent` in `PostLayout`, making the button invisible for pages without a Serbian companion.

**Section sources**
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [src/layouts/PostLayout.astro:22-30](file://src/layouts/PostLayout.astro#L22-L30)

### Section metadata differences across the four detail routes

Each route passes a different set of extras based on its domain vocabulary:

- **Photography**: `camera`, `location` — rendered as labeled details rows, conditional on section being `photography` or `life`.
- **Life**: `camera`, `location` — identical shape to photography but routed through `/life`.
- **Code**: `tech` (string array, joined with `", "`), `repo` (URL, rendered as a link with the `github.com/` prefix stripped).
- **Art**: `medium` (string), `tools` (string array, joined with `", "`).

These extra fields are declared in `src/content.config.ts`, where each collection schema extends a shared `baseSchema` with its own optional fields, ensuring type safety for the frontmatter.

**Section sources**
- [src/pages/code/[slug].astro:30-41](file://src/pages/code/[slug].astro#L30-L41)
- [src/pages/art/[slug].astro:30-41](file://src/pages/art/[slug].astro#L30-L41)
- [src/pages/life/[slug].astro:30-41](file://src/pages/life/[slug].astro#L30-L41)
- [src/pages/photography/[slug].astro:30-41](file://src/pages/photography/[slug].astro#L30-L41)
- [src/content.config.ts:10-49](file://src/content.config.ts#L10-L49)

### Class diagram of the layout and prop layer

```mermaid
classDiagram
    class Props {
        +string title
        +Date date
        +string excerpt
        +string section
        +string[] tags
        +string camera
        +string location
        +string[] tech
        +string repo
        +string medium
        +string[] tools
        +string coverImage
        +any SrContent
        +string srExcerpt
        +string srTitle
    }

    class PostLayout {
        +string[] sectionLabel
        +object sectionHref
        +string dateStr
        +boolean hasSr
        +render(props) JSX
    }

    class BaseLayout {
        +string[] nav
        +string canonicalURL
        +render(props) JSX
    }

    class LanguageToggle {
        +boolean hasTranslation
        +render(props) JSX
    }

    PostLayout --> BaseLayout : "renders"
    PostLayout --> LanguageToggle : "uses"
    PostLayout ..> Props : "typed interface"
```

**Diagram sources **
- [src/layouts/PostLayout.astro:1-30](file://src/layouts/PostLayout.astro#L1-L30)
- [src/layouts/BaseLayout.astro:1-20](file://src/layouts/BaseLayout.astro#L1-L20)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

## Dependency Analysis

The dependency graph is deliberately shallow: routes depend on the shared utility and layout; the layout depends on the base layout and the toggle component; none of these depend back on the routes, preventing circular references.

```mermaid
graph LR
    ROUTE_PH["photography/[slug].astro"] --> UTIL["utils/posts.ts"]
    ROUTE_CO["code/[slug].astro"] --> UTIL
    ROUTE_LI["life/[slug].astro"] --> UTIL
    ROUTE_AR["art/[slug].astro"] --> UTIL

    ROUTE_PH --> LAYOUT["layouts/PostLayout.astro"]
    ROUTE_CO --> LAYOUT
    ROUTE_LI --> LAYOUT
    ROUTE_AR --> LAYOUT

    LAYOUT --> BASE["layouts/BaseLayout.astro"]
    LAYOUT --> TOGGLE["components/LanguageToggle.astro"]

    BASE -.-> CONTENTCFG["content.config.ts"]
    ROUTE_PH -.-> CONTENTCFG
    ROUTE_CO -.-> CONTENTCFG
    ROUTE_LI -.-> CONTENTCFG
    ROUTE_AR -.-> CONTENTCFG
```

**Diagram sources **
- [src/pages/photography/[slug].astro:1-6](file://src/pages/photography/[slug].astro#L1-L6)
- [src/pages/code/[slug].astro:1-6](file://src/pages/code/[slug].astro#L1-L6)
- [src/pages/life/[slug].astro:1-6](file://src/pages/life/[slug].astro#L1-L6)
- [src/pages/art/[slug].astro:1-6](file://src/pages/art/[slug].astro#L1-L6)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/layouts/PostLayout.astro:1-4](file://src/layouts/PostLayout.astro#L1-L4)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

### Cross-check with the collection list pages

The list pages (for example `src/pages/photography/index.astro`) reuse the same `getCollection` + `filterSrCompanions` pairing, sorted by `pinned` then `date`, confirming the convention is consistent across navigation surfaces.

**Section sources**
- [src/pages/photography/index.astro:1-15](file://src/pages/photography/index.astro#L1-L15)

## Performance Considerations

### Eager import cost

Setting `eager: true` forces Astro to compile and bundle every Serbian companion at build time, rather than lazy-loading them on demand. The trade-off is deliberate:

- **Benefit**: the companion module is guaranteed available at render time, so `srModules[srKey]` is a synchronous lookup with zero I/O and no runtime promise chain.
- **Cost**: all `.sr.mdx` files in every section are always compiled into the bundle, even pages that have no companion. Since companions are typically short translated copies, the incremental size is modest relative to the full site.

If the number of companions grows substantially, consider switching to a lazy `import.meta.glob` without `eager` and using `await` inside `getStaticPaths` instead — but only if build-time performance becomes a bottleneck.

### MDX compilation caching

`render(post)` from `astro:content` reuses the compiled MDX instance for a given content entry during a single build run. Because `getStaticPaths` emits exactly one route per deduplicated slug, and because the build process caches content entries by their `id`, the compilation cost is paid once per unique slug, not per page render pass. Additionally, the layout's `hasSr` guard avoids constructing Serbian DOM trees entirely when no companion exists, saving both memory and render time on pages with only one language.

### Runtime toggling cost

The client-side language switcher queries `document.querySelectorAll('[data-lang="en"]')` and swaps `style.display` on each node. For pages with a large prose tree this is still lightweight because it operates on already-rendered elements rather than re-mounting components. The synchronous inline `<script is:inline>` in `BaseLayout` ensures the saved preference is applied before the main script runs, avoiding a flash of incorrect content.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Missing companion shows no Serbian UI

**Symptom**: the language toggle button is absent, and Serbian content never appears.

**Cause**: `SrContent` is falsy because the glob lookup failed. This happens when no file matches `` `${baseId}.sr.mdx` `` — for example, the English file exists but no `.sr.mdx` counterpart does.

**Resolution**: ensure every slug has a matching `*.sr.mdx` companion in the same section directory. Note that `baseId` strips an optional `.sr`, so `foo.md` pairs with `foo.sr.mdx` and `foo.sr.md` would pair with `foo.md` — verify filenames match the expected pairing rule.

### Stale cache during local development

**Symptom**: you edit or delete a `.sr.mdx` file but the dev server still shows old content.

**Cause**: Astro's internal content cache holds previously compiled entries. Because the route registers the glob eagerly, stale module instances can persist across rebuilds if the cache is not invalidated.

**Resolution**: restart the dev server after renaming, deleting, or adding `.sr.mdx` files. If the issue persists, clear the Astro cache directory (`.astro/cache` or the Vite-style temp directory used by your setup) and restart. Because `getStaticPaths` runs at build time for static builds, a production deployment rebuilds from scratch, so this is primarily a local-development concern.

### Slug mismatch after renaming a file

**Symptom**: a route that worked now 404s, or shows the wrong companion.

**Cause**: the slug embedded in the filename is part of `post.id`, and `baseId` derivation depends on it exactly. Renaming `shooting-full-frame-2026.mdx` to something else changes `post.id`, so the glob key no longer ends with `` `/${baseId}.sr.mdx` `` and the lookup yields `undefined`.

**Resolution**: rename both the English and `.sr.mdx` files together to keep them paired, and confirm the `index.astro` list pages still link to the new slug (they derive `href` from `post.id` automatically, so this usually stays consistent).

### Duplicate slug producing unexpected results

**Symptom**: removing the `.sr` suffix causes a route to disappear unexpectedly.

**Cause**: `filterSrCompanions` keeps an entry only when `base === post.id` or when the stripped base is absent from `ids`. If both variants exist, the `.sr` variant is intentionally dropped.

**Resolution**: this is correct behavior — the English variant wins. If you want the Serbian variant to win, move the translation into the plain file and remove the `.sr` suffix instead.

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/pages/photography/[slug].astro:18-26](file://src/pages/photography/[slug].astro#L18-L26)
- [src/layouts/PostLayout.astro:30-32](file://src/layouts/PostLayout.astro#L30-L32)

## Conclusion

The detail-route companion loading pattern is built on a small set of coordinated decisions:

- **Eager globbing** eliminates runtime ambiguity and keeps companion resolution to a synchronous map lookup.
- **`filterSrCompanions`** centralizes the slug-pairing invariant, so routing logic never needs to know about the `.sr` naming convention.
- **Parallel route templates** across `photography`, `code`, `life`, and `art` keep the pattern uniform while letting each domain attach its own metadata fields (`camera`/`location`, `tech`/`repo`, `medium`/`tools`).
- **Defensive null checks** make missing companions invisible rather than erroring, and the `hasSr` flag gates the entire Serbian branch — including the language toggle button.
- **Two-layer fallback** (layout-level `hasSr` check plus `BaseLayout`'s inline style/script) ensures a consistent experience whether the browser runs JavaScript or not.

Together, these pieces produce a predictable, cacheable build pipeline where companion translations are compiled ahead of time and served from the same URL as the canonical English content.

[No sources needed since this section summarizes without analyzing specific files]