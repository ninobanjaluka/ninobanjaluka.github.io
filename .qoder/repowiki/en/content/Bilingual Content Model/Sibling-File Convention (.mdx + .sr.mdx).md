# Sibling-File Convention (.mdx + .sr.mdx)

<cite>
**Referenced Files in This Document **
- [src/content.config.ts](file://src/content.config.ts)
- [src/utils/posts.ts](file://src/utils/posts.ts)
- [src/components/LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [astro.config.mjs](file://astro.config.mjs)
- [README.md](file://README.md)
- [src/pages/code/[slug].astro](file://src/pages/code/[slug].astro)
- [src/pages/art/[slug].astro](file://src/pages/art/[slug].astro)
- [src/pages/life/[slug].astro](file://src/pages/life/[slug].astro)
- [src/pages/photography/[slug].astro](file://src/pages/photography/[slug].astro)
- [src/pages/code/index.astro](file://src/pages/code/index.astro)
- [src/layouts/PostLayout.astro](file://src/layouts/PostLayout.astro)
- [src/components/PostCard.astro](file://src/components/PostCard.astro)
- [src/content/life/story-of-my-best-friend.mdx](file://src/content/life/story-of-my-best-friend.mdx)
- [src/content/life/story-of-my-best-friend.sr.mdx](file://src/content/life/story-of-my-best-friend.sr.mdx)
- [src/content/photography/golden-hour-vrbas.mdx](file://src/content/photography/golden-hour-vrbas.mdx)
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

The `noni-portfolio` is a personal portfolio and blog built with Astro 7, published at [ninobanjaluka.github.io](https://ninobanjaluka.github.io). It organizes content into four curated sections — **Photography**, **Code**, **Art**, and **Life** — each defined as an Astro content collection.

A distinguishing architectural choice of this project is its **bilingual sibling-file convention**. Every English post authored as `<slug>.mdx` inside `src/content/{section}/` may have a corresponding Serbian translation stored as `<slug>.sr.mdx` in the same folder. The `.sr` suffix acts as the pairing signal, and it defines the URL slug of the English variant only — **`.sr` never appears in public URLs**. Both variants share the identical slug because Astro derives it from the base id after stripping `.sr`.

This document explains the naming rules, the pair lifecycle from authoring through build output, and the edge cases that can break the pairing logic.

**Section sources**
- [README.md:1-36](file://README.md#L1-L36)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Project Structure

The convention lives under `src/content/`, where each section has its own directory. Each English file has a potential `.sr.mdx` twin:

| Section | Directory | Example EN | Example SR |
|---|---|---|---|
| Photography | `src/content/photography/` | `golden-hour-vrbas.mdx` | `golden-hour-vrbas.sr.mdx` |
| Code | `src/content/code/` | `breathwork-app.mdx` | `breathwork-app.sr.mdx` |
| Life | `src/content/life/` | `story-of-my-best-friend.mdx` | `story-of-my-best-friend.sr.mdx` |
| Art | `src/content/art/` | `flow-fields.mdx` | `flow-fields.sr.mdx` |

Each collection is declared with a glob loader that matches every `*.md` / `*.mdx` file, so the `.sr` infix is treated like any other filename fragment. The page routes then explicitly import only the `.sr.mdx` siblings via `import.meta.glob(".../*.sr.mdx", { eager: true })`.

```mermaid
graph TB
    subgraph "Source Content"
        EN1["golden-hour-vrbas.mdx"]
        SR1["golden-hour-vrbas.sr.mdx"]
        EN2["story-of-my-best-friend.mdx"]
        SR2["story-of-my-best-friend.sr.mdx"]
    end

    subgraph "Astro Collections (src/content.config.ts)"
        COLL_PH["photography collection"]
        COLL_LIFE["life collection"]
    end

    subgraph "Page Routes"
        ROUTE_PH["photography/[slug].astro"]
        ROUTE_LIFE["life/[slug].astro"]
    end

    subgraph "Runtime Utilities"
        UTIL["utils/posts.ts filterSrCompanions"]
        LAYOUT["layouts/PostLayout.astro"]
        TOGGLE["components/LanguageToggle.astro"]
    end

    subgraph "Build Output"
        OUT1["/photography/golden-hour-vrbas.html"]
        OUT2["/life/story-of-my-best-friend.html"]
    end

    EN1 --> COLL_PH
    SR1 --> COLL_PH
    EN2 --> COLL_LIFE
    SR2 --> COLL_LIFE
    COLL_PH --> ROUTE_PH
    COLL_LIFE --> ROUTE_LIFE
    ROUTE_PH --> ROUTE_LIFE
    ROUTE_PH --> UTIL
    ROUTE_LIFE --> UTIL
    ROUTE_PH --> LAYOUT
    ROUTE_LIFE --> LAYOUT
    LAYOUT --> TOGGLE
    ROUTE_PH --> OUT1
    ROUTE_LIFE --> OUT2
```

**Diagram sources**
- [src/content.config.ts:15-48](file://src/content.config.ts#L15-L48)
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/pages/life/[slug].astro:1-41](file://src/pages/life/[slug].astro#L1-L41)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Core Components

The bilingual mechanism is composed of five collaborating pieces:

### Collection Definitions
`src/content.config.ts` declares four collections (`photography`, `code`, `life`, `art`) using `glob` loaders scoped to each `src/content/{section}` directory. Each collection extends a shared `baseSchema` (title, date, excerpt, tags, draft, pinned, coverImage) with section-specific fields such as `camera`, `location`, `tech`, `repo`, `medium`, and `tools`. Because the glob pattern is `**/*.{md,mdx}`, both `.mdx` and `.sr.mdx` files are collected into the same collection under their full basename.

### Slug Resolution in Page Routes
Each `[slug].astro` route performs three jobs:
1. Fetches all non-draft posts via `getCollection(sectionName)`.
2. Filters out duplicates using `filterSrCompanions(posts)`.
3. Maps each remaining post to a static path `{ params: { slug: post.id }, props: { post } }`.

The crucial detail is that `post.id` is used directly as the slug. For `golden-hour-vrbas.mdx`, `post.id === "golden-hour-vrbas"`. For `golden-hour-vrbas.sr.mdx`, `post.id === "golden-hour-vrbas.sr"`. The filtering layer ensures only one of them becomes a route.

### Companion Filtering
`src/utils/posts.ts` exports `filterSrCompanions<T>`, which builds a set of all post ids and then keeps a post only if its base id (with an optional trailing `.sr` stripped) equals the id itself, or if the base id has no companion in the collection. The regex `/\.?sr$/` strips exactly one optional `.sr` suffix.

### Dynamic Serbia Module Import
Each route also declares `const srModules = import.meta.glob(`../../content/{section}/*.sr.mdx`, { eager: true })`. During `render(post)`, the route computes `baseId = post.id.replace(/\.?sr$/, "")` and searches the eagerly-imported module keys for one ending in `/${baseId}.sr.mdx`. If found, `SrContent`, `srExcerpt`, and `srTitle` are extracted from that module's default export and frontmatter and passed down to `PostLayout`.

### Rendering Layer
`src/layouts/PostLayout.astro` receives `SrContent`, `srExcerpt`, and `srTitle` plus `hasSr = !!SrContent`. It renders the English content in a `div.prose[data-lang="en"]` and conditionally renders the Serbian content in a `div.prose[data-lang="sr"]` hidden by default. The `LanguageToggle` component is only shown when `hasSr` is true. A client-side script initializes the toggle, storing the preference in `localStorage` under `post-lang` and toggling the `data-lang-pref` attribute on the document root.

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/layouts/PostLayout.astro:201-528](file://src/layouts/PostLayout.astro#L201-L528)

## Architecture Overview

The following diagram traces a single post from source files through build-time routing to runtime rendering.

```mermaid
sequenceDiagram
    participant Author as "Author"
    participant FS as "Filesystem (src/content/...)"
    participant Loader as "Astro Glob Loader"
    participant Route as "[slug].astro"
    participant Filter as "filterSrCompanions"
    participant Layout as "PostLayout"
    participant Toggle as "LanguageToggle"
    participant User as "Visitor"

    Author->>FS: Create golden-hour-vrbas.mdx
    Author->>FS: Create golden-hour-vrbas.sr.mdx
    Loader->>FS: glob '**/*.{md,mdx}'
    Loader-->>Route: Collection entries (both variants)
    Route->>Filter: filterSrCompanions(posts)
    Filter-->>Route: Only english entry returned
    Route->>Route: render(english post)
    Route->>Route: import.meta.glob('*.sr.mdx')
    Route->>Route: match baseId => golden-hour-vrbas
    Route-->>Layout: Props (English data + SrContent, srTitle, srExcerpt)
    Layout-->>User: Rendered HTML (English visible)
    User->>Toggle: Click language button
    Toggle->>Layout: Toggle display of [data-lang="en"/"sr"]
    Layout-->>User: Serbian content visible, preference saved
```

**Diagram sources**
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

## Detailed Component Analysis

### Naming Rules and Conventions

The naming contract is strict and small:

| Rule | Description |
|---|---|
| Base name must match exactly | `golden-hour-vrbas.mdx` pairs with `golden-hour-vrbas.sr.mdx`; the only difference is the inserted `.sr` segment |
| Extension must be `.mdx` | Both variants use `.mdx` (the glob accepts `.md` and `.mdx`) |
| Location must be identical folder | Twins live side-by-side inside the same `src/content/{section}/` |
| Sections affected | `art`, `code`, `life`, `photography` — four collections only |
| No `.sr` in URLs | Slugs are derived from the base id; `.sr` is stripped before being used as a route parameter |
| Identical slugs | Both variants resolve to the same public URL, e.g. `/photography/golden-hour-vrbas` |
| Frontmatter parity required | Title, excerpt, camera, location, tags, etc. should mirror across twins so the UI stays consistent |

Concrete examples from real pairs:
- `golden-hour-vrbas.mdx` ↔ `golden-hour-vrbas.sr.mdx` (Photography)
- `story-of-my-best-friend.mdx` ↔ `story-of-my-best-friend.sr.mdx` (Life)

Both pairs contain matching frontmatter schemas and share the exact same slug value.

**Section sources**
- [src/content/photography/golden-hour-vrbas.mdx:1-10](file://src/content/photography/golden-hour-vrbas.mdx#L1-L10)
- [src/content/life/story-of-my-best-friend.mdx:1-10](file://src/content/life/story-of-my-best-friend.mdx#L1-L10)
- [src/content/life/story-of-my-best-friend.sr.mdx:1-15](file://src/content/life/story-of-my-best-friend.sr.mdx#L1-L15)

### Pair Lifecycle Flowchart

```mermaid
flowchart TD
    Start(["Author creates <slug>.mdx"]) --> MaybeSR{"Create <slug>.sr.mdx?"}
    MaybeSR -->|No| Collect["Astro collects both files into collection"]
    MaybeSR -->|Yes| Collect
    Collect --> GetPosts["Route calls getCollection(section)"]
    GetPosts --> Filter["filterSrCompanions posts"]
    Filter --> HasBase{"ids.has(base)?"}
    HasBase -->|No, orphaned .sr| Keep["Keep post in list"]
    HasBase -->|Yes, paired| DropSR["Drop .sr post<br/>keep .mdx post"]
    DropSR --> MapPaths["Map to static paths<br/>slug = post.id"]
    Keep --> MapPaths
    MapPaths --> ImportSR["import.meta.glob('*.sr.mdx') eager"]
    ImportSR --> MatchBase["Match baseId against '/'+baseId+'.sr.mdx'"]
    MatchBase --> Found{"Match found?"}
    Found -->|Yes| PassProps["Pass SrContent, srTitle, srExcerpt to PostLayout"]
    Found -->|No| EnOnly["Pass only English props"]
    PassProps --> Render["PostLayout renders English + Serbian blocks"]
    EnOnly --> Render
    Render --> Build["Build outputs /{section}/{slug}.html"]
    Build --> End(["Visitor sees single URL"])
```

**Diagram sources**
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)

### Companion Filtering Logic

`filterSrCompanions` implements the "drop the .sr twin, keep the base" rule. It maps every post to a trimmed base id, then retains a post if either its id is already the base id (meaning it has no `.sr` suffix), or the base id is absent from the collection — i.e. there is no companion.

```mermaid
flowchart TD
    Entry(["filterSrCompanions(posts)"]) --> BuildSet["Build Set of all post ids"]
    BuildSet --> Iterate["For each post p"]
    Iterate --> Strip["base = p.id.replace(/\\.?sr$/, '')"]
    Strip --> Check{"base === p.id OR<br/>!ids.has(base) ?"}
    Check -->|Yes| Keep["Keep p in result"]
    Check -->|No| Skip["Discard p"]
    Keep --> More{"More posts?"}
    Skip --> More
    More -->|Yes| Iterate
    More -->|No| Return(["Return filtered posts"])
```

**Diagram sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

### Language Toggle Behavior

The `LanguageToggle` component receives a `hasTranslation` prop. When truthy, it renders a `<button class="lang-toggle">` containing two spans labeled `SR` and `EN`. The `data-lang` attributes drive the client-side script in `PostLayout.astro`, which swaps visibility between `[data-lang="en"]` and `[data-lang="sr"]` blocks and persists the user's preference in `localStorage['post-lang']`.

If no Serbian content exists on a page, the script early-exits: it removes the `data-lang-pref` attribute and forces English blocks visible, ensuring the toggle does nothing confusingly on English-only posts.

```mermaid
classDiagram
    class LanguageToggle {
        +boolean hasTranslation
        +render() JSX
    }
    class PostLayout {
        +string title
        +Date date
        +string excerpt
        +string section
        +any SrContent
        +string srExcerpt
        +string srTitle
        +boolean hasSr
        +initLangToggle() void
    }
    class RouteSlug {
        +getStaticPaths()
        +render(post)
        +string baseId
        +object srModules
    }

    RouteSlug --> PostLayout : "passes SrContent etc."
    PostLayout --> LanguageToggle : "renders when hasSr"
    PostLayout --> PostLayout : "initLangToggle()"
```

**Diagram sources**
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)

**Section sources**
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)

## Dependency Analysis

The convention introduces several inter-layer dependencies. Understanding them clarifies why changes ripple across multiple files.

```mermaid
graph LR
    CFG["src/content.config.ts"]
    PAGES["pages/*/[slug].astro (4 files)"]
    INDEX["pages/*/index.astro (4 files)"]
    UTIL["src/utils/posts.ts"]
    LAYOUT["src/layouts/PostLayout.astro"]
    TOGGLE["src/components/LanguageToggle.astro"]
    CARD["src/components/PostCard.astro"]

    CFG --> PAGES
    CFG --> INDEX
    PAGES --> UTIL
    PAGES --> LAYOUT
    INDEX --> UTIL
    LAYOUT --> TOGGLE
    INDEX --> CARD
```

**Diagram sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/components/PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)

Key dependency observations:
- All four `[slug].astro` routes import the same `filterSrCompanions` helper — a deliberate code reuse point. Changing the filter affects every section uniformly.
- All four `[slug].astro` routes use an identical `import.meta.glob` pattern per section; adding a new section requires duplicating the pattern in both `content.config.ts` and the route.
- `PostLayout.astro` depends on `SrContent` existing; it computes `hasSr = !!SrContent` and guards all Serbian rendering behind that flag.
- `PostCard.astro` consumes `href={`/code/${post.id}`}` (and equivalents), meaning the slug is embedded at index-list time and is trusted to be safe.

**Section sources**
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/art/[slug].astro:1-41](file://src/pages/art/[slug].astro#L1-L41)
- [src/pages/life/[slug].astro:1-41](file://src/pages/life/[slug].astro#L1-L41)
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/pages/code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)

## Performance Considerations

The convention imposes a few measurable costs worth noting:

- **Eager Serbian module loading**: Every route eagerly imports all `.sr.mdx` files in its section via `import.meta.glob(..., { eager: true })`. Even pages whose English post has no Serbian twin still pull the entire Serbian bundle for that section into the build graph. This increases initial payload size proportionally to the number of Serbian documents.
- **Per-route string scan**: For each rendered page, the route iterates `Object.keys(srModules)` once and tests `.endsWith(...)` against the computed `baseId`. This is O(n) in the number of Serbian files per section — trivially fast for tens of files, but worth remembering if scales up.
- **Duplicate collection scanning**: Both the collection loader and the explicit glob scan touch the filesystem. The two mechanisms are complementary (collection powers listing/index pages; glob powers translation lookup), so neither can be removed without breaking functionality.
- **Client-side toggle cost**: The toggle script queries DOM nodes and registers listeners per page load. It runs once at `astro:page-load` and again initially, guarded by early returns when no Serbian blocks exist.

**Section sources**
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/layouts/PostLayout.astro:400-460](file://src/layouts/PostLayout.astro#L400-L460)

## Troubleshooting Guide

### Orphaned `.sr.mdx` Without an English Counterpart

If you create `foo.sr.mdx` but no `foo.mdx`, the base id `"foo"` will not appear in the collection ids set. `filterSrCompanions` evaluates `base === p.id || !ids.has(base)` — here `base === "foo" !== "foo.sr"` and `!ids.has("foo")` is true, so the orphan **is kept** in the list and becomes a route at `/.../foo.sr`.

Consequences:
- A stray URL `/.../foo.sr` is published.
- The glob match `k.endsWith('/foo.sr.sr.mdx')` fails, so `SrContent` remains undefined and the page renders as English-only.

Fix: delete the orphaned `.sr.mdx` or create the matching `foo.mdx`.

### Misplaced `.sr.` Prefix

A file named `.sr.foo.mdx` rather than `foo.sr.mdx` will **not** be picked up by the route's glob pattern `../../content/{section}/*.sr.mdx`, because the prefix does not end in `.sr.mdx`. It also will not strip via the `/\.?sr$/` regex. Result: the base id stays intact and no translation is attached.

Fix: rename the file so `.sr` sits immediately before `.mdx`.

### Casing Mismatches

Because `post.id` is matched literally against the glob key, casing matters. `Golden-Hour-Vrbas.mdx` paired with `golden-hour-vrbas.sr.mdx` would produce `baseId = "golden-hour-vrbas"` while the glob key would be `".../Golden-Hour-Vrbas.sr.mdx"`, and the `.endsWith` comparison would fail. The translation would silently not link.

Fix: always use the same casing in both halves of the pair.

### Draft Posts Are Excluded

Both routes query `getCollection(section, ({ data }) => !data.draft)`. Marking either half as `draft: true` hides it from listing and routing, which can leave the surviving twin orphaned on the live site. Ensure both halves share the same draft status.

### Slug Collision Across Sections

The slug is not namespace-qualified. Two files named `foo.mdx` in different sections produce distinct Astro routes only because their directories differ (`/code/foo` vs `/life/foo`). Adding a new top-level section with duplicate names would cause conflicts.

### Missing Translation Toggle Button

If `SrContent` is undefined, `hasSr` is falsy and the `LanguageToggle` is never rendered. This is correct behavior for English-only posts. If you expect the button but see none, verify the glob key matches and that `SrContent` was passed down.

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

## Conclusion

The sibling-file convention in `noni-portfolio` is a small but precise contract: a filename prefix `.sr` signals a Serbian twin that shares the English variant's slug and folder. The convention is enforced at five layers — content configuration (glob), route routing (slug derivation), utility filtering (duplicate removal), dynamic module import (translation lookup), and layout rendering (conditional bilingual output).

Its strengths are simplicity and symmetry: authors write one English file and optionally one twin, and the build pipeline handles everything else. Its costs are mainly payload-related (eager loading of all Serbian modules) and its brittleness (exact-name matching with no fallback for orphaned or mismatched cases). Treating the `.sr` insertion as immutable, keeping casing consistent, and ensuring both halves share draft status are the three habits that keep the system reliable.