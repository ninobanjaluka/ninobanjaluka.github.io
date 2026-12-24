# Layout Composition Rules & StructuredData Injection

<cite>
**Referenced Files in This Document**
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [StructuredData.astro](file://src/components/StructuredData.astro)
- [index.astro](file://src/pages/index.astro)
- [about/index.astro](file://src/pages/about/index.astro)
- [404.astro](file://src/pages/404.astro)
- [code/[slug].astro](file://src/pages/code/[slug].astro)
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

This document describes the layout composition and structured-data injection system at the heart of the portfolio site: `BaseLayout`, `PostLayout`, and `StructuredData`. The pattern is deliberately small but cross-cutting, because every HTML response carries a consistent `<head>` metadata contract plus a single JSON-LD graph describing site identity, profile semantics, or blog posts.

The key responsibilities are:

| Component | Responsibility |
|---|---|
| `BaseLayout` | Owns the HTML shell, head metadata, canonical URL, Open Graph and Twitter meta tags, and the final merged `application/ld+json` block. |
| `PostLayout` | Wraps `BaseLayout` for collection pages, computes article-specific title/format/image, builds the three-part `BlogPosting` schema graph, and forwards it downward as `jsonLd`. |
| `StructuredData` | Thin leaf component that renders one `<script type="application/ld+json">` containing `{ "@context": "https://schema.org", "@graph": graph }`. |
| Pages such as `index.astro`, `about/index.astro`, and `404.astro` | Import `BaseLayout` directly and supply their own page-level `jsonLd` graphs (for example, `ProfilePage` or `AboutPage`). |

A central design rule must be respected: **nested layouts must never pass duplicate `jsonLd` arrays**, because `BaseLayout` always concatenates inherited base graphs into a single array using `[...baseGraph, ...jsonLd]`. Duplicating node `@id` values would emit overlapping and contradictory schema objects on the same page.

**Section sources**
- [BaseLayout.astro:1-40](file://src/layouts/BaseLayout.astro#L1-L40)
- [BaseLayout.astro:110-140](file://src/layouts/BaseLayout.astro#L110-L140)
- [PostLayout.astro:1-140](file://src/layouts/PostLayout.astro#L1-L140)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

## Project Structure

The relevant pieces sit in two locations:

- Layouts under `src/layouts/` define rendering layers.
- Pages under `src/pages/` import either `BaseLayout` directly or `PostLayout` for content-driven routes.
- `src/components/StructuredData.astro` is a reusable leaf component consumed by both layers.

```mermaid
graph TB
    Index["index.astro"] --> Base["BaseLayout.astro"]
    About["about/index.astro"] --> Base
    NotFound["404.astro"] --> Base
    PostRoute["pages/*/[slug].astro"] --> Post["PostLayout.astro"]
    Post --> Base
    Base --> SD["StructuredData.astro"]
```

**Diagram sources**
- [BaseLayout.astro:1-40](file://src/layouts/BaseLayout.astro#L1-L40)
- [PostLayout.astro:1-5](file://src/layouts/PostLayout.astro#L1-L5)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [index.astro:1-10](file://src/pages/index.astro#L1-L10)
- [about/index.astro:1-12](file://src/pages/about/index.astro#L1-L12)
- [404.astro:1-6](file://src/pages/404.astro#L1-L6)
- [code/[slug].astro:1-10](file://src/pages/code/[slug].astro#L1-L10)

### Hierarchy Rule

- **Posts**: `*-[slug].astro` imports `PostLayout`. `PostLayout` imports and wraps `BaseLayout`, passing computed `title`, `excerpt`, post cover image, `type="article"`, and its `blogPostingLd` array as `jsonLd`. `BaseLayout` then merges that with its own `baseGraph`.
- **Direct pages**: `index.astro`, `about/index.astro`, and `404.astro` import `BaseLayout` directly. They do not pass through `PostLayout`, so they must compose their own `jsonLd` graphs and rely on `BaseLayout` defaults for title/description/image.
- **Leaf serializer**: Both paths ultimately render `StructuredData.graph` from `BaseLayout`.

**Section sources**
- [BaseLayout.astro:40-140](file://src/layouts/BaseLayout.astro#L40-L140)
- [PostLayout.astro:100-140](file://src/layouts/PostLayout.astro#L100-L140)
- [index.astro:60-110](file://src/pages/index.astro#L60-L110)
- [about/index.astro:1-12](file://src/pages/about/index.astro#L1-L12)
- [404.astro:1-27](file://src/pages/404.astro#L1-L27)
- [code/[slug].astro:25-41](file://src/pages/code/[slug].astro#L25-L41)

## Core Components

### BaseLayout.astro

`BaseLayout` is the root HTML wrapper. It declares a prop interface with five optional fields and applies sensible defaults.

| Prop | Default | Downstream Meaning |
|---|---:|---|
| `title` | `nino: photography, code, art & life` | Page `<title>`, OG/Twitter `og:title`, and Twitter card title. |
| `description` | `Photography, coding adventures, art and life in Banja Luka.` | `<meta name="description">`, `og:description`, and Twitter description. |
| `image` | `/nino.jpg` | Converted to `fullImageURL` via `new URL(image, Astro.site)` and used for `og:image`/Twitter image. |
| `type` | `website` | Becomes `og:type`; `PostLayout` overrides it to `article`. |
| `jsonLd` | `[]` | Concatenated after `baseGraph` into `fullGraph`. |

The layout computes several derived values before template emission: navigation entries, current path, canonical URL, full image URL, and a trimmed site base href. It also defines `baseGraph`, an array holding the shared `WebSite` and `Person` nodes referenced by every page, including publisher and author identities. Finally, `fullGraph = [...baseGraph, ...jsonLd]` performs the merge.

Metadata emission is centralized, so adding or changing SEO fields only happens here rather than per page.

**Section sources**
- [BaseLayout.astro:1-40](file://src/layouts/BaseLayout.astro#L1-L40)
- [BaseLayout.astro:40-140](file://src/layouts/BaseLayout.astro#L40-L140)
- [BaseLayout.astro:140-200](file://src/layouts/BaseLayout.astro#L140-L200)

### PostLayout.astro

`PostLayout` exists to standardize content-collection rendering. It accepts rich frontmatter-derived props, derives language and section helpers, computes post URL and cover image, and builds `blogPostingLd`, a three-object graph containing:

1. A `WebPage` object identifying the page itself, linked back into the site `WebSite`.
2. A `BlogPosting` object carrying headline, description/articleSection/keywords, published/modified dates, author/publisher references, and an `ImageObject`.
3. A `BreadcrumbList` describing Home → Section → Post.

It then passes these properties down to `<BaseLayout>`:

- `title` becomes `` `${title} — ninobanjaluka` ``.
- `description` is the excerpt.
- `image` is the post cover image fallbacking to the default.
- `type` is hard-coded to `"article"`, overriding `website`.
- `jsonLd` receives the entire `blogPostingLd` array.

All remaining visual structure — hero, article header, language toggle wrapper, tag footer, and lightbox overlay — is rendered inside the layout, while children supply prose through `<slot />`.

**Section sources**
- [PostLayout.astro:1-60](file://src/layouts/PostLayout.astro#L1-L60)
- [PostLayout.astro:60-140](file://src/layouts/PostLayout.astro#L60-L140)
- [PostLayout.astro:140-260](file://src/layouts/PostLayout.astro#L140-L260)

### StructuredData.astro

`StructuredData` is intentionally minimal. Its only prop is `graph: Record<string, unknown>[]`. During compilation, Astro evaluates `JSON.stringify({ "@context": "https://schema.org", "@graph": graph })` and injects the resulting string into `set:html`, producing a valid `<script type="application/ld+json">` element.

Because `BaseLayout` always owns `fullGraph`, no caller serializes JSON manually — they simply compose plain JavaScript objects.

**Section sources**
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

## Architecture Overview

```mermaid
sequenceDiagram
    participant Page as "Page Route"
    participant Layout as "BaseLayout or PostLayout"
    participant Serializer as "StructuredData"
    participant Browser as "Browser / Crawler"

    Page->>Layout: Render with title, description, image, type, jsonLd
    Layout->>Layout: Compute canonicalURL and fullImageURL
    Layout->>Layout: Build baseGraph and concat fullGraph
    Layout->>Serializer: Pass graph prop
    Serializer-->>Layout: <script type="application/ld+metadata+json"> node
    Layout-->>Page: Complete HTML with <head>
    Page-->>Browser: Final document
    Browser->>Browser: Parse metadata + JSON-LD graph
```

**Diagram sources**
- [BaseLayout.astro:40-140](file://src/layouts/BaseLayout.astro#L40-L140)
- [BaseLayout.astro:140-200](file://src/layouts/BaseLayout.astro#L140-L200)
- [PostLayout.astro:100-140](file://src/layouts/PostLayout.astro#L100-L140)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

## Detailed Component Analysis

### Hierarchy Decision Flow

```mermaid
flowchart TD
    Start["Page route executes"] --> IsCollection{"Is the route<br/>a collection slug?"}
    IsCollection -->|Yes| UsePost["Import PostLayout"]
    IsCollection -->|No| UseBase["Import BaseLayout directly"]
    UsePost --> PostCompute["Compute blogPostingLd graph"]
    PostCompute --> WrapBase["Wrap BaseLayout with<br/>type=article and jsonLd"]
    UseBase --> DirectProps["Pass title, description,<br/>image, type, jsonLd"]
    WrapBase --> MergeGraph["BaseLayout merges baseGraph + jsonLd"]
    DirectProps --> MergeGraph
    MergeGraph --> RenderSD["Render StructuredData.graph"]
    RenderSD --> Output["Emit HTML + JSON-LD"]
```

**Diagram sources**
- [PostLayout.astro:100-140](file://src/layouts/PostLayout.astro#L100-L140)
- [index.astro:60-110](file://src/pages/index.astro#L60-L110)
- [about/index.astro:1-12](file://src/pages/about/index.astro#L1-L12)
- [BaseLayout.astro:110-140](file://src/layouts/BaseLayout.astro#L110-L140)

### Data Contract Passed Downward

| Prop | Where Consumed | Effect |
|---|---|---|
| `title` | Head, `<title>`, `og:title`, Twitter title | Appears as page heading text and social preview headline. |
| `description` | Meta description, `og:description`, Twitter description | Drives search snippet text and social card subtitle. |
| `image` | `new URL(image, Astro.site)` produces `fullImageURL` | Feeds `og:image` and Twitter image preview. |
| `type` | `og:type` meta | Defaults to `website`; posts override to `article`. |
| `jsonLd` | `structuredData.graph` | Merged into `fullGraph` and serialized as JSON-LD. |

The merging algorithm is strict:

```mermaid
flowchart LR
    BaseGraph["baseGraph:<br/>WebSite + Person"] --> Full["fullGraph"]
    JsonLD["page jsonLd"] --> Full
    Full --> Serialize["StructuredData.graph"]
    Serialize --> Script["<script type=application/ld+json>"]
```

**Diagram sources**
- [BaseLayout.astro:80-120](file://src/layouts/BaseLayout.astro#L80-L120)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

### Usage Examples

#### Homepage ProfileGraph

`index.astro` builds a `homepageLd` array containing a single `ProfilePage` node that links the homepage to the shared `Person` and `WebSite` identities. It then renders `<BaseLayout jsonLd={homepageLd}>`, leaving title, description, image, and type at defaults while providing page-specific profile semantics.

**Section sources**
- [index.astro:60-105](file://src/pages/index.astro#L60-L105)
- [index.astro:105-115](file://src/pages/index.astro#L105-L115)

#### About Page Graph

`about/index.astro` constructs an `aboutLd` array with an `AboutPage` object and passes it alongside explicit `title` and `description` props. Unlike the homepage, this page sets human-readable presentation metadata while still relying on `BaseLayout` for SEO infrastructure.

**Section sources**
- [about/index.astro:1-12](file://src/pages/about/index.astro#L1-L12)
- [about/index.astro:12-18](file://src/pages/about/index.astro#L12-L18)

#### Three-Part BlogPosting Graph

`PostLayout` creates `blogPostingLd` with a `WebPage` entry, a `BlogPosting` entry, and a `BreadcrumbList`. Each uses generated `@id` values tied to the post URL or site base. After construction, it calls `<BaseLayout ... jsonLd={blogPostingLd}>`, which means every post shares `baseGraph` while contributing exactly three additional nodes. Actual collection routes such as `code/[slug].astro` receive only data props and delegate all layout concerns to `PostLayout`.

**Section sources**
- [PostLayout.astro:60-140](file://src/layouts/PostLayout.astro#L60-L140)
- [code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)

### Cross-Cutting Concerns Solved

| Concern | How the Pattern Addresses It |
|---|---|
| SEO consistency across routes | All metadata is emitted by `BaseLayout`, so `description`, canonical link, `hreflang`, OG, and Twitter fields follow one contract regardless of layer depth. |
| Single source of truth for Person/WebSite identity | `baseGraph` lives in `BaseLayout`, and pages/post graphs reference it through shared `@id` values instead of redefining names or URLs. |
| Zero client JS dependency for structured data | Structured data is emitted server-side by `BaseLayout`; no runtime script is required for crawlers or social preview bots to read JSON-LD. |
| Language preference handling | BaseLayout includes inline scripts/styles reading `data-lang-pref` and toggling visibility of elements marked `data-lang="en"` and `data-lang="sr"`. Children must carry those attributes for the pattern to work. |

**Section sources**
- [BaseLayout.astro:120-200](file://src/layouts/BaseLayout.astro#L120-L200)
- [PostLayout.astro:140-260](file://src/layouts/PostLayout.astro#L140-L260)

## Dependency Analysis

```mermaid
graph LR
    Base["BaseLayout.astro"] --> SD["StructuredData.astro"]
    Post["PostLayout.astro"] --> Base
    Index["index.astro"] --> Base
    About["about/index.astro"] --> Base
    NotFound["404.astro"] --> Base
    Slug["*/[slug].astro"] --> Post
    Slug --> Base
```

**Diagram sources**
- [BaseLayout.astro:1-2](file://src/layouts/BaseLayout.astro#L1-L2)
- [PostLayout.astro:1-3](file://src/layouts/PostLayout.astro#L1-L3)
- [index.astro:1-4](file://src/pages/index.astro#L1-L4)
- [about/index.astro:1-1](file://src/pages/about/index.astro#L1-L1)
- [404.astro:1-1](file://src/pages/404.astro#L1-L1)
- [code/[slug].astro:1-3](file://src/pages/code/[slug].astro#L1-L3)

The coupling hierarchy is intentionally acyclic: only `PostLayout` depends on `BaseLayout`; `StructuredData` is a leaf. Pages depend on either the leaf or the intermediate layout, never on each other.

**Section sources**
- [BaseLayout.astro:1-40](file://src/layouts/BaseLayout.astro#L1-L40)
- [PostLayout.astro:1-5](file://src/layouts/PostLayout.astro#L1-L5)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

## Performance Considerations

- **Build-time merging**: `fullGraph = [...baseGraph, ...jsonLd]` runs during static generation, so there is no runtime cost per request.
- **Minimal JSON payload**: Only the needed graph nodes are added. Posts contribute three objects; direct pages add smaller page-level graphs.
- **Inline script/style strategy**: BaseLayout keeps language-preference logic inline. That keeps it available immediately without separate file delivery, at the cost of repeating a small block across responses.
- **Canonical resolution**: Canonical and image URLs resolve once per layout instance using `Astro.site`, avoiding repeated configuration lookups elsewhere.
- **Lazy user interaction**: Navigation scroll behavior and language/lightbox initialization run only when requested by the respective page’s child script blocks.

[No sources needed since this section provides general guidance grounded in previously cited files]

## Troubleshooting Guide

### JSON Stringification Errors in set:html

`StructuredData` relies on `JSON.stringify(...)` evaluated during compilation. If any graph object contains circular references, non-serializable symbols, functions, `undefined`, or malformed Unicode escaping, serialization fails at build time. The safe shape is nested plain records, arrays, strings, numbers, booleans, and null. Verify every new property conforms to that subset.

**Section sources**
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

### Graph @id Collisions Between Pages

`BaseLayout` emits `baseGraph` once per response, while callers append their own `jsonLd` nodes. If a child redefines the same `@id`, for example by duplicating `#/person` or `#/website`, the document will contain multiple definitions pointing to the same identifier. This produces overlapping Graph nodes that confuse consumers expecting stable identity keys. Reuse the existing `@id` constants through `Astro.site` and `Astro.url.pathname` rather than inventing another person or website node.

**Section sources**
- [BaseLayout.astro:80-140](file://src/layouts/BaseLayout.astro#L80-L140)
- [PostLayout.astro:60-140](file://src/layouts/PostLayout.astro#L60-L140)
- [index.astro:60-105](file://src/pages/index.astro#L60-L105)

### Stale canonicalURL When Route Prefixes Change

`BaseLayout` derives `canonicalURL` from `new URL(Astro.url.pathname, Astro.site).href`. Changing the deployed base site, moving collections to a new route prefix, or editing `Astro.site` can leave old canonical targets in place if a route hard-codes absolute URLs elsewhere. Always compute canonical links from `Astro.url` and `Astro.site` rather than embedding literals.

**Section sources**
- [BaseLayout.astro:40-60](file://src/layouts/BaseLayout.astro#L40-L60)

### data-lang-pref and data-lang Attribute Expectations

BaseLayout’s inline style selector hides English blocks and shows Serbian blocks when `document.documentElement` carries `data-lang-pref="sr"`. Child components and page scripts must therefore ensure:

- Content blocks are labeled `data-lang="en"` or `data-lang="sr"`.
- Toggles store and restore `post-lang` in `localStorage`.
- Toggle handlers write or remove `data-lang-pref` on `documentElement`.
- Language-only pages without translations clear the preference so English remains visible.

If these attributes are missing or inconsistent, clients may see only one language, blank sections, or unexpected toggled state after navigation.

**Section sources**
- [BaseLayout.astro:140-200](file://src/layouts/BaseLayout.astro#L140-L200)
- [PostLayout.astro:260-340](file://src/layouts/PostLayout.astro#L260-L340)
- [index.astro:115-321](file://src/pages/index.astro#L115-L321)

### Duplicate jsonLd Arrays Across Layout Layers

If `PostLayout` were to receive an already-populated `jsonLd` and then pass it again while also injecting its own graph, concatenation would produce repeated `BlogPosting` nodes or duplicated authors/images. Avoid forwarding caller-supplied `jsonLd` deeper unless you explicitly replace it or deduplicate by `@id`. Currently `PostLayout` builds its own `blogPostingLd` unconditionally; keep that discipline when extending the chain.

**Section sources**
- [PostLayout.astro:60-140](file://src/layouts/PostLayout.astro#L60-L140)
- [BaseLayout.astro:110-140](file://src/layouts/BaseLayout.astro#L110-L140)

## Conclusion

This site achieves strong SEO consistency through a compact three-layer pattern:

- `BaseLayout` owns the HTML head, metadata contract, and shared schema identity.
- `PostLayout` specializes the contract for articles while preserving that contract.
- `StructuredData` provides a single, predictable serialization endpoint.
- Pages supply only the graph fragment that belongs to them.

Following the merging and attribute rules documented here keeps structured data correct, avoids duplicated nodes, and ensures that every response carries reliable social preview, accessibility, and crawl metadata without requiring client-side execution.

[No sources needed since this section summarizes without analyzing specific files]