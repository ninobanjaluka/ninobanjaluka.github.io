# filterSrCompanions() Deduplication Helper

<cite>
**Referenced Files in This Document **
- [src/utils/posts.ts](file://src/utils/posts.ts)
- [src/content.config.ts](file://src/content.config.ts)
- [src/pages/index.astro](file://src/pages/index.astro)
- [src/pages/rss.xml.js](file://src/pages/rss.xml.js)
- [src/pages/photography/[slug].astro](file://src/pages/photography/[slug].astro)
- [src/pages/code/[slug].astro](file://src/pages/code/[slug].astro)
- [src/pages/photography/index.astro](file://src/pages/photography/index.astro)
- [src/pages/code/index.astro](file://src/pages/code/index.astro)
- [src/pages/life/index.astro](file://src/pages/life/index.astro)
- [src/pages/art/index.astro](file://src/pages/art/index.astro)
- [src/pages/tags/[tag].astro](file://src/pages/tags/[tag].astro)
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

`filterSrCompanions()` is a small but essential deduplication helper exported from `src/utils/posts.ts`. Its responsibility is to guarantee that every post appears at most once in lists, routes, and feeds — even when Astro's content loader discovers both the default English `.mdx` file and its Serbian translation `<name>.sr.mdx` for the same logical slug.

The helper takes an array of Astro collection entries typed as `CollectionEntry<"photography" | "code" | "life" | "art">` and returns a filtered array of the same type. It builds an in-memory `Set` of all present `id`s and then keeps only posts whose normalized base id is not represented by another entry in the same batch. The surviving entry depends on input order, so deterministic output requires authors to keep EN/SR pairs together and rely on filesystem ordering rather than arbitrary insertion sequences.

This document explains the signature, algorithm, call sites, determinism contract, and unit-testable examples needed to use the function safely across the portfolio site.

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Project Structure

The helper lives in `src/utils/posts.ts` and is imported exclusively from pages that need to render post lists or generate static paths. Content files are organized by section under `src/content/{photography,code,life,art}`, where each translation pair may appear as `filename.mdx` and `filename.sr.mdx`. Astro loads every matching `.md`, `.mdx` file through glob loaders configured in `src/content.config.ts`, which is why duplicates can appear in the raw collection result.

```mermaid
graph TB
    subgraph "Content"
        EN["*.mdx (English base)"]
        SR["*.sr.mdx (Serbian translation)"]
    end

    subgraph "Content Layer"
        Config["content.config.ts<br/>glob loaders + schemas"]
        Loader["Astro getCollection()"]
    end

    subgraph "Deduplication"
        Filter["utils/posts.ts<br/>filterSrCompanions()"]
    end

    subgraph "Consumers"
        Index["pages/index.astro"]
        Sections["section index pages"]
        Slugs["section /[slug].astro<br/>getStaticPaths"]
        Tags["pages/tags/[tag].astro"]
        Feed["pages/rss.xml.js"]
    end

    EN --> Config
    SR --> Config
    Config --> Loader
    Loader --> Filter
    Filter --> Index
    Filter --> Sections
    Filter --> Slugs
    Filter --> Tags
    Filter --> Feed
```

**Diagram sources **
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/content.config.ts:15-47](file://src/content.config.ts#L15-L47)
- [src/pages/index.astro:1-35](file://src/pages/index.astro#L1-L35)
- [src/pages/rss.xml.js:1-20](file://src/pages/rss.xml.js#L1-L20)
- [src/pages/photography/[slug].astro:1-15](file://src/pages/photography/[slug].astro#L1-L15)
- [src/pages/code/[slug].astro:1-15](file://src/pages/code/[slug].astro#L1-L15)
- [src/pages/tags/[tag].astro:1-25](file://src/pages/tags/[tag].astro#L1-L25)

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

## Core Components

### Function Signature

`filterSrCompanions<T extends CollectionEntry<"photography" | "code" | "life" | "art">>(posts: T[]): T[]` uses TypeScript generics to constrain the accepted input and return type to exactly the four published collections managed by `src/content.config.ts`.

| Aspect | Detail |
|---|---|
| Generic constraint | `CollectionEntry<"photography" | "code" | "life" | "art">` |
| Parameter | `posts`: ordered array of collection entries |
| Return value | Subset of `posts` with no two entries sharing the same base slug |
| Type preservation | Output type equals input type parameter `T`, preserving per-collection shape |
| Determinism contract | Surviving entry is the first occurrence of each base id in input order |
| Mutation | No mutation; creates a new `Set` and returns a new array |
| Complexity | O(n) time, O(n) additional space for the id set |

The four-part union `"photography" | "code" | "life" | "art"` matches the sections declared in `src/content.config.ts`, which also defines the glob patterns that can load both `.mdx` and `.sr.mdx` variants into one collection.

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/content.config.ts:15-47](file://src/content.config.ts#L15-L47)

### Algorithm Walkthrough

The implementation performs three focused steps:

1. Build a `Set<string>` containing every `id` from the input array.
2. For each post, compute `base = post.id.replace(/\.?sr$/, "")`, stripping an optional leading dot plus trailing `sr`.
3. Keep the post when either `base === post.id` (the entry has no `.sr` suffix, i.e., it is already a base), or the computed `base` is absent from the id set — meaning no other entry in this batch represents that slug at all.

The practical consequence is: if the input contains `golden-hour-vrbas.mdx` and `golden-hour-vrbas.sr.mdx`, the first occurrence survives and the second is dropped because its base already exists in the set. If the input contains only `golden-hour-vrbas.sr.mdx`, the base does not exist in the set, so the `.sr` entry itself passes the final branch.

```mermaid
flowchart TD
    Start(["Filter called with posts[]"]) --> BuildSet["Build Set of all post ids"]
    BuildSet --> Iterate["Iterate posts in original order"]
    Iterate --> Normalize["Compute base = id.replace(/\\.?sr$/, '')"]
    Normalize --> Branch{"base === id ?"}
    Branch -->|"Yes"| KeepBase["Keep base entry"]
    Branch -->|"No"| CheckSet{"ids.has(base) ?"}
    CheckSet -->|"Yes"| DropSecond["Drop companion (.sr) entry"]
    CheckSet -->|"No"| KeepOrphan["Keep single .sr entry"]
    KeepBase --> Next["Advance to next post"]
    KeepOrphan --> Next
    DropSecond --> Next
    Next --> Done(["Return filtered array"])
```

**Diagram sources **
- [src/utils/posts.ts:3-10](file://src/utils/posts.ts#L3-L10)

### Why Duplicate Slugs Are Prevented

List views such as `/`, `/photography`, `/code`, `/life`, `/art`, tag pages, and the RSS feed all map directly to `post.id`, producing URLs like `/photography/golden-hour-vrbas.mdx` or `/code/banjaluka-trees.sr.mdx`. Without deduplication, these would become distinct links to the same logical slug family, confusing readers and search engines while inflating listings. By collapsing each slug family to a single member per collection call, the helper ensures:

- One link per logical post in grids and feeds.
- Stable navigation from list view to detail page.
- No double-rendering of translated content in the same output.
- Predictable behavior regardless of whether Astro loaded the English, Serbian, or both variants.

Because Astro's loader returns every matching file in glob order, callers must treat input order as meaningful and should not assume the English variant always wins unless the filesystem guarantees it.

**Section sources**
- [src/utils/posts.ts:3-10](file://src/utils/posts.ts#L3-L10)
- [src/content.config.ts:15-47](file://src/content.config.ts#L15-L47)

## Architecture Overview

The helper sits between content loading and page rendering, forming a narrow bridge that normalizes multilingual collections before any consumer iterates them.

```mermaid
graph LR
    A["Astro getCollection()"] --> B["filterSrCompanions()"]
    B --> C["Index list page"]
    B --> D["Section index pages"]
    B --> E["Section detail getStaticPaths()"]
    B --> F["Tag page paths"]
    B --> G["RSS feed builder"]

    subgraph "Content source"
        H["*.mdx"]
        I["*.sr.mdx"]
    end

    H --> A
    I --> A
```

**Diagram sources **
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/pages/index.astro:6-35](file://src/pages/index.astro#L6-L35)
- [src/pages/rss.xml.js:3-17](file://src/pages/rss.xml.js#L3-L17)
- [src/pages/photography/[slug].astro:6-15](file://src/pages/photography/[slug].astro#L6-L15)
- [src/pages/code/[slug].astro:6-15](file://src/pages/code/[slug].astro#L6-L15)
- [src/pages/tags/[tag].astro:5-22](file://src/pages/tags/[tag].astro#L5-L22)

### Call-Site Map

| Call site | File | Purpose |
|---|---|---|
| Homepage list | `src/pages/index.astro` | Normalizes photography, code, art, life collections before sorting and limiting to six pinned/recent items |
| Section listing | `src/pages/photography/index.astro`, `src/pages/code/index.astro`, `src/pages/life/index.astro`, `src/pages/art/index.astro` | Removes companion entries from per-section index pages |
| Section detail routes | `src/pages/photography/[slug].astro`, `src/pages/code/[slug].astro` | Supplies unique slugs to Astro's static path generator |
| Tag listing | `src/pages/tags/[tag].astro` | Delegates to per-section filtering so tag aggregation never merges translations twice |
| RSS feed | `src/pages/rss.xml.js` | Produces the final feed after removing Serbian companions |

**Section sources**
- [src/pages/index.astro:1-35](file://src/pages/index.astro#L1-L35)
- [src/pages/photography/index.astro:1-20](file://src/pages/photography/index.astro#L1-L20)
- [src/pages/rss.xml.js:1-17](file://src/pages/rss.xml.js#L1-L17)
- [src/pages/photography/[slug].astro:1-15](file://src/pages/photography/[slug].astro#L1-L15)
- [src/pages/code/[slug].astro:1-15](file://src/pages/code/[slug].astro#L1-L15)
- [src/pages/tags/[tag].astro:1-25](file://src/pages/tags/[tag].astro#L1-L25)

## Detailed Component Analysis

### Signature and Generics

The generic parameter `T extends CollectionEntry<"photography" | "code" | "life" | "art">` serves three roles:

- It restricts accepted collections to those defined in `src/content.config.ts`.
- It preserves the exact entry shape across the transformation, so mapped objects retain section fields like `camera`, `location`, `tech`, `repo`, or `medium`.
- It allows callers to pass a specific collection's inferred array type without manual narrowing.

The literal union `"photography" | "code" | "life" | "art"` is not merely convenience: it is the canonical declaration of supported sections, and introducing a new section should update both the content config and this helper if the current contract is preserved.

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/content.config.ts:15-47](file://src/content.config.ts#L15-L47)

### Internal Data Structures

| Structure | Role | Complexity | Notes |
|---|---|---|---|
| `Set<string>` of post ids | Fast lookup during filtering | Lookup O(1); construction O(n) | Stores full `id` values, including `.sr` suffixes |
| Regex `/\.?sr$/` | Base normalization | Pattern match O(k) over id length | Strips optional preceding dot plus trailing `sr` |
| Returned array | Preserves input order for survivors | Allocation O(n) | First survivor wins among equal bases |

The regex pattern `.?sr` means both `foo.sr` and `foo.sr.mdx` collapse correctly to `foo`. In this repository the real ids end in `.mdx`, so `replace(/\.?sr$/, "")` on `golden-hour-vrbas.sr.mdx` leaves the `.mdx` extension intact, matching how `filterSrCompanions` is paired with downstream `.replace(/\.?sr$/, "")` logic in `[slug].astro` files.

**Section sources**
- [src/utils/posts.ts:3-10](file://src/utils/posts.ts#L3-L10)
- [src/pages/photography/[slug].astro:17-20](file://src/pages/photography/[slug].astro#L17-L20)
- [src/pages/code/[slug].astro:17-20](file://src/pages/code/[slug].astro#L17-L20)

### Call-Site Analysis

#### Homepage List Aggregation

`src/pages/index.astro` imports the helper and applies it individually to each section before mapping each entry onto an object containing `section`, `href`, and spread metadata. The results are concatenated, sorted by pinned status and date descending, then sliced to six items. Because each section is filtered independently, cross-section duplicates are impossible anyway; within a section, only the first encountered variant survives.

**Section sources**
- [src/pages/index.astro:1-35](file://src/pages/index.astro#L1-L35)

#### Section Listing Pages

Each section index page calls `filterSrCompanions(await getCollection(section, ({ data }) => !data.draft))` and then sorts the result by pinned and date. The draft filter runs before deduplication here, while tag pages apply the draft filter afterward; both approaches are compatible with the helper but produce different intermediate shapes.

| Section index file | Draft filter position | Sort keys |
|---|---|---|
| `src/pages/photography/index.astro` | Before deduplication | `pinned` then `date` descending |
| `src/pages/code/index.astro` | Before deduplication | `pinned` then `date` descending |
| `src/pages/life/index.astro` | Before deduplication | `pinned` then `date` descending |
| `src/pages/art/index.astro` | Before deduplication | `pinned` then `date` descending |

**Section sources**
- [src/pages/photography/index.astro:1-20](file://src/pages/photography/index.astro#L1-L20)
- [src/pages/code/index.astro:1-20](file://src/pages/code/index.astro#L1-L20)
- [src/pages/life/index.astro:1-20](file://src/pages/life/index.astro#L1-L20)
- [src/pages/art/index.astro:1-20](file://src/pages/art/index.astro#L1-L20)

#### Section Detail Routes

Both `src/pages/photography/[slug].astro` and `src/pages/code/[slug].astro` perform the same sequence: load non-draft posts, apply `filterSrCompanions`, map survivors into `{ params: { slug }, props: { post } }` objects, then resolve the translation module by replacing the base id and searching the eagerly loaded `*.sr.mdx` modules. This is precisely the reason the helper's normalization strategy must agree with the sibling regex used to locate `.sr` counterparts.

```mermaid
sequenceDiagram
    participant Astro as "Astro build"
    participant Page as "[slug].astro"
    participant Content as "Astro getCollection()"
    participant Utils as "filterSrCompanions()"
    participant Modules as "import.meta.glob sr.mdx"

    Astro->>Page: execute getStaticPaths()
    Page->>Content: getCollection("photography" | "code")
    Content-->>Page: posts[] possibly containing EN + .sr
    Page->>Utils: filterSrCompanions(posts)
    Utils-->>Page: filtered posts[]
    Page->>Modules: eager glob of *.sr.mdx
    Modules-->>Page: srModules map
    Page->>Page: replace id to find base id
    Page-->>Astro: [{ params, props }]
```

**Diagram sources **
- [src/pages/photography/[slug].astro:6-20](file://src/pages/photography/[slug].astro#L6-L20)
- [src/pages/code/[slug].astro:6-20](file://src/pages/code/[slug].astro#L6-L20)

**Section sources**
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)

#### Tag Path Generation

`src/pages/tags/[tag].astro` awaits all four collections, applies `filterSrCompanions` to each separately, maps section labels, collects tags with `flatMap`, de-duplicates them, and finally filters out drafts. Each route receives `props.posts` derived by filtering the already-filtered aggregate. Because tagging is applied after per-section deduplication, tag pages inherit the same one-entry-per-slug invariant.

**Section sources**
- [src/pages/tags/[tag].astro:1-25](file://src/pages/tags/[tag].astro#L1-L25)

#### RSS Feed Builder

`src/pages/rss.xml.js` calls `filterSrCompanions` against every non-draft collection, attaches section-specific `href` values, concatenates the results, sorts by date descending, and serializes titles, pub dates, excerpts, and links into the RSS payload. Feed consumers therefore receive exactly one item per logical post regardless of whether both language variants were discovered.

**Section sources**
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

### Unit-Testable Examples

Below are concrete, type-compatible scenarios suitable for a test suite. Each case specifies the expected surviving entry according to the documented input-order rule.

#### Case 1 — Only English Variants Present

| Input `id` | Expected survivor |
|---|---|
| `golden-hour-vrbas.mdx` | `golden-hour-vrbas.mdx` |
| `summer-2026.mdx` | `summer-2026.mdx` |
| Result count | Same as input |

This verifies that base entries pass unchanged through the `base === id` branch.

#### Case 2 — Only Serbian Variants Present

| Input `id` | Expected survivor |
|---|---|
| `adriatic-sea.sr.mdx` | `adriatic-sea.sr.mdx` |
| `charlie.sr.mdx` | `charlie.sr.mdx` |
| Result count | Same as input |

This verifies that the orphaned `.sr` entry survives because its base id is not in the id set.

#### Case 3 — Both Variants Present, English First

| Input order | Expected survivors |
|---|---|
| `banjaluka-trees.mdx`, `banjaluka-trees.sr.mdx` | `banjaluka-trees.mdx` only |
| `medtrak.mdx`, `medtrak.sr.mdx` | `medtrak.mdx` only |
| Result count | Half of input when every post has both variants |

#### Case 4 — Both Variants Present, Serbian First

| Input order | Expected survivors |
|---|---|
| `banjaluka-trees.sr.mdx`, `banjaluka-trees.mdx` | `banjaluka-trees.sr.mdx` only |
| `medtrak.sr.mdx`, `medtrak.mdx` | `medtrak.sr.mdx` only |
| Result count | Half of input when every post has both variants |

Case 4 demonstrates that calling order determines which language survives. Tests should assert the expected element by stable properties such as title, section, and href rather than relying on implicit ordering assumptions.

#### Case 5 — Mixed Orphans and Pairs

| Input | Expected outcome |
|---|---|
| `obsidian-tts-plugin.mdx` (no `.sr`) | Present |
| `termux-development-environment.mdx` + `termux-development-environment.sr.mdx` | One entry, whichever appeared first |
| `electricity-app.sr.mdx` only | Present |

#### Case 6 — Empty and Single-Element Inputs

| Input | Expected outcome |
|---|---|
| `[]` | `[]` |
| `[singleEntry]` | Array containing that entry |

These boundary cases confirm the helper never throws and preserves array identity when nothing needs removal.

**Section sources**
- [src/utils/posts.ts:3-10](file://src/utils/posts.ts#L3-L10)

## Dependency Analysis

`filterSrCompanions()` has exactly two external dependencies:

| Dependency | Origin | Direction |
|---|---|---|
| `CollectionEntry` | `astro:content` | Imported for typing only |
| `Set`, `replace` | JavaScript runtime | Used internally |

There are no runtime exports beyond `filterSrCompanions`, making it an ideal pure function to isolate in tests. All callers depend on it unidirectionally; no other module references `posts.ts` except through import statements inside page components.

```mermaid
graph TB
    Posts["utils/posts.ts"]
    Types["astro:content<br/>CollectionEntry"]
    Consumers["Pages importing filterSrCompanions"]

    Types --> Posts
    Posts --> Consumers

    ConsumerIndex["index.astro"] --> Posts
    ConsumerFeed["rss.xml.js"] --> Posts
    ConsumerSlugPhoto["photography/[slug].astro"] --> Posts
    ConsumerSlugCode["code/[slug].astro"] --> Posts
    ConsumerTag["tags/[tag].astro"] --> Posts
    ConsumerPhotoIdx["photography/index.astro"] --> Posts
    ConsumerCodeIdx["code/index.astro"] --> Posts
    ConsumerLifeIdx["life/index.astro"] --> Posts
    ConsumerArtIdx["art/index.astro"] --> Posts
```

**Diagram sources **
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/pages/index.astro:1-35](file://src/pages/index.astro#L1-L35)
- [src/pages/rss.xml.js:1-17](file://src/pages/rss.xml.js#L1-L17)
- [src/pages/photography/[slug].astro:1-15](file://src/pages/photography/[slug].astro#L1-L15)
- [src/pages/code/[slug].astro:1-15](file://src/pages/code/[slug].astro#L1-L15)
- [src/pages/tags/[tag].astro:1-22](file://src/pages/tags/[tag].astro#L1-L22)

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

## Performance Considerations

The operation is linear in the number of input posts:

| Phase | Cost |
|---|---|
| Construct id set | O(n) iterations |
| Normalize and filter | O(n) iterations with O(1) set lookup |
| Overall time | O(n) |
| Extra memory | O(n) for the id set |
| Mutation | None on input |

For typical collection sizes in this portfolio—roughly ten entries per section—the overhead is negligible. The dominant costs in consuming pages instead come from Astro collection loading, `sort()`, `map()`, and JSX generation. Callers should therefore keep the filter immediately after `getCollection` rather than re-sorting or transforming before calling it, since the helper does not depend on sorted input.

Reusing the same helper call across multiple list consumers is safe because the function is stateless and does not modify arrays or sets.

**Section sources**
- [src/utils/posts.ts:3-10](file://src/utils/posts.ts#L3-L10)

## Troubleshooting Guide

| Symptom | Likely cause | Resolution |
|---|---|---|
| A translation unexpectedly appears first | Serbian variant loaded before English | Place EN/SR filenames alphabetically or adjust caller ordering; always author pairs together |
| Two identical links appear in a list | `filterSrCompanions` was omitted before iteration | Wrap the collection with the helper before mapping |
| `.sr.mdx` entries disappear when none should | Another entry shares the same base id | Inspect filenames for accidental overlap such as `foo.sr.mdx` versus `foo.sr.sr.mdx` or copy-paste duplication |
| `getStaticPaths` generates unexpected slugs | Non-draft filter and deduplication order differs from expectation | Apply draft filtering consistently; remember surviving entry follows input order |
| Tag counts include both languages | Filtering applied after merging collections incorrectly | Use the existing per-section `filterSrCompanions` calls before aggregation |
| TypeScript error on generic constraint | Passed a collection other than `photography`, `code`, `life`, or `art` | Add the collection to both the content config and the helper's union type consistently |

Recommended verification procedure:

1. Collect the raw array returned by `getCollection`.
2. Count entries before and after calling `filterSrCompanions`.
3. Record which base slug loses a variant and compare against file order.
4. Assert the surviving entry's title, section, and generated href rather than its index.
5. Re-run after swapping EN and `.sr` filenames to confirm intentional determinism.

**Section sources**
- [src/utils/posts.ts:3-10](file://src/utils/posts.ts#L3-L10)
- [src/pages/tags/[tag].astro:5-22](file://src/pages/tags/[tag].astro#L5-L22)

## Conclusion

`filterSrCompanions()` is the single authoritative deduplication point for multilingual post collections. Its O(n) algorithm is simple enough to verify mentally and stable enough to depend on across the homepage, section indexes, detail routes, tag pages, and the RSS feed. Correct usage requires respecting its input-order semantics: determinism is guaranteed relative to the array passed in, not relative to filename alphabetization alone. Authors should always add English and Serbian files together, reviewers should verify surviving entries explicitly in tests, and maintainers should extend both `src/content.config.ts` and the helper's union type whenever a new collection is added.

## Appendices

### Complete Call Site Reference

| File | Import location | Usage summary |
|---|---|---|
| `src/pages/index.astro` | Line 6 | Applied to all four sections before aggregation |
| `src/pages/photography/index.astro` | Line 5 | Section index feed |
| `src/pages/code/index.astro` | Line 5 | Section index feed |
| `src/pages/life/index.astro` | Line 5 | Section index feed |
| `src/pages/art/index.astro` | Line 5 | Section index feed |
| `src/pages/photography/[slug].astro` | Line 4 | Static path generation |
| `src/pages/code/[slug].astro` | Line 4 | Static path generation |
| `src/pages/tags/[tag].astro` | Line 4 | Per-section aggregation for tag routes |
| `src/pages/rss.xml.js` | Line 3 | Feed serialization |

**Section sources**
- [src/pages/index.astro:1-35](file://src/pages/index.astro#L1-L35)
- [src/pages/rss.xml.js:1-17](file://src/pages/rss.xml.js#L1-L17)
- [src/pages/photography/[slug].astro:1-15](file://src/pages/photography/[slug].astro#L1-L15)
- [src/pages/code/[slug].astro:1-15](file://src/pages/code/[slug].astro#L1-L15)
- [src/pages/tags/[tag].astro:1-25](file://src/pages/tags/[tag].astro#L1-L25)