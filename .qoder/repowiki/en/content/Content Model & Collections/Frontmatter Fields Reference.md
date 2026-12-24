# Frontmatter Fields Reference

<cite>
**Referenced Files in This Document **
- [content.config.ts](file://src/content.config.ts)
- [posts.ts](file://src/utils/posts.ts)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [PostCard.astro](file://src/components/PostCard.astro)
- [photography/index.astro](file://src/pages/photography/index.astro)
- [code/index.astro](file://src/pages/code/index.astro)
- [life/index.astro](file://src/pages/life/index.astro)
- [art/index.astro](file://src/pages/art/index.astro)
- [rss.xml.js](file://src/pages/rss.xml.js)
- [golden-hour-vrbas.mdx](file://src/content/photography/golden-hour-vrbas.mdx)
- [banjaluka-trees.mdx](file://src/content/code/banjaluka-trees.mdx)
- [making-things-not-useful.mdx](file://src/content/art/making-things-not-useful.mdx)
- [charlie.mdx](file://src/content/life/charlie.mdx)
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
This document is a complete reference for every frontmatter field accepted across the four content sections in noni-portfolio: **Photography**, **Code**, **Life**, and **Art**. All fields are declared in a single Zod-based schema file that Astro's content collection loaders consume during the build. Base fields are shared by every section; per-section extension fields extend the base with additional metadata unique to each collection.

Because Astro's content APIs surface these fields as strongly-typed properties on `CollectionEntry` objects, referencing them inside components or page files also produces compile-time errors if a key does not exist on the expected collection. This document explains which field belongs to which section, its type, whether it is required or optional, its default value, where it is consumed, and a real-world example from the repository.

**Section sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Project Structure
The content schemas live in one place and are referenced by four collection loaders. Each loader uses `baseSchema.extend()` to add only the fields that belong to its own section.

```mermaid
graph TB
  subgraph "Schema Declaration"
    BS["baseSchema<br/>title, date, excerpt, tags, draft, pinned, coverImage"]
    PH["photography<br/>extends camera, location"]
    CD["code<br/>extends tech, repo"]
    LF["life<br/>extends camera, location"]
    AR["art<br/>extends medium, tools"]
  end

  subgraph "Consumers"
    PGPH["photography/index.astro"]
    PGC["code/index.astro"]
    PGL["life/index.astro"]
    PGA["art/index.astro"]
    RSS["rss.xml.js"]
    PL["PostLayout.astro"]
    PC["PostCard.astro"]
  end

  BS --> PH
  BS --> CD
  BS --> LF
  BS --> AR
  PH --> PGPH
  CD --> PGC
  LF --> PGL
  AR --> PGA
  PH --> RSS
  CD --> RSS
  LF --> RSS
  AR --> RSS
  PH --> PL
  CD --> PL
  LF --> PL
  AR --> PL
  PGPH --> PC
  PGC --> PC
  PGL --> PC
  PGA --> PC
```

**Diagram sources **
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)
- [code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)
- [life/index.astro:1-43](file://src/pages/life/index.astro#L1-L43)
- [art/index.astro:1-47](file://src/pages/art/index.astro#L1-L47)
- [rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)

**Section sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Core Components
The frontmatter field system has three moving parts:

- **Base schema** — `baseSchema` in [content.config.ts](file://src/content.config.ts#L1-L49) defines the fields shared by all collections.
- **Per-section schemas** — `photography`, `code`, `life`, and `art` each call `baseSchema.extend(...)` to add their extra fields.
- **Consumers** — index pages sort/filter posts, `PostLayout.astro` renders section-specific metadata blocks, and `PostCard.astro` renders list entries including the pinned divider.

Because Astro validates content at build time, any field not declared in the relevant schema causes a Zod parse error before a page ever renders. See the Troubleshooting Guide below.

**Section sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)

## Architecture Overview
The following diagram shows how frontmatter data flows from an MDX file, through Astro's content collections, into the list pages and detail layouts.

```mermaid
sequenceDiagram
    participant MDX as "Content File (MDX)"
    participant Loader as "Astro Content Loader"
    participant Schema as "Zod Schemas (content.config.ts)"
    participant Index as "List Index Page"
    participant Layout as "PostLayout.astro"
    participant Card as "PostCard.astro"

    MDX->>Loader: getCollection(section, filter)
    Loader->>Schema: parse frontmatter against zod schema
    Schema-->>Loader: typed CollectionEntry data
    Loader-->>Index: filtered & sorted posts
    Index->>Card: render PostCard(title, date, excerpt, meta, pinned)
    Index->>Layout: navigate to detail [slug]
    Layout->>Layout: read data.title, data.date, data.excerpt,<br/>data.tags, data.camera, data.location,<br/>data.tech, data.repo, data.medium, data.tools
    Layout-->>User: rendered post with hero image, details block,<br/>SEO JSON-LD
```

**Diagram sources **
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)
- [PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)

## Detailed Component Analysis

### Base Fields (All Sections)

| Field | Type | Required / Optional | Default | Where Consumed | Real-World Example |
|---|---|---|---|---|---|
| `title` | `string` | Required (`z.string()`) | — | List cards, detail layout title tag, SEO JSON-LD `name`/`headline`, Breadcrumb | `"Golden Hour on the Vrbas"` in [golden-hour-vrbas.mdx:2](file://src/content/photography/golden-hour-vrbas.mdx#L2) |
| `date` | `Date` (via `z.coerce.date()`) | Required | — | Sorting newest-first, formatted with `toLocaleDateString("en-GB")`, RSS `pubDate`, ISO output for JSON-LD `datePublished`/`dateModified` | `2018-08-21` unquoted in [golden-hour-vrbas.mdx:3](file://src/content/photography/golden-hour-vrbas.mdx#L3); `2026-07-12` unquoted in [banjaluka-trees.mdx:3](file://src/content/code/banjaluka-trees.mdx#L3) |
| `excerpt` | `string` | Required | — | List card body, detail layout summary paragraph, RSS `description`, SEO JSON-LD `description` | `"Some evening's the river does everything for you."` in [golden-hour-vrbas.mdx:4](file://src/content/photography/golden-hour-vrbas.mdx#L4) |
| `tags` | `string[]` | Optional | undefined | Detail layout `keywords` in JSON-LD via `tags?.join(", ")`; used by the tags archive route; visible on tagged posts | `["landscape", "river", "sunset"]` in [golden-hour-vrbas.mdx:6](file://src/content/photography/golden-hour-vrbas.mdx#L6) |
| `draft` | `boolean` | Optional (`.optional().default(false)`) | `false` | Filtered out of list indices and RSS (`({ data }) => !data.draft`). Hides post from listings and RSS entirely when `true` | Absent defaults to `false`; no entry currently sets it |
| `pinned` | `boolean` | Optional (`.optional().default(false)`) | `false` | Sort callback returns `-1`/`1` to bubble pinned items first; `PostCard.astro` renders a `.pinned-divider` visual separator between pinned and non-pinned groups | Absent defaults to `false`; none set yet |
| `coverImage` | `string` | Optional (`.optional()`) | undefined | `PostLayout.astro` uses `coverImage || "/nino.jpg"` and renders a full-width hero `<img>` above the article when present; passed through as OG `image` to `BaseLayout` | `"/images/charlie-sleep.jpg"` in [charlie.mdx:5](file://src/content/life/charlie.mdx#L5) |

#### Base Schema Definition
The base schema is defined once and extended per section. Note the coercion behavior on `date`: `z.coerce.date()` accepts both ISO strings (`"2026-06-16"`) and raw numeric-looking dates (`2026-07-12`), converting them into JavaScript `Date` values. This is why YAML-style unquoted dates work without quotes.

```mermaid
flowchart TD
  Start(["Frontmatter Parsed"]) --> ValidateTitle["Validate 'title' (string)"]
  ValidateTitle --> ValidateDate["Coerce and validate 'date' -> Date"]
  ValidateDate --> ValidateExcerpt["Validate 'excerpt' (string)"]
  ValidateExcerpt --> ValidateTags{"Has 'tags'?"}
  ValidateTags -->|Yes| TagsArray["Validate 'tags' is string[]"]
  ValidateTags -->|No| SkipTags["Skip tags"]
  TagsArray --> ValidateDraft{"Has 'draft'?"}
  SkipTags --> ValidateDraft
  ValidateDraft --> SetDraftDefault["Apply default false if absent"]
  SetDraftDefault --> ValidatePinned{"Has 'pinned'?"}
  ValidatePinned --> SetPinnedDefault["Apply default false if absent"]
  SetPinnedDefault --> CoverValid["Validate 'coverImage' as string"]
  CoverValid --> ExtendSection["Extend with section-specific fields"]
  ExtendSection --> End(["Typed CollectionEntry"])
```

**Diagram sources **
- [content.config.ts:5-14](file://src/content.config.ts#L5-L14)

### Photography Section Extension Fields

| Field | Type | Required / Optional | Where Consumed | Real-World Example |
|---|---|---|---|---|
| `camera` | `string` | Optional | `[photography/index.astro](file://src/pages/photography/index.astro#L36-L41)` renders it into the `meta` slot joined with `location`; `[PostLayout.astro](file://src/layouts/PostLayout.astro#L140-L156)` renders a "Camera" label when present and `section === "photography"` | `"Canon EOS 1100D"` in [golden-hour-vrbas.mdx:5](file://src/content/photography/golden-hour-vrbas.mdx#L5) |
| `location` | `string` | Optional | Same two consumers as `camera` above | `"Vrbas River, Banja Luka"` in [golden-hour-vrbas.mdx:6](file://src/content/photography/golden-hour-vrbas.mdx#L6) |

Notes:
- The photography schema re-declares `coverImage: z.string().optional()`. This is functionally equivalent to the base definition and is harmless, but keep this in mind when editing the schema.
- Only `photography` and `life` show the `camera`/`location` detail block in `PostLayout.astro`.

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
    +string coverImage
  }
  BaseSchema <|-- PhotographySchema : "extend()"
```

**Diagram sources **
- [content.config.ts:5-20](file://src/content.config.ts#L5-L20)

### Code Section Extension Fields

| Field | Type | Required / Optional | Where Consumed | Real-World Example |
|---|---|---|---|---|
| `tech` | `string[]` | Optional | `[code/index.astro](file://src/pages/code/index.astro#L32-L38)` joins it into the `meta` slot; `[PostLayout.astro](file://src/layouts/PostLayout.astro#L162-L171)` renders a "Stack" label with a comma-joined string | `["gis", "supabase", "postgis", "leaflet", "sideproject"]` in [banjaluka-trees.mdx:5](file://src/content/code/banjaluka-trees.mdx#L5) |
| `repo` | `string` URL-type (`z.string().url().optional()`) | Optional | `[PostLayout.astro](file://src/layouts/PostLayout.astro#L172-L185)` renders an external link `target="_blank" rel="noopener noreferrer"`; the display text strips the `https://github.com/` prefix | `"https://github.com/katnino/BanjalukaTrees"` in [banjaluka-trees.mdx:7](file://src/content/code/banjaluka-trees.mdx#L7) |

Important: `repo` is validated as a URL. An invalid URL will throw a Zod parse error at build time. Also note there is **no** `section` field declared anywhere in the schema — the word "code" used as a literal appears only in the layout's hardcoded `sectionLabel` map and the page's hardcoded `section` prop.

### Life Section Extension Fields

| Field | Type | Required / Optional | Where Consumed | Real-World Example |
|---|---|---|---|---|
| `camera` | `string` | Optional | `[PostLayout.astro](file://src/layouts/PostLayout.astro#L140-L156)` under `section === "life"` condition | `"Canon 5D MarkIII"` in [charlie.mdx:4](file://src/content/life/charlie.mdx#L4) |
| `location` | `string` | Optional | Same layout consumer as `camera` above | `"Banja Luka"` in [charlie.mdx:5](file://src/content/life/charlie.mdx#L5) |

Note: the life schema does **not** add a `coverImage` override. It relies entirely on the base `coverImage`, which is already present. The `[life/index.astro](file://src/pages/life/index.astro#L30-L36)` list pass-through intentionally omits a `meta` prop, so `camera`/`location` only appear on the detail layout, not on the list card.

### Art Section Extension Fields

| Field | Type | Required / Optional | Where Consumed | Real-World Example |
|---|---|---|---|---|
| `medium` | `string` | Optional | `[art/index.astro](file://src/pages/art/index.astro#L36-L42)` joins it with `tools` into the `meta` slot; `[PostLayout.astro](file://src/layouts/PostLayout.astro#L186-…)` begins the art details block | `"Digital / Mixed"` in [making-things-not-useful.mdx:4](file://src/content/art/making-things-not-useful.mdx#L4) |
| `tools` | `string[]` | Optional | Same list join as `medium`; same layout details block | `["Photoshop", "p5.js", "Procreate"]` in [making-things-not-useful.mdx:5](file://src/content/art/making-things-not-useful.mdx#L5) |

### Per-Section Extension Summary: `baseSchema.extend()` Usage

| Section | Fields Added via `extend()` | Notes |
|---|---|---|
| `photography` | `camera`, `location`, `coverImage` | Re-declares `coverImage`; `camera`/`location` shown on list and detail |
| `code` | `tech`, `repo` | `repo` is URL-validated; `tech` joined for display |
| `life` | `camera`, `location` | No `coverImage` override; list passes no `meta` |
| `art` | `medium`, `tools` | Both joined for list `meta`; details block handled separately |

Each section's `defineCollection({...})` receives the glob loader scoped to `./src/content/<section>` and the corresponding `baseSchema.extend(...)`. Changing the schema alone affects parsing for **that** section only — a field like `tech` on a `life` post would be rejected because `life`'s schema does not include it.

**Section sources**
- [content.config.ts:15-48](file://src/content.config.ts#L15-L48)
- [PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)
- [code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)
- [life/index.astro:1-43](file://src/pages/life/index.astro#L1-L43)
- [art/index.astro:1-47](file://src/pages/art/index.astro#L1-L47)

## Dependency Analysis
The following diagram maps the field-to-consumer relationships.

```mermaid
graph LR
  subgraph "Fields"
    TITLE["title"]
    DATE["date"]
    EXC["excerpt"]
    TAGS["tags"]
    DRAFT["draft"]
    PIN["pinned"]
    COVER["coverImage"]
    CAM["camera (photo+life)"]
    LOC["location (photo+life)"]
    TECH["tech (code)"]
    REPO["repo (code)"]
    MED["medium (art)"]
    TOOL["tools (art)"]
  end

  subgraph "Consumers"
    LIST["List Index Pages"]
    CARD["PostCard"]
    LAYOUT["PostLayout"]
    RSS["rss.xml.js"]
    TAGSARCH["tags/[tag].astro"]
  end

  TITLE --> LIST
  TITLE --> CARD
  TITLE --> LAYOUT
  TITLE --> RSS

  DATE --> LIST
  DATE --> CARD
  DATE --> LAYOUT
  DATE --> RSS

  EXC --> LIST
  EXC --> CARD
  EXC --> LAYOUT
  EXC --> RSS

  TAGS --> LAYOUT
  TAGS --> TAGSARCH

  DRAFT --> LIST
  DRAFT --> RSS

  PIN --> LIST
  PIN --> CARD

  COVER --> LAYOUT

  CAM --> LIST
  CAM --> LAYOUT

  LOC --> LIST
  LOC --> LAYOUT

  TECH --> LIST
  TECH --> LAYOUT

  REPO --> LAYOUT

  MED --> LIST
  MED --> LAYOUT

  TOOL --> LIST
  TOOL --> LAYOUT
```

**Diagram sources **
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)
- [code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)
- [life/index.astro:1-43](file://src/pages/life/index.astro#L1-L43)
- [art/index.astro:1-47](file://src/pages/art/index.astro#L1-L47)
- [rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

### How `draft`, `pinned`, and `date` Interact
Every list index and the RSS generator use the same sorting pattern. This is worth understanding when deciding whether to pin something:

- `getCollection(section, ({ data }) => !data.draft)` excludes drafts.
- The `sort` callback compares `pinned` first, then falls back to descending `date.valueOf()`.
- RSS builds a flattened array across all four sections and sorts strictly by `date` (no pinning distinction there).

```mermaid
flowchart TD
  Start([Read Posts]) --> Filter["Filter out data.draft === true"]
  Filter --> SortStart["Sort posts"]
  SortStart --> CheckA{"a.pinned && !b.pinned?"}
  CheckA -->|Yes| AFirst["a comes first (-1)"]
  CheckA -->|No| CheckB{"!a.pinned && b.pinned?"}
  CheckB -->|Yes| BFirst["b comes first (1)"]
  CheckB -->|No| DateDiff["diff = b.date - a.date"]
  AFirst --> End([Ordered Array])
  BFirst --> End
  DateDiff --> End
```

**Diagram sources **
- [photography/index.astro:9-16](file://src/pages/photography/index.astro#L9-L16)
- [code/index.astro:9-16](file://src/pages/code/index.astro#L9-L16)
- [life/index.astro:9-16](file://src/pages/life/index.astro#L9-L16)
- [art/index.astro:9-16](file://src/pages/art/index.astro#L9-L16)
- [rss.xml.js:16-21](file://src/pages/rss.xml.js#L16-L21)

## Performance Considerations
- **Sorting cost**: Sorting is O(n log n) over the small number of posts per collection and runs at build time, so cost is negligible. However, adding expensive operations inside `sort` would multiply by the number of comparisons.
- **Filtering cost**: `filterSrCompanions` uses a `Set` lookup keyed by `post.id` with a trimmed base identifier, making companion filtering O(n). This is applied consistently in both list indices and RSS.
- **Image handling**: `PostLayout.astro` resolves `coverImage` relative to `Astro.site` via `new URL`, which avoids path ambiguity but always executes for every post. If many posts omit `coverImage`, the fallback `/nino.jpg` short-circuits rendering.
- **RSS generation**: RSS reads all four collections and flattens them — a purely additive cost proportional to total post count. It is built once per deploy.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Zod Parse Error at Build Time
If you declare a frontmatter key that is **not** present in the collection's schema, Astro throws a Zod parse error during the build. Common triggers:

- Typo in a field name (`camrea` instead of `camera`, `teck` instead of `tech`).
- Adding a code-only field (`repo`, `tech`) inside a `life` or `art` file.
- Declaring a key in YAML but not in any `baseSchema.extend(...)` branch.

The safest workflow is to add the field to the appropriate section's `extend(...)` in [content.config.ts](file://src/content.config.ts#L15-L48) and then reference it in the consumer.

### Invalid URL in `repo`
The `repo` field uses `z.string().url()`. Values like `github.com/user/repo` without a scheme will fail validation. Always include `https://`. See [banjaluka-trees.mdx:7](file://src/content/code/banjaluka-trees.mdx#L7).

### Draft Posts Not Appearing
`draft: true` filters posts out of all list indices and the RSS feed. Remove or unset the field to publish it. Verify in the `getCollection` filter in each list index and in [rss.xml.js](file://src/pages/rss.xml.js#L4-L13).

### Pinned Items Not Ordering Correctly
The `pinned` boolean controls ordering via the `sort` comparator. If a pinned item still appears late, confirm it is literally `pinned: true` (not a string `"true"`) and that no custom `sort` overrides the default. Compare [code/index.astro:9-16](file://src/pages/code/index.astro#L9-L16) with [rss.xml.js:16-21](file://src/pages/rss.xml.js#L16-L21) — RSS ignores `pinned`.

### Unknown Prop Warning in Components
Because `PostLayout.astro` declares an interface and destructures `Astro.props`, passing an unknown field through props (e.g. a typo in a page file) raises a TypeScript error at the call site, giving compile-time safety for cross-file field names.

### Missing `section` Label
There is no `section` field in any schema. The labels `Photography`, `Code`, `Life`, `Art` are hardcoded mappings in [PostLayout.astro](file://src/layouts/PostLayout.astro#L40-L47) and in each list index. Do **not** attempt to add a `section:` key to your frontmatter — it is ignored by Zod and is not part of the data model.

**Section sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)
- [rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

## Conclusion
The frontmatter model for noni-portfolio is intentionally minimal and layered. A single base schema supplies the seven fields every post needs, and each of the four sections extends it with exactly the metadata that matters for that collection. Fields are consumed in only two places: the per-section list index (where `meta` slots describe a card at a glance) and `PostLayout.astro` (where the detail view renders richer, section-specific blocks). Because everything routes through a Zod schema, the build itself becomes a validator, catching typos, bad URLs, and mismatched keys early — even before the UI ships.