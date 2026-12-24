# Bilingual Content Model

<cite>
**Referenced Files in This Document**
- [src/utils/posts.ts](file://src/utils/posts.ts)
- [src/components/LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [src/layouts/PostLayout.astro](file://src/layouts/PostLayout.astro)
- [src/layouts/BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [src/content.config.ts](file://src/content.config.ts)
- [src/pages/art/[slug].astro](file://src/pages/art/[slug].astro)
- [src/pages/code/[slug].astro](file://src/pages/code/[slug].astro)
- [src/pages/life/[slug].astro](file://src/pages/life/[slug].astro)
- [src/pages/photography/[slug].astro](file://src/pages/photography/[slug].astro)
- [src/pages/art/index.astro](file://src/pages/art/index.astro)
- [src/pages/rss.xml.js](file://src/pages/rss.xml.js)
- [src/components/PostCard.astro](file://src/components/PostCard.astro)
- [src/content/art/flow-fields.mdx](file://src/content/art/flow-fields.mdx)
- [src/content/art/flow-fields.sr.mdx](file://src/content/art/flow-fields.sr.mdx)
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

This document describes the bilingual (English ↔ Serbian) content model used by **noni-portfolio**, an Astro-based personal portfolio site. Every English Markdown/MDX post may have a companion translation stored as a sibling file whose name ends in `.sr.mdx`. For example, `flow-fields.mdx` and `flow-fields.sr.mdx` live side-by-side in the same section folder.

The design is intentionally lightweight: no language routing URLs, no per-page JavaScript toggle logic in page files, and no separate content database. Instead, two complementary mechanisms do all the work:

- A shared deduplication utility, `filterSrCompanions()`, which prevents the Serbian sibling from being treated as a duplicate entry when listing or indexing posts.
- An inline `<script>` + `[data-lang-pref]` attribute strategy combined with `data-lang` markers on every translatable node, so that CSS alone can show/hide the Serbian or English block without injecting extra JS into each page.

Understanding these pieces is key to authoring consistent translations and diagnosing problems such as missing toggles or duplicate list entries.

## Project Structure

Bilingual content lives under `src/content/<section>/`, where `<section>` is one of `photography`, `code`, `life`, or `art`. Each section folder contains paired sibling files:

- `flow-fields.mdx` — English original.
- `flow-fields.sr.mdx` — Serbian translation.
- All other sections follow the same `*.mdx` / `*.sr.mdx` pairing convention.

The content collections are declared together in a single schema file that validates `title`, `date`, `excerpt`, optional tags/draft/pinned flags, plus per-section fields (`camera`, `location`, `tech`, `repo`, `medium`, `tools`, `coverImage`). The glob loader picks up both `.mdx` and `.sr.mdx` files, which is why the collection sees *both* variants unless explicitly filtered out by `filterSrCompanions()`.

Routing for detail pages follows a uniform pattern: `[slug].astro` pages import `getCollection`, call `getStaticPaths()` to emit routes, then eagerly load the corresponding `*.sr.mdx` companions via `import.meta.glob(...{ eager: true })` and pass the matched translation into `PostLayout`.

```mermaid
graph TB
    subgraph "Content Source"
        EN["English .mdx files"]
        SR[".sr.mdx translation files"]
    end

    subgraph "Collections"
        CFG["content.config.ts<br/>schema + glob loaders"]
    end

    subgraph "Route Builders"
        ARTSLUG["pages/art/[slug].astro"]
        CODESLUG["pages/code/[slug].astro"]
        LIFESLUG["pages/life/[slug].astro"]
        PHOTOSLUG["pages/photography/[slug].astro"]
        LIST["index pages use filterSrCompanions()"]
        RSS["rss.xml.js"]
    end

    subgraph "Rendering"
        POST["layouts/PostLayout.astro"]
        BASE["layouts/BaseLayout.astro"]
        TOGGLE["components/LanguageToggle.astro"]
        CARD["components/PostCard.astro"]
    end

    EN --> CFG
    SR --> CFG
    CFG --> ARTSLUG
    CFG --> CODESLUG
    CFG --> LIFESLUG
    CFG --> PHOTOSLUG
    CFG --> LIST
    CFG --> RSS
    ARTSLUG --> POST
    CODESLUG --> POST
    LIFESLUG --> POST
    PHOTOSLUG --> POST
    LIST --> CARD
    POST --> TOGGLE
    POST --> BASE
```

**Diagram sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/art/[slug].astro:1-41](file://src/pages/art/[slug].astro#L1-L41)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/life/[slug].astro:1-41](file://src/pages/life/[slug].astro#L1-L41)
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/pages/art/index.astro:1-47](file://src/pages/art/index.astro#L1-L47)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/art/[slug].astro:1-41](file://src/pages/art/[slug].astro#L1-L41)

## Core Components

### The sibling-file convention

A translation companion must satisfy three rules:

1. It lives next to the English file in the same section folder.
2. Its base filename matches exactly, with only the `.sr.` insertion differing (for example `flow-fields.mdx` ↔ `flow-fields.sr.mdx`).
3. Its frontmatter keys mirror the English variant so that titles, dates, and excerpts stay comparable.

Because `content.config.ts` globs `**/*.{md,mdx}` under each section, the loader indexes **both** files as distinct collection entries. Without filtering, the Serbian file would appear as a second entry with a slug ending in `.sr`, which is exactly what `filterSrCompanions()` exists to prevent.

### `filterSrCompanions()` in `src/utils/posts.ts`

`filterSrCompanions()` is a generic higher-order filter typed against `CollectionEntry<"photography" | "code" | "life" | "art">`. Its behavior is small but important:

- It builds a `Set<string>` of every post id currently present in the input array.
- For each post it computes a normalized `base` id by stripping a trailing `.sr` suffix via the regex `/\.?sr$/`.
- It keeps the post if either (a) its id already equals the base (meaning it was not a `.sr` file), or (b) the base id is **not** present in the set — i.e., the canonical form of this file does not exist, so the orphaned `.sr` file must be kept to avoid losing content.

The practical consequence: when a full pair exists, the `.sr` variant loses, leaving the English version. When only the Serbian variant exists, it is retained so nothing silently disappears.

This function is called at three join points:

| Location | Purpose |
|---|---|
| List pages (`art/index.astro`, etc.) | Ensures each post appears once in the list view |
| Detail pages (`[slug].astro`) | Guarantees a stable route for each post regardless of pairing |
| RSS generator (`rss.xml.js`) | Prevents duplicate feed entries for paired posts |

```mermaid
flowchart TD
    Start(["posts: CollectionEntry[]"]) --> BuildSet["Build Set of ids"]
    BuildSet --> Loop{"For each post"}
    Loop --> Strip["Compute base = post.id.replace(/\\.?sr$/, '')"]
    Strip --> Check{"base === post.id OR ids.has(base) is false?"}
    Check -->|"true"| Keep["Keep this post"]
    Check -->|"false"| Drop["Drop this post (.sr twin exists)"]
    Keep --> More{"More posts?"}
    Drop --> More
    More -->|"yes"| Loop
    More -->|"no"| End(["return filtered posts"])
```

**Diagram sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/pages/art/index.astro:1-47](file://src/pages/art/index.astro#L1-L47)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

### `LanguageToggle.astro`

`LanguageToggle` is a dead-simple presentation component. It accepts a single boolean prop, `hasTranslation`, and conditionally renders a button containing two `<span>` children labelled `SR` and `EN`, each carrying a `data-lang` attribute matching its target language.

- When `hasTranslation` is `false`, the button is not rendered at all — there is no empty toggle widget.
- When `hasTranslation` is `true`, the default DOM has the `SR` span visible and the `EN` span hidden via inline `style="display:none"`.

The actual swap is driven entirely by `[data-lang-pref="sr"]` CSS selectors inside `BaseLayout`; the button itself relies on those selectors plus the inherited `data-lang-pref` attribute to decide which label text to show. This means the component has **zero runtime behavior of its own**.

**Section sources**
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

### `PostLayout.astro` and the `[data-lang]` isolation strategy

`PostLayout` defines props for the primary language (English) plus optional Serbian props: `SrContent`, `srExcerpt`, and `srTitle`. It derives `hasSr = !!SrContent`, which gates every Serbian element.

Every translatable block carries a `data-lang` attribute:

| Element | Attribute | Visibility rule |
|---|---|---|
| Post title | `data-lang="en"` | Shown by default |
| Serbian title | `data-lang="sr"` | Hidden by default; shown when `hasSr` |
| Post excerpt | `data-lang="en"` | Shown by default |
| Serbian excerpt | `data-lang="sr"` | Hidden by default; shown when `hasSr` |
| Toggle button spans | `data-lang="en"` / `data-lang="sr"` | Labels switch based on preference |

`BaseLayout` ships an inline style block that reads a single document-level attribute, `data-lang-pref`. When that attribute equals `sr`, four CSS rules flip visibility using `!important`:

- `[data-lang-pref="sr"] [data-lang="en"] { display: none !important; }`
- `[data-lang-pref="sr"] [data-lang="sr"] { display: block !important; }`
- `[data-lang-pref="sr"] .lang-toggle [data-lang="en"] { display: none !important; }`
- `[data-lang-pref="sr"] .lang-toggle [data-lang="sr"] { display: inline !important; }`

Because everything is scoped by ancestor attributes rather than component-level state, **there is no per-page JS toggle handler**. The `[data-lang-pref]` attribute acts as a global configuration signal that the stylesheet consumes. The inline script in `BaseLayout` hydrates this attribute on first paint by reading `localStorage.getItem('post-lang')`, persisting the user's choice across navigations.

```mermaid
sequenceDiagram
    participant User as "Browser"
    participant Base as "BaseLayout.astro"
    participant Post as "PostLayout.astro"
    participant Toggle as "LanguageToggle.astro"

    User->>Base: HTML render
    Note over Base: Inline script runs on first paint<br/>reads localStorage['post-lang']<br/>sets data-lang-pref='sr' if needed
    Base->>Post: Render post slot with sr props
    Post->>Toggle: <LanguageToggle hasTranslation={hasSr} />
    Toggle-->>Post: Button with SR/EN spans (only if hasTranslation)
    Base->>User: Stylesheets react to data-lang-pref
    Note over Base,User: [data-lang-pref="sr"] flips visibility<br/>of every [data-lang="en"]/[data-lang="sr"] block
```

**Diagram sources**
- [src/layouts/BaseLayout.astro:116-136](file://src/layouts/BaseLayout.astro#L116-L136)
- [src/layouts/PostLayout.astro:1-35](file://src/layouts/PostLayout.astro#L1-L35)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

**Section sources**
- [src/layouts/PostLayout.astro:1-35](file://src/layouts/PostLayout.astro#L1-L35)
- [src/layouts/BaseLayout.astro:116-136](file://src/layouts/BaseLayout.astro#L116-L136)

## Architecture Overview

The flow from source file to rendered bilingual page consists of five stages: collection loading, companion deduplication, path generation, sibling resolution, and final rendering.

```mermaid
flowchart LR
    A["src/content/{section}/*.mdx<br/>and *.sr.mdx"] --> B["content.config.ts<br/>glob + zod schema"]
    B --> C["getStaticPaths()<br/>getCollection(section)"]
    C --> D["filterSrCompanions(posts)<br/>deduplicate .sr twins"]
    D --> E["import.meta.glob('./**/*.sr.mdx',<br/>{ eager: true })"]
    E --> F["Match srData by baseId<br/>strip '.sr' from post.id"]
    F --> G["Pass SrContent / srExcerpt / srTitle<br/>to PostLayout"]
    G --> H["PostLayout emits data-lang blocks<br/>BaseLayout applies data-lang-pref CSS"]
```

**Diagram sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/art/[slug].astro:1-41](file://src/pages/art/[slug].astro#L1-L41)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

## Detailed Component Analysis

### Companion resolution in detail pages

All four section `[slug].astro` pages share identical structure. They:

1. Import `getCollection` and `render` from `astro:content`, `PostLayout`, and `filterSrCompanions`.
2. Eagerly register the section's `.sr.mdx` modules with `import.meta.glob`.
3. In `getStaticPaths()`, fetch non-draft posts through the collection, run them through `filterSrCompanions()`, and map each entry to `{ params: { slug }, props: { post } }`. The slug is the full file id, including the `.sr` suffix when applicable.
4. After rendering the primary content, derive `baseId` by stripping `.sr` with the same regex used elsewhere, then search the eagerly-loaded module keys for one ending in `/${baseId}.sr.mdx`.
5. If found, read `default` as `SrContent` and pull `frontmatter.excerpt` and `frontmatter.title` into `srExcerpt` and `srTitle`.
6. Forward all English props plus the three Serbian props down into `PostLayout`.

Because the slug retains the `.sr` suffix, the routed URL for a Serbian-only post naturally differs from its English twin — a deliberate property that lets search engines and link consumers distinguish variants.

```mermaid
classDiagram
    class ArtSlugPage {
        +srModules
        +getStaticPaths()
        +PostLayout(...)
    }
    class CodeSlugPage {
        +srModules
        +getStaticPaths()
        +PostLayout(...)
    }
    class LifeSlugPage {
        +srModules
        +getStaticPaths()
        +PostLayout(...)
    }
    class PhotographySlugPage {
        +srModules
        +getStaticPaths()
        +PostLayout(...)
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
    }
    class LanguageToggle {
        +boolean hasTranslation
    }
    ArtSlugPage --> PostLayout : "props"
    CodeSlugPage --> PostLayout : "props"
    LifeSlugPage --> PostLayout : "props"
    PhotographySlugPage --> PostLayout : "props"
    PostLayout --> LanguageToggle : "hasTranslation=hasSr"
```

**Diagram sources**
- [src/pages/art/[slug].astro:1-41](file://src/pages/art/[slug].astro#L1-L41)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/life/[slug].astro:1-41](file://src/pages/life/[slug].astro#L1-L41)
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/layouts/PostLayout.astro:1-35](file://src/layouts/PostLayout.astro#L1-L35)

**Section sources**
- [src/pages/art/[slug].astro:1-41](file://src/pages/art/[slug].astro#L1-L41)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/life/[slug].astro:1-41](file://src/pages/life/[slug].astro#L1-L41)
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)

### Concrete paired-example: `flow-fields.mdx` and `flow-fields.sr.mdx`

`flow-fields.mdx` provides the canonical English entry for a generative art piece about Perlin-noise-driven particles. Its frontmatter sets a human-readable title, a date, an excerpt, and `tags` — notably that the `tags` array uses `flow-fields` as a lowercase identifier.

`flow-fields.sr.mdx` mirrors the frontmatter shape:

- `title` is translated while `date`, `tags`, `tools`, and `medium` remain parallel.
- The body is a full translation of the article, preserving code blocks verbatim and matching heading structure.

Both files coexist in `src/content/art/`. When `PostLayout` receives `SrContent` from the matched `.sr.mdx`, `hasSr` becomes truthy, so the Serbian `<h1>` and `<p>` blocks become reachable. `LanguageToggle` also mounts because `hasSr` is truthy.

| Field | English (`flow-fields.mdx`) | Serbian (`flow-fields.sr.mdx`) |
|---|---|---|
| `title` | Flow Fields and Why I Can't Stop Making Them | Polja strujanja i zašto ne mogu prestati da ih pravim |
| `date` | 2026-03-28 | 2026-03-28 |
| `excerpt` | Perlin noise, a canvas element... | Perlinov šum, element platna... |
| `medium` | Generative / Digital | Generativna / Digitalna |
| `tools` | p5.js, JavaScript, Canvas API | p5.js, JavaScript, Canvas API |
| `tags` | generative, flow-fields, creative-coding | generative, flow-fields, creative-coding |

```mermaid
flowchart TD
    A["flow-fields.mdx"] -- "paired sibling" --> B["flow-fields.sr.mdx"]
    A --> C["collection index (two entries)"]
    B --> C
    C --> D["filterSrCompanions() drops B"]
    D --> E["[slug].astro getStaticPaths emits /art/flow-fields.sr"]
    E --> F["eager srModules resolved"]
    F --> G["SrContent passed to PostLayout"]
    G --> H["hasSr = true → SR block reachable"]
    G --> I["LanguageToggle mounted with SR/EN labels"]
```

**Diagram sources**
- [src/content/art/flow-fields.mdx:1-10](file://src/content/art/flow-fields.mdx#L1-L10)
- [src/content/art/flow-fields.sr.mdx:1-10](file://src/content/art/flow-fields.sr.mdx#L1-L10)
- [src/pages/art/[slug].astro:20-27](file://src/pages/art/[slug].astro#L20-L27)

**Section sources**
- [src/content/art/flow-fields.mdx:1-72](file://src/content/art/flow-fields.mdx#L1-L72)
- [src/content/art/flow-fields.sr.mdx:1-72](file://src/content/art/flow-fields.sr.mdx#L1-L72)

### Cross-language authoring guidelines

To keep translations usable across list views, detail pages, and the RSS feed, adhere to these practices derived directly from the implementation:

- **Mirror frontmatter keys.** Both variants should declare `title`, `date`, and `excerpt` using the same field names. `PostLayout` reads exactly these three from `post.data` and expects `srTitle` / `srExcerpt` from the companion's `frontmatter`.
- **Keep `date` aligned.** Since lists sort by `b.data.date.valueOf() - a.data.date.valueOf()`, mismatched dates reorder pairs relative to each other and shift their position in feeds.
- **Keep `tags` aligned.** Tags feed structured-data keywords and are surfaced uniformly; divergent tag sets break cross-language tag pages and indexing consistency.
- **Avoid structural divergence.** Headings, code fences, and image references should map 1:1. Because the renderer simply substitutes the companion's `Content`, unmatched headings or links will appear differently across languages even though they refer to the same post.
- **Preserve machine-readable values.** `tools`, `tech`, `tags`, `camera`, `location`, `medium` should carry the same identifiers (e.g., `"p5.js"`, `"flow-fields"`) in both variants, with only human-facing labels localized.
- **Validate both variants before committing.** `content.config.ts` enforces `z.coerce.date()` on `date`; a malformed date in either variant will cause collection loading to fail at build time.

### Common issues and resolutions

| Symptom | Likely cause | Resolution |
|---|---|---|
| Toggle button never appears on a detail page | `SrContent` is falsy, so `hasSr` is `false` | Verify the `.sr.mdx` sibling exists and is non-draft; confirm the match `Object.keys(srModules).find(k => k.endsWith(\`/${baseId}.sr.mdx\`))` succeeds |
| Duplicate slug or duplicated row in a list view | `filterSrCompanions()` not applied to the dataset | Ensure every list/page pipeline calls `filterSrCompanions(getCollection(...))` — currently used by list pages and `rss.xml.js` |
| Serbian-only post vanishes entirely | Pairing logic treats `.sr` as a duplicate even when the twin is missing | The `ids.has(base)` fallback retains the orphan; if it still drops, check that the English file's basename matches exactly (case-sensitive) |
| Translation shows but the button says the wrong thing | `data-lang-pref` not persisted or missing from storage | The inline script writes `post-lang` to `localStorage` and sets `data-lang-pref` accordingly — clear storage or verify the inline script scope |
| Mismatched `title`/`excerpt` between variants | Author changed one but not the other | `PostLayout` reads the English `title`/`excerpt` separately from `srTitle`/`srExcerpt`; update both to keep SEO and previews consistent |
| Build fails due to invalid frontmatter | Zod validation rejected a field | Inspect the offending file's frontmatter against `content.config.ts` base schema and the section-specific schema |

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [src/layouts/BaseLayout.astro:116-136](file://src/layouts/BaseLayout.astro#L116-L136)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Dependency Analysis

The following diagram maps module-to-module dependencies across the bilingual pipeline.

```mermaid
graph LR
    CONTENT["content.config.ts"]
    UTILS["utils/posts.ts"]
    ARTPAGE["pages/art/[slug].astro"]
    CODEPAGE["pages/code/[slug].astro"]
    LIFEPAGE["pages/life/[slug].astro"]
    PHOTOPAGE["pages/photography/[slug].astro"]
    LISTS["pages/*/index.astro"]
    RSS["pages/rss.xml.js"]
    POST["layouts/PostLayout.astro"]
    BASE["layouts/BaseLayout.astro"]
    TOGGLE["components/LanguageToggle.astro"]
    CARD["components/PostCard.astro"]

    CONTENT --> ARTPAGE
    CONTENT --> CODEPAGE
    CONTENT --> LIFEPAGE
    CONTENT --> PHOTOPAGE
    UTILS --> ARTPAGE
    UTILS --> CODEPAGE
    UTILS --> LIFEPAGE
    UTILS --> PHOTOPAGE
    UTILS --> LISTS
    UTILS --> RSS
    ARTPAGE --> POST
    CODEPAGE --> POST
    LIFEPAGE --> POST
    PHOTOPAGE --> POST
    POST --> BASE
    POST --> TOGGLE
    LISTS --> CARD
```

**Diagram sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/pages/art/[slug].astro:1-41](file://src/pages/art/[slug].astro#L1-L41)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

Key coupling observations:

- `filterSrCompanions()` is the single source of truth for removing `.sr` duplicates. Any new list-style consumer must reuse it rather than re-implement the stripping logic.
- Sibling resolution in each `[slug].astro` repeats the exact `baseId.replace(/\.?sr$/, "")` and `endsWith(...)`-suffix lookup, which is fine for four pages but worth consolidating if more sections are added.
- `PostLayout` depends on `BaseLayout` for the `[data-lang-pref]` injection mechanism; moving the inline script out of `BaseLayout` would break the CSS scoping contract.
- `LanguageToggle` depends on neither layout nor utility — it is fully self-contained, which makes it trivially testable and reusable.

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/components/PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)

## Performance Considerations

The bilingual approach trades a modest increase in bundle size for zero client-side routing overhead:

- **Eager loading of `.sr.mdx`** — each `[slug].astro` registers its section's translations with `import.meta.glob({ eager: true })`. At build time this turns every companion file into a static object keyed by path, so sibling lookup is an `Object.keys().find()` on a precomputed map with O(n) scan. Given the current number of posts per section (roughly a dozen), the cost is negligible.
- **No per-page toggle logic** — the entire language swap is driven by `[data-lang-pref]` CSS selectors evaluated once at paint, followed by a handful of inline `display` declarations. No event listeners, no re-renders, no React/Astro hydration of the swap.
- **List views render once** — `filterSrCompanions()` runs once per request during static generation; RSS building iterates four collections and sorts a merged array, both at build time.
- **Memory footprint** — every `.sr.mdx` contributes one extra module object to the graph. If the portfolio grows substantially, converting `eager: true` to lazy globbing (loading the companion only when the route matches) would reduce initial bundle size at the cost of one async lookup per detail page.

## Troubleshooting Guide

### Checklist for a working translation pair

1. Confirm the sibling filename: `flow-fields.mdx` and `flow-fields.sr.mdx` must differ only by the inserted `.sr.` segment.
2. Confirm both files are placed under the correct section directory that matches their route (`art/`, `code/`, `life/`, `photography/`).
3. Confirm `draft` is not set to `true` on either file, otherwise the collection filter rejects it.
4. Validate frontmatter keys — `title`, `date`, and `excerpt` must exist in both variants for full behavior.
5. Rebuild after changes; Astro caches collection results during development until the source files change.

### Where errors surface

- **Validation failures** originate in `content.config.ts` via `astro/zod` — a bad `date` or unexpected field type aborts collection parsing.
- **Silent absence** occurs when `srModules` finds no matching key; in that case `SrContent`, `srExcerpt`, and `srTitle` are all undefined, making `hasSr` falsy. Investigate by logging `Object.keys(srModules)` during development.
- **Duplicate rows** appear only when a developer adds a third-party or manual `getCollection()` call that bypasses `filterSrCompanions()`. Audit new list-style queries.

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/art/[slug].astro:20-33](file://src/pages/art/[slug].astro#L20-L33)

## Conclusion

The noni-portfolio bilingual system is built on three simple, composable ideas:

1. **Sibling files** as the translation boundary, discovered by naming convention and resolved by basename normalization.
2. **One pure utility**, `filterSrCompanions()`, that removes unintentional duplicates while guarding against orphaned translations.
3. **An attribute-driven CSS isolation** (`[data-lang-pref]` + `data-lang`) that eliminates the need for per-page toggle scripts, keeping the client bundle lean and the UX instant.

Authoring a translation is therefore reduced to mirroring frontmatter fields alongside the English counterpart, relying on the pipeline to wire up routing, deduplication, and the language toggle automatically.

## Appendices

### A. File inventory of paired examples by section

| Section | English files | Serbian counterparts |
|---|---|---|
| `art` | `flow-fields.mdx`, `making-things-not-useful.mdx` | `flow-fields.sr.mdx`, `making-things-not-useful.sr.mdx` |
| `code` | `banjaluka-trees.mdx`, `breathwork-app.mdx`, `electricity-app.mdx`, `medtrak.mdx`, `obsidian-tts-plugin.mdx`, `self-hosted-ai-gateway.mdx`, `termux-development-environment.mdx` | `banjaluka-trees.sr.mdx`, `breathwork-app.sr.mdx`, `electricity-app.sr.mdx`, `medtrak.sr.mdx`, `obsidian-tts-plugin.sr.mdx`, `self-hosted-ai-gateway.sr.mdx`, `termux-development-environment.sr.mdx` |
| `life` | `adriatic-sea.mdx`, `ads-b-radio-sunday-mornings.mdx`, `camera-death.mdx`, `charlie.mdx`, `day-my-spine-got-broken.mdx`, `playing-bass-badly.mdx`, `pohlepa.mdx`, `story-of-my-best-friend.mdx`, `why-humans-bury-their-dead-homo-naledi.mdx`, `zavrsna-riječ.mdx` | Corresponding `*.sr.mdx` siblings |
| `photography` | `golden-hour-vrbas.mdx`, `shooting-full-frame-2026.mdx`, `summer-2026.mdx` | `golden-hour-vrbas.sr.mdx`, `shooting-full-frame-2026.sr.mdx`, `summer-2026.sr.mdx` |

### B. Quick reference of relevant props and attributes

| Name | Type | Consumed by | Notes |
|---|---|---|---|
| `hasTranslation` | `boolean` | `LanguageToggle.astro` | Controls whether the toggle button renders |
| `SrContent` | `any` | `PostLayout.astro` | Matched `.sr.mdx` default export; truthy enables `hasSr` |
| `srExcerpt` | `string` | `PostLayout.astro` | Serbian excerpt rendered under `[data-lang="sr"]` |
| `srTitle` | `string` | `PostLayout.astro` | Serbian title rendered under `[data-lang="sr"]` |
| `data-lang-pref` | string attr | `BaseLayout.astro` | Global CSS key for showing/hiding blocks |
| `data-lang` | string attr | `PostLayout.astro` | Per-block selector target (`en` or `sr`) |

**Section sources**
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [src/layouts/PostLayout.astro:1-35](file://src/layouts/PostLayout.astro#L1-L35)
- [src/layouts/BaseLayout.astro:116-136](file://src/layouts/BaseLayout.astro#L116-L136)