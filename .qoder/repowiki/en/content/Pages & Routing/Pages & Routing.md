# Pages & Routing

<cite>
**Referenced Files in This Document**
- [src/pages/index.astro](file://src/pages/index.astro)
- [src/pages/photography/[slug].astro](file://src/pages/photography/[slug].astro)
- [src/pages/code/[slug].astro](file://src/pages/code/[slug].astro)
- [src/pages/life/[slug].astro](file://src/pages/life/[slug].astro)
- [src/pages/art/[slug].astro](file://src/pages/art/[slug].astro)
- [src/pages/tags/[tag].astro](file://src/pages/tags/[tag].astro)
- [src/pages/about/index.astro](file://src/pages/about/index.astro)
- [src/pages/dashboard.astro](file://src/pages/dashboard.astro)
- [src/pages/404.astro](file://src/pages/404.astro)
- [src/utils/posts.ts](file://src/utils/posts.ts)
- [src/content.config.ts](file://src/content.config.ts)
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

The noni portfolio is an Astro content site organized into four topical collections: photography, code, life, and art. Each collection has a folder under `src/content`, and each folder contains a matching page route group under `src/pages`. Every post file is authored as ordinary Markdown (or MDX), optionally paired with a Serbian translation companion ending in `.sr.mdx`. The routing system maps these files directly to public URLs without any centralized route table.

This document explains how the file-system router works, how pages aggregate posts, how detail routes render individual entries, how tags archive routes work, and how shared utilities keep translations consistent across routes. It also documents the homepage aggregation logic, the administrative dashboard, the about page, and the 404 fallback route. Practical guidance is provided for common routing issues such as blank detail pages, missing routes, and filter-related visibility problems.

The main audience includes contributors adding new sections or posts, maintainers refining the build process, and readers who need to understand which source file produces which URL path.

## Project Structure

Routing follows Astro’s standard conventions combined with section-specific folders. Static pages live at fixed paths, section index pages live under `src/pages/{section}/index.astro`, and per-post detail pages live under `src/pages/{section}/[slug].astro`. Collection data is declared in `src/content.config.ts`, and shared filtering logic lives in `src/utils/posts.ts`.

```mermaid
graph TB
    subgraph "Public Routes"
        Home["Root `/`"]
        About["About `/about`"]
        Tags["Tags `/tags/:tag`"]
        Dashboard["Dashboard `/dashboard`"]
        NotFound["404 Fallback"]
    end

    subgraph "Section Indexes"
        PhotoIndex["`/photography`"]
        CodeIndex["`/code`"]
        LifeIndex["`/life`"]
        ArtIndex["`/art`"]
    end

    subgraph "Detail Routes"
        PhotoSlug["`/photography/:slug`"]
        CodeSlug["`/code/:slug`"]
        LifeSlug["`/life/:slug`"]
        ArtSlug["`/art/:slug`"]
    end

    subgraph "Content Layer"
        Config["`content.config.ts`"]
        Utils["`utils/posts.ts`"]
        CollectionPhotography["Collection: photography"]
        CollectionCode["Collection: code"]
        CollectionLife["Collection: life"]
        CollectionArt["Collection: art"]
    end

    subgraph "Rendering Layer"
        PostCard["`PostCard.astro`"]
        BaseLayout["`BaseLayout.astro`"]
        PostLayout["`PostLayout.astro`"]
    end

    Home --> PostCard
    Home --> BaseLayout
    PhotoIndex --> PostCard
    CodeIndex --> PostCard
    LifeIndex --> PostCard
    ArtIndex --> PostCard
    PhotoSlug --> PostLayout
    CodeSlug --> PostLayout
    LifeSlug --> PostLayout
    ArtSlug --> PostLayout
    Tags --> BaseLayout
    About --> BaseLayout
    Dashboard --> BaseLayout

    Config --> PhotoIndex
    Config --> CodeIndex
    Config --> LifeIndex
    Config --> ArtIndex
    Utils --> PhotoIndex
    Utils --> PhotoSlug
    Utils --> CodeSlug
    Utils --> LifeSlug
    Utils --> ArtSlug
    Utils --> Tags
```

**Diagram sources**
- [src/pages/index.astro:1-30](file://src/pages/index.astro#L1-L30)
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/life/[slug].astro:1-41](file://src/pages/life/[slug].astro#L1-L41)
- [src/pages/art/[slug].astro:1-41](file://src/pages/art/[slug].astro#L1-L41)
- [src/pages/tags/[tag].astro:1-40](file://src/pages/tags/[tag].astro#L1-L40)
- [src/pages/about/index.astro:1-20](file://src/pages/about/index.astro#L1-L20)
- [src/pages/dashboard.astro:1-15](file://src/pages/dashboard.astro#L1-L15)
- [src/pages/404.astro:1-10](file://src/pages/404.astro#L1-L10)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

### URL-to-File Mapping Convention

| File path | Public URL | Purpose |
|---|---|---|
| [src/pages/index.astro](file://src/pages/index.astro) | `/` | Homepage aggregation, pinned sorting, JSON-LD profile object |
| [src/pages/photography/index.astro](file://src/pages/photography/index.astro) | `/photography` | Photography list page |
| [src/pages/photography/[slug].astro](file://src/pages/photography/[slug].astro) | `/photography/:slug` | Photography detail page |
| [src/pages/code/index.astro](file://src/pages/code/index.astro) | `/code` | Code list page |
| [src/pages/code/[slug].astro](file://src/pages/code/[slug].astro) | `/code/:slug` | Code detail page |
| [src/pages/life/index.astro](file://src/pages/life/index.astro) | `/life` | Life list page |
| [src/pages/life/[slug].astro](file://src/pages/life/[slug].astro) | `/life/:slug` | Life detail page |
| [src/pages/art/index.astro](file://src/pages/art/index.astro) | `/art` | Art list page |
| [src/pages/art/[slug].astro](file://src/pages/art/[slug].astro) | `/art/:slug` | Art detail page |
| [src/pages/tags/[tag].astro](file://src/pages/tags/[tag].astro) | `/tags/:tag` | Tag archive page |
| [src/pages/about/index.astro](file://src/pages/about/index.astro) | `/about` | Static about page |
| [src/pages/dashboard.astro](file://src/pages/dashboard.astro) | `/dashboard` | Administrative client-driven feed dashboard |
| [src/pages/404.astro](file://src/pages/404.astro) | Any unmatched URL | 404 fallback page |

The `:slug` parameter comes from the filename without the `.mdx` extension. For example, a file named `shooting-full-frame-2026.sr.mdx` still resolves through its base identity because `getStaticPaths` uses `post.id` rather than requiring an exact file match.

**Section sources**
- [src/pages/index.astro:1-30](file://src/pages/index.astro#L1-L30)
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/pages/tags/[tag].astro:1-40](file://src/pages/tags/[tag].astro#L1-L40)
- [src/pages/404.astro:1-10](file://src/pages/404.astro#L1-L10)

## Core Components

### Router Entry Points

The homepage entry point combines all published collections into a single flattened array. It imports content helpers and the shared translation filter, builds entries for each section, adds explicit `section` and `href` properties, sorts by pinning and date, and slices to six items. The resulting array feeds directly into post cards while also supplying structured data to the root layout.

Key behaviors:

- Posts are collected separately by section.
- Draft exclusion happens inside each collection query using `data.draft`.
- Companion-filtered post lists avoid rendering duplicate Serbian-language companions.
- Pinned posts sort first.
- All other posts sort newest first.
- Only the top six posts appear on the homepage.
- A `ProfilePage` JSON-LD object is passed into the base layout.

**Section sources**
- [src/pages/index.astro:1-30](file://src/pages/index.astro#L1-L30)
- [src/pages/index.astro:31-44](file://src/pages/index.astro#L31-L44)

### Translation Companion Filter

The shared utility removes duplicate Serbian companions so that only one representative entry appears per conceptual post. It builds a set of visible IDs, strips an optional leading period and `sr` suffix, and keeps a post only if its normalized ID already exists in the set or if the stripped version is not present elsewhere.

Complexity:

- ID construction and set creation are O(n).
- Filtering performs constant-time membership checks per item.
- Total time complexity is O(n), with O(n) extra memory for the ID set.

The function accepts typed collection entries and returns the same input type, preserving generic information used by callers.

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

### Post Detail Rendering Flow

Every detail route follows the same structure:

1. Import collection accessors, the renderer, and the shared filter.
2. Glob eagerly load Serbian companion modules.
3. Export `getStaticPaths`, querying non-draft posts and building params plus props.
4. Read the resolved post from `Astro.props`.
5. Compile the English or default content with `render`.
6. Locate the matching Serbian companion module using a base-ID normalization strategy.
7. Pass the compiled content, metadata, and optional Serbian content into the post layout.
8. Render the compiled content component inside the layout.

Each section injects slightly different props depending on content frontmatter, but the overall call flow remains identical.

```mermaid
flowchart TD
    Start(["Request arrives at `/section/slug`"]) --> GetPaths["`getStaticPaths` collects non-draft posts"]
    GetPaths --> BuildEntry["Build `{ params: { slug }, props: { post } }` entry"]
    BuildEntry --> ParamsMatch{"Does `slug` resolve to a built path?"}
    ParamsMatch -->|No| MissingRoute["Render missing route or 404"]
    ParamsMatch -->|Yes| RenderMdx["Compile content with `render(post)`"]
    RenderMdx --> FindSr["Normalize ID and locate SR companion module"]
    FindSr --> Props["Pass title, date, excerpt, tags, cover image, and optional Serbian content"]
    Props --> Layout["Render `PostLayout` with compiled content"]
    Layout --> End(["HTML response sent"])
    MissingRoute --> End
```

**Diagram sources**
- [src/pages/photography/[slug].astro:7-41](file://src/pages/photography/[slug].astro#L7-L41)
- [src/pages/code/[slug].astro:7-41](file://src/pages/code/[slug].astro#L7-L41)
- [src/pages/life/[slug].astro:7-41](file://src/pages/life/[slug].astro#L7-L41)
- [src/pages/art/[slug].astro:7-41](file://src/pages/art/[slug].astro#L7-L41)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

**Section sources**
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/life/[slug].astro:1-41](file://src/pages/life/[slug].astro#L1-L41)
- [src/pages/art/[slug].astro:1-41](file://src/pages/art/[slug].astro#L1-L41)

## Architecture Overview

The routing architecture separates concerns between build-time path resolution, collection filtering, content compilation, and presentation.

```mermaid
graph TB
    ContentConfig["`content.config.ts`"]
    CollectionHelper["Astro `getCollection`"]
    FilterUtility["`filterSrCompanions`"]
    GlobalGlob["`import.meta.glob(*.sr.mdx)`"]
    MdxRenderer["Astro `render(post)`"]
    SectionRoutes["`{section}/[slug].astro`"]
    TagRoute["`tags/[tag].astro`"]
    PostLayout["`PostLayout.astro`"]
    BaseLayout["`BaseLayout.astro`"]
    Frontend["Client JavaScript"]

    ContentConfig --> CollectionHelper
    CollectionHelper --> SectionRoutes
    CollectionHelper --> TagRoute
    CollectionHelper --> Frontend
    FilterUtility --> SectionRoutes
    FilterUtility --> TagRoute
    FilterUtility --> Frontend
    GlobalGlob --> SectionRoutes
    MdxRenderer --> PostLayout
    SectionRoutes --> PostLayout
    TagRoute --> BaseLayout
    PostLayout --> BaseLayout
```

**Diagram sources**
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/pages/tags/[tag].astro:1-40](file://src/pages/tags/[tag].astro#L1-L40)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

### Page Types Summary

| Route category | Route files | Data gathering strategy | Output |
|---|---|---|---|
| Homepage | [src/pages/index.astro](file://src/pages/index.astro) | Four collection queries, filter companions, sort, slice | Post cards and `ProfilePage` JSON-LD |
| Section detail | [src/pages/photography/[slug].astro](file://src/pages/photography/[slug].astro), [src/pages/code/[slug].astro](file://src/pages/code/[slug].astro), [src/pages/life/[slug].astro](file://src/pages/life/[slug].astro), [src/pages/art/[slug].astro](file://src/pages/art/[slug].astro) | One collection query per path, eager SR glob, MDX compile | Post layout with content and translation props |
| Tag archive | [src/pages/tags/[tag].astro](file://src/pages/tags/[tag].astro) | Parallel collection fetch, tag normalization, static route generation | Grouped posts sorted by pin and date |
| Static content | [src/pages/about/index.astro](file://src/pages/about/index.astro), [src/pages/404.astro](file://src/pages/404.astro) | None; static markup and JSON-LD | Structured page layouts |
| Client dashboard | [src/pages/dashboard.astro](file://src/pages/dashboard.astro) | Fetch JSON feeds after render | Weather, AQI, news, GitHub trending chips |

## Detailed Component Analysis

### Homepage Aggregation

The homepage aggregates published entries across all four collections. Each collection is fetched independently, passed through the companion filter, mapped into uniform objects, annotated with a hard-coded section name, and given a full absolute link under the proper route prefix. After concatenation, posts are sorted so pinned items come first and later posts win over older ones. Finally, only the first six posts are kept.

The route emits structured data for the root profile before rendering the hero, navigation links, and recent post list.

```mermaid
sequenceDiagram
    participant Browser as "Browser"
    participant Home as "src/pages/index.astro"
    participant Collections as "Astro Content API"
    participant Filter as "filterSrCompanions"
    participant Cards as "PostCard components"
    participant Layout as "BaseLayout"

    Browser->>Home: GET /
    Home->>Collections: getCollection("photography")
    Home->>Collections: getCollection("code")
    Home->>Collections: getCollection("art")
    Home->>Collections: getCollection("life")
    Collections-->>Home: Raw collection arrays
    Home->>Filter: Remove duplicate Serbian companions
    Filter-->>Home: Normalized post arrays
    Home->>Home: Merge, annotate section and href
    Home->>Home: Sort pinned posts first, then newest
    Home->>Home: Slice to six posts
    Home->>Layout: Provide ProfilePage JSON-LD
    Layout->>Cards: Render each PostCard
    Cards-->>Browser: Post card HTML
```

**Diagram sources**
- [src/pages/index.astro:1-44](file://src/pages/index.astro#L1-L44)

The homepage does not itself define pagination beyond the initial six-post slice. Pagination and further browsing should use section index routes or external navigation elements.

**Section sources**
- [src/pages/index.astro:1-44](file://src/pages/index.astro#L1-L44)
- [src/pages/index.astro:100-160](file://src/pages/index.astro#L100-L160)

### Tag Archive Route

The tag route generates one static path per unique tag found across all collections. Its implementation differs from detail routes in important ways:

- It fetches all collections in parallel using concurrent promises.
- It applies companion filtering before flattening them.
- It marks each post with its originating section.
- It excludes draft posts during the final tag collection phase.
- It extracts every nested `tags` array, flattens them, and deduplicates values.
- It returns one route per tag with a filtered prop list containing matching posts.
- Sorting runs at runtime instead of in `getStaticPaths`.

```mermaid
flowchart TD
    Start(["getStaticPaths loads all collections"]) --> Collect["Run four parallel getCollection calls"]
    Collect --> Filter["Apply filterSrCompanions to each section"]
    Filter --> Annotate["Map entries to include section property"]
    Annotate --> ExcludeDrafts["Remove draft entries"]
    ExcludeDrafts --> ExtractTags["Extract and flatten all tag arrays"]
    ExtractTags --> Dedup["Create unique tag set"]
    Dedup --> BuildRoutes["Generate one path per tag with matching posts"]
    BuildRoutes --> Render["At render time, sort posts by pin and date"]
    Render --> End(["Tag list rendered under BaseLayout"])
```

**Diagram sources**
- [src/pages/tags/[tag].astro:6-40](file://src/pages/tags/[tag].astro#L6-L40)
- [src/pages/tags/[tag].astro:41-75](file://src/pages/tags/[tag].astro#L41-L75)

A subtle detail worth understanding: tagging is derived from frontmatter `data.tags`, and a tag route is created only when that array contains a string value belonging to a non-draft post after companion filtering. Empty or malformed `tags` fields do not produce extra routes.

**Section sources**
- [src/pages/tags/[tag].astro:1-75](file://src/pages/tags/[tag].astro#L1-L75)

### About Page

The about page is a static content route. It declares `AboutPage` JSON-LD, supplies a plain human-friendly page title and description to the base layout, renders author copy, and exposes public project links. It does not query content collections, nor does it participate in route building.

**Section sources**
- [src/pages/about/index.astro:1-75](file://src/pages/about/index.astro#L1-L75)

### Administrative Dashboard

The dashboard is intentionally separate from the content routing model. It defines feed slots at build time but loads its data asynchronously from remote JSON endpoints. Its client-side logic:

1. Renders a skeleton for weather and feed cards.
2. Selects every element marked with `data-feed`.
3. Fetches `${base}/${feedId}.json`.
4. Computes refresh age based on the server-supplied `updated` timestamp.
5. Marks the slot stale when the configured maximum age passes.
6. Delegates layout decisions to either a weather formatter or a list formatter.
7. Hides failed network errors with user-readable status text.

Because it is client-driven, it does not affect prerendered sitemap or search indexing. Links are validated as HTTP or HTTPS URLs before being converted into anchor elements.

**Section sources**
- [src/pages/dashboard.astro:1-139](file://src/pages/dashboard.astro#L1-L139)

### 404 Page

The 404 page is the default fallback route. It receives no route parameters and renders a simple branded headline with a home link. It depends only on the shared base layout.

If an unmatched URL needs special handling, this file is the correct location. Adding middleware-based redirects would be necessary for cases where legacy URLs must permanently redirect rather than display a 404 UI.

**Section sources**
- [src/pages/404.astro:1-27](file://src/pages/404.astro#L1-L27)

## Dependency Analysis

The routing layer has a small but meaningful dependency graph.

```mermaid
graph LR
    Sub["subpaths"]
    Slug["`[slug].astro`"]
    IndexPage["`index.astro`"]
    TagPage["`tags/[tag].astro`"]
    Filter["`utils/posts.ts`"]
    ContentApi["`astro:content`"]
    Renderer["`astro:content` render"]
    Layouts["layouts/*"]
    Components["components/*"]

    ContentApi --> IndexPage
    ContentApi --> Slug
    ContentApi --> TagPage
    Filter --> IndexPage
    Filter --> Slug
    Filter --> TagPage
    Renderer --> Slug
    IndexPage --> Components
    Slug --> Layouts
    TagPage --> Layouts
    IndexPage --> Layouts
```

**Diagram sources**
- [src/pages/index.astro:1-30](file://src/pages/index.astro#L1-L30)
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/pages/tags/[tag].astro:1-40](file://src/pages/tags/[tag].astro#L1-L40)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

### Coupling Notes

- Section detail pages depend on their corresponding content collection. Renaming a directory without updating imports can break those routes.
- All three kinds of dynamic page rely on `filterSrCompanions`. If the helper changes its behavior, the homepage, section indexes, and tag routes will change together.
- Eagerly loaded SR modules are matched at runtime by filename suffix and normalized ID. They do not have compile-time cross-reference validation.
- The dashboard depends on a predictable remote JSON contract including `items`, `updated`, `ok`, `temp`, `aqi`, and nested day objects.
- JSON-LD objects are passed as props through the base layout rather than generated inline, making them easier to audit.

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/pages/tags/[tag].astro:1-40](file://src/pages/tags/[tag].astro#L1-L40)

## Performance Considerations

### `getStaticPaths` Efficiency

Detail routes collect non-draft posts once per route file. That means four separate collection queries across the four section detail routes. For small content sets, this is acceptable. Larger content growth would benefit from:

- Shared route-building logic that gathers posts once and branches on section.
- Caching collection results if build performance becomes measurable.
- Removing eager globals when companion matching proves unnecessary.

Eager loading is deliberate: it moves module discovery to build time so that companion lookups during page compilation are fast dictionary lookups rather than filesystem scans.

### Sorting Costs

The homepage performs full-array sorting before slicing. Sorting always considers pinned state first, then compares dates by numeric timestamps. Since only the top six are returned, the slice occurs after the entire sort, meaning all posts are sorted even though most are discarded. The alternative would be a two-step approach: sort and take pinned first, then take remaining posts and apply date sorting. For current sizes, the difference is negligible.

### Tag Route Memory Use

The tag route stores all collections, filters them, normalizes tags, and re-filters posts by inclusion for every generated tag route. Space usage grows linearly with total posts and number of unique tags. If tag expansion becomes expensive, consider materializing a tag-to-post index during `getStaticPaths` instead of scanning `all` repeatedly.

### Client Feed Staleness

The dashboard calculates staleness relative to the server-provided `updated` field. It caps minimum reported minutes at zero to avoid negative timestamps. Failed responses are caught locally and surface as a user-facing error message. Network errors do not crash the rest of the dashboard because each `data-feed` box is processed individually.

**Section sources**
- [src/pages/index.astro:1-30](file://src/pages/index.astro#L1-L30)
- [src/pages/tags/[tag].astro:6-40](file://src/pages/tags/[tag].astro#L6-L40)
- [src/pages/dashboard.astro:70-110](file://src/pages/dashboard.astro#L70-L110)

## Troubleshooting Guide

### Blank Detail Pages

A blank detail page usually indicates a missing path, a missing content file, or a mismatch between the expected slug and actual post ID. Verify the following:

| Symptom | Likely cause | Resolution |
|---|---|---|
| Entire post body missing | `Astro.props.post` is undefined | Confirm `[slug]` matches a constructed `params.slug` |
| No route exists | Missing `getStaticPaths` entry | Ensure the post file exists, is not excluded, and passes the collection filter |
| Image or layout appears, content does not | MDX compilation failure | Check frontmatter syntax and imported components |
| Serbian-only content appears | Companion lookup matched the wrong key | Normalize the ID consistently and confirm base file existence |

The critical invariant is that `params.slug` must equal `post.id` exactly for the selected path.

**Section sources**
- [src/pages/photography/[slug].astro:7-25](file://src/pages/photography/[slug].astro#L7-L25)
- [src/pages/code/[slug].astro:7-25](file://src/pages/code/[slug].astro#L7-L25)
- [src/pages/life/[slug].astro:7-25](file://src/pages/life/[slug].astro#L7-L25)
- [src/pages/art/[slug].astro:7-25](file://src/pages/art/[slug].astro#L7-L25)

### Missing Routes After Adding a Post

Common reasons a post route is absent:

1. The file was added outside the expected collection directory.
2. The frontmatter sets `draft: true`, and the detail route filters drafts explicitly.
3. The companion filter removes it because a non-SR version was already included.
4. The collection name used by the page differs from `content.config.ts`.

Check both the collection configuration and the post’s frontmatter. Remember that tag routes also exclude drafts after companion filtering.

**Section sources**
- [src/pages/photography/[slug].astro:7-25](file://src/pages/photography/[slug].astro#L7-L25)
- [src/pages/tags/[tag].astro:6-40](file://src/pages/tags/[tag].astro#L6-L40)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

### Filters Accidentally Hiding Drafts

Several layers apply filtering, and they do not all behave identically:

| Location | Behavior |
|---|---|
| Detail route queries | Exclude posts where `data.draft` is true |
| Tag route build | Filter companions, annotate sections, then remove drafts |
| Homepage queries | Exclude drafts per collection before merging |
| Companion filter | Removes duplicates; does not inspect draft status |

If posts disappear unexpectedly, verify whether the problem is draft status, a missing `tags` field, or companion duplication. A safe debugging order is: check `draft`, check collection membership, then check companion filtering.

**Section sources**
- [src/pages/index.astro:4-44](file://src/pages/index.astro#L4-L44)
- [src/pages/tags/[tag].astro:6-40](file://src/pages/tags/[tag].astro#L6-L40)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

### Dashboard Data Errors

Feed failures show a localized “Couldn’t load this section” message per slot. Inspect the following:

- Whether `data-feed` names match available JSON filenames.
- Whether the remote JSON provides the required fields.
- Whether `data-max-age` makes the feed appear stale.
- Whether the origin allows the request if deployed outside the source host.

The global try/catch prevents one failing feed from blocking others.

**Section sources**
- [src/pages/dashboard.astro:90-120](file://src/pages/dashboard.astro#L90-L120)

### JSON-LD and Page Title Issues

Structured data is passed into `BaseLayout`, while `title` controls the browser tab label. Mixing them up can leave the page tab generic while structured data stays correct. When editing SEO metadata, edit both the layout title prop and the JSON-LD array if the machine-readable representation also needs updating.

**Section sources**
- [src/pages/index.astro:31-44](file://src/pages/index.astro#L31-L44)
- [src/pages/about/index.astro:1-20](file://src/pages/about/index.astro#L1-L20)

## Conclusion

The noni portfolio routing strategy relies on Astro’s straightforward file-based conventions, with section-specific `[slug].astro` templates, a consistent translation-companion filter, and a clear separation between build-time path generation and runtime content compilation. The homepage aggregates and ranks posts, the detail routes compile content and pass structured props, the tag route materializes routes from discovered tags, and the dashboard extends routing into client-side feeds.

Most maintenance tasks can be performed safely by keeping the following rules in mind:

- Always add collection queries under the correct section route.
- Keep slug identifiers stable, since `post.id` drives both route URLs and companion matching.
- Treat `filterSrCompanions` as part of the public contract for post listing.
- Prefer explicit `data.draft` control over ad-hoc filtering.
- Validate remote feed contracts for the dashboard separately from content routes.
- Audit both human-readable titles and JSON-LD data when improving SEO output.

These patterns scale cleanly for small-to-medium content libraries. As content grows, the main optimization opportunities are shared route generation, computed tag indexes, and reduced sorting cost for large aggregated lists.