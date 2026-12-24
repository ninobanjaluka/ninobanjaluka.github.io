# src/ Tree Mapping

<cite>
**Referenced Files in This Document**
- [LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [PostCard.astro](file://src/components/PostCard.astro)
- [StructuredData.astro](file://src/components/StructuredData.astro)
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [posts.ts](file://src/utils/posts.ts)
- [content.config.ts](file://src/content.config.ts)
- [index.astro](file://src/pages/index.astro)
- [404.astro](file://src/pages/404.astro)
- [dashboard.astro](file://src/pages/dashboard.astro)
- [rss.xml.js](file://src/pages/rss.xml.js)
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
This document maps the entire `src/` directory tree of the personal site built with Astro. It explains each folder's responsibility, the props contracts for presentational components, how content collections are declared and consumed, and the build-time versus runtime composition between layouts, pages, and reusable components.

## Project Structure
The `src/` tree follows a conventional Astro workspace organized by concern:

- `assets/`: local author-owned media (blog cover images, photography cover images). Media referenced from MDX pages or components is imported relative to those sources — for example, a cover image under `assets/blog/…` is pathed from the importing `.mdx` page's own location via `import ... from "@/assets/...` style relative resolution supported by Astro.
- `components/`: small, pure presentational components only — no data fetching, no collection access.
  - `LanguageToggle.astro`
  - `PostCard.astro`
  - `StructuredData.astro`
- `layouts/`: full-page shells and per-section shells.
  - `BaseLayout.astro` (master shell)
  - `PostLayout.astro` (post-specific shell)
- `pages/`: route entry points driven by Astro's file-system router; one subfolder per section (`art`, `code`, `life`, `photography`), plus `tags/[tag].astro`, a static dashboard and feed endpoints.
- `utils/posts.ts`: shared cross-cutting helpers used by list pages and feed generation.
- `content.config.ts`: Astro Content collection registry exporting a single `collections` object.

```mermaid
graph TB
    subgraph "Build inputs"
        CC["content.config.ts"]
        UTIL["utils/posts.ts"]
    end

    subgraph "Shells"
        BL["layouts/BaseLayout.astro"]
        PL["layouts/PostLayout.astro"]
    end

    subgraph "Components"
        LT["components/LanguageToggle.astro"]
        PC["components/PostCard.astro"]
        SD["components/StructuredData.astro"]
    end

    subgraph "Pages"
        IDX["pages/index.astro"]
        SECIDX["pages/*/.index.astro"]
        SECGEN["pages/*/[slug].astro"]
        TAGS["pages/tags/[tag].astro"]
        RSS["pages/rss.xml.js"]
        DH["pages/dashboard.astro"]
    end

    subgraph "Assets"
        ASSETIMG["assets/blog/*.png / assets/covers/*.jpg"]
    end

    CC --> SECIDX
    CC --> SECGEN
    UTIL --> IDX
    UTIL --> SECIDX
    UTIL --> RSS

    IDX --> PC
    IDX --> LT
    SECIDX --> PC
    SECIDX --> LT
    SECGEN --> PL
    PL --> BL
    BL --> SD
    BL --> LT
    PC --> LT
    RSS --> UTIL

    ASSETIMG --> SECGEN
    ASSETIMG --> PC
```

**Diagram sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [index.astro:1-200](file://src/pages/index.astro#L1-L200)

## Core Components

### LanguageToggle.astro
A presentational button whose presence is guarded by a boolean prop. It renders two span labels — `SR` and `EN` — with the opposite language set to `display:none` at render time, relying on the client-side `data-lang-pref` attribute toggled elsewhere in the page.

Props contract:

| Prop | Type | Required | Default | Meaning |
| --- | --- | --- | --- | --- |
| `hasTranslation` | `boolean` | yes | — | When true, render the toggle button; otherwise render nothing so it never occupies space. |

Behavior notes:
- No state management; the visible label pair is chosen purely by `hasTranslation`.
- Client scripts elsewhere in the shell swap `display` between the two spans based on `localStorage.post-lang`.

**Section sources**
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

### PostCard.astro
A grid card item rendered inside collection list views. It exposes pinned state, a section tag, a formatted date, excerpt, and optional metadata slot.

Props contract:

| Prop | Type | Required | Default | Meaning |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes | — | Card headline (`h2`). |
| `date` | `Date` | yes | — | Localized via `en-GB`; used to compute a short `day month year` string. |
| `excerpt` | `string` | yes | — | Body paragraph rendered inside the card. |
| `href` | `string` | yes | — | Anchor target wrapping the whole card. |
| `section` | `'photography' \| 'code' \| 'life' \| 'art'` | yes | — | Determines both the `tag--{section}` class and the human-facing label. |
| `meta` | `string` | no | — | Optional additional metadata line beneath the excerpt. |
| `pinned` | `boolean` | no | `false` | Renders a divider with a `pinned` label before the card and applies `card--pinned`. |

Internal mapping: `section` is mapped to `"Photography" | "Code" | "Life" | "Art"` for display. Dates use `en-GB` locale so all lists stay consistent regardless of the user's browser timezone.

Styling is scoped with the `class` attribute and an inner `<style>` block, including a pinned-divider selector tuned so a pinned card hides any preceding divider element.

**Section sources**
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)

### StructuredData.astro
Injects JSON-LD structured data into the document head.

Props contract:

| Prop | Type | Required | Default | Meaning |
| --- | --- | --- | --- | --- |
| `graph` | `Record<string, unknown>[]` | yes | — | An array of schema.org graph nodes passed through `@graph`. |

It wraps `{ "@context": "https://schema.org", "@graph": graph }` in a `script[type="application/ld+json"]` using `set:html` so the structure is inserted verbatim without escaping.

**Section sources**
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

## Architecture Overview

### Composition Hierarchy
```mermaid
graph TD
    A["pages/index.astro"] --> B["layouts/BaseLayout.astro"]
    C["pages/*/index.astro (list pages)"] --> D["components/PostCard.astro"]
    C --> E["components/LanguageToggle.astro"]
    F["pages/*/[slug].astro"] --> G["layouts/PostLayout.astro"]
    G --> B
    B --> H["components/StructuredData.astro"]
    G --> E
```

**Diagram sources**
- [index.astro:1-200](file://src/pages/index.astro#L1-L200)
- [PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)

### Compile-time vs. Served-verbatim Files
- **Compiled at build time (SSG)**
  - All `.astro` files under `layouts/` and `components/`.
  - All route `.astro` files under `pages/` except dynamic server entries (see below).
  - `.mdx` and `.md` source files resolved through the loaders registered in `content.config.ts`.
- **Rendered on demand (SSR) by Astro's File System Router**
  - `pages/rss.xml.js` — a server-rendered endpoint emitting an RSS XML response.
  - `pages/dashboard.astro` — intended as a served-only diagnostic/dashboard view.
- **Served verbatim (static assets)**
  - Images and static resources under `public/` are forwarded unchanged.
  - Author media under `assets/` is hashed and emitted into the optimized output bundle during import.

**Section sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Detailed Component Analysis

### BaseLayout.astro
Responsibilities:
- Master `<html>` shell: character set, viewport, theme color, canonical link, hreflang alternates (`en`, `sr`, `x-default`), Open Graph, Twitter cards, fonts preconnect, and a `<title>` derived from props.
- Injects a `baseGraph` containing `WebSite` and `Person` schema.org nodes, merged with a caller-supplied `jsonLd` array and handed to `StructuredData`.
- Supplies a top navigation array, computes the active link from `Astro.url.pathname`, and renders nav + footer.
- Registers a minimal inline script that restores the saved `localStorage.post-lang` preference by adding `data-lang-pref="sr"` to `<html>` before hydration, plus inline CSS rules that drive bilingual visibility of `[data-lang="sr"]` elements.
- Exposes `head` and default `<slot />` outlets so children can inject extra head tags and body content.

Props interface summary:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `title` | `string` | `"nino: photography, code, art & life"` | Page title (and OG/Twitter title). |
| `description` | `string` | `"Photography, coding adventures, art and life in Banja Luka."` | Meta description and OG description. |
| `image` | `string` | `"/nino.jpg"` | Social/image URL, normalized through `Astro.site`. |
| `type` | `string` | `"website"` | OG type value. |
| `jsonLd` | `Record<string, unknown>[]` | `[]` | Additional schema graph nodes appended to the base graph. |

**Section sources**
- [BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)

### PostLayout.astro
Responsibilities:
- Imports `BaseLayout` and `LanguageToggle`.
- Accepts richer per-post metadata — `camera`, `location`, `tech`, `repo`, `medium`, `tools`, `coverImage` — and conditionally renders dedicated detail blocks for `photography`/`life` (camera, location), `code` (stack, repo link), and `art` (medium, tools).
- Computes SEO-rich values: ISO date, section URL, full post URL, and a `blogPostingLd` graph containing `WebPage`, `BlogPosting`, and `BreadcrumbList` nodes.
- Detects the existence of a companion Serbian translation via the `SrContent` prop and passes `hasSr` into `LanguageToggle`.
- Wraps its output in `BaseLayout`, passing `type="article"` and the composed `jsonLd`.

Props interface summary:

| Prop | Type | Required | Default | Meaning |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes | — | Post headline. |
| `date` | `Date` | yes | — | Published/modification date (used for SEO and formatting). |
| `excerpt` | `string` | yes | — | Summary used in meta and snippet. |
| `section` | `"photography" \| "code" \| "life" \| "art"` | yes | — | Section slug driving label, href, and conditional blocks. |
| `tags` | `string[]` | no | — | Comma-joined into keywords within the blog posting node. |
| `camera` | `string` | no | — | Camera detail, shown for `photography`/`life`. |
| `location` | `string` | no | — | Location detail, shown for `photography`/`life`. |
| `tech` | `string[]` | no | — | Stack chips, shown for `code`. |
| `repo` | `string` | no | — | External repository link, shown for `code`. |
| `medium` | `string` | no | — | Art medium, shown for `art`. |
| `tools` | `string[]` | no | — | Art tools, shown for `art`. |
| `coverImage` | `string` | no | — | Hero banner image; also supplies the social image fallback. |
| `SrContent` | `any` | no | — | Presence signals a Serbian sibling exists and enables the toggle and SR content slots. |
| `srExcerpt` | `string` | no | — | Serbian-language excerpt. |
| `srTitle` | `string` | no | — | Serbian-language headline. |

**Section sources**
- [PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)

### posts.ts
Contains the sole cross-cutting helper used by every list view and the RSS generator.

- `filterSrCompanions<T>(posts)` accepts a typed array of `CollectionEntry<"photography" | "code" | "life" | "art">` and returns a filtered subset containing exactly one entry per paired post:
  - Entries whose id ends with `.sr` are kept only if their base counterpart (id with the `.sr` suffix stripped) does not already appear.
  - Non-`.sr` ids are always kept.
  - Uses a `Set` of all ids for O(1) membership checks.

Why this lives here instead of being duplicated:
- List pages (`pages/*/.index.astro`) and `pages/rss.xml.js` both need the same deduplication semantics when rendering a unified feed across EN and SR variants. Placing it in `utils/posts.ts` avoids copy/paste divergence and keeps the matching rule in exactly one place.
- The generic `T extends CollectionEntry<...>` bound preserves type safety across all four collections.

**Section sources**
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

### content.config.ts
Defines every content collection consumed by the app and centralizes validation.

- Declares a reusable `baseSchema` with `title`, `date`, `excerpt`, `tags`, `draft`, `pinned`, and `coverImage`.
- Registers four collections — `photography`, `code`, `life`, `art` — each using Astro's `glob` loader rooted at `./src/content/{section}` and extending the base schema with section-specific fields (`camera`, `location` for `photography`/`life`; `tech`, `repo` for `code`; `medium`, `tools` for `art`).
- Exports a single `collections` object. Every `getCollection(...)` call and every typed component must consume this shape, guaranteeing one source of truth for both schema and glob discovery.

Note: `filterSrCompanions` depends on the fact that Serbian counterparts are named `<basename>.sr.mdx`, so the glob patterns must preserve that filename convention.

**Section sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Dependency Analysis

```mermaid
graph LR
    CCD["content.config.ts"] --> IDX["pages/index.astro"]
    CCD --> LISTS["pages/*/.index.astro"]
    CCD --> SLUGS["pages/*/[slug].astro"]

    PTS["utils/posts.ts"] --> IDX
    PTS --> LISTS
    PTS --> RSS["pages/rss.xml.js"]

    IDX --> PC["components/PostCard.astro"]
    IDX --> LT["components/LanguageToggle.astro"]

    LISTS --> PC
    LISTS --> LT

    SLUGS --> PL["layouts/PostLayout.astro"]
    PL --> BL["layouts/BaseLayout.astro"]
    BL --> SD["components/StructuredData.astro"]
    PL --> LT
```

**Diagram sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [index.astro:1-200](file://src/pages/index.astro#L1-L200)
- [PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)

## Performance Considerations
- `filterSrCompanions` builds a `Set` of all post ids once per call and then filters with constant-time lookups, giving O(n) behavior overall rather than a nested scan.
- Dates are localized with `toLocaleDateString('en-GB')` at render time inside list and post templates; keep locale usage consistent so no extra reflows occur when switching languages.
- `StructuredData` uses `set:html` with `JSON.stringify`, meaning the serialized graph is injected once per page load — avoid constructing enormous graphs inside hot loops on list views.

## Troubleshooting Guide
- **Toggle not appearing**: `LanguageToggle.astro` renders nothing unless `hasTranslation` is `true`. Verify callers pass `hasTranslation={true}` (for example the homepage hero) and that `SrContent` is defined for posts so `PostLayout` sets `hasSr` correctly.
- **Bilingual toggle shows English even after clicking SR**: The initial language preference is restored by an inline script in `BaseLayout` reading `localStorage.post-lang`; ensure the browser storage key remains `post-lang` and the root HTML still carries `data-lang-pref` when needed.
- **Duplicate entries in lists or the feed**: Ensure `filterSrCompanion` is used consistently wherever posts from multiple collections are merged. Any new aggregation point must adopt it to maintain the one-entry-per-pair rule.
- **Invalid markdown frontmatter failing builds**: Check `content.config.ts` for the expected field shapes. Optional fields such as `draft`, `pinned`, and `coverImage` default to `false` / `""` respectively, but typos in required keys will fail Zod validation at build time.

## Conclusion
The `src/` directory is cleanly separated into layers: `content.config.ts` defines and validates content, `utils/posts.ts` holds the shared bilingual pairing filter, `components/` contains pure presentational pieces with explicit `Props` contracts, `layouts/` composes the master and post shells, and `pages/` provides route entry points that stitch everything together. Assets under `assets/` are referenced relative to the importer, and most of the tree is compiled at build time except for a handful of server-rendered page endpoints.

## Appendices

### Route-to-file Map
| Route | File | Notes |
| --- | --- | --- |
| `/` | `pages/index.astro` | Aggregates latest six posts from all sections via `filterSrCompanions`. |
| `/about` | `pages/about/index.astro` | Static about page. |
| `/art` | `pages/art/index.astro` | Art gallery list. |
| `/art/[slug]` | `pages/art/[slug].astro` | Per-art article. |
| `/code` | `pages/code/index.astro` | Code posts list. |
| `/code/[slug]` | `pages/code/[slug].astro` | Per-code post. |
| `/life` | `pages/life/index.astro` | Life posts list. |
| `/life/[slug]` | `pages/life/[slug].astro` | Per-life post. |
| `/photography` | `pages/photography/index.astro` | Photo gallery list. |
| `/photography/[slug]` | `pages/photography/[slug].astro` | Per-photo post. |
| `/tags/[tag]` | `pages/tags/[tag].astro` | Tag-filtered listing. |
| `/rss.xml` | `pages/rss.xml.js` | Server-rendered RSS endpoint. |
| `/dashboard` | `pages/dashboard.astro` | Diagnostic view served verbatim by the router. |
| `/*` (catch-all) | `pages/404.astro` | Custom not-found page. |

[No sources needed since this appendix summarizes routing conventions already covered above.]