# RSS Feed

<cite>
**Referenced Files in This Document**
- [rss.xml.js](file://src/pages/rss.xml.js)
- [posts.ts](file://src/utils/posts.ts)
- [content.config.ts](file://src/content.config.ts)
- [package.json](file://package.json)
- [astro.config.mjs](file://astro.config.mjs)
- [index.astro](file://src/pages/index.astro)
- [deploy.yml](file://.github/workflows/deploy.yml)
</cite>

## Table of Contents

1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Feed URL and Consumption](#feed-url-and-consumption)
7. [Dependency Analysis](#dependency-analysis)
8. [Performance Considerations](#performance-considerations)
9. [Troubleshooting Guide](#troubleshooting-guide)
10. [Conclusion](#conclusion)
11. [Appendices](#appendices)

## Introduction

The RSS feed is a server-side Astro route that publishes all non-draft posts from the portfolio's four content sections: Photography, Code, Art, and Life. The route aggregates bilingual Markdown and MDX files, removes duplicate Croatian/Serbian companion entries, sorts them newest-first, and returns an RSS 2.0 document through `@astrojs/rss`.

The route is intended for external consumers such as blog readers, email digests, custom dashboards, automation scripts, and feed aggregators. It exposes one primary public path while using static site build configuration to decide where that artifact ultimately lives.

## Project Structure

The RSS endpoint exists as an explicit `.xml` script route inside the Pages directory. It imports collection data through Astro's content layer, uses a shared language filter, and returns a serialized XML document.

```mermaid
graph TB
    Client["RSS Consumer"]
    Route["src/pages/rss.xml.js"]
    Filter["src/utils/posts.ts"]
    CollectionLayer["Astro Content Layer"]
    Collections["photography code art life collections"]
    RssLibrary["@astrojs/rss"]
    XmlOutput["RSS XML document"]

    Client --> Route
    Route --> CollectionLayer
    CollectionLayer --> Collections
    Route --> Filter
    Route --> RssLibrary
    RssLibrary --> XmlOutput
    XmlOutput --> Client
```

**Diagram sources**
- [rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [package.json:14-18](file://package.json#L14-L18)

### File Responsibilities

| File | Responsibility |
|---|---|
| `rss.xml.js` | Define the asynchronous `GET(context)` handler, collect post data, remove duplicates, sort by date, serialize items, and return the RSS response. |
| `posts.ts` | Export `filterSrCompanions()`, which keeps only one entry per unique base slug after stripping `.sr`. |
| `content.config.ts` | Declare the `photography`, `code`, `life`, and `art` collections plus their shared frontmatter schema. |
| `package.json` | Register `@astrojs/rss` as a runtime dependency and expose build commands. |
| `astro.config.mjs` | Set the published site base and integrations used during deployment. |
| `index.astro` | Show how other pages reuse the same collection-fetching and filtering pattern without returning XML. |
| `deploy.yml` | Perform builds on the main branch and publish artifacts expected by GitHub Pages. |

**Section sources**
- [rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [index.astro:1-60](file://src/pages/index.astro#L1-L60)

## Core Components

### Server-Side Route Handler

The route is defined with an exported async `GET` function receiving the Astro context object. On every request handled by the route, it performs four collection queries and filters out entries marked as drafts.

Each filtered collection then receives `href` metadata pointing at its corresponding section-specific permalink. After collecting all four arrays, they are concatenated into a single list and sorted newest-first using each item's `data.date`.

Finally, the handler calls `@astrojs/rss` with channel metadata and mapped item objects. `context.site` supplies the published origin so generated links remain relative to the live deployment.

Key responsibilities:

- Query photography, code, art, and life collections.
- Reject draft posts during query-time filtering.
- Deduplicate language pairs with `filterSrCompanions()`.
- Build an absolute-friendly `href` for every item.
- Sort entries by descending publication date.
- Serialize items into RSS fields returned by the library.

#### Data Pipeline Flowchart

```mermaid
flowchart TD
    Start(["GET(context)"]) --> CollectPhotography["Fetch photography<br/>non-draft posts"]
    CollectPhotography --> FilterPhoto["Filter Sr companions"]
    FilterPhoto --> AddHrefPhoto["Add /photography/id href"]
    AddHrefPhoto --> CollectCode["Fetch code<br/>non-draft posts"]
    CollectCode --> FilterCode["Filter Sr companions"]
    FilterCode --> AddHrefCode["Add /code/id href"]
    AddHrefCode --> CollectArt["Fetch art<br/>non-draft posts"]
    CollectArt --> FilterArt["Filter Sr companions"]
    FilterArt --> AddHrefArt["Add /art/id href"]
    AddHrefArt --> CollectLife["Fetch life<br/>non-draft posts"]
    CollectLife --> FilterLife["Filter Sr companions"]
    FilterLife --> AddHrefLife["Add /life/id href"]
    AddHrefLife --> Concat["Concatenate all collections"]
    Concat --> Sort["Sort newest-first by data.date"]
    Sort --> MapItems["Map post data to RSS items"]
    MapItems --> Return["Return RSS XML via @astrojs/rss"]
```

**Diagram sources**
- [rss.xml.js:5-30](file://src/pages/rss.xml.js#L5-L30)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

### Bilingual Companion Filter

`filterSrCompanions()` accepts an array of strongly typed collection entries spanning all four valid collections. It first computes a set of all post IDs, then keeps an entry when either:

1. The entry is already stripped of the `.sr` suffix, or
2. Its stripped base ID does not appear anywhere in the input array.

Because both forms of a bilingual pair typically exist under the same content folder, this produces exactly one representation per post pair. The default implementation preserves whichever version appears later in the input array when both forms are present.

Complexity characteristics:

| Operation | Time | Space |
|---|---|---|
| Building the ID set | O(n) | O(n) |
| Mapping base slugs | O(n) | O(1) amortized per string |
| Filtering the array | O(n) | O(k), where k is kept entries |
| Overall filter | O(n) | O(n) |

### Frontmatter Contract Used by the Feed

The feed relies on fields validated in the shared base schema. Fields declared only in individual collections are ignored by the feed unless the route explicitly requests them.

| Field | Required | Type | Default | Role in Feed |
|---|---:|---|---:|---|
| `title` | Yes | String | None | Item title |
| `date` | Yes | Coercible Date | None | Item `pubDate` |
| `excerpt` | Yes | String | None | Item description |
| `draft` | No | Boolean | `false` | Excludes posts from the feed when true |
| `pinned` | No | Boolean | `false` | Affects page UI; not consumed by RSS |
| `tags` | No | String Array | Undefined | Declared but not included in RSS output |
| `coverImage` | No | String | Undefined | Declared but not included in RSS output |

Section-only extension fields such as `camera`, `location`, `tech`, `repo`, `medium`, and `tools` are intentionally outside the feed contract. Adding them does not automatically populate RSS fields.

**Section sources**
- [rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Architecture Overview

The feed lives entirely on the application's routing layer but depends heavily on Astro's content loader and the `@astrojs/rss` serializer. It has no database, API proxy, or caching service.

```mermaid
sequenceDiagram
    participant Client as "RSS Consumer"
    participant Route as "rss.xml GET"
    participant Loader as "getCollection"
    participant Utils as "filterSrCompanions"
    participant Serializer as "@astrojs/rss"

    Client->>Route: HTTP GET rss.xml
    loop For each content collection
        Route->>Loader: Fetch collection with draft filter
        Loader-->>Route: Raw collection entries
        Route->>Utils: Remove Sr companion duplicates
        Utils-->>Route: Deduplicated entries
    end
    Route->>Route: Concatenate and sort newest-first
    Route->>Serializer: Provide title, description, site, and items
    Serializer-->>Client: Serialized RSS XML
```

**Diagram sources**
- [rss.xml.js:5-30](file://src/pages/rss.xml.js#L5-L30)
- [posts.ts:3-11](file://src/utils/posts.ts#L3-L11)
- [package.json:14-18](file://package.json#L14-L18)

## Detailed Component Analysis

### Route Handler Analysis

The route begins by importing the RSS serializer, Astro's collection loader, and the companion filter. Each collection fetch includes an inline predicate that excludes entries whose `draft` property is truthy. After fetching, the handler maps each post to include a computed `href` based on collection name and post identifier.

All four arrays are merged and sorted with numeric comparison over `valueOf()`, which reliably compares JavaScript timestamps even though `data.date` is already coerced to a `Date` by the collection schema.

The final `rss()` call defines three metadata fields and one items field:

| Field | Value Source | Notes |
|---|---|---|
| `title` | Literal string | Identifies the author and content scope. |
| `description` | Literal string | Provides a short human-readable summary. |
| `site` | `context.site` | Comes from `astro.config.mjs`; determines absolute link behavior. |
| `items` | Mapped `allPosts` | Each item provides `title`, `pubDate`, `description`, and `link`. |

Note that the feed does **not** include `categories` despite the objective describing them. The current implementation maps only title, date, excerpt, and link. Categories must be added explicitly before this behavior can be considered documented.

#### Class-style Relationship Diagram

```mermaid
classDiagram
    class RssRoute {
        +GET(context) Promise~Response~
        -photographyCollection Entry[]
        -codeCollection Entry[]
        -artCollection Entry[]
        -lifeCollection Entry[]
        -allPosts PostItem[]
        -serializeRss(channelAndItems) Response
    }

    class FilterUtility {
        +filterSrCompanions(posts) Entry[]
        -seenIds Set~string~
        -stripSrSuffix(id) string
    }

    class CollectionEntry {
        +string id
        +object data
        +string href
        +Date data.date
        +string data.title
        +string data.excerpt
        +boolean data.draft
    }

    RssRoute --> FilterUtility : "uses"
    RssRoute --> CollectionEntry : "creates and maps"
    FilterUtility --> CollectionEntry : "reads and filters"
```

**Diagram sources**
- [rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

### Bilingual Deduplication Logic

The deduplication strategy assumes the English form exists as `<base>.mdx` or `<base>.md` and the Serbian/Croatian form as `<base>.sr.mdx` or `<base>.sr.md`. It removes the trailing optional dot before `.sr`, then checks whether the resulting base already exists elsewhere in the full input array.

A potential edge case worth understanding is ordering dependence: when both `<base>` and `<base>.sr` are present, the filter keeps the later occurrence because both match their own acceptance condition. If deterministic selection between languages is required, the array order must be made explicit rather than relying on glob enumeration order.

```mermaid
flowchart TD
    Input["Input post array"] --> BuildSet["Build Set of original ids"]
    BuildSet --> Iterate["Iterate each post"]
    Iterate --> Strip["Strip .sr suffix to get base"]
    Strip --> IsBase{"post.id equals its base?"}
    IsBase -->|Yes| KeepA["Keep post"]
    IsBase -->|No| ExistsElsewhere{"Does ids contain base?"}
    ExistsElsewhere -->|Yes| Drop["Drop duplicate language variant"]
    ExistsElsewhere -->|No| KeepB["Keep post"]
    KeepA --> Output["Filtered output"]
    Drop --> Output
    KeepB --> Output
```

**Diagram sources**
- [posts.ts:3-11](file://src/utils/posts.ts#L3-L11)

### Item-to-Frontmatter Mapping

Every generated item connects back to one source post through these fields:

| RSS Item Field | Source Location | Behavior When Missing |
|---|---|---|
| `title` | `post.data.title` | Fails Zod validation and prevents a successful build if absent. |
| `pubDate` | `post.data.date` | Produces the XML publication timestamp; invalid dates may break consumer parsing. |
| `description` | `post.data.excerpt` | Empty excerpts produce empty descriptions. |
| `link` | Added `href` | Uses collection prefix plus post `id`. |
| `categories` | Not configured | Must be extended manually; currently absent from output. |

Consumers should therefore treat `title`, `date`, `excerpt`, and `link` as stable, while anything beyond those values could change if the route is updated.

**Section sources**
- [rss.xml.js:23-30](file://src/pages/rss.xml.js#L23-L30)
- [posts.ts:3-11](file://src/utils/posts.ts#L3-L11)
- [content.config.ts:4-11](file://src/content.config.ts#L4-L11)

## Feed URL and Consumption

### Public URL Construction

Astro treats `rss.xml.js` as a route producing the output path `/rss.xml`. Because `astro.config.mjs` sets `site` to the production GitHub Pages origin, generated absolute values reference that domain. Local development typically serves the same logical route through Astro's development server.

| Environment | Expected URL Pattern |
|---|---|
| Development server | `/rss.xml` |
| Production | `https://ninobanjaluka.github.io/rss.xml` |

The repository's robots file does not disallow the feed path, so it remains discoverable by standard crawl rules except that it is not listed as a sitemap entry.

### Consumer Examples

| Consumer Type | Typical Approach |
|---|---|
| Desktop RSS reader | Subscribe directly to the public URL and allow automatic refresh. |
| Mobile feed app | Add the URL through the app's add-feed flow. |
| Email newsletter tool | Use the URL as the source of new entries when scheduling issues. |
| Dashboard widget | Request the URL and parse XML for title, link, pubDate, and description. |
| Automation or bot | Cache the latest feed since rebuilds regenerate it on every deploy. |
| Aggregator service | Periodically poll and normalize categories if extending the route to include them. |

Because the route always re-evaluates collection data during its request-time execution path, stale content primarily comes from client caching or aggregator retry policies rather than server-side memoization.

**Section sources**
- [rss.xml.js:5-30](file://src/pages/rss.xml.js#L5-L30)
- [astro.config.mjs:4-7](file://astro.config.mjs#L4-L7)
- [deploy.yml:25-40](file://.github/workflows/deploy.yml#L25-L40)

## Dependency Analysis

The route has minimal external coupling. It depends on three modules and one implicit environment value.

```mermaid
graph LR
    RssXml["rss.xml.js"]
    RssImport["@astrojs/rss"]
    AstroContent["astro:content"]
    PostsUtils["utils/posts.ts"]
    ContentConfig["content.config.ts"]
    PackageJson["package.json"]
    AstroConfig["astro.config.mjs"]

    RssXml --> RssImport
    RssXml --> AstroContent
    RssXml --> PostsUtils
    PostsUtils --> ContentConfig
    RssXml --> AstroConfig
    RssImport --> PackageJson
```

**Diagram sources**
- [rss.xml.js:1-4](file://src/pages/rss.xml.js#L1-L4)
- [posts.ts:1-2](file://src/utils/posts.ts#L1-L2)
- [package.json:14-18](file://package.json#L14-L18)
- [astro.config.mjs:1-7](file://astro.config.mjs#L1-L7)

### Coupling Summary

| Component | Direct Dependencies | Change Risk |
|---|---|---|
| Route handler | `@astrojs/rss`, `astro:content`, `utils/posts.ts` | Moderate. Changing item shape affects consumers. |
| Companion filter | `astro:content` type definition | Low. Pure transformation with strong typing. |
| Collection configuration | `astro:content`, `astro/loaders`, `astro/zod` | High for schema changes. |
| Configuration | Site origin and integrations | Medium. Affects generated URLs. |
| Deployment pipeline | Node setup, build script, `dist/` upload | Indirectly affects freshness of published XML. |

There is no circular import between the route and the filter module. Both depend inward on Astro primitives rather than on each other.

**Section sources**
- [rss.xml.js:1-4](file://src/pages/rss.xml.js#L1-L4)
- [posts.ts:1-2](file://src/utils/posts.ts#L1-L2)
- [content.config.ts:1-4](file://src/content.config.ts#L1-L4)

## Performance Considerations

The route executes synchronously within its own task and performs a fixed number of collection queries. With a modest personal portfolio size, this adds negligible overhead compared to HTML rendering.

Optimization-relevant observations:

1. **Per-request evaluation.** Every route invocation repeats collection loading and filtering. This avoids shared mutable state, which improves correctness but prevents cross-request memoization.
2. **Duplicate computation with homepage navigation.** The homepage also collects and filters the same collections, multiplying work when multiple pages load together.
3. **Sorting cost.** Sorting merges all collections once, giving O(n log n) cost for the combined post list.
4. **Draft filtering occurs before mapping.** Filtering inside `getCollection()` reduces the payload passed to `map()` and downstream sorting.
5. **Deduplication is linear.** Building and probing an ID set avoids nested lookups.
6. **Cache interactions.** Static deployment workflows write `dist/` once per build. Clients and intermediate caches should rely on HTTP headers or aggressive polling intervals appropriate for a small infrequently changing feed.

If the feed becomes a performance bottleneck, viable improvements would include reducing repeated collection reads, caching per-request results briefly, precomputing the combined array at build time, or moving serialization into an explicit build artifact instead of on every route evaluation.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Duplicate Items from Bilingual Pairs

**Symptom:** An entry appears twice, often with near-identical titles or links.

**Likely causes:**

- Both `<slug>.mdx` and `<slug>.sr.mdx` exist and the filter accepted both forms due to unexpected filename casing or extension mismatch.
- A post was renamed to add a different suffix that does not end in `.sr`.
- Manual edits changed the base slug independently in both language files.

**Resolution approach:**

1. Verify that companion filenames follow the exact `<name>.md(x)` and `<name>.sr.md(x)` convention.
2. Confirm both files share the same `title` and similar identifying frontmatter.
3. Remember that when both forms exist, the filter keeps the last matching item in array order. If deterministic behavior is required, enforce consistent glob order or extend the filter to prefer one locale explicitly.
4. Compare the generated feed output to identify which version is retained.

### Feed Becomes Empty After Enabling Draft Filtering

**Symptom:** The feed contains zero items after enabling `draft: true` globally or accidentally setting it on many posts.

**Likely causes:**

- The route filters out entries where `data.draft` is truthy, so marking posts as drafts hides them.
- A newly created post is missing `draft`, but the base schema defaults it to `false`, so omission is safe; however, any explicit `draft: true` removes it immediately.
- All posts in a section are marked drafts, leaving that section unrepresented in the concatenation step.

**Resolution approach:**

1. Inspect the frontmatter of the affected posts.
2. Remove or set `draft` to `false`.
3. Confirm that every post still declares required `title`, `date`, and `excerpt`.
4. Validate the build output before publishing the change.

### Stale Cache Behavior After Rebuilds

**Symptom:** Readers continue showing old entries or titles after rebuilding and redeploying.

**Likely causes:**

- Browser, CDN, proxy, or feed reader retains a previous response.
- GitHub Actions built from a different branch or commit than expected.
- Local preview tools cache earlier outputs.

**Resolution approach:**

1. Force a fresh fetch by clearing browser or reader cache.
2. Confirm the workflow ran on the expected branch.
3. Ensure the push trigger includes the branch containing the update.
4. Redeploy only after confirming the latest commit produced the intended content.
5. If implementing long-lived cache headers, verify that feed consumers honor expiration semantics.

### Categories Appear Missing

**Symptom:** Consumers expect a `categories` field, but it is not present in the generated XML.

**Cause:** The current item map includes only `title`, `pubDate`, `description`, and `link`. No category field is supplied to the serializer.

**Resolution approach:** Extend the item mapper to include a `categories` array derived from the optional `tags` field or an explicit category frontmatter field. Update tests and consumer documentation whenever adding a field.

**Section sources**
- [rss.xml.js:23-30](file://src/pages/rss.xml.js#L23-L30)
- [posts.ts:3-11](file://src/utils/posts.ts#L3-L11)
- [content.config.ts:4-11](file://src/content.config.ts#L4-L11)
- [deploy.yml:25-40](file://.github/workflows/deploy.yml#L25-L40)

## Conclusion

The RSS feed is a compact, readable aggregation layer that connects Astro's typed content collections to a standards-compatible XML export. Its strongest properties are simplicity and explicitness: four predictable collections, one deduplication rule, draft exclusion, newest-first sorting, and a narrow item contract.

Its main operational constraints are that it currently omits categories, evaluates collection data on every route pass, and inherits locale-selection ambiguity from the companion filter when both forms exist. These limitations are correct to preserve now, but should be addressed deliberately if consumers require richer classification, deterministic language resolution, or stronger caching guarantees.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Adding a New Section

Adding a new RSS-backed section requires coordinated updates:

1. Create a content directory.
2. Define a new collection in the content configuration.
3. Assign the section an id, base frontmatter fields, and optional section-only fields.
4. Add a corresponding route for rendered pages.
5. Import the new collection in `rss.xml.js`.
6. Apply `filterSrCompanions()` and compute an `href`.
7. Concatenate the collection into the merged post array.
8. Update homepage and navigation logic if the section should appear there too.
9. Verify that existing consumers accept the additional entries.

**Section sources**
- [content.config.ts:13-49](file://src/content.config.ts#L13-L49)
- [rss.xml.js:5-18](file://src/pages/rss.xml.js#L5-L18)
- [index.astro:1-60](file://src/pages/index.astro#L1-L60)

### Changing Frontmatter Semantics

Frontmatter extensions are safer than removing fields because Zod will validate only declared fields. Extending an existing collection's schema is additive and usually backwards compatible. Renaming fields requires updating both schemas and the RSS mapper, because the route references `data.title`, `data.date`, and `data.excerpt` directly.

Always remember that the RSS item contract is narrower than the full post schema. A post may render correctly while contributing no additional information to the feed.

**Section sources**
- [content.config.ts:4-11](file://src/content.config.ts#L4-L11)
- [rss.xml.js:23-30](file://src/pages/rss.xml.js#L23-L30)