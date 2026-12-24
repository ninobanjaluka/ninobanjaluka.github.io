# Cross-Component Relationships & Data Flow

<cite>
**Referenced Files in This Document**
- [astro.config.mjs](file://astro.config.mjs)
- [src/content.config.ts](file://src/content.config.ts)
- [src/utils/posts.ts](file://src/utils/posts.ts)
- [src/layouts/BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [src/layouts/PostLayout.astro](file://src/layouts/PostLayout.astro)
- [src/components/StructuredData.astro](file://src/components/StructuredData.astro)
- [src/components/PostCard.astro](file://src/components/PostCard.astro)
- [src/components/LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [src/pages/index.astro](file://src/pages/index.astro)
- [src/pages/code/[slug].astro](file://src/pages/code/[slug].astro)
- [src/pages/art/index.astro](file://src/pages/art/index.astro)
- [src/pages/rss.xml.js](file://src/pages/rss.xml.js)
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

This document explains how the `noni-portfolio` Astro project is stitched together at build time. The site is a statically generated personal portfolio with four content collections — photography, code, life, and art — each authored as Markdown or MDX files under `src/content/*`, validated with Zod via Astro's Content Collections API, and rendered into static HTML pages.

The central theme of this document is **cross-component relationships**: which layout composes which, which page renders which collection entry, and how bilingual `.sr.mdx` companions are eagerly loaded and deduplicated so that slug lists remain stable. Understanding these wiring details is essential when adding new content, new routes, or new SEO graphs.

## Project Structure

At a high level the repository separates concerns into layers:

- `astro.config.mjs` — global Astro settings (site URL, trailing slashes, integrations, Shiki theme).
- `src/content.config.ts` — defines the four content collections and their Zod schemas plus glob loaders.
- `src/utils/posts.ts` — pure helper that filters out Serbian companion entries from post arrays.
- `src/layouts/BaseLayout.astro` — root shell injecting SEO head, navigation, footer, Goats analytics, and `StructuredData`.
- `src/layouts/PostLayout.astro` — page-level layout wrapping a single post, extending BaseLayout with per-post JSON-LD.
- `src/components/*` — reusable presentational pieces (`PostCard`, `LanguageToggle`, `StructuredData`).
- `src/pages/*` — route modules; index pages list posts, `[slug]` pages render individual posts, `rss.xml.js` builds an RSS feed.

```mermaid
graph TB
    subgraph "Build Config"
        AC["astro.config.mjs"]
        CC["src/content.config.ts"]
    end

    subgraph "Content Layer"
        CPH["src/content/photography/*.mdx"]
        CCODE["src/content/code/*.mdx"]
        CLIFE["src/content/life/*.mdx"]
        CART["src/content/art/*.mdx"]
    end

    subgraph "Page Routing"
        PIndex["pages/index.astro"]
        PListArt["pages/art/index.astro"]
        PSlug["pages/*/ [slug].astro"]
        PRSS["pages/rss.xml.js"]
    end

    subgraph "Layouts"
        LBase["layouts/BaseLayout.astro"]
        LPost["layouts/PostLayout.astro"]
    end

    subgraph "Components"
        CSC["components/StructuredData.astro"]
        CPC["components/PostCard.astro"]
        CTL["components/LanguageToggle.astro"]
    end

    AC --> CC
    CC --> CPH
    CC --> CCODE
    CC --> CLIFE
    CC --> CART
    PIndex --> LBase
    PIndex --> CPC
    PIndex --> CTL
    PListArt --> LBase
    PListArt --> CPC
    PSlug --> LPost
    PSlug --> LBase
    PRSS --> CC
    LBase --> CSC
    LPost --> LBase
    LPost --> CTL
```

**Diagram sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/index.astro:1-10](file://src/pages/index.astro#L1-L10)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Core Components

### `BaseLayout.astro` — the root shell

`BaseLayout` is the outermost wrapper for every page. It receives optional props (`title`, `description`, `image`, `type`, `jsonLd`) and computes shared state such as the canonical URL, the full image URL, and the base Graph nodes. It emits:

- An `<html>` document with charset, viewport, manifest, and theme-color meta.
- Google Fonts preconnect links.
- A canonical link and hreflang alternates (`en`, `sr`, `x-default`) all pointing at the same URL.
- Open Graph and Twitter Card meta derived from the same title/description/image.
- A `<slot name="head">` that child layouts can populate (e.g., per-page JSON-LD).
- Inline script and style blocks controlling `data-lang-pref` language preference.
- A navigation bar composed of a hard-coded menu array (`Photography`, `Code`, `Art`, `Life`, `About`, `RSS`) with active-link detection based on `currentPath.startsWith(href)`.
- A `<main id="main-content">` slot for body content.
- A footer with logo, GitHub link, RSS link, and year calculation.
- GoatCounter analytics via an inline `async` script tag.

It also imports `../components/StructuredData.astro` and renders it inside `<head>` with `fullGraph`, merging `baseGraph` with any `jsonLd` passed down by children.

### `PostLayout.astro` — the detail-page shell

`PostLayout` wraps the actual post content inside `BaseLayout`, passing `title` suffixed with ` — ninobanjaluka`, the excerpt as description, the cover image, `type="article"`, and a `blogPostingLd` array containing `WebPage`, `BlogPosting`, and `BreadcrumbList` graph nodes. It also:

- Derives section labels and hrefs (`photography` → `/photography`, etc.).
- Formats the date via `toLocaleDateString("en-GB", ...)`.
- Computes `postUrl` and `sectionUrl` for JSON-LD IDs.
- Shows a hero cover image when `coverImage` is set.
- Renders per-section extras: camera/location for `photography` and `life`; stack/repo for `code`; medium/tools for `art`.
- Receives `SrContent`, `srExcerpt`, and `srTitle` props; sets `hasSr = !!SrContent`.
- Emits both English and Serbian headings/excerpts guarded by `hasSr` and `data-lang` attributes, plus a `LanguageToggle` when translation exists.

`PostLayout` therefore depends on `BaseLayout` and `LanguageToggle`, and it extends the schema with `SrContent`, `srExcerpt`, and `srTitle`.

### `StructuredData.astro` — JSON-LD emitter

A minimal component accepting a `graph` prop and rendering a `<script type="application/ld+json">` whose body is `JSON.stringify({ "@context": "https://schema.org", "@graph": graph })`. Used by both `BaseLayout` (base + merged graphs) and per-page layouts for section-specific graphs.

### `PostCard.astro` — listing tile

Accepts `title`, `date`, `excerpt`, `href`, `section`, optional `meta`, and `pinned`. Renders a card grid with date, a colored tag for the section, the title/excerpt, optional meta row, and a right-pointing arrow. Supports a `card--pinned` variant and a standalone pinned divider. It is imported by every list-style page.

### `LanguageToggle.astro` — client-side language switcher

Renders an SR/EN button only when `hasTranslation` is true. The button carries `data-toggle-lang` and spans labeled `data-lang="en"` and `data-lang="sr"` (with the sr span initially hidden). The active language state is driven by `localStorage.getItem('post-lang')` and a `data-lang-pref` attribute on `documentElement`, applied earlier by `BaseLayout`'s inline script and `index.astro`'s init function.

**Section sources**
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/components/StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [src/components/PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

## Architecture Overview

The system follows a strict one-directional composition hierarchy. Every public route ultimately resolves to either `BaseLayout.astro` directly (listing/about pages) or through `PostLayout.astro` (detail routes), never the reverse.

```mermaid
graph LR
    PagePages["pages/<route>.astro"] -->|listings| LayoutBase["layouts/BaseLayout.astro"]
    PagePages -->|listings| CompPostCard["components/PostCard.astro"]
    PagePages -->|listings| CompLang["components/LanguageToggle.astro"]
    PageDetail["pages/*/[slug].astro"] --> DetailLayout["layouts/PostLayout.astro"]
    DetailLayout --> LayoutBase
    DetailLayout --> CompLang
    LayoutBase --> CompSD["components/StructuredData.astro"]
    RouteModule["astro:content getCollection"] --> PagePages
    RouteModule --> DetailLayout
    Filter["utils/posts.ts filterSrCompanions"] --> RouteModule
    Filter --> DetailLayout
```

**Diagram sources**
- [src/pages/index.astro:1-10](file://src/pages/index.astro#L1-L10)
- [src/pages/art/index.astro:1-8](file://src/pages/art/index.astro#L1-L8)
- [src/pages/code/[slug].astro:1-5](file://src/pages/code/[slug].astro#L1-L5)
- [src/layouts/PostLayout.astro:1-3](file://src/layouts/PostLayout.astro#L1-L3)
- [src/layouts/BaseLayout.astro:1-2](file://src/layouts/BaseLayout.astro#L1-L2)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

## Detailed Component Analysis

### How `PostLayout` Composes `BaseLayout`

`PostLayout.astro` imports `BaseLayout` and passes down computed properties. The relationship is intentionally narrow: `PostLayout` owns post-specific metadata (dates, excerpts, section-dependent fields, bilingual flags), while `BaseLayout` owns global chrome (HTML shell, nav, footer, SEO head, analytics). The only data crossing the boundary are the layout props and `jsonLd`.

```mermaid
flowchart TD
    Start([Render Post]) --> LoadProps["Destructure layout props<br/>title, date, excerpt, section,<br/>SrContent, srExcerpt, srTitle"]
    LoadProps --> ComputeLabel["Compute sectionLabel / sectionHref"]
    ComputeLabel --> ComputeURLs["Compute postUrl / sectionUrl / isoDate"]
    ComputeURLs --> BuildLD["Build blogPostingLd<br/>WebPage + BlogPosting + BreadcrumbList"]
    BuildLD --> RenderBase["Render BaseLayout with<br/>title, description, image, type, jsonLd"]
    RenderBase --> CheckHero{"coverImage set?"}
    CheckHero -->|Yes| Hero["Emit hero image block"]
    CheckHero -->|No| Body["Skip hero"]
    Hero --> EmitArticle["Emit article header + body"]
    Body --> EmitArticle
    EmitArticle --> CheckSr{"hasSr && srTitle?"}
    CheckSr -->|Yes| EmissionSR["Emit sr h1 + p guarded by data-lang"]
    CheckSr -->|No| SkipSR["Skip sr blocks"]
    EmissionSR --> End([HTML emitted])
    SkipSR --> End
```

**Diagram sources**
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)

**Section sources**
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)

### How `pages/index.astro` Composes `BaseLayout`, `PostCard`, and `LanguageToggle`

The home page is the most assembled page. It imports `BaseLayout`, `PostCard`, `LanguageToggle`, and `getCollection`, then:

1. Calls `getCollection` for each of the four collections, filtering out drafts with `({ data }) => !data.draft`.
2. Passes each result through `filterSrCompanions` to drop Serbian companion rows before mapping them into a uniform shape carrying `section`, `href`, and spread `...p`.
3. Concatenates all four lists, sorts pinned items first then by descending `date`, and slices the top 6.
4. Builds a `homepageLd` ProfilePage graph.
5. Renders `BaseLayout` with that graph and the home section, including a `LanguageToggle hasTranslation={true}`.
6. Maps the resulting array into `PostCard` items and wires up a `data-lang-pref` initialization script.

```mermaid
sequenceDiagram
    participant Browser as "Browser"
    participant Index as "pages/index.astro"
    participant Content as "astro:content getCollection"
    participant Utils as "utils/posts.filterSrCompanions"
    participant Base as "layouts/BaseLayout.astro"

    Browser->>Index: Request /
    Index->>Content: getCollection("photography", filter)
    Content-->>Index: CollectionEntry[]
    Index->>Utils: filterSrCompanions(posts)
    Utils-->>Index: Entry[] without duplicates
    Index->>Content: getCollection("code" | "art" | "life")
    Content-->>Index: CollectionEntry[] x3
    Index->>Utils: filterSrCompanions(posts) x3
    Utils-->>Index: Entry[] x3
    Index->>Index: concat + sort(pinned desc, date desc) + slice(6)
    Index->>Base: render with homepageLd jsonLd
    Base-->>Browser: Full HTML
```

**Diagram sources**
- [src/pages/index.astro:1-100](file://src/pages/index.astro#L1-L100)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

**Section sources**
- [src/pages/index.astro:1-200](file://src/pages/index.astro#L1-L200)

### How `pages/{*/}[slug].astro` Renders into `PostLayout.astro`

Each section directory (`code`, `art`, `life`, `photography`) contains a `[slug].astro` file. These follow a consistent pattern, exemplified by `pages/code/[slug].astro`:

1. Import `getCollection`, `render` from `astro:content`, the `PostLayout`, and `filterSrCompanions`.
2. Use `import.meta.glob("../../content/code/*.sr.mdx", { eager: true })` to eagerly import every Serbian companion module in the collection — the key is the *module path*, not the slug itself.
3. In `getStaticPaths()`, fetch non-draft entries via `getCollection("code", ...)` and return paths derived from `filterSrCompanions(posts)`, so each slug appears exactly once.
4. At request/build time, destructure `Astro.props.post`, call `const { Content } = await render(post)` to resolve the MDX content tree.
5. Compute `baseId = post.id.replace(/\.?sr$/, "")` and search the eagerly-loaded keys for the matching `/${baseId}.sr.mdx` module. If found, pull `default`, `frontmatter.excerpt`, and `frontmatter.title` into `SrContent`, `srExcerpt`, and `srTitle`.
6. Pass those three values into `PostLayout` alongside the standard props.

Because `import.meta.glob(..., { eager: true })` is used, all `.sr.mdx` companions are bundled even if they are never referenced, which means translation content is available at build time but adds to bundle size proportional to the number of companions.

```mermaid
sequenceDiagram
    participant Router as "Astro Router"
    participant Slug as "pages/code/[slug].astro"
    participant Glob as "import.meta.glob eager"
    participant Coll as "astro:content getCollection"
    participant Render as "astro:content render"
    participant Layout as "layouts/PostLayout.astro"

    Router->>Slug: Navigate to /code/medtrak
    Slug->>Glob: Import ../../content/code/*.sr.mdx (eager)
    Glob-->>Slug: srModules map keyed by module path
    Slug->>Coll: getCollection("code", !draft)
    Coll-->>Slug: CollectionEntry[]
    Slug->>Slug: filterSrCompanions(posts).map(slaug, props)
    Slug->>Render: render(post) -> { Content }
    Render-->>Slug: MDX Content tree
    Slug->>Slug: locate SrContent via baseId
    Slug->>Layout: render with SrContent, srExcerpt, srTitle
    Layout-->>Router: Final HTML
```

**Diagram sources**
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)

**Section sources**
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)

### Why `rss.xml.js` Needs a Server-Side Endpoint Rather Than a Plain `.mdx` Page

`pages/rss.xml.js` exports an async `GET(context)` handler using `@astrojs/rss`. It calls `getCollection` for all four collections, applies `filterSrCompanions`, builds hrefs, concatenates and sorts the combined list by descending `date`, and returns an RSS payload built from `context.site`.

This cannot be implemented as a plain `.mdx` page because `.mdx` pages render Markdown-derived content into HTML via `render()`; there is no equivalent hook to emit arbitrary XML at a fixed route. An Astro server endpoint (a JavaScript file exporting `GET`) allows us to execute JS logic, query the content layer at build/request time, and construct a fully typed RSS response object — returning raw bytes rather than a document tree. Additionally, placing it as a `.js` endpoint makes the route explicit and prevents Astro from trying to treat it as a Markdown source.

```mermaid
flowchart TD
    Start([GET rss.xml]) --> CollPhoto["getCollection('photography', !draft)"]
    CollPhoto --> FilterPhoto["filterSrCompanions(...)"]
    FilterPhoto --> MapPhoto["map post.href '/photography/:id'"]
    MapPhoto --> CollCode["getCollection('code', !draft)"]
    CollCode --> FilterCode["filterSrCompanions(...)"]
    FilterCode --> MapCode["map post.href '/code/:id'"]
    MapCode --> CollArt["getCollection('art', !draft)"]
    CollArt --> FilterArt["filterSrCompanions(...)"]
    FilterArt --> MapArt["map post.href '/art/:id'"]
    MapArt --> CollLife["getCollection('life', !draft)"]
    CollLife --> FilterLife["filterSrCompanions(...)"]
    FilterLife --> MapLife["map post.href '/life/:id'"]
    MapLife --> Merge["concat all + sort by date desc"]
    Merge --> BuildRSS["build rss({ title, description, site, items })"]
    BuildRSS --> End([Return RSS XML])
```

**Diagram sources**
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

**Section sources**
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

### The Complete Data Flow: Author MDX to Static Output

An author writes a file like `src/content/code/medtrak.mdx` with frontmatter matching `baseSchema` extended by the `code` collection (adding `tech` and `repo`). `src/content.config.ts` declares four collections, each with a glob loader scoped to its content folder and a Zod schema. During build:

1. Astro's content layer resolves each glob, parses frontmatter, and validates against the schema. Invalid frontmatter fails the build loudly.
2. List pages and detail routes call `getCollection(collectionName, filterFn)`. The filter commonly excludes drafts via `({ data }) => !data.draft`.
3. Results are passed through `filterSrCompanions`, which builds a `Set` of all `post.id` values, strips `.sr` suffixes with `post.id.replace(/\.?sr$/, "")`, and keeps an entry only if its base matches its own id **or** if the base does not appear elsewhere in the set. This means for a pair `medtrak.mdx` and `medtrak.sr.mdx`, only `medtrak.mdx` survives the list — giving stable, duplicate-free slug listings while still allowing the detail route to find the `.sr` sibling.
4. `getStaticPaths()` returns the filtered set mapped to `{ params: { slug }, props: { post } }`.
5. Each resolved route imports `render(post)` and composes `PostLayout`, which composes `BaseLayout`.
6. Astro emits static HTML under the output directory, along with RSS generated by the endpoint.

```mermaid
flowchart TD
    Author["Author writes src/content/<collection>/<slug>.mdx"] --> Loader["glob loader scans pattern<br/>'**/*.{md,mdx}'"]
    Loader --> Validator["Zod schema validation<br/>baseSchema + collection extension"]
    Validator --> Registry["Registered in collections<br/>photography | code | life | art"]
    Registry --> GetCollection["getCollection(name, draftFilter)"]
    GetCollection --> Filter["filterSrCompanions(entries)<br/>dedupe .sr siblings"]
    Filter --> Paths["getStaticPaths() -> params + props"]
    Paths --> RenderRoute["render(post) + PostLayout"]
    RenderRoute --> BaseWrap["PostLayout wraps BaseLayout<br/>SEO head + nav + footer + analytics"]
    BaseWrap --> Structured["StructuredData emits @graph"]
    Structured --> Output["Static HTML + RSS output"]
```

**Diagram sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

### `filterSrCompanions` Deduplication Logic

The function takes an array of `CollectionEntry<"photography" | "code" | "life" | "art">` and returns a filtered subset. It first materializes a `Set` of every `post.id`. For each entry it normalizes the id by stripping an optional leading `.` and a trailing `sr`. An entry is kept when either its normalized form equals its raw id (the non-.sr entry), or its normalized form is absent from the set (a safety net). The practical effect: given `medtrak.mdx` and `medtrak.sr.mdx`, only `medtrak.mdx` remains in list views and `getStaticPaths` outputs.

```mermaid
flowchart TD
    Start([filterSrCompanions(posts)]) --> SetIds["ids = Set(posts.map(p => p.id))"]
    SetIds --> Loop["For each post in posts"]
    Loop --> Normalize["base = post.id.replace(/\\.?sr$/, '')"]
    Normalize --> Decide{"base === post.id<br/>OR ids.has(base) === false?"}
    Decide -->|Yes| Keep["Keep post"]
    Decide -->|No| Drop["Drop post (.sr companion)"]
    Keep --> Next{"More posts?"}
    Drop --> Next
    Next -->|Yes| Loop
    Next -->|No| Return["Return filtered posts"]
```

**Diagram sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

## Dependency Analysis

The dependency graph is shallow and acyclic: `BaseLayout` has zero internal dependencies beyond `StructuredData`; `PostLayout` depends on `BaseLayout` and `LanguageToggle`; page routes depend on layouts, components, and the content layer; the content layer depends only on `astro:content` and `astro/zod`.

```mermaid
graph TD
    Base["BaseLayout.astro"] --> SD["StructuredData.astro"]
    Post["PostLayout.astro"] --> Base
    Post --> LT["LanguageToggle.astro"]
    Index["pages/index.astro"] --> Base
    Index --> PC["PostCard.astro"]
    Index --> LT
    Index --> PostsUtils["utils/posts.ts"]
    ArtIndex["pages/art/index.astro"] --> Base
    ArtIndex --> PC
    ArtIndex --> PostsUtils
    CodeSlug["pages/code/[slug].astro"] --> Post
    CodeSlug --> PostsUtils
    RSS["pages/rss.xml.js"] --> PostsUtils
    PostsUtils --> TypeDef["astro:content types"]
```

**Diagram sources**
- [src/layouts/BaseLayout.astro:1-2](file://src/layouts/BaseLayout.astro#L1-L2)
- [src/layouts/PostLayout.astro:1-3](file://src/layouts/PostLayout.astro#L1-L3)
- [src/pages/index.astro:1-8](file://src/pages/index.astro#L1-L8)
- [src/pages/art/index.astro:1-8](file://src/pages/art/index.astro#L1-L8)
- [src/pages/code/[slug].astro:1-5](file://src/pages/code/[slug].astro#L1-L5)
- [src/pages/rss.xml.js:1-5](file://src/pages/rss.xml.js#L1-L5)

**Section sources**
- [src/pages/index.astro:1-8](file://src/pages/index.astro#L1-L8)
- [src/pages/code/[slug].astro:1-5](file://src/pages/code/[slug].astro#L1-L5)
- [src/pages/rss.xml.js:1-5](file://src/pages/rss.xml.js#L1-L5)

## Performance Considerations

Several characteristics affect build and runtime performance:

- **Glob loading scope.** `content.config.ts` uses `glob({ pattern: '**/*.{md,mdx}', base: './src/content/<folder>' })`, so scanning is confined per collection and never traverses unrelated directories.
- **Draft exclusion at the query boundary.** Filtering with `{ data } => !data.draft` happens in `getCollection`, so excluded documents never enter downstream arrays.
- **`filterSrCompanions` complexity.** Time O(n) for building the `Set` plus O(n) for the filter pass; space O(n) for the set. It runs once per list page per collection, which is negligible relative to MDX parsing.
- **Eager companion loading.** `import.meta.glob(..., { eager: true })` in `[slug].astro` forces all `.sr.mdx` companions in a collection into the bundle at build time. This avoids an extra network round trip to fetch translations, but scales linearly with the number of companions; projects with thousands of companion files may want to switch to lazy `import.meta.glob` and only load the matched sibling on demand.
- **Inline scripts/styles.** `BaseLayout` emits several `is:inline` scripts and style blocks to avoid hydration overhead, and calculates `new Date().getFullYear()` at build time rather than relying on the client clock.
- **Sorting cost.** Both the home page and RSS endpoint sort the combined post list by `date.valueOf()`. The sort is cheap over tens of entries but will grow O(n log n) as the corpus grows.
- **Static output.** All pages are pre-rendered to static HTML, so there is no server-side rendering cost at request time except the single `rss.xml.js` endpoint, which re-runs `getCollection` on each request when built with the dev server.

## Troubleshooting Guide

The following issues correspond to cases where the conceptual diagram above does not match reality.

### Orphaned `.sr.mdx` file with no English counterpart

If a file such as `medtrak.sr.mdx` exists without a `medtrak.mdx` base file, the slug resolver in `[slug].astro` looks up `../../content/<collection>/*.sr.mdx` and then searches for the matching base id. Because `filterSrCompanions` drops any entry whose base is present in the set, a lone `.sr.mdx` will not appear in list views, and no route will be generated for it. There is also no error signal — the orphan silently produces no page. **Resolution:** ensure every `.sr.mdx` has a corresponding base file in the same directory, or remove the orphan.

### Missing collection route for a new content folder

Adding files under `src/content/newfolder/*` without updating `src/content.config.ts` means the files are discovered by the filesystem globs but never registered in `collections`. `getCollection("newfolder", ...)` would fail at runtime. **Resolution:** add a new `defineCollection` block and include it in the exported `collections` object, then wire up an index and `[slug]` page.

### Draft entries appearing in feeds or listings

If a post shows up despite being marked `draft: true`, the most likely cause is that the route is calling `getCollection` without the draft filter, or the new route forgot to spread `filterSrCompanions` before mapping. Verify the filter predicate and that deduplication is applied consistently across list pages, detail pages, and `rss.xml.js`.

### SSR/translation buttons not switching languages

The `data-lang-pref` attribute is set by `BaseLayout`'s inline script reading `localStorage.getItem('post-lang')`. If `localStorage` is unavailable (some privacy modes) or the attribute is removed (as `index.astro`'s init does when no sr blocks exist), toggling has no visible effect. Also note that `LanguageToggle.astro` only renders when `hasTranslation` is true, so pages without an sr companion have no toggle.

### RSS missing items or duplicates

`rss.xml.js` queries each collection separately, applies `filterSrCompanions`, and merges. If a route adds a new collection to the site without updating `rss.xml.js`, those posts will not appear in the feed. Conversely, forgetting `filterSrCompanions` would include both language variants, doubling entries.

### Slug collision between base and companion

Since both `medtrak.mdx` and `medtrak.sr.mdx` share `baseId` after `.sr` stripping, the deduplication rule ensures only the base id is emitted. Introducing two base files that collide in `id` after stripping would break the assumption — keep unique base names per collection.

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Conclusion

The `noni-portfolio` architecture is deliberately layered and unidirectional: content files declared in `content.config.ts` flow through Zod validation into the Astro content layer, are consumed by page routes via `getCollection`, optionally deduplicated by `filterSrCompanions`, rendered into `PostLayout`, and finally wrapped by `BaseLayout` which injects SEO, structured data, navigation, footer, and analytics. The bilingual companion strategy — eager globbing of `.sr.mdx` files plus id-based suffix stripping — gives authors a simple `*.sr.mdx` naming convention while preserving stable slug listings. When extending the site, remember the three coupling points: register new collections in `content.config.ts`, mirror the list/detail routing conventions under `src/pages`, and update the RSS endpoint if a new collection participates in the feed.