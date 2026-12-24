# Utility & Auxiliary Pages

<cite>
**Referenced Files in This Document **
- [src/pages/tags/[tag].astro](file://src/pages/tags/[tag].astro)
- [src/pages/about/index.astro](file://src/pages/about/index.astro)
- [src/pages/dashboard.astro](file://src/pages/dashboard.astro)
- [src/pages/404.astro](file://src/pages/404.astro)
- [src/pages/rss.xml.js](file://src/pages/rss.xml.js)
- [src/utils/posts.ts](file://src/utils/posts.ts)
- [src/layouts/BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [src/components/PostCard.astro](file://src/components/PostCard.astro)
- [src/components/StructuredData.astro](file://src/components/StructuredData.astro)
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
This document describes the utility and auxiliary pages that support the portfolio site but are not part of the main collection browsing experience. It covers five endpoints:

- Tag archive route (`tags/[tag].astro`) — builds one static route per unique tag from all collections.
- About page (`about/index.astro`) — a static profile page composed with JSON-LD graph entries for `AboutPage` and, through the base layout, for `Person`.
- Administrative dashboard (`dashboard.astro`) — a local development/admin surface fetching external feed data; never intended for public consumption.
- 404 fallback page (`404.astro`) — Astro's automatic error page for unmatched routes.
- RSS endpoint (`rss.xml.js`) — a server-side dynamic route that aggregates non-draft posts across all collections using `@astrojs/rss`, sorted newest-first.

These pages share infrastructure including `BaseLayout` (navigation, footer, Open Graph / Twitter meta, structured data), the post filter utility, the content schema, and common components.

## Project Structure
The pages live under `src/pages` and import shared assets from `src/layouts`, `src/components`, and `src/utils`. The content is declared in `src/content.config.ts`, which defines four collections (`photography`, `code`, `life`, `art`) plus a base schema carrying fields used across these pages such as `title`, `date`, `excerpt`, `tags`, `draft`, and `pinned`.

```mermaid
graph TB
  subgraph "Pages"
    TAG["tags/[tag].astro"]
    ABOUT["about/index.astro"]
    DASH["dashboard.astro"]
    NOTFOUND["404.astro"]
    RSS["rss.xml.js"]
  end

  subgraph "Shared"
    BASE["layouts/BaseLayout.astro"]
    UTILS["utils/posts.ts"]
    SCHEMA["content.config.ts"]
    CARD["components/PostCard.astro"]
    SD["components/StructuredData.astro"]
  end

  TAG --> BASE
  TAG --> UTILS
  ABOUT --> BASE
  ABOUT --> SD
  DASH --> BASE
  NOTFOUND --> BASE
  RSS --> UTILS
  BASE --> SD
```

**Diagram sources **
- [src/pages/tags/[tag].astro:1-10](file://src/pages/tags/[tag].astro#L1-L10)
- [src/pages/about/index.astro:1-8](file://src/pages/about/index.astro#L1-L8)
- [src/pages/dashboard.astro:1-4](file://src/pages/dashboard.astro#L1-L4)
- [src/pages/404.astro:1-3](file://src/pages/404.astro#L1-L3)
- [src/pages/rss.xml.js:1-3](file://src/pages/rss.xml.js#L1-L3)
- [src/layouts/BaseLayout.astro:1-11](file://src/layouts/BaseLayout.astro#L1-L11)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/content.config.ts:1-6](file://src/content.config.ts#L1-L6)
- [src/components/PostCard.astro:1-11](file://src/components/PostCard.astro#L1-L11)
- [src/components/StructuredData.astro:1-6](file://src/components/StructuredData.astro#L1-L6)

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/layouts/BaseLayout.astro:1-30](file://src/layouts/BaseLayout.astro#L1-L30)

## Core Components
The utility pages rely on a small set of shared building blocks:

| Component / File | Role |
| --- | --- |
| `BaseLayout` | Wraps every page in `<html>`/`<head>`/`<body>`, renders nav links (`Photography`, `Code`, `Art`, `Life`, `About`, `RSS`), the footer, Open Graph/Twitter tags, canonical URL, and injects a JSON-LD graph via `StructuredData`. Props include `title`, `description`, `image`, `type`, and `jsonLd`. |
| `filterSrCompanions` | Deduplicates Serbian (`*.sr.*`) companions so only the primary entry appears when paired with its locale variant. |
| `PostCard` | Reusable card for listing posts by date and section; used elsewhere in the site rather than directly by these utility pages. Its props contract is `{ title, date, excerpt, href, section, meta?, pinned }`. |
| `StructuredData` | Emits `<script type="application/ld+json">` from a `graph` prop array. |
| Content schema | Declares `title`, `date`, `excerpt`, `tags`, `draft`, `pinned`, `coverImage`, and collection-specific fields (`camera`, `location`, `tech`, `repo`, `medium`, `tools`). |

**Section sources**
- [src/layouts/BaseLayout.astro:1-11](file://src/layouts/BaseLayout.astro#L1-L11)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/components/PostCard.astro:1-11](file://src/components/PostCard.astro#L1-L11)
- [src/components/StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Architecture Overview
The following diagram maps how each utility endpoint connects to shared infrastructure and where data originates.

```mermaid
graph LR
  Client["Browser / RSS Consumer"] --> Route["Astro Router"]

  Route --> TagRoute["tags/[tag].astro"]
  Route --> AboutRoute["about/index.astro"]
  Route --> DashRoute["dashboard.astro"]
  Route --> NotFound["404.astro"]
  Route --> RssRoute["rss.xml.js"]

  TagRoute --> BaseLayout["BaseLayout"]
  AboutRoute --> BaseLayout
  DashRoute --> BaseLayout
  NotFound --> BaseLayout

  TagRoute --> Utils["utils/posts.ts (filterSrCompanions)"]
  RssRoute --> Utils

  BaseLayout --> StructuredData["components/StructuredData.astro"]

  Utils --> Collections["astro:content collections<br/>photography / code / life / art"]
  RssRoute --> Collections

  Collections --> Schema["content.config.ts schema"]
```

**Diagram sources **
- [src/pages/tags/[tag].astro:1-10](file://src/pages/tags/[tag].astro#L1-L10)
- [src/pages/about/index.astro:1-8](file://src/pages/about/index.astro#L1-L8)
- [src/pages/dashboard.astro:1-4](file://src/pages/dashboard.astro#L1-L4)
- [src/pages/404.astro:1-3](file://src/pages/404.astro#L1-L3)
- [src/pages/rss.xml.js:1-3](file://src/pages/rss.xml.js#L1-L3)
- [src/layouts/BaseLayout.astro:1-11](file://src/layouts/BaseLayout.astro#L1-L11)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/components/StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Detailed Component Analysis

### Tag Archive Route (`tags/[tag].astro`)

#### Purpose
Renders a paginated-style list for a single tag across all collections. One route is generated per unique tag found in the content index.

#### Static path generation (`getStaticPaths`)
- Fetches all four collections concurrently with `getCollection`.
- Runs each through `filterSrCompanions`, then attaches a `section` discriminator per collection.
- Filters out draft entries via `!p.data.draft`.
- Collects unique tag strings with `[...new Set(...)]` over `flatMap` of `data.tags`.
- Returns one path per tag, with `params.tag` and `props.posts` pre-filtered to posts whose `data.tags` includes the tag.

#### Rendering logic
- Reads `Astro.params.tag` and `Astro.props.posts`.
- Sorts posts: pinned posts first, then descending by `data.date`.
- Renders `<BaseLayout>` with a page title including the tag hash and a localized post count.
- Lists each post with a link built from `/${post.section}/${post.id}`.
- Localizes dates with `en-GB` and formats them as numeric day, long month, year.

#### Props / interface contract
| Prop / Variable | Source | Type | Notes |
| --- | --- | --- | --- |
| `Astro.params.tag` | Path parameter | `string` | Unique tag value derived from `data.tags`. |
| `Astro.props.posts` | Pre-built by `getStaticPaths` | `CollectionEntry[]` | Posts filtered to those containing `tag`, plus `section` field. |

#### Dependencies and integration
- `astro:content` for collection queries.
- `../../layouts/BaseLayout.astro` for chrome and SEO metadata.
- `../../utils/posts` for `filterSrCompanions`.
- No direct usage of `PostCard`; it uses a custom template instead, keeping styles self-contained.

```mermaid
flowchart TD
  Start(["getStaticPaths()"]) --> Qry["Promise.all([getCollection(...)])"]
  Qry --> FilterComp["filterSrCompanions(posts) + attach section"]
  FilterComp --> Dedup["Filter drafts and collect unique tags"]
  Dedup --> Paths["Map each tag to { params.tag, props.posts }"]
  Paths --> Render["Render per-tag page"]
  Render --> Sort["Pinned-first, then new-date-first"]
  Sort --> List["List posts linking to /{section}/{id}"]
```

**Diagram sources **
- [src/pages/tags/[tag].astro:1-45](file://src/pages/tags/[tag].astro#L1-L45)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

**Section sources**
- [src/pages/tags/[tag].astro:1-148](file://src/pages/tags/[tag].astro#L1-L148)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/content.config.ts:1-12](file://src/content.config.ts#L1-L12)

### About Page (`about/index.astro`)

#### Purpose
A static profile page exposing biographical text, photo, and social links. It composes two JSON-LD nodes: a site-level `WebSite`/`Person` base graph from `BaseLayout`, plus an additional `AboutPage` node provided through its own `jsonLd` prop.

#### JSON-LD graph composition
- Defines `aboutLd` with an `AboutPage` node (`name`, `description`).
- Passes `jsonLd={aboutLd}` into `BaseLayout`.
- `BaseLayout` merges `baseGraph` (a `WebSite` and a `Person`) with the page-provided graph, producing a single `@graph` array rendered by `StructuredData`.

#### Props and integration
- Uses `BaseLayout` with `title="About nino"` and `description`.
- Links to `/rss.xml` through the global navigation and footer defined in `BaseLayout`.
- Links to external GitHub accounts via outbound anchors with `rel="noopener noreferrer"`.

```mermaid
classDiagram
  class BaseLayoutProps {
    +string title
    +string description
    +string image
    +string type
    +Record~string, unknown[] jsonLd
  }
  class AboutPage {
    +aboutLd : Object[]
  }
  class StructuredData {
    +graph : Record~string, unknown[]
  }
  AboutPage --> BaseLayout : "passes jsonLd"
  BaseLayout --> StructuredData : "renders @graph"
```

**Diagram sources **
- [src/pages/about/index.astro:1-8](file://src/pages/about/index.astro#L1-L8)
- [src/layouts/BaseLayout.astro:1-11](file://src/layouts/BaseLayout.astro#L1-L11)
- [src/components/StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

**Section sources**
- [src/pages/about/index.astro:1-148](file://src/pages/about/index.astro#L1-L148)
- [src/layouts/BaseLayout.astro:1-30](file://src/layouts/BaseLayout.astro#L1-L30)
- [src/components/StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

### Administrative Dashboard (`dashboard.astro`)

#### Purpose
A local-only dashboard showing weather/air-quality and curated reading lists. It fetches JSON feeds at runtime and renders interactive cards client-side.

#### Security posture
- Intended solely for local development or internal admin access.
- Do **not** expose this route publicly on the production site; it reveals internal feed endpoints and displays raw third-party feeds.

#### Data flow
- A `lists` constant declares three feeds (`news`, `tech`, `github`) with their display titles and maximum freshness ages.
- Each rendered card carries `data-feed` and `data-max-age` attributes.
- A client script fetches `${base}/<feed>.json` and decides between a `weather` renderer (for `env`) or a generic `list` renderer.
- The script updates an `.age` element with staleness status based on `data.updated` and `data-maxAge`.

```mermaid
sequenceDiagram
  participant Browser as "Browser"
  participant Page as "dashboard.astro"
  participant Feed as "External JSON Feed"

  Browser->>Page: GET /dashboard
  Page-->>Browser: HTML skeleton with data-* attributes
  Browser->>Feed: fetch("https://raw.githubusercontent.com/.../<feed>.json")
  Feed-->>Browser: JSON { ok, updated, items[] }
  Browser->>Browser: weather()/list() renderers + staleness update
  Browser-->>Browser: .age element reflects age/stale status
```

**Diagram sources **
- [src/pages/dashboard.astro:1-139](file://src/pages/dashboard.astro#L1-L139)

**Section sources**
- [src/pages/dashboard.astro:1-139](file://src/pages/dashboard.astro#L1-L139)

### 404 Fallback Page (`404.astro`)

#### Purpose
Automatically serves Astro for any unmatched URL path. It wraps a minimal message and a link back to the home page.

#### Behavior
- Imports `BaseLayout` and sets `title="404 — noni"`.
- Displays a short explanation and a back-to-home link.
- Uses inline scoped styles for presentation only.

```mermaid
flowchart TD
  Missed["Unmatched request path"] --> Astro["Astro 404 handler"]
  Astro --> Route["404.astro"]
  Route --> Layout["BaseLayout(title='404 — noni')"]
  Layout --> Page["Message + Back home link"]
```

**Diagram sources **
- [src/pages/404.astro:1-27](file://src/pages/404.astro#L1-L27)
- [src/layouts/BaseLayout.astro:1-11](file://src/layouts/BaseLayout.astro#L1-L11)

**Section sources**
- [src/pages/404.astro:1-27](file://src/pages/404.astro#L1-L27)

### RSS Endpoint (`rss.xml.js`)

#### Purpose
A dynamic server-side route that emits an XML RSS feed aggregating all non-draft posts across the four collections.

#### Export signature
- Exports an async `GET(context)` function as required by `@astrojs/rss` server-side handlers.
- Receives `context.site` for the `site` property.

#### Processing pipeline
- For each collection (`photography`, `code`, `life`, `art`), it calls `getCollection(..., filterFn)` filtering out drafts and passes results through `filterSrCompanions`.
- Attaches a stable `href` per post (e.g., `/photography/{id}`).
- Concatenates all posts and sorts descending by `data.date.valueOf()` (newest first).
- Returns an RSS document with `title`, `description`, `site`, and `items` mapped from posts (mapping `title`, `pubDate`, `description`, `link`).

```mermaid
flowchart TD
  Get["GET(context)"] --> Coll["getCollection(collection, filterFn)"]
  Coll --> Filter["filterSrCompanions()"]
  Filter --> MapHref[".map({ href })"]
  MapHref --> Merge["Concat all collections"]
  Merge --> Sort["Sort newest-first by data.date"]
  Sort --> Build["Build rss({...}) with items"]
  Build --> Return["Return XML feed"]
```

**Diagram sources **
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

**Section sources**
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Dependency Analysis
The dependency relationships among the utility pages and shared modules are straightforward and free of circular imports:

```mermaid
graph TD
  TAG["tags/[tag].astro"] --> BL["BaseLayout"]
  TAG --> PU["posts.ts (filterSrCompanions)"]
  ABOUT["about/index.astro"] --> BL
  ABOUT --> SD["StructuredData"]
  DASH["dashboard.astro"] --> BL
  NF["404.astro"] --> BL
  RSS["rss.xml.js"] --> PU
  BL --> SD
```

**Diagram sources **
- [src/pages/tags/[tag].astro:1-10](file://src/pages/tags/[tag].astro#L1-L10)
- [src/pages/about/index.astro:1-8](file://src/pages/about/index.astro#L1-L8)
- [src/pages/dashboard.astro:1-4](file://src/pages/dashboard.astro#L1-L4)
- [src/pages/404.astro:1-3](file://src/pages/404.astro#L1-L3)
- [src/pages/rss.xml.js:1-3](file://src/pages/rss.xml.js#L1-L3)
- [src/layouts/BaseLayout.astro:1-2](file://src/layouts/BaseLayout.astro#L1-L2)
- [src/components/StructuredData.astro:1-2](file://src/components/StructuredData.astro#L1-L2)
- [src/utils/posts.ts:1-2](file://src/utils/posts.ts#L1-L2)

Key observations:
- All utility pages depend on `BaseLayout`, which centralizes SEO metadata, navigation, footer, and structured data emission.
- Only the tag route and RSS endpoint use `filterSrCompanions`.
- Only the About page directly passes JSON-LD nodes into `StructuredData` via `BaseLayout`; other pages inherit the base `Person` and `WebSite` nodes.
- There is no reverse dependency from shared utilities back to pages, avoiding cycles.

**Section sources**
- [src/pages/tags/[tag].astro:1-10](file://src/pages/tags/[tag].astro#L1-L10)
- [src/pages/rss.xml.js:1-3](file://src/pages/rss.xml.js#L1-L3)
- [src/layouts/BaseLayout.astro:1-30](file://src/layouts/BaseLayout.astro#L1-L30)

## Performance Considerations
- **Tag archive**: `getStaticPaths` performs four parallel `getCollection` calls and constructs a full post map for each generated path at build time. Adding many tags can increase build memory usage because `props.posts` holds a fully filtered copy for every tag route. If tag cardinality grows, consider lazy rendering or computing the filtered subset at render time.
- **RSS endpoint**: Every request resolves all four collections, runs `filterSrCompanions`, and sorts globally. Caching the aggregated, sorted result by date key could reduce repeated work under high load.
- **Dashboard**: Performs a network round-trip per feed box; stale handling relies on the `updated` timestamp returned by the feed. Rate limiting or caching at a CDN level would reduce upstream load.
- **Structured data**: Merging graphs inside `BaseLayout` creates a new array per page; this is negligible but worth noting if further nesting is added.

## Troubleshooting Guide

### Missing tag routes
- Symptom: Visiting `/tags/some-tag` returns a 404.
- Causes and checks:
  - Verify the tag exists in at least one non-draft post's `data.tags`. Empty arrays or missing `tags` fields produce no entry.
  - Ensure the post's `draft` flag is `false`; drafts are filtered out before uniqueness computation.
  - Confirm the slug matches exactly (including case), since routes are built from the exact tag string.

### RSS consumer failures
- Symptom: An RSS reader cannot parse the feed or shows empty items.
- Causes and checks:
  - Confirm all referenced collections exist in `content.config.ts` and that glob patterns resolve files.
  - Validate that posts have `date` and `title`; absent fields produce invalid `pubDate`/`title` entries in the resulting XML.
  - Ensure no draft posts leak into the feed (they are filtered both by the predicate and by `filterSrCompanions`).
  - Check that the consuming client tolerates UTF-8 characters produced by `filterSrCompanions` input.

### 404 misconfiguration
- Symptom: Requests to intentional-but-nested URLs fall into the 404 page.
- Causes and checks:
  - If a page should match a dynamic segment, confirm the directory naming follows Astro's conventions (`[slug]`, `[tag]`, etc.).
  - Remember that placing a `404.astro` file enables automatic handling of unmatched routes; removing it changes behavior.

### Dashboard exposure
- Symptom: The dashboard is reachable on the public site.
- Action: Treat `dashboard.astro` as sensitive; restrict it behind authentication or a private deploy environment, and do not link to it from public navigation.

**Section sources**
- [src/pages/tags/[tag].astro:1-45](file://src/pages/tags/[tag].astro#L1-L45)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/pages/404.astro:1-27](file://src/pages/404.astro#L1-L27)
- [src/pages/dashboard.astro:1-20](file://src/pages/dashboard.astro#L1-L20)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Conclusion
The utility and auxiliary pages form a lean supporting surface around the main collection features. The tag archive provides exhaustive tag-based discovery, the about page augments semantic markup through JSON-LD graph composition, the RSS endpoint offers a unified feed for all non-draft content, the 404 page delivers a friendly fallback, and the dashboard remains a local-only convenience. All pages share consistent structure through `BaseLayout`, reuse post deduplication via `filterSrCompanions`, and respect the centralized content schema — which keeps additions predictable and reduces duplication across the application.