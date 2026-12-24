# Section Index Listing Routes

<cite>
**Referenced Files in This Document**
- [photography/index.astro](file://src/pages/photography/index.astro)
- [code/index.astro](file://src/pages/code/index.astro)
- [life/index.astro](file://src/pages/life/index.astro)
- [art/index.astro](file://src/pages/art/index.astro)
- [posts.ts](file://src/utils/posts.ts)
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [PostCard.astro](file://src/components/PostCard.astro)
- [StructuredData.astro](file://src/components/StructuredData.astro)
- [content.config.ts](file://src/content.config.ts)
- [index.astro (homepage)](file://src/pages/index.astro)
- [photography/[slug].astro](file://src/pages/photography/[slug].astro)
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

This document explains the four **static section index listing routes** of the portfolio site: `photography/index.astro`, `code/index.astro`, `life/index.astro`, and `art/index.astro`. Each route is the canonical entry point for its content category, reachable via navigation links from the homepage (`/`) and the footer.

All four routes follow a near-identical implementation pattern: they load collection entries with a draft filter, deduplicate Serbian language companions through `filterSrCompanions`, sort posts by pinned-first then date-descending, and render each entry as a `PostCard` whose link (`href`) is computed as `/section/${post.id}`. The key difference between these list pages and the homepage is that the list pages show **all non-draft posts**, whereas the homepage aggregates all sections together and limits the display to the first 6 items using `.slice(0, 6)`.

The routes are wrapped in a shared `BaseLayout` which provides SEO meta tags, Open Graph and Twitter Card metadata, canonical/hreflang links, and a JSON-LD graph. Per-section routing also relies on a `[slug].astro` page (e.g. `photography/[slug].astro`) for individual post detail rendering.

## Project Structure

The section listing routes live under `src/pages/<category>/index.astro` and share a consistent sibling structure:

```mermaid
graph TB
    subgraph "src/pages"
        Home["pages/index.astro"]
        subgraph "Sections"
            PhotoIndex["photography/index.astro"]
            CodeIndex["code/index.astro"]
            LifeIndex["life/index.astro"]
            ArtIndex["art/index.astro"]
        end
        subgraph "Slug Pages"
            PhotoSlug["photography/[slug].astro"]
            CodeSlug["code/[slug].astro"]
            LifeSlug["life/[slug].astro"]
            ArtSlug["art/[slug].astro"]
        end
    end
    subgraph "Shared Layers"
        Layouts["layouts/BaseLayout.astro"]
        Components["components/PostCard.astro"]
        Utils["utils/posts.ts"]
        ContentCfg["content.config.ts"]
    end
    PhotoIndex --> Layouts
    CodeIndex --> Layouts
    LifeIndex --> Layouts
    ArtIndex --> Layouts
    PhotoIndex --> Components
    CodeIndex --> Components
    LifeIndex --> Components
    ArtIndex --> Components
    PhotoIndex --> Utils
    CodeIndex --> Utils
    LifeIndex --> Utils
    ArtIndex --> Utils
    PhotoIndex --> ContentCfg
    PhotoSlug --> Utils
```

**Diagram sources**
- [photography/index.astro:1-6](file://src/pages/photography/index.astro#L1-L6)
- [code/index.astro:1-6](file://src/pages/code/index.astro#L1-L6)
- [life/index.astro:1-6](file://src/pages/life/index.astro#L1-L6)
- [art/index.astro:1-6](file://src/pages/art/index.astro#L1-L6)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

**Section sources**
- [photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)
- [code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)
- [life/index.astro:1-43](file://src/pages/life/index.astro#L1-L43)
- [art/index.astro:1-47](file://src/pages/art/index.astro#L1-L47)

## Core Components

### BaseLayout — shared layout wrapper

`BaseLayout` is imported by every section index route. It accepts `title`, `description`, `image`, `type`, and an optional `jsonLd` array as props, and renders the full HTML document skeleton including head, navigation, main, and footer.

Key responsibilities of `BaseLayout`:

- **SEO meta tags**: sets `description`, canonical URL, alternate hreflang links (`en`, `sr`, `x-default`), Open Graph fields (`og:type`, `og:url`, `og:title`, `og:description`, `og:image`, `og:site_name`), and Twitter Card fields (`twitter:card`, `twitter:url`, `twitter:title`, `twitter:description`, `twitter:image`).
- **JSON-LD graph**: builds a `baseGraph` containing a `WebSite` and `Person` entity, concatenates any per-page `jsonLd` array, and passes `fullGraph` to `<StructuredData graph={fullGraph} />`.
- **Navigation**: exposes a static `nav` array with labels `Photography`, `Code`, `Art`, `Life`, and `About` mapped to their hrefs; it highlights the active link by comparing `currentPath.startsWith(href)`.
- **Footer**: includes site branding, GitHub/RSS links, and location/date info, plus inline GoatCounter analytics script.
- **Language preference**: an inline script reads `localStorage['post-lang']` and applies `data-lang-pref="sr"` when Serbian is preferred, with CSS that hides `data-lang="en"` blocks.

The section index routes pass only `title` and `description` props to `BaseLayout`; they do not supply custom `jsonLd`, so the base graph alone is rendered.

**Section sources**
- [BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)

### PostCard — shared card component

`PostCard` receives `title`, `date`, `excerpt`, `href`, `section`, optional `meta`, and optional `pinned`. It formats the date with `toLocaleDateString('en-GB', ...)`, looks up a localized section label mapping (`photography → 'Photography'`, etc.), and conditionally renders a `pinned` divider. Its style block defines the grid layout, hover effects, responsive breakpoints at `640px`, and visual treatment for pinned cards.

Note that `PostCard` requires a valid `href`; if `href` is missing, the anchor will be broken and the card will not navigate anywhere.

**Section sources**
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)

### StructuredData — JSON-LD renderer

A small component that takes a `graph` prop and serializes it into a `<script type="application/ld+json">` element with `@context` set to `https://schema.org` and `@graph` set to the passed array. Section index pages inherit this through `BaseLayout` rather than calling it directly.

**Section sources**
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

### filterSrCompanions — deduplication utility

`filterSrCompanions<T extends CollectionEntry<"photography" | "code" | "life" | "art">>(posts)` performs duplicate removal:

1. Build a `Set` of all post IDs.
2. For each post, derive a `base` ID by stripping a trailing `.sr` suffix via `post.id.replace(/\.?sr$/, "")`.
3. Keep the post if `base === post.id` (it has no `.sr` suffix already) or if the plain base ID does **not** appear in the IDs set — meaning the companion without the `.sr` suffix wins over the `*.sr.mdx` variant.

This ensures the English version is shown and the Serbian counterpart (`xxx.sr.mdx`) is excluded from listing pages.

**Section sources**
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

### content.config.ts — content schemas

Each section defines a collection with a glob loader rooted under `src/content/<section>` and a schema extending the shared `baseSchema`. The `baseSchema` declares `title`, `date`, `excerpt`, optional `tags`, `draft` (defaults `false`), `pinned` (defaults `false`), and `coverImage`. Section-specific additions include `camera`/`location` (photography, life), `tech`/`repo` (code), and `medium`/`tools` (art). The `repo` field is a typed URL; the section index routes read `tech` but do not currently expose the `repo` count in the list view.

**Section sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Architecture Overview

The four section index routes form a uniform layer above the content collections, sharing data loading, filtering, sorting, and rendering logic while differing only in the collection name, `title`/`description` strings, header copy, and the `meta` construction per section.

```mermaid
flowchart TD
    Request(["Browser requests /photography"]) --> Route["photography/index.astro"]
    Route --> GetColl["getCollection('photography')"]
    GetColl --> Filter["Filter where !data.draft"]
    Filter --> Dedup["filterSrCompanions(posts)"]
    Dedup --> Sort["Sort: pinned-first, then date desc"]
    Sort --> Map["posts.map(render PostCard)"]
    Map --> Href["Compute href = /photography/p.id"]
    Href --> Render["Render BaseLayout with title + description"]
    Render --> Output(["HTML with SEO meta + PostCards"])

    Sub1["code/index.astro"] --- Route
    Sub2["life/index.astro"] --- Route
    Sub3["art/index.astro"] --- Route
```

**Diagram sources**
- [photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)
- [code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)
- [life/index.astro:1-43](file://src/pages/life/index.astro#L1-L43)
- [art/index.astro:1-47](file://src/pages/art/index.astro#L1-L47)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

## Detailed Component Analysis

### photography/index.astro

The photography index imports `BaseLayout`, `PostCard`, `getCollection` from `astro:content`, and `filterSrCompanions` from `utils/posts`. It loads the `photography` collection with a `!data.draft` filter, deduplicates, sorts pinned-first-then-date-descending, and maps over results.

Its `meta` is computed as `[post.data.camera, post.data.location].filter(Boolean).join(" · ")`, showing camera and location when present. The `href` is `` `/photography/${post.id}` ``, and `section` is `"photography"`.

Unlike the other lists, the photography route additionally imports `../../content/photography/styles/global.css` inside `BaseLayout` (via `BaseLayout`'s top-level import), enabling section-specific photography styles. The `BaseLayout` wrapper supplies the title `"Photography — nino"` and description `"Photographs shot on a Canon in and around Banja Luka."`.

**Section sources**
- [photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)

### code/index.astro

The code index follows the identical template. It loads the `code` collection, filters drafts, deduplicates, and sorts identically. Its `meta` is `post.data.tech?.join(" · ")`, displaying the tech stack when present. The `href` is `` `/code/${post.id}` ``, and `section` is `"code"`.

A notable difference from the other sections is that the `code` schema exposes a `repo` URL field, but the current list view does not surface a repository count — only the `tech` array is joined for display. If repo linking or counting were desired, `code/index.astro` would be the extension point.

**Section sources**
- [code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)
- [content.config.ts:27-36](file://src/content.config.ts#L27-L36)

### life/index.astro

The life index is the simplest of the four: it uses the same data pipeline (`getCollection("life", ...)`, `filterSrCompanions`, sort) but omits the `meta` prop entirely, so no camera/location or tech line is rendered. The `href` is `` `/life/${post.id}` ``, and `section` is `"life"`. This demonstrates how optional props flow down to `PostCard`, which safely skips rendering `card__meta` when `meta` is undefined.

**Section sources**
- [life/index.astro:1-43](file://src/pages/life/index.astro#L1-L43)

### art/index.astro

The art index composes `meta` from `[post.data.medium, post.data.tools?.join(", ")].filter(Boolean).join(" · ")`, joining the art medium with comma-separated tools. Note the inner join uses `", "` (comma-space) while the outer join uses `" · "`. The `href` is `` `/art/${post.id}` ``, and `section` is `"art"`.

**Section sources**
- [art/index.astro:1-47](file://src/pages/art/index.astro#L1-L47)
- [content.config.ts:41-48](file://src/content.config.ts#L41-L48)

### Contrast with the Homepage (index.astro)

The homepage (`src/pages/index.astro`) reuses the same three primitives — `getCollection`, `filterSrCompanions`, and the pinned-first-then-date-descending sort — but differs in two important ways:

1. **Aggregation across sections**: it gathers posts from all four collections (`photography`, `code`, `art`, `life`), maps each onto `{ ...p, section, href }`, flattens them into one array, sorts once, and finally applies `.slice(0, 6)` to limit the displayed list.
2. **Single render loop**: it renders those six merged posts into a single `.recent__list`, passing each `PostCard` its `section` and `href`. It also supplies a dedicated `homepageLd` graph array (a `ProfilePage`) to `BaseLayout` via the `jsonLd` prop, unlike the section indexes which rely solely on the base graph.

This contrast makes it clear: **section index pages show all non-draft posts; the homepage shows a curated subset**.

**Section sources**
- [index.astro (homepage):1-200](file://src/pages/index.astro#L1-L200)

### Navigation and Routing Links

Both the homepage hero and the `.recent__nav` section contain direct links to `/photography`, `/code`, `/art`, and `/life`. `BaseLayout`'s `nav` array similarly exposes these routes, with active-link highlighting driven by `currentPath.startsWith(href)`. The slug pages (e.g. `photography/[slug].astro`) consume `filterSrCompanions` in `getStaticPaths` to generate per-post paths, confirming that `post.id` is the stable identifier used consistently across listings and slugs.

```mermaid
sequenceDiagram
    participant User as "User"
    participant Route as "photo/code/life/art/index.astro"
    participant Astro as "astro:content"
    participant Util as "filterSrCompanions"
    participant Layout as "BaseLayout"
    participant Card as "PostCard"

    User->>Route: GET /{section}
    Route->>Astro: getCollection("{section}", !draft)
    Astro-->>Route: collection entries
    Route->>Util: filterSrCompanions(entries)
    Util-->>Route: de-duplicated entries
    Route->>Route: .sort(pinned first, date desc)
    Route->>Card: map(posts => PostCard)
    Card-->>Layout: rendered cards
    Route->>Layout: wrap with title + description
    Layout-->>User: HTML output
```

**Diagram sources**
- [photography/index.astro:8-44](file://src/pages/photography/index.astro#L8-L44)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [BaseLayout.astro:1-80](file://src/layouts/BaseLayout.astro#L1-L80)

## Dependency Analysis

The following diagram summarizes the dependency relationships between section index routes and their shared dependencies.

```mermaid
graph LR
    subgraph "Routes"
        PIdx["photography/index.astro"]
        CIdx["code/index.astro"]
        LIdx["life/index.astro"]
        AIdx["art/index.astro"]
    end
    subgraph "Layout"
        BL["BaseLayout.astro"]
    end
    subgraph "Component"
        PC["PostCard.astro"]
        SD["StructuredData.astro"]
    end
    subgraph "Utility"
        FP["posts.ts"]
    end
    subgraph "Config"
        CC["content.config.ts"]
    end
    PIdx --> BL
    CIdx --> BL
    LIdx --> BL
    AIdx --> BL
    PIdx --> PC
    CIdx --> PC
    LIdx --> PC
    AIdx --> PC
    PIdx --> FP
    CIdx --> FP
    LIdx --> FP
    AIdx --> FP
    BL --> SD
    PIdx -.->|"getCollection"| CC
```

**Diagram sources**
- [photography/index.astro:1-6](file://src/pages/photography/index.astro#L1-L6)
- [code/index.astro:1-6](file://src/pages/code/index.astro#L1-L6)
- [life/index.astro:1-6](file://src/pages/life/index.astro#L1-L6)
- [art/index.astro:1-6](file://src/pages/art/index.astro#L1-L6)
- [BaseLayout.astro:1-3](file://src/layouts/BaseLayout.astro#L1-L3)
- [posts.ts:1-2](file://src/utils/posts.ts#L1-L2)

**Section sources**
- [photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)
- [BaseLayout.astro:1-80](file://src/layouts/BaseLayout.astro#L1-L80)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

## Performance Considerations

- **Collection queries run at build time**: `getCollection` is `await`ed during static generation, so there is no runtime database cost. Each of the four section pages executes its own query.
- **Deduplication is O(n)**: `filterSrCompanions` builds a `Set` of IDs once and filters in a single pass, giving linear complexity in the number of posts.
- **Sorting is O(n log n)**: the pinned-first-then-date comparator uses `valueOf()` on `Date`, avoiding expensive formatting at sort time.
- **No pagination on list pages**: because the index pages display **all** non-draft posts, large sections could produce long lists. If a section grows beyond a few dozen posts, consider adding pagination or a virtualized list downstream.
- **Meta computation is cheap**: per-card `meta` joins are simple string/array operations executed per row, negligible relative to rendering.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Missing `href` producing broken cards

`PostCard` renders an anchor `<a href={href}>`. If a caller passes an empty, `undefined`, or malformed `href`, the card becomes unclickable. Always derive `href` from `post.id` as `` `/{section}/${post.id}` `` — this matches what the slug pages expect (e.g. `photography/[slug].astro`'s `getStaticPaths` uses `params: { slug: post.id }`). If a new section adds a card without setting `href`, the resulting link will be broken. Verify the `href` assignment in each index file's `posts.map(...)` block.

**Section sources**
- [PostCard.astro:18-30](file://src/components/PostCard.astro#L18-L30)
- [photography/[slug].astro:8-13](file://src/pages/photography/[slug].astro#L8-L13)

### Filters hiding valid drafts due to inverted logic

The collection filter is written as `({ data }) => !data.draft` — i.e., keep entries whose `draft` flag is `false`. A common mistake is writing `data.draft` instead of `!data.draft`, which would hide everything that is *not* a draft (the opposite intent). If you find posts unexpectedly absent from the list, check both the frontmatter `draft` value and the filter predicate direction. Also note that `draft` defaults to `false` in `content.config.ts`, so omitting `draft` leaves a post visible.

**Section sources**
- [content.config.ts:4-11](file://src/content.config.ts#L4-L11)
- [photography/index.astro:8-12](file://src/pages/photography/index.astro#L8-L12)

### Inconsistent sorting causing UI flicker between reloads

If the sort function returned `0` (or omitted comparisons) for equal keys, the engine falls back to insertion order, which can vary between runs and cause cards to visually reorder. The implemented comparator explicitly returns `-1` when `a` is pinned and `b` is not, `1` when `b` is pinned and `a` is not, and otherwise compares `b.data.date.valueOf() - a.data.date.valueOf()` for descending dates. Ensure every branch returns a meaningful number so that `pinned` status and `date` are deterministic. Additionally, make sure `date` values are valid `Date` objects (`valueOf()` on `NaN` produces `NaN` comparisons that sort unpredictably); this is validated by the `date: z.coerce.date()` schema in `content.config.ts`.

**Section sources**
- [photography/index.astro:8-12](file://src/pages/photography/index.astro#L8-L12)
- [code/index.astro:8-12](file://src/pages/code/index.astro#L8-L12)
- [content.config.ts:1-11](file://src/content.config.ts#L1-L11)

### Duplicate Serbian entries appearing alongside English

`filterSrCompanions` removes entries whose stripped base ID exists elsewhere in the dataset (preferring the non-`.sr` version). If you observe duplicate-looking rows, confirm that the `.sr.mdx` filenames actually end with `.sr` and that the base files are named without the suffix. Because the `Set` is built from the original IDs, a typo in the filename can bypass the dedup guard.

**Section sources**
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

### Per-section JSON-LD graphs not appearing

Section index routes do not pass a `jsonLd` prop to `BaseLayout`, so only the base `WebSite` and `Person` graphs are emitted. To add per-section structured data, extend the section route to build a `jsonLd` array (like the homepage does with `homepageLd`) and pass it as `<BaseLayout jsonLd={...}>`. The `StructuredData` component will merge it into `fullGraph`.

**Section sources**
- [BaseLayout.astro:16-80](file://src/layouts/BaseLayout.astro#L16-L80)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [index.astro (homepage):37-49](file://src/pages/index.astro#L37-L49)

## Conclusion

The four section index listing routes provide a deliberately uniform API surface over Astro content collections. They share a data pipeline of `getCollection` + draft filter + `filterSrCompanions` + pinned-first-then-date-descending sort, and a presentation pipeline of iterating `PostCard` with an `href` derived from `post.id`. The only variables are the collection name, `BaseLayout` props, header copy, and per-section `meta` composition; `photography` adds global photography styling, and `code` exposes a `tech` field distinct from the `repo` field defined in its schema. Relative to the homepage, the section pages intentionally show **all** non-draft posts rather than slicing to a fixed number, making them the definitive archives for each content category. Their reliance on `BaseLayout` guarantees consistent SEO metadata, hreflang handling, and a canonical JSON-LD graph across the entire site.

[No sources needed since this section summarizes without analyzing specific files]