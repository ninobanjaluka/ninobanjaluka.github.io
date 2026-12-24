# Zod Schema Registry (src/content.config.ts)

<cite>
**Referenced Files in This Document **
- [content.config.ts](file://src/content.config.ts)
- [posts.ts](file://src/utils/posts.ts)
- [astro.config.mjs](file://astro.config.mjs)
- [package.json](file://package.json)
- [golden-hour-vrbas.mdx](file://src/content/photography/golden-hour-vrbas.mdx)
- [golden-hour-vrbas.sr.mdx](file://src/content/photography/golden-hour-vrbas.sr.mdx)
- [banjaluka-trees.mdx](file://src/content/code/banjaluka-trees.mdx)
- [story-of-my-best-friend.mdx](file://src/content/life/story-of-my-best-friend.mdx)
- [making-things-not-useful.mdx](file://src/content/art/making-things-not-useful.mdx)
- [code/index.astro](file://src/pages/code/index.astro)
- [photography/index.astro](file://src/pages/photography/index.astro)
- [code/[slug].astro](file://src/pages/code/[slug].astro)
- [tags/[tag].astro](file://src/pages/tags/[tag].astro)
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

## Introduction

`src/content.config.ts` is the central contract of the noni-portfolio project. It is the single place where every piece of content — photography, code, life, and art — is declared, discovered, validated, and typed. Astro's Content Layer uses this file at **build time** to scan Markdown/MDX files, parse their YAML frontmatter through a Zod schema, and produce strongly-typed `CollectionEntry` objects that pages across the site consume via `getCollection(...)`.

Think of it as a passport office for content: each MDX file must present a frontmatter document that matches its assigned "form" (schema), or the build refuses to issue it a page. This design trades a moment of developer friction during authoring for a lifetime of correctness — no runtime nulls, no surprise type errors inside components, and no broken tags pages.

The registry has five logical parts, all inside one small file:

1. A shared **base schema** describing fields every entry shares.
2. Four **collection definitions** (`photography`, `code`, `life`, `art`), each pairing a `glob` loader with an extended schema.
3. A single **exported `collections` object** bundling all four collections.
4. The import surface consumed by pages via `import { getCollection } from 'astro:content'`.
5. A supporting type union in `src/utils/posts.ts` that constrains which collections generic utilities may operate on.

This document explains each part, walks through real frontmatter examples, and documents how validation failures surface during `npm run build`.

**Section sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Project Structure

Content lives under `src/content/`, one directory per section. Each section contains `.md` and `.mdx` files (the primary language) plus optional `.sr.mdx` mirrors containing translated variants used by the tag index and slug pages. The registry maps each collection to its folder through the `glob` loader pattern.

```mermaid
graph TB
    subgraph "Registry"
        CC["src/content.config.ts<br/>defineCollection + baseSchema"]
    end

    subgraph "Content Folders"
        P["src/content/photography/*.mdx<br/>+ camera / location"]
        C["src/content/code/*.mdx<br/>+ tech / repo"]
        L["src/content/life/*.mdx<br/>+ camera / location"]
        A["src/content/art/*.mdx<br/>+ medium / tools"]
    end

    subgraph "Consumers"
        PG["src/pages/**/*.<br/>astro"]
        RSS["src/pages/rss.xml.js"]
        TAGS["src/pages/tags/[tag].astro"]
        UTIL["src/utils/posts.ts"]
    end

    CC --> P
    CC --> C
    CC --> L
    CC --> A
    PG --> CC
    RSS --> CC
    TAGS --> CC
    UTIL --> CC
```

**Diagram sources **
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [code/index.astro:1-10](file://src/pages/code/index.astro#L1-L10)
- [rss.xml.js:1-20](file://src/pages/rss.xml.js#L1-L20)
- [tags/[tag].astro:1-20](file://src/pages/tags/[tag].astro#L1-L20)

**Section sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Core Components

### The Base Schema

Every content entry must satisfy `baseSchema` before any per-section extension is applied. It is defined once and reused by all four collections through `.extend()`.

| Field | Type | Required | Default | Purpose |
| --- | --- | --- | --- | --- |
| `title` | `string` | Yes | — | Display title rendered in headers, cards, and RSS. |
| `date` | `Date` | Yes | — | Sort key; coerced from string or number via `z.coerce.date()`. |
| `excerpt` | `string` | Yes | — | Short summary shown on list pages. |
| `tags` | `string[]` | No | — | Array of tag strings for filtering. |
| `draft` | `boolean` | No | `false` | Marks entries hidden from public lists. |
| `pinned` | `boolean` | No | `false` | Promotes pinned entries above others in sort order. |
| `coverImage` | `string` | No | — | Path to a cover image asset. |

Note that `camera` and `location` appear in both `photography` and `life` as `optional()` overrides. Because they are not present on `baseSchema`, the override is effectively redundant for typing purposes — but it makes the intent explicit and allows future overrides (e.g., a different default or stricter constraint) without changing the base.

**Section sources**
- [content.config.ts:5-12](file://src/content.config.ts#L5-L12)
- [content.config.ts:14-22](file://src/content.config.ts#L14-L22)
- [content.config.ts:24-32](file://src/content.config.ts#L24-L32)

### Per-Section Extensions

Each collection extends the base schema with its own domain fields.

| Collection | Loader Base | Added Fields |
| --- | --- | --- |
| `photography` | `./src/content/photography` | `camera`, `location`, `coverImage` |
| `code` | `./src/content/code` | `tech`, `repo`, `coverImage` |
| `life` | `./src/content/life` | `camera`, `location` |
| `art` | `./src/content/art` | `medium`, `tools` |

The `code` collection is the only one that adds URL validation (`repo: z.string().url().optional()`), meaning an invalid URL will fail validation rather than producing a silently broken link.

**Section sources**
- [content.config.ts:14-45](file://src/content.config.ts#L14-L45)

### The Exported Collections Object

The final line exports a single object aggregating the four collections:

- [content.config.ts:47-48](file://src/content.config.ts#L47-L48)

Pages never import `baseSchema`; they import `getCollection` from `astro:content` and pass the collection name string. The exported `collections` object exists so that consumers who want a centralized registry (for example, iterating over all collections) can do so, while pages rely on Astro's own resolution.

**Section sources**
- [content.config.ts:47-48](file://src/content.config.ts#L47-L48)

### The Generic Constraint in posts.ts

`filterSrCompanions` in `src/utils/posts.ts` declares a generic parameter constrained to `T extends CollectionEntry<'photography' | 'code' | 'life' | 'art'>`. This ensures the companion-filtering helper only ever operates on known collections. Any new collection must be added to this union, otherwise TypeScript will refuse to accept posts from it.

**Section sources**
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

## Architecture Overview

The content pipeline flows from source files through the registry into typed pages. Validation happens exclusively during the Astro build phase.

```mermaid
flowchart TD
    Start(["npm run build"]) --> Glob["glob() scans *.md / *.mdx per collection"]
    Glob --> Parse["YAML frontmatter parsed per file"]
    Parse --> Zod["Zod validates against baseSchema + per-section extensions"]
    Zod --> Valid{"Validation passes?"}
    Valid -->|"No"| Fail["Build fails with schema error"]
    Valid -->|"Yes"| Entries["Typed CollectionEntry[] produced"]
    Entries --> Pages["getCollection(name) consumed by pages"]
    Pages --> Render["SSR/static rendering into HTML"]
    Fail --> End(["Exit with non-zero status"])
    Render --> End(["Exit 0"])
```

**Diagram sources **
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [package.json:1-21](file://package.json#L1-L21)

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [package.json:1-21](file://package.json#L1-L21)

## Detailed Component Analysis

### How defineCollection Registers Each Section

Each call to `defineCollection` performs two jobs:

1. **Loader registration** — `glob({ pattern: '**/*.{md,mdx}', base: './src/content/<section>' })` tells Astro where to find content and which filenames match. The wildcard pattern accepts both `.md` and `.mdx`, which is why `.sr.mdx` translations are also picked up.
2. **Schema binding** — the `schema` option attaches the Zod schema that every matched file must validate against.

The four registrations are:

- [content.config.ts:14-18](file://src/content.config.ts#L14-L18) — `photography`
- [content.config.ts:20-25](file://src/content.config.ts#L20-L25) — `code`
- [content.config.ts:27-31](file://src/content.config.ts#L27-L31) — `life`
- [content.config.ts:33-38](file://src/content.config.ts#L33-L38) — `art`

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
    class CodeSchema {
        +string[] tech
        +string url repo
        +string coverImage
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

**Diagram sources **
- [content.config.ts:5-45](file://src/content.config.ts#L5-L45)

**Section sources**
- [content.config.ts:14-45](file://src/content.config.ts#L14-L45)

### z.coerce.date() versus z.date()

`date: z.coerce.date()` is deliberately lenient. It accepts:

- ISO date strings such as `"2026-06-16"`
- Raw numeric timestamps such as `2018-08-21`
- Already-valid `Date` objects

Plain `z.date()` would reject the ISO string entirely and throw a validation error, forcing authors to write JavaScript-style `Date` literals in YAML (which is not valid YAML). Coercion keeps frontmatter human-readable while still delivering a true `Date` at runtime. The trade-off is that a malformed date string still triggers a coercion failure during build — but the error message is clearer because Zod reports exactly which field failed.

**Section sources**
- [content.config.ts:6](file://src/content.config.ts#L6)
- [story-of-my-best-friend.mdx:1-6](file://src/content/life/story-of-my-best-friend.mdx#L1-L6)

### Real Frontmatter Walkthroughs

#### Photography — golden-hour-vrbas.mdx

The entry demonstrates the photographer-specific pair `camera` and `location`, plus standard base fields:

- [golden-hour-vrbas.mdx:1-9](file://src/content/photography/golden-hour-vrbas.mdx#L1-L9)

The `.sr.mdx` mirror carries the same structure with Serbian text and identical field names, proving the schema is language-agnostic:

- [golden-hour-vrbas.sr.mdx:1-7](file://src/content/photography/golden-hour-vrbas.sr.mdx#L1-L7)

#### Code — banjaluka-trees.mdx

The code entry includes `tech` (not present in this file's frontmatter but valid via `optional()`) and a `repo` URL:

- [banjaluka-trees.mdx:1-9](file://src/content/code/banjaluka-trees.mdx#L1-L9)

The `repo` value is validated against `z.string().url()`, so any malformed URL here would break the build.

#### Life — story-of-my-best-friend.mdx

A life entry pairs `camera` and `location` alongside the standard fields, mirroring the photography contract:

- [story-of-my-best-friend.mdx:1-7](file://src/content/life/story-of-my-best-friend.mdx#L1-L7)

Notably, the `date` here is written as a quoted string `"2026-06-16"`, demonstrating that `z.coerce.date()` handles quoted dates gracefully.

#### Art — making-things-not-useful.mdx

The art entry declares `medium` (a single string) and `tools` (an array of strings):

- [making-things-not-useful.mdx:1-8](file://src/content/art/making-things-not-useful.mdx#L1-L8)

Both are optional, so a minimal art entry only needs the base fields.

**Section sources**
- [golden-hour-vrbas.mdx:1-9](file://src/content/photography/golden-hour-vrbas.mdx#L1-L9)
- [golden-hour-vrbas.sr.mdx:1-7](file://src/content/photography/golden-hour-vrbas.sr.mdx#L1-L7)
- [banjaluka-trees.mdx:1-9](file://src/content/code/banjaluka-trees.mdx#L1-L9)
- [story-of-my-best-friend.mdx:1-7](file://src/content/life/story-of-my-best-friend.mdx#L1-L7)
- [making-things-not-useful.mdx:1-8](file://src/content/art/making-things-not-useful.mdx#L1-L8)

### Consuming Collections from Pages

Pages import `getCollection` directly from `astro:content` and request a collection by name. Examples across the codebase:

- List page querying a filtered collection and sorting by `pinned` then `date`:
  - [code/index.astro:1-10](file://src/pages/code/index.astro#L1-L10)
  - [photography/index.astro:1-10](file://src/pages/photography/index.astro#L1-L10)
- Dynamic slug page generating static paths and rendering content:
  - [code/[slug].astro:1-12](file://src/pages/code/[slug].astro#L1-L12)
- Tag index aggregating all four collections in parallel:
  - [tags/[tag].astro:1-12](file://src/pages/tags/[tag].astro#L1-L12)
- RSS feed gathering all collections together:
  - [rss.xml.js:1-15](file://src/pages/rss.xml.js#L1-L15)

None of these import the local `collections` object; they rely on Astro's internal resolution using the collection name string. The exported object is the stable public surface for programmatic iteration.

**Section sources**
- [code/index.astro:1-10](file://src/pages/code/index.astro#L1-L10)
- [photography/index.astro:1-10](file://src/pages/photography/index.astro#L1-L10)
- [code/[slug].astro:1-12](file://src/pages/code/[slug].astro#L1-L12)
- [tags/[tag].astro:1-12](file://src/pages/tags/[tag].astro#L1-L12)
- [rss.xml.js:1-15](file://src/pages/rss.xml.js#L1-L15)

### Step-by-Step: Adding a New Collection

To add a new content section (for example, `podcasts`), follow these exact steps:

1. **Create the content folder.** Create `src/content/podcasts/` and populate it with `.mdx` files. Each file's frontmatter must include at minimum `title`, `date`, and `excerpt`.
2. **Extend or create a schema.** In `src/content.config.ts`, extend `baseSchema` with your domain fields:
   - [content.config.ts:5-12](file://src/content.config.ts#L5-L12)
   - Use `.optional()` for anything not always present; use `z.array(z.string()).optional()` for lists like `tags`.
3. **Register the collection.** Add a `defineCollection` block using the same glob shape:
   - [content.config.ts:14-18](file://src/content.config.ts#L14-L18)
4. **Add it to the export.** Include the new variable in the `collections` object:
   - [content.config.ts:47-48](file://src/content.config.ts#L47-L48)
5. **Update the type union in posts.ts.** Add the new collection name to the `CollectionEntry<...>` generic constraint:
   - [posts.ts:3-10](file://src/utils/posts.ts#L3-L10)
6. **Wire up pages.** Import `getCollection('podcasts')` in your list and detail pages, and update `tags/[tag].astro` and `rss.xml.js` if you want the collection included in aggregations.
7. **Rebuild.** Run `npm run build` to trigger schema validation and verify everything passes.

```mermaid
flowchart TD
    Step1["1. Create src/content/podcasts/"] --> Step2["2. Extend baseSchema with fields"]
    Step2 --> Step3["3. Add defineCollection block"]
    Step3 --> Step4["4. Add to exported collections object"]
    Step4 --> Step5["5. Update CollectionEntry union in posts.ts"]
    Step5 --> Step6["6. Wire up pages and aggregations"]
    Step6 --> Build["7. npm run build"]
    Build --> Pass{"Validation passes?"}
    Pass -->|"Yes"| Done(["New collection live"])
    Pass -->|"No"| Fix["Fix frontmatter/schema"]
    Fix --> Build
```

[No sources needed since this diagram shows conceptual workflow, not actual code structure]

## Dependency Analysis

The registry is a leaf configuration module: it imports nothing from within the project, only from Astro and Zod. Consumers depend on it indirectly through Astro's content layer.

```mermaid
graph LR
    Config["src/content.config.ts"] --> AstroContent["astro:content"]
    Config --> Glob["astro/loaders (glob)"]
    Config --> Zod["astro/zod (z)"]
    Config -.->|types only| Utils["src/utils/posts.ts"]
    Pages["src/pages/**/*"] -->|"getCollection()"| AstroContent
    Pages -->|"filterSrCompanions()"| Utils
    Aggregators["rss.xml.js", "tags/[tag].astro"] -->|"getCollection()"| AstroContent
```

**Diagram sources **
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [rss.xml.js:1-15](file://src/pages/rss.xml.js#L1-L15)
- [tags/[tag].astro:1-12](file://src/pages/tags/[tag].astro#L1-L12)

There are no circular dependencies. The only coupling between the registry and the rest of the app is through TypeScript types — `CollectionEntry<'photography' | 'code' | 'life' | 'art'>` in `posts.ts` — which acts as the version boundary when adding a collection.

**Section sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

## Performance Considerations

Validation cost is proportional to the number of content files, since every file is loaded and validated during the build. Key characteristics:

- **Load-time dominated**: `glob` resolves all matching paths eagerly during the build. With dozens of files across four sections, this is typically negligible but does grow linearly with file count.
- **No runtime overhead**: Validation happens at build time, so generated pages carry zero schema-checking cost. This is the core performance win over runtime parsing.
- **Optional fields reduce payload size**: Using `.optional()` avoids unnecessary transformation work for missing fields.
- **Coercion is cheap**: `z.coerce.date()` performs a single conversion per file; it does not re-parse the entire AST.

Because validation is build-time, there is no user-facing latency impact. The main optimization opportunity is keeping frontmatter lean — only the fields actually read by templates need to be declared, since declaring unused optional fields is harmless but adds noise.

**Section sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Troubleshooting Guide

All validation errors surface during `npm run build`, preventing broken pages from being published. Common issues and their likely causes:

### Missing required fields

If a file lacks `title`, `date`, or `excerpt`, the build fails. Zod reports the exact path of the failing field. Check the frontmatter of the offending file and ensure the three mandatory keys are present.

### Wrong types on existing fields

Assigning a boolean to `title` or an array to `excerpt` produces a type-mismatch error. Verify the frontmatter value matches the declared type in the schema. For example, `tags` must be an array of strings, not a single string.

### Invalid URL on `repo`

Because `code` declares `repo: z.string().url().optional()`, a malformed URL such as a relative path without a protocol breaks the build. Ensure the value is a fully-qualified URL when present, or omit the field entirely.

- [banjaluka-trees.mdx:7](file://src/content/code/banjaluka-trees.mdx#L7)

### Dates that fail coercion

`z.coerce.date()` accepts ISO strings and numbers but rejects formats it cannot interpret. If `date` is written as an unparseable string or an unsupported format, the build reports a coercion failure on `data.date`. Prefer the ISO format `"YYYY-MM-DD"`.

### Stray frontmatter keys not declared in any schema

Zod is strict by default: unknown keys in frontmatter cause validation to fail. This is intentional — it catches typos such as `tagss` instead of `tags` early. Remove or rename the stray key to match the registered schema.

### Type errors caused by a new collection not in the union

After adding a collection, TypeScript will flag `filterSrCompanions(posts)` if the new collection name is absent from the `CollectionEntry<...>` union. Update the union in `posts.ts` to resolve the error.

- [posts.ts:3-10](file://src/utils/posts.ts#L3-L10)

```mermaid
flowchart TD
    Build(["npm run build"]) --> Validate["Zod validation"]
    Validate --> ErrType{"Error kind?"}
    ErrType -->|"Missing required key"| FixKeys["Add missing title/date/excerpt"]
    ErrType -->|"Wrong type"| FixTypes["Match value to declared type"]
    ErrType -->|"Invalid repo URL"| FixUrl["Supply a valid URL or remove field"]
    ErrType -->|"Date coercion fails"| FixDate["Use ISO YYYY-MM-DD string"]
    ErrType -->|"Unknown key"| FixKeys["Remove undeclared stray key"]
    ErrType -->|"Generic union error"| FixUnion["Add collection name to posts.ts union"]
    FixKeys --> Rebuild(["Rebuild"])
    FixTypes --> Rebuild
    FixUrl --> Rebuild
    FixDate --> Rebuild
    FixUnion --> Rebuild
    Rebuild --> Success(["Build succeeds"])
```

[No sources needed since this diagram shows conceptual workflow, not actual code structure]

**Section sources**
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [banjaluka-trees.mdx:1-9](file://src/content/code/banjaluka-trees.mdx#L1-L9)
- [story-of-my-best-friend.mdx:1-7](file://src/content/life/story-of-my-best-friend.mdx#L1-L7)

## Conclusion

`src/content.config.ts` is a compact but foundational module. Through a single base schema, four targeted extensions, and one exported object, it enforces a consistent, type-safe contract across every content section in the portfolio. The `z.coerce.date()` choice prioritizes authoring ergonomics without sacrificing correctness, and the build-time-only validation guarantees that malformed frontmatter — missing fields, wrong types, bad URLs, unrecognized keys — fails loudly during `npm run build` rather than leaking into production pages.

The two places that must change when the data model evolves are `src/content.config.ts` (add the collection definition and update the `collections` export) and `src/utils/posts.ts` (update the `CollectionEntry` type union). Keeping these two boundaries consistent preserves the strong typing that makes the rest of the application safe to modify.