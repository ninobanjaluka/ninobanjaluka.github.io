# SEO & Structured Data

<cite>
**Referenced Files in This Document **
- [StructuredData.astro](file://src/components/StructuredData.astro)
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [index.astro](file://src/pages/index.astro)
- [about/index.astro](file://src/pages/about/index.astro)
- [code/[slug].astro](file://src/pages/code/[slug].astro)
- [photography/[slug].astro](file://src/pages/photography/[slug].astro)
- [life/[slug].astro](file://src/pages/life/[slug].astro)
- [art/[slug].astro](file://src/pages/art/[slug].astro)
- [tags/[tag].astro](file://src/pages/tags/[tag].astro)
- [content.config.ts](file://src/content.config.ts)
- [posts.ts](file://src/utils/posts.ts)
- [astro.config.mjs](file://astro.config.mjs)
- [robots.txt](file://public/robots.txt)
- [manifest.json](file://public/manifest.json)
- [package.json](file://package.json)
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

This document describes the complete Search Engine Optimization (SEO) and structured-data layer of the **noni-portfolio** project — a personal portfolio and blog built with Astro 7 and hosted on GitHub Pages. The site is bilingual, serving English (`en`) and Serbian Cyrillic (`sr`) variants of each content item, and it uses three complementary strategies:

- **JSON-LD graphs** centered around shared `WebSite` and `Person` nodes, extended per page type via a composable `graph` array.
- **Open Graph and Twitter Card meta tags** defined once in `BaseLayout` and re-used by every page layout.
- **Canonical URLs, hreflang annotations, a robots file, and an Auto-generated sitemap**, all wired through Astro's configuration and build integrations.

The design deliberately separates *site-wide identity* (base graph, social metadata, base HTML) from *page-specific data* (per-page overrides such as `ProfilePage`, `AboutPage`, `BlogPosting`, `WebPage`, `BreadcrumbList`), so that new pages only need to supply their own small `jsonLd` array rather than duplicating boilerplate.

[No sources needed since this section provides general guidance]

## Project Structure

The SEO-related files are spread across four directories but form a single cohesive pipeline:

| Path | Responsibility |
| --- | --- |
| `src/components/StructuredData.astro` | Renders the `<script type="application/ld+json">` block containing the full JSON-LD `@graph`. |
| `src/layouts/BaseLayout.astro` | Holds the base `WebSite` + `Person` graph, canonical URL, `hreflang` tags, Open Graph / Twitter meta, and structural accessibility elements. |
| `src/layouts/PostLayout.astro` | Composes the post-specific `blogPostingLd` graph (`WebPage`, `BlogPosting`, `BreadcrumbList`) and forwards it to `BaseLayout`. |
| `src/pages/*` | Supply per-page overrides (`homepageLd`, `aboutLd`, or rely on `PostLayout` for posts). |
| `src/content.config.ts` | Declares collection schemas; `coverImage`, `tags`, `title`, `date`, `excerpt` feed structured data. |
| `src/utils/posts.ts` | Filters out duplicate Serbian companion entries so crawlers see one canonical post per slug. |
| `astro.config.mjs` | Registers `@astrojs/sitemap`; defines `site`, `trailingSlash: "never"`. |
| `public/robots.txt` | Points Google/Bing at the generated sitemap index. |

```mermaid
graph TB
    subgraph "Pages"
        Index["pages/index.astro"]
        About["pages/about/index.astro"]
        TagPage["pages/tags/[tag].astro"]
        PostSlug["pages/*/[slug].astro"]
    end

    subgraph "Layouts"
        Base["layouts/BaseLayout.astro"]
        Post["layouts/PostLayout.astro"]
    end

    subgraph "Components"
        SD["components/StructuredData.astro"]
    end

    subgraph "Config & Build"
        AstroCfg["astro.config.mjs"]
        Sitemap["@astrojs/sitemap"]
        Robots["public/robots.txt"]
        ContentCfg["src/content.config.ts"]
        Utils["src/utils/posts.ts"]
    end

    Index --> Base
    About --> Base
    TagPage --> Base
    PostSlug --> Post
    Post --> Base
    Base --> SD
    AstroCfg --> Sitemap
    Sitemap --> Robots
    ContentCfg --> PostSlug
    Utils --> PostSlug
```

**Diagram sources **
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [BaseLayout.astro:1-60](file://src/layouts/BaseLayout.astro#L1-L60)
- [PostLayout.astro:1-120](file://src/layouts/PostLayout.astro#L1-L120)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [robots.txt:1-4](file://public/robots.txt#L1-L4)

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [README.md:1-36](file://README.md#L1-L36)

## Core Components

### StructuredData.astro — The JSON-LD Injector

`StructuredData.astro` is intentionally minimal: it declares a `Props` interface requiring a `graph` array, destructures it from `Astro.props`, and emits a `<script type="application/ld+json">` element whose body is a `JSON.stringify`-ed object containing `@context` (pointing at `https://schema.org`) and the assembled `@graph`. Using `set:html={...}` ensures the output is treated as raw markup rather than escaped text, which Schema.org validators require.

Because the component accepts any array shape, it can render anything from a two-node `WebSite` + `Person` graph up to a multi-node graph including `BlogPosting` and `BreadcrumbList`.

**Section sources**
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

### BaseLayout.astro — Shared Identity and Social Metadata

`BaseLayout` is the root layout for all non-post pages and the parent of `PostLayout`. It defines:

- **`baseGraph`**: a two-element array holding a `WebSite` node and a linked `Person` node. Both reference each other via `inLanguage`, `publisher`, and `sameAs` properties.
- **`fullGraph`**: `[...baseGraph, ...jsonLd]`, the runtime composition of shared identity plus per-page overrides.
- **URL helpers**: `canonicalURL` derived from `new URL(Astro.url.pathname, Astro.site)`, and `fullImageURL` resolved relative to `Astro.site`.
- **Social meta**: `og:title`, `og:description`, `og:image`, `og:url`, `og:type`, `og:site_name` and the equivalent `twitter:*` tags, all sourced from props with sensible defaults.
- **Bilingual annotations**: three `link rel="alternate"` tags for `en`, `sr`, and `x-default`, all pointing at the same canonical URL. This reflects the current single-URL-per-language strategy.
- **Accessibility hooks**: a skip-to-content anchor (`<a href="#main-content" class="skip-link">Skip to content</a>`) preceding the navigation, and a semantic `<main id="main-content">` slot.

It also renders a small inline script that reads `localStorage.post-lang` and sets `data-lang-pref="sr"` on the document root, paired with CSS rules hiding/showing `[data-lang="en"]` vs `[data-lang="sr"]` blocks — the client-side half of the EN/SR language toggle.

**Section sources**
- [BaseLayout.astro:1-60](file://src/layouts/BaseLayout.astro#L1-L60)
- [BaseLayout.astro:61-180](file://src/layouts/BaseLayout.astro#L61-L180)
- [BaseLayout.astro:181-250](file://src/layouts/BaseLayout.astro#L181-L250)

### PostLayout.astro — BlogPosting Graph Composition

`PostLayout` builds the post-specific graph named `blogPostingLd`, which contains exactly three nodes:

1. A `WebPage` node identifying the page URL, its `isPartOf` website, human `name`, `inLanguage`, and a `breadcrumb` link.
2. A `BlogPosting` node carrying `headline`, `description` (the excerpt), `articleSection`, `keywords` (joined from `tags`), `datePublished`/`dateModified`, `author`/`publisher` references, and an `ImageObject` with explicit `width`/`height`.
3. A `BreadcrumbList` node listing Home → Section → Title in ordered `ListItem` elements.

`PostLayout` then delegates to `BaseLayout` passing `title`, `description`, `image`, `type="article"`, and the assembled `jsonLd` array. All post slugs route here automatically.

**Section sources**
- [PostLayout.astro:1-120](file://src/layouts/PostLayout.astro#L1-L120)
- [PostLayout.astro:121-200](file://src/layouts/PostLayout.astro#L121-L200)

## Architecture Overview

The overall SEO rendering pipeline follows a strict top-down composition pattern: pages compose layout layouts, layouts compose the JSON-LD component, and build-time plugins emit sitemaps/robots pointers.

```mermaid
sequenceDiagram
    participant Client as "Search Crawler / User Agent"
    participant Astro as "Astro Runtime"
    participant Page as "Page File (*.astro)"
    participant Layout as "BaseLayout / PostLayout"
    participant SD as "StructuredData"
    participant Build as "@astrojs/sitemap"

    Client->>Astro: Request /code/banjaluka-trees
    Astro->>Page: Render code/[slug].astro
    Page->>Layout: <PostLayout title/date/excerpt/>
    Layout->>Layout: compose blogPostingLd graph
    Layout->>BaseLayout: forward title/image/jsonLd
    BaseLayout->>BaseLayout: merge baseGraph + jsonLd -> fullGraph
    BaseLayout->>SD: <StructuredData graph={fullGraph}/>
    SD-->>Client: <script type="application/ld+json">@graph</script>
    Build-->>Client: /sitemap-index.xml
```

**Diagram sources **
- [code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [PostLayout.astro:1-120](file://src/layouts/PostLayout.astro#L1-L120)
- [BaseLayout.astro:1-60](file://src/layouts/BaseLayout.astro#L1-L60)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

### JSON-LD Graph Composition Model

The graph is split into a **shared base** and **per-page extensions**. The table below summarizes what each layer contributes:

| Layer | Source | Node Types | Purpose |
| --- | --- | --- | --- |
| Base | `BaseLayout.baseGraph` | `WebSite`, `Person` | Site identity, publisher, image, social links (`sameAs`). |
| Homepage | `pages/index.astro.homepageLd` | `ProfilePage` | Declares the homepage as a profile page rooted at `/`. |
| About | `pages/about/index.astro.aboutLd` | `AboutPage` | Declares the about page metadata. |
| Posts | `PostLayout.blogPostingLd` | `WebPage`, `BlogPosting`, `BreadcrumbList` | Post headline, excerpt, section, tags, author, cover image. |

The final `fullGraph` is always `[...baseGraph, ...jsonLd]`, guaranteeing that `WebSite` and `Person` are present on every page even when no page-specific graph is supplied.

```mermaid
flowchart TD
    Start(["Build page"]) --> Collect["Collect per-page jsonLd array"]
    Collect --> Merge["Merge: [...baseGraph, ...jsonLd]"]
    Merge --> Stringify["JSON.stringify into script[type=application/ld+json]"]
    Stringify --> Output{"Has @graph?"}
    Output -->|"Yes"| Valid["Renders valid Schema.org graph"]
    Output -->|"No"| Empty["Renders empty graph (only WebSite + Person)"]
    Valid --> End(["Crawled by bots"])
    Empty --> End
```

**Diagram sources **
- [BaseLayout.astro:36-60](file://src/layouts/BaseLayout.astro#L36-L60)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

**Section sources**
- [BaseLayout.astro:36-60](file://src/layouts/BaseLayout.astro#L36-L60)
- [PostLayout.astro:60-120](file://src/layouts/PostLayout.astro#L60-L120)
- [index.astro:39-54](file://src/pages/index.astro#L39-L54)
- [about/index.astro:1-20](file://src/pages/about/index.astro#L1-L20)

## Detailed Component Analysis

### JSON-LD Graph Composition (Shared Base and Full Graph)

`baseGraph` lives in `BaseLayout.astro` and contains two objects. The first is a `WebSite` node whose `@id` is `${siteHref}/#website`, its `url` is the trimmed site root, and whose `publisher` points at `${siteHref}/#person`. It carries `name`, a descriptive `description`, `inLanguage: "en"`, and an `image` object typed as `ImageObject` with `@id`, `url`, `width`, `height`, and `caption`.

The second node is a `Person` typed entity whose `@id` is `${siteHref}/#person`, whose `givenName` is `"Nino"` and `familyName` is `"Katić"`, and whose `sameAs` array lists two GitHub accounts. It repeats the `ImageObject` under its own `image` field.

`fullGraph` is produced declaratively as `[...baseGraph, ...jsonLd]`, making it safe for callers to pass an empty array.

**Section sources**
- [BaseLayout.astro:24-60](file://src/layouts/BaseLayout.astro#L24-L60)

### Per-Page Overrides Injection

Each page type injects a small, focused graph:

- **Homepage** (`pages/index.astro`): defines `homepageLd` with a single `ProfilePage` node referencing the `@id` of the base `WebSite` and `Person`, plus `name`, `url`, `isPartOf`, and `inLanguage`.
- **About page** (`pages/about/index.astro`): defines `aboutLd` with a minimal `AboutPage` node containing just `name` and `description`.
- **Posts**: no page-level graph is defined; instead `PostLayout` supplies the full `blogPostingLd` array when wrapping the page content.

All three routes ultimately call `<BaseLayout jsonLd={...}>` (or, for posts, `<BaseLayout ... jsonLd={blogPostingLd}>`), keeping injection points uniform.

**Section sources**
- [index.astro:39-54](file://src/pages/index.astro#L39-L54)
- [about/index.astro:1-20](file://src/pages/about/index.astro#L1-L20)

### Open Graph and Twitter Card Meta Tags

Both protocols are declared together inside the `<head>` of `BaseLayout`:

| Tag | Source | Value Strategy |
| --- | --- | --- |
| `og:type` | prop `type` | defaults to `website`, overridden to `article` by `PostLayout`. |
| `og:url` | computed `canonicalURL` | absolute URL from `Astro.url.pathname` + `Astro.site`. |
| `og:title` | prop `title` | defaults to `"nino: photography, code, art & life"`. |
| `og:description` | prop `description` | defaults to `"Photography, coding adventures, art and life in Banja Luka."`. |
| `og:image` | computed `fullImageURL` | resolved via `new URL(image, Astro.site)`. |
| `og:site_name` | literal | `"Nino Katić"`. |
| `twitter:card` | literal | `"summary_large_image"`. |
| `twitter:url`, `twitter:title`, `twitter:description`, `twitter:image` | mirrored from `og:*`. | Absolute URL or propagated props. |

`PostLayout` passes `type="article"` and a `postImage` fallback of `"/nino.jpg"` if no `coverImage` was supplied, ensuring previews never break.

**Section sources**
- [BaseLayout.astro:61-120](file://src/layouts/BaseLayout.astro#L61-L120)
- [PostLayout.astro:46-60](file://src/layouts/PostLayout.astro#L46-L60)

### Canonical URL Generation and Hreflang Annotations

Canonical resolution is centralized:

- `canonicalURL = new URL(Astro.url.pathname, Astro.site).href`
- `fullImageURL = new URL(image, Astro.site).href`
- `siteHref = Astro.site.href.replace(/\/$/, "")`

Three alternate `rel="alternate"` links follow immediately after, declaring `en`, `sr`, and `x-default`, each pointing at the same `canonicalURL`. Because the EN/SR content model currently shares one URL (language toggling is client-side via `data-lang` attributes), there is no cross-URL hreflang matrix yet; the design explicitly documents this gap.

A related accessibility hook is the skip-to-content link at the top of the body, which jumps to `<main id="main-content">`.

**Section sources**
- [BaseLayout.astro:24-30](file://src/layouts/BaseLayout.astro#L24-L30)
- [BaseLayout.astro:80-100](file://src/layouts/BaseLayout.astro#L80-L100)
- [BaseLayout.astro:181-190](file://src/layouts/BaseLayout.astro#L181-L190)

### Sitemap Output Produced by @astrojs/sitemap

`sitemap()` is registered in `astro.config.mjs` alongside `mdx()`. Combined with `site: "https://ninobanjaluka.github.io"` and `trailingSlash: "never"`, the plugin generates `/sitemap-index.xml` (and per-collection XML feeds). The `public/robots.txt` file points crawlers directly at `https://ninobanjaluka.github.io/sitemap-index.xml` via the `Sitemap:` directive. Collection paths are excluded from crawling where drafts exist because `getStaticPaths` filters with `({ data }) => !data.draft` before mapping paths.

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [robots.txt:1-4](file://public/robots.txt#L1-L4)

### Accessibility Hooks

`BaseLayout` wires two key accessibility features:

1. A skip link: `<a href="#main-content" class="skip-link">Skip to content</a>` placed as the very first child of `<body>`, targeting the semantic `<main id="main-content">` element that wraps `<slot />`.
2. Semantic heading/tag structure throughout pages: list pages use `<h1>` for titles, `<h2>` for sub-headings, and `<section>` blocks; post pages declare `<article>` wrappers with `<header>` and nested `<h1>` headings for both `en` and `sr` content.

The client-side language preference script sets `data-lang-pref` on `document.documentElement`, enabling CSS-only toggling without JS frameworks.

**Section sources**
- [BaseLayout.astro:181-210](file://src/layouts/BaseLayout.astro#L181-L210)
- [BaseLayout.astro:120-135](file://src/layouts/BaseLayout.astro#L120-L135)

### Concrete Examples of Generated JSON-LD

The following examples describe the structure of the emitted `@graph` arrays for each page type. They reflect the actual node shapes defined in the source files.

**Homepage graph** (from `pages/index.astro` + `BaseLayout.baseGraph`):

| Object | `@type` | Key Fields |
| --- | --- | --- |
| Base node | `WebSite` | `@id`, `url`, `name`, `description`, `inLanguage`, `publisher`, `image(ImageObject)` |
| Base node | `Person` | `@id`, `url`, `name`, `givenName`, `familyName`, `description`, `image`, `sameAs` |
| Page override | `ProfilePage` | `@id`, `url`, `isPartOf`, `name`, `inLanguage`, `mainEntity` |

**About graph** (from `pages/about/index.astro` + base graph):

| Object | `@type` | Key Fields |
| --- | --- | --- |
| Base node | `WebSite` | as above |
| Base node | `Person` | as above |
| Page override | `AboutPage` | `name`, `description` |

**Post graph** (from `PostLayout.blogPostingLd` + base graph):

| Object | `@type` | Key Fields |
| --- | --- | --- |
| Base node | `WebSite` | as above |
| Base node | `Person` | as above |
| Page override | `WebPage` | `@id`, `url`, `isPartOf`, `name`, `inLanguage`, `breadcrumb` |
| Page override | `BlogPosting` | `@id`, `url`, `mainEntityOfPage`, `headline`, `description`, `articleSection`, `keywords`, `datePublished`, `dateModified`, `author`, `publisher`, `image(ImageObject)` |
| Page override | `BreadcrumbList` | `@id`, `itemListElement` (3 ordered `ListItem` items) |

These structures map exactly to the objects declared at [index.astro:39-54](file://src/pages/index.astro#L39-L54), [about/index.astro:1-20](file://src/pages/about/index.astro#L1-L20), and [PostLayout.astro:60-120](file://src/layouts/PostLayout.astro#L60-L120).

[No additional sources beyond those already cited]

## Dependency Analysis

The SEO layer has clear, acyclic dependencies: pages depend on layouts; layouts depend on the `StructuredData` component; nothing depends back on pages.

```mermaid
graph LR
    Index["pages/index.astro"] --> Base["BaseLayout.astro"]
    About["pages/about/index.astro"] --> Base
    Tag["pages/tags/[tag].astro"] --> Base
    CodeSlug["pages/code/[slug].astro"] --> Post["PostLayout.astro"]
    PhotoSlug["pages/photography/[slug].astro"] --> Post
    LifeSlug["pages/life/[slug].astro"] --> Post
    ArtSlug["pages/art/[slug].astro"] --> Post
    Post --> Base
    Base --> SD["StructuredData.astro"]
    Base --> ContentCfg["content.config.ts"]
    Slugs --> Utils["utils/posts.ts"]
    Utils --> Slugs
```

**Diagram sources **
- [index.astro:1-5](file://src/pages/index.astro#L1-L5)
- [about/index.astro:1-5](file://src/pages/about/index.astro#L1-L5)
- [tags/[tag].astro:1-5](file://src/pages/tags/[tag].astro#L1-L5)
- [code/[slug].astro:1-5](file://src/pages/code/[slug].astro#L1-L5)
- [PostLayout.astro:1-2](file://src/layouts/PostLayout.astro#L1-L2)
- [BaseLayout.astro:1-3](file://src/layouts/BaseLayout.astro#L1-L3)
- [StructuredData.astro:1-5](file://src/components/StructuredData.astro#L1-L5)

Key dependency characteristics:

- **Loose coupling between layers**: `StructuredData.astro` has no awareness of who calls it — any array satisfies its `graph` prop.
- **Single source of truth for base identity**: `baseGraph` is defined only in `BaseLayout.astro`, so `WebSite`/`Person` never drift across pages.
- **Collection schema drives metadata**: `content.config.ts` enforces `title`, `date`, `excerpt`, `tags`, `coverImage`, and per-section fields (`camera`, `location`, `tech`, `repo`, `medium`, `tools`). These are what populate the `BlogPosting` node and `keywords`.
- **Draft exclusion flows from collections to static paths**: every `getStaticPaths` uses `({ data }) => !data.draft`, so draft posts never produce sitemap entries.
- **Serbian companion filtering**: `filterSrCompanions` in `posts.ts` removes `.sr` entries unless a sibling without `.sr` exists, ensuring one canonical URL per logical post.

**Section sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)

## Performance Considerations

The SEO layer is intentionally lightweight and contributes negligible build/runtime cost:

- **Zero external network calls** for SEO data — all JSON-LD and meta tags are computed server-side during Astro's build.
- **Inline scripts and styles** (language preference) avoid an extra HTTP request; they are small and scoped.
- **JSON-LD payload size** stays bounded: base graph is two nodes; page overrides add 1–3 nodes; posts cap at six total objects. Even for a large blog, the combined payload remains well under a kilobyte per page.
- **Sitemap generation** is delegated to `@astrojs/sitemap`, which iterates only the published (non-draft) collection entries, so the file grows linearly with content count.
- **Images referenced in OG/Twitter/JSON-LD** must be publicly reachable at the resolved `fullImageURL`; otherwise crawlers log missing resources. Prefer CDN-hosted images or ensure coverage is copied to the output directory during build.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Duplicated Canonical Tags

Symptom: the rendered page contains more than one `<link rel="canonical">`.

Cause: another layout or middleware injecting a canonical tag, or a custom `<head>` block writing directly to the head without respecting Astro's head handling.

Fix: keep the single declaration in `BaseLayout` (line 84 in `BaseLayout.astro`) and avoid adding another canonical reference in page-level `<head>` slots. If you extend `BaseLayout`, verify that your override does not add a second `rel="canonical"`.

### Missing Images in Social Previews

Symptom: sharing the URL on Facebook/Twitter/LinkedIn shows no preview image, or the wrong image.

Cause: the `image` prop received by `BaseLayout` is empty, relative, or unreachable from the configured `Astro.site` origin, or `coverImage` is absent in frontmatter while the page did not pass a fallback.

Fix: ensure every post frontmatter includes a `coverImage` path (absolute or root-relative), and confirm that `postImage || "/nino.jpg"` in `PostLayout.astro` resolves correctly. Verify that the resolved `fullImageURL` is an absolute URL under `https://ninobanjaluka.github.io` (or your configured site). Note that `baseGraph` hardcodes widths `3018 × 2656` and `BlogPosting` hardcodes `1200 × 630`; mismatched dimensions may degrade rich results parsing.

### Structured Data Not Rendering Due to Prop Misconfiguration

Symptom: no `<script type="application/ld+json">` in the page source.

Cause: the `graph` prop was never passed to `<StructuredData graph={...}/>`, or the calling layout overwrote `jsonLd` with `undefined`.

Fix: trace the chain — page → `BaseLayout jsonLd` → `fullGraph = [...baseGraph, ...jsonLd]` → `<StructuredData graph={fullGraph} />`. Confirm that the component's `Props { graph }` is satisfied. Remember that passing an empty array still yields the base `WebSite` + `Person` graph, so an empty graph is valid but may look incomplete.

### Breadcrumbs Not Showing in Rich Results

Symptom: the breadcrumb trail appears in search results but is broken or missing.

Cause: the `BreadcrumbList` `itemListElement` order is inconsistent with the page hierarchy, or `@id` values do not match the corresponding `WebPage`/`WebSite` identifiers.

Fix: validate the `@id` string concatenation used in `blogPostingLd` (`postUrl`, `siteBase`, `sectionUrl`) against the `@id` values in `baseGraph` and the `WebPage` node. Ensure `position` values are sequential starting at `1`.

### Hreflang Still Only Points at One URL

Symptom: `hreflang` declares `en` and `sr` but both point at the same URL.

Cause: the current architecture serves both languages from a single URL using client-side `data-lang` toggling; there is no separate `/sr` route.

Fix: implement distinct per-language routes (e.g., `/sr/<slug>.astro` mirrors) and update `hreflang` tags to reference the real alternate URLs, then remove the `x-default` fallback. Update `filterSrCompanions` accordingly so each locale gets its own sitemap entry.

### Validation Guidance

Use these tools to verify correctness:

| Tool | What It Validates | How to Use |
| --- | --- | --- |
| **Google Rich Results Test** | Recognizes `BlogPosting`, `BreadcrumbList`, `WebSite`, `Person`, `ProfilePage`, `AboutPage` | Paste the live URL; inspect the extracted structured data panel for each node. |
| **Schema.org Structured Data Testing Tool** | Strictness against Schema.org vocabulary compliance | Check for unknown types or missing required properties (`headline`, `datePublished`, `image`, etc.). |
| **Facebook Sharing Debugger** | Open Graph completeness | Enter the URL; review og:image resolution, og:title, og:description, og:url, og:type. |
| **Twitter Card Validator** | Twitter Card field presence | Review `twitter:card`, `twitter:title`, `twitter:description`, `twitter:image`. |
| **Google Search Console — Sitemaps** | Coverage errors, excluded URLs | Submit the sitemap index generated at `/sitemap-index.xml` and monitor for crawl errors. |

When validating, confirm these invariants hold across every page:

1. Every `@id` uniquely identifies one node within the page's graph.
2. Cross-node references (`publisher`, `mainEntity`, `isPartOf`, `author`, `breadcrumb`) resolve to existing `@id` values.
3. `datePublished` is a valid ISO 8601 timestamp — enforced by `date.toISOString()` in `PostLayout.astro`.
4. `keywords` is a comma-separated string of lowercase tags joined from `frontmatter.tags`.

**Section sources**
- [BaseLayout.astro:80-120](file://src/layouts/BaseLayout.astro#L80-L120)
- [PostLayout.astro:60-120](file://src/layouts/PostLayout.astro#L60-L120)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [robots.txt:1-4](file://public/robots.txt#L1-L4)

## Conclusion

The noni-portfolio implements SEO and structured data with a clean separation of concerns: `BaseLayout.astro` owns shared site identity and social metadata, `PostLayout.astro` owns post-specific rich snippets, and `StructuredData.astro` acts as a generic JSON-LD renderer. The reusable `baseGraph`/`fullGraph` pattern means every page inherits `WebSite` and `Person` definitions automatically, while `ProfilePage`, `AboutPage`, `BlogPosting`, and `BreadcrumbList` are injected precisely where they belong. Canonical URLs, hreflang annotations, a robots directive, and the auto-generated sitemap together give search engines a complete, crawlable surface. The main opportunities for future improvement are: extending hreflang to distinct language routes, enforcing image dimension consistency across base and post graphs, and surfacing validation failures earlier in the build step.

[No sources needed since this section summarizes without analyzing specific files]