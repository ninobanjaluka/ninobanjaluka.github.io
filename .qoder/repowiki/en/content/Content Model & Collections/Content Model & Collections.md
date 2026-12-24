# Content Model & Collections

<cite>
**Referenced Files in This Document**
- [content.config.ts](file://src/content.config.ts)
- [posts.ts](file://src/utils/posts.ts)
- [code/index.astro](file://src/pages/code/index.astro)
- [photography/index.astro](file://src/pages/photography/index.astro)
- [life/index.astro](file://src/pages/life/index.astro)
- [art/index.astro](file://src/pages/art/index.astro)
- [code/[slug].astro](file://src/pages/code/[slug].astro)
- [PostCard.astro](file://src/components/PostCard.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [rss.xml.js](file://src/pages/rss.xml.js)
- [package.json](file://package.json)
- [golden-hour-vrbas.mdx](file://src/content/photography/golden-hour-vrbas.mdx)
- [shooting-full-frame-2026.mdx](file://src/content/photography/shooting-full-frame-2026.mdx)
- [banjaluka-trees.mdx](file://src/content/code/banjaluka-trees.mdx)
- [medtrak.mdx](file://src/content/code/medtrak.mdx)
- [breathwork-app.mdx](file://src/content/code/breathwork-app.mdx)
- [adriatic-sea.mdx](file://src/content/life/adriatic-sea.mdx)
- [flow-fields.mdx](file://src/content/art/flow-fields.mdx)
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
This document describes the content model that powers the portfolio site. The site uses Astro Content Collections with Zod schemas to define a strict, typesafe frontmatter contract for four collections: photography, code, life, and art. A shared base schema defines common fields (title, date, excerpt, tags, draft, pinned, coverImage), while each collection extends it with its own optional fields. Validation errors fail the build, drafts are hidden from listings and RSS, and pinned items surface first with a visual divider on list pages.

## Project Structure
The content model lives at the root of `src/`:

- `src/content.config.ts` — declares all collections and their loaders/schemas.
- `src/content/<section>/` — one folder per section; glob loader files (`*.md`, `*.mdx`) live here.
- `src/pages/<section>/index.astro` — list page for each section, filters out drafts and sorts by pinned + date.
- `src/pages/<section>/[slug].astro` — dynamic detail route per post; also handles `.sr.mdx` companion pairs.
- `src/layouts/PostLayout.astro` — renders section-specific metadata (camera/location, stack/repo, medium/tools).
- `src/components/PostCard.astro` — card rendering with pinned support and "pinned" divider.
- `src/pages/rss.xml.js` — RSS feed builder excluding drafts.
- `src/utils/posts.ts` — utility filtering companion language pairs.

```mermaid
graph TB
    Config["src/content.config.ts"] --> CollPhoto["Collection: photography"]
    Config --> CollCode["Collection: code"]
    Config --> CollLife["Collection: life"]
    Config --> CollArt["Collection: art"]
    CollPhoto --> PhotoFiles["src/content/photography/*.mdx"]
    CollCode --> CodeFiles["src/content/code/*.mdx"]
    CollLife --> LifeFiles["src/content/life/*.mdx"]
    CollArt --> ArtFiles["src/content/art/*.mdx"]
    CollCode --> CodeList["pages/code/index.astro"]
    CollPhoto --> PhotoList["pages/photography/index.astro"]
    CollLife --> LifeList["pages/life/index.astro"]
    CollArt --> ArtList["pages/art/index.astro"]
    CodeList --> SlugRoute["pages/code/[slug].astro"]
    PhotoList --> PhotoSlug["pages/photography/[slug].astro"]
    LifeList --> LifeSlug["pages/life/[slug].astro"]
    ArtList --> ArtSlug["pages/art/[slug].astro"]
    SlugRoute --> PostLayout["layouts/PostLayout.astro"]
    Lists --> PostCard["components/PostCard.astro"]
    PostLayout --> Tags["pages/tags/[tag].astro"]
    Lists --> Rss["pages/rss.xml.js"]
```

**Diagram sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [PostLayout.astro:1-240](file://src/layouts/PostLayout.astro#L1-L240)

**Section sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [package.json:1-21](file://package.json#L1-L21)

## Core Components
The content model is defined entirely in one file, which keeps the model centrally authoritative.

- **Base schema**: declares title (string), date (coerced to Date), excerpt (string), tags (string array, optional), draft (boolean defaulting false), pinned (boolean defaulting false), and coverImage (string, optional).
- **Collections**: each collection uses `defineCollection` with a `glob` loader pointing at its content folder, and extends the base schema with section-specific fields.
  - **Photography**: camera, location.
  - **Code**: tech (array), repo (url), coverImage override.
  - **Life**: camera, location.
  - **Art**: medium, tools (array).
- **Export**: `collections` object bundles the four loaders for Astro to consume.

The schema extends base fields per section, so every field typed by Zod is available inside Astro template components, and malformed entries fail at build time rather than at runtime.

**Section sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Architecture Overview
Content flows from markdown files through Astro's loader into typed `CollectionEntry` objects, then into list/detail routes, layout rendering, tags, and RSS.

```mermaid
sequenceDiagram
    participant MDX as "Frontmatter (MDX)"
    participant Loader as "Astro Loader<br/>glob()"
    participant Schema as "Zod Schema"
    participant Entry as "CollectionEntry"
    participant List as "Section Index Page"
    participant Card as "PostCard"
    participant Layout as "PostLayout"
    participant Feed as "RSS Feed"

    MDX->>Loader: File path (e.g., src/content/code/banjaluka-trees.mdx)
    Loader->>Schema: Parse frontmatter
    Schema-->>Loader: Validated data or build error
    Loader-->>Entry: Typed entry with .data
    List->>Entry: getCollection("code", filter by !draft)
    List->>List: sort pinned first, then by date desc
    List->>Card: map posts -> PostCard props
    Card->>Card: render pinned divider when needed
    Entry->>Layout: Detail page props (coverImage, tags, tech, repo, etc.)
    Layout->>Feed: Feed aggregates filtered posts
    Feed-->>Feed: Build RSS XML
```

**Diagram sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [PostLayout.astro:1-240](file://src/layouts/PostLayout.astro#L1-L240)
- [rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

## Detailed Component Analysis

### Base Schema and Collection Registration
The base schema centralizes universal fields, keeping collection-specific concerns isolated. Each `defineCollection` call binds a glob pattern and an extended Zod schema.

Key responsibilities:
- `baseSchema`: enforces required fields (`title`, `date`, `excerpt`) and provides sensible defaults for `draft` and `pinned`.
- `glob` loader: maps physical file locations to a collection via `pattern` and `base`.
- Extension pattern: `baseSchema.extend({...})` adds per-section fields.

```mermaid
classDiagram
    class BaseSchema {
        +string title
        +Date date
        +string excerpt
        +string[] tags
        +boolean draft
        +boolean pinned
        +string coverImage
    }
    class PhotographySchema {
        +string camera
        +string location
    }
    class CodeSchema {
        +string[] tech
        +string url repo
    }
    class LifeSchema {
        +string camera
        +string location
    }
    class ArtSchema {
        +string medium
        +string[] tools
    }
    BaseSchema <|-- PhotographySchema
    BaseSchema <|-- CodeSchema
    BaseSchema <|-- LifeSchema
    BaseSchema <|-- ArtSchema
```

**Diagram sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

**Section sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

### Frontmatter Field Reference
Below is the full reference for frontmatter fields as validated by Zod and consumed by templates.

| Field | Required | Type | Description | Visible In |
|---|---|---|---|---|
| `title` | Yes | string | Human-readable heading shown in cards and layout. | All sections |
| `date` | Yes | Date (coerced) | Publication date used for sorting and feed ordering. | All sections |
| `excerpt` | Yes | string | Short summary shown on list cards and in RSS. | All sections |
| `tags` | No | string[] | Keyword labels surfaced as tag links in post footer. | All sections |
| `draft` | No | boolean, default false | When true, post is hidden from listings, detail routes, and RSS. | All sections |
| `pinned` | No | boolean, default false | When true, post appears first in lists before the pinned divider. | All sections |
| `coverImage` | No | string | Hero image URL passed to the layout. | photography, code |
| `camera` | No | string | Camera model for photo-oriented posts. | photography, life |
| `location` | No | string | Shooting location for photo-oriented posts. | photography, life |
| `tech` | No | string[] | Stack/technology keywords for code posts. | code |
| `repo` | No | url | GitHub (or similar) repository link for code posts. | code |
| `medium` | No | string | Artistic medium (e.g., "Generative / Digital"). | art |
| `tools` | No | string[] | Software/hardware used for the artwork. | art |

**Section sources**
- [content.config.ts:6-47](file://src/content.config.ts#L6-L47)

### Real Post Examples Across Sections
These real frontmatter blocks illustrate how fields compose across collections.

- **Photography**: includes camera, location, and tags.
  - See [golden-hour-vrbas.mdx:1-12](file://src/content/photography/golden-hour-vrbas.mdx#L1-L12)
  - See [shooting-full-frame-2026.mdx:1-10](file://src/content/photography/shooting-full-frame-2026.mdx#L1-L10)

- **Code**: includes tech, tags, and repo. Some also include coverImage.
  - See [banjaluka-trees.mdx:1-10](file://src/content/code/banjaluka-trees.mdx#L1-L10)
  - See [medtrak.mdx:1-12](file://src/content/code/medtrak.mdx#L1-L12)
  - See [breathwork-app.mdx:1-10](file://src/content/code/breathwork-app.mdx#L1-L10)

- **Life**: can include camera and location alongside tags and coverImage.
  - See [adriatic-sea.mdx:1-12](file://src/content/life/adriatic-sea.mdx#L1-L12)

- **Art**: includes medium and tools, plus tags.
  - See [flow-fields.mdx:1-10](file://src/content/art/flow-fields.mdx#L1-L10)

**Section sources**
- [golden-hour-vrbas.mdx:1-12](file://src/content/photography/golden-hour-vrbas.mdx#L1-L12)
- [shooting-full-frame-2026.mdx:1-10](file://src/content/photography/shooting-full-frame-2026.mdx#L1-L10)
- [banjaluka-trees.mdx:1-10](file://src/content/code/banjaluka-trees.mdx#L1-L10)
- [medtrak.mdx:1-12](file://src/content/code/medtrak.mdx#L1-L12)
- [breathwork-app.mdx:1-10](file://src/content/code/breathwork-app.mdx#L1-L10)
- [adriatic-sea.mdx:1-12](file://src/content/life/adriatic-sea.mdx#L1-L12)
- [flow-fields.mdx:1-10](file://src/content/art/flow-fields.mdx#L1-L10)

### Draft Flag: Hiding Content From Listings/RSS
Each list page and the RSS feed filters posts using `!data.draft` in the `getCollection` query. Because `draft` defaults to `false`, only posts explicitly marking themselves drafts are excluded. Draft posts never reach the router, so `[slug].astro` routes do not generate them either.

```mermaid
flowchart TD
    Start(["Build starts"]) --> Load["Load frontmatter files"]
    Load --> Validate{"Zod validation"}
    Validate -->|Invalid| Fail["Build fails with error"]
    Validate -->|Valid| Filter["Filter posts where draft === false"]
    Filter --> GenerateRoutes["Generate static paths for detail pages"]
    GenerateRoutes --> Build["Build list/detail pages"]
    Build --> Feed["Build RSS from filtered posts"]
    Feed --> Success(["Build completes"])
```

**Diagram sources**
- [code/index.astro:8-15](file://src/pages/code/index.astro#L8-L15)
- [rss.xml.js:4-20](file://src/pages/rss.xml.js#L4-L20)
- [code/[slug].astro:8-14](file://src/pages/code/[slug].astro#L8-L14)

**Section sources**
- [code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)
- [photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)
- [life/index.astro:1-43](file://src/pages/life/index.astro#L1-L43)
- [art/index.astro:1-47](file://src/pages/art/index.astro#L1-L47)
- [rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

### Pinned Flag: Surfacing Selected Items First
All section index pages sort posts so pinned items come first, followed by remaining posts sorted descending by date. On list pages, a pinned divider is rendered above pinned cards, with CSS hiding the divider immediately after the first pinned card. Post layouts use larger title font for pinned cards.

```mermaid
flowchart TD
    Fetch["Fetch posts (exclude drafts)"] --> Sort["Sort: pinned first, then date desc"]
    Sort --> Map["Map to PostCard"]
    Map --> PinnedCheck{"Is post pinned?"}
    PinnedCheck -->|Yes| RenderDivider["Render pinned divider"]
    PinnedCheck -->|No| RenderCard["Render normal card"]
    RenderDivider --> RenderPinnedCard["Render pinned card with larger title"]
    RenderCard --> Done(["List complete"])
    RenderPinnedCard --> Done
```

**Diagram sources**
- [code/index.astro:8-15](file://src/pages/code/index.astro#L8-L15)
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)

**Section sources**
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)

### Section-Specific Metadata Rendering
The post layout renders different metadata blocks depending on the collection:

- **photography & life**: camera and location details when present.
- **code**: stack (`tech`) joined with commas and a clickable `repo` link stripping the GitHub prefix.
- **art**: medium text and tools joined with commas.

Cover images are displayed as hero images when provided; otherwise a fallback image is used. Tag footers become links to `/tags/<tag>`.

**Section sources**
- [PostLayout.astro:1-240](file://src/layouts/PostLayout.astro#L1-L240)

### Companion Language Filtering (`.sr` Posts)
A utility removes paired Serbian (`*.sr.mdx`) companions so each slug appears only once in listings. The detail routes eagerly load companion modules and pass translated titles/excerpts to the layout, along with toggling visibility based on `hasSr`.

**Section sources**
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)

## Dependency Analysis
Content collections depend on Zod for validation, Astro loaders for discovery, and the UI layer consumes typed entries.

```mermaid
graph LR
    Zod["z (Zod)"] --> Config["content.config.ts"]
    Glob["astro/loaders glob()"] --> Config
    Config --> Entries["CollectionEntry types"]
    Entries --> IndexPages["Section index pages"]
    Entries --> SlugPages["Detail pages"]
    Entries --> Rss["rss.xml.js"]
    IndexPages --> PostCard["PostCard.astro"]
    SlugPages --> PostLayout["PostLayout.astro"]
```

**Diagram sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

**Section sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [package.json:1-21](file://package.json#L1-L21)

## Performance Considerations
- **Validation happens at build time**, so schema fixes surface instantly rather than failing during rendering.
- **Glob loaders** resolve once per collection during build; avoid overly broad patterns.
- **Companion filtering** builds a Set of ids and performs constant-time checks, minimizing per-post overhead on list pages.
- **Sorting** runs over already-filtered arrays, keeping O(n log n) relative to visible posts only.
- **Eager loading** of `.sr.mdx` in detail routes trades memory for deterministic access; acceptable given typical post counts per section.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

Common issues and resolutions when extending or editing content:

| Symptom | Likely Cause | Resolution |
|---|---|---|
| Build fails with Zod validation error | Missing required field (`title`, `date`, `excerpt`) or wrong type (`date` must be coercedable; `tags` must be string array) | Add/fix the missing field or correct its type in the frontmatter. |
| Unknown field error | Typo or unknown key not covered by the schema extension for that collection | Rename to a valid section field (e.g., `tech` for code; `medium` for art; `camera`/`location` for photography/life). |
| Invalid URL for `repo` | `repo` was added to the code schema as `z.string().url()` | Provide a valid URL or remove the field. |
| Draft post still visible | Filter query not excluding drafts or `draft` flag absent/mis-typed | Ensure `getCollection` filters with `!data.draft` and set `draft: true` if needed. |
| Pinned item not appearing first | Sorting logic or `pinned` default behavior changed | Verify sort comparator returns `-1` when `a.pinned && !b.pinned`. |
| Tag links broken | Tags include special characters | Encode tags in links (already done in PostLayout); ensure consistent casing. |

Diagnostic tips:
- Run `npm run build` to trigger full Zod validation across all collections.
- Compare your new post’s frontmatter against existing examples in the same section.
- Use the list page console logs or browser inspector to verify computed fields like `meta` before troubleshooting deeper.

**Section sources**
- [content.config.ts:6-47](file://src/content.config.ts#L6-L47)
- [code/index.astro:8-15](file://src/pages/code/index.astro#L8-L15)
- [PostLayout.astro:1-240](file://src/layouts/PostLayout.astro#L1-L240)

## Conclusion
The content model uses a small, centralized Zod-based definition to enforce safety across four distinct collections. Builders gain strong typing and early failure, while authors benefit from predictable field names and clear behaviors for draft and pinned flags. Extending the model means adding a folder, defining a collection schema, exporting it, and wiring matching page routes — a repeatable, well-scoped workflow.

## Appendices

### Step-by-Step Guide: Adding a New Collection
Follow these steps to add a brand-new content section:

1. **Create the content folder** under `src/content/new-section/`. Add `.md`/`.mdx` posts there.
2. **Extend the schema** in `src/content.config.ts`:
   - Reuse `baseSchema.extend({...})` for section-specific fields.
   - Register a new `defineCollection({ loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/new-section' }), schema })`.
   - Add it to the `export const collections = { ... }` object.
3. **Create listing and detail routes**:
   - `src/pages/new-section/index.astro` — import `getCollection`, filter by `!data.draft`, sort pinned-first, map to `PostCard`.
   - `src/pages/new-section/[slug].astro` — implement `getStaticPaths` using filtered posts and pass props to `PostLayout`.
4. **Update layout and card**:
   - Add new metadata rendering in `src/layouts/PostLayout.astro` when applicable.
   - If list pages need extra meta, extend `PostCard` props and mapping.
5. **Update RSS** (if desired) by including the new collection in `src/pages/rss.xml.js`.
6. **Run the build** to validate zod schemas and discover any invalid frontmatter.

[No sources needed since this section provides procedural guidance]

### Frontmatter Examples Summary by Section
Use these real examples as templates when authoring new posts.

- **Photography**: `title`, `date`, `excerpt`, `camera`, `location`, `tags`.
  - [golden-hour-vrbas.mdx:1-12](file://src/content/photography/golden-hour-vrbas.mdx#L1-L12)
  - [shooting-full-frame-2026.mdx:1-10](file://src/content/photography/shooting-full-frame-2026.mdx#L1-L10)
- **Code**: `title`, `date`, `excerpt`, `tech`, `tags`, `repo`, optional `coverImage`.
  - [banjaluka-trees.mdx:1-10](file://src/content/code/banjaluka-trees.mdx#L1-L10)
  - [medtrak.mdx:1-12](file://src/content/code/medtrak.mdx#L1-L12)
  - [breathwork-app.mdx:1-10](file://src/content/code/breathwork-app.mdx#L1-L10)
- **Life**: `title`, `date`, `excerpt`, `camera`, `location`, `coverImage`, `tags`.
  - [adriatic-sea.mdx:1-12](file://src/content/life/adriatic-sea.mdx#L1-L12)
- **Art**: `title`, `date`, `excerpt`, `medium`, `tools`, `tags`.
  - [flow-fields.mdx:1-10](file://src/content/art/flow-fields.mdx#L1-L10)

**Section sources**
- [golden-hour-vrbas.mdx:1-12](file://src/content/photography/golden-hour-vrbas.mdx#L1-L12)
- [shooting-full-frame-2026.mdx:1-10](file://src/content/photography/shooting-full-frame-2026.mdx#L1-L10)
- [banjaluka-trees.mdx:1-10](file://src/content/code/banjaluka-trees.mdx#L1-L10)
- [medtrak.mdx:1-12](file://src/content/code/medtrak.mdx#L1-L12)
- [breathwork-app.mdx:1-10](file://src/content/code/breathwork-app.mdx#L1-L10)
- [adriatic-sea.mdx:1-12](file://src/content/life/adriatic-sea.mdx#L1-L12)
- [flow-fields.mdx:1-10](file://src/content/art/flow-fields.mdx#L1-L10)