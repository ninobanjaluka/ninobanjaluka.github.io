# RSS Feed & Feed Aggregation

<cite>
**Referenced Files in This Document**
- [src/pages/rss.xml.js](file://src/pages/rss.xml.js)
- [src/utils/posts.ts](file://src/utils/posts.ts)
- [src/content.config.ts](file://src/content.config.ts)
- [package.json](file://package.json)
- [astro.config.mjs](file://astro.config.mjs)
- [src/pages/index.astro](file://src/pages/index.astro)
- [src/pages/photography/index.astro](file://src/pages/photography/index.astro)
- [src/content/life/zavrsna-riječ.mdx](file://src/content/life/zavrsna-riječ.mdx)
- [src/content/life/zavrsna-riječ.sr.mdx](file://src/content/life/zavrsna-riječ.sr.mdx)
- [.github/workflows/deploy.yml](file://.github/workflows/deploy.yml)
- [README.md](file://README.md)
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

The RSS endpoint is generated at build or request time by a single server-side Astro page that exports an asynchronous `GET(context)` handler. Its job is to:

1. Load four content collections — `photography`, `code`, `art`, and `life`.
2. Exclude draft entries through a per-collection filter predicate.
3. Remove Serbian-language `.sr` companion duplicates using `filterSrCompanions()`.
4. Merge, sort all entries by descending publication date, and serialize them into an RSS 2.0 document via `@astrojs/rss`.

Because every collection loader uses Zod schemas during Astro's content resolution, **a broken file can fail the whole RSS build**, not just one section. This makes the endpoint both powerful and unforgiving under malformed content, which is exactly where this guide focuses its troubleshooting advice.

**Section sources**
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [package.json:1-21](file://package.json#L1-L21)

## Project Structure

The RSS functionality touches four layers of the repository:

| Layer | Responsibility | Relevant File(s) |
|---|---|---|
| Page router | Exports the `GET(context)` handler consumed by Astro for `/rss.xml` | [src/pages/rss.xml.js](file://src/pages/rss.xml.js) |
| Content schema | Defines the Zod validation rules each MDX frontmatter must satisfy | [src/content.config.ts](file://src/content.config.ts) |
| Shared utility | Deduplicates `.sr` companion posts so only the base language remains | [src/utils/posts.ts](file://src/utils/posts.ts) |
| Package/runtime configuration | Declares the RSS library dependency and global Astro site URL | [package.json](file://package.json), [astro.config.mjs](file://astro.config.mjs) |

```mermaid
graph TB
    subgraph "Astro Page"
        RSSPage["rss.xml.js<br/>GET(context)"]
    end

    subgraph "Content Runtime"
        ContentConfig["content.config.ts<br/>Zod schemas"]
        Collections[("photography / code<br/>art / life")]
    end

    subgraph "Shared Helpers"
        Dedup["posts.ts<br/>filterSrCompanions()"]
    end

    subgraph "Serializer"
        RSSLib["@astrojs/rss"]
    end

    RSSPage --> Dedup
    RSSPage --> Collections
    Collections --> ContentConfig
    RSSPage --> RSSLib
```

**Diagram sources**
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [package.json:10-18](file://package.json#L10-L18)

**Section sources**
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Core Components

### The RSS Page Handler

The handler runs once per `/rss.xml` request (or once during builds). It performs the following steps in order:

| Step | Action | Why It Matters |
|---|---|---|
| Load collections | Calls `getCollection(name, predicate)` for all four sections | A single failing collection aborts the entire function |
| Filter drafts | Predicate `({ data }) => !data.draft` excludes drafts | Draft status controls visibility |
| Deduplicate | Wraps each result set in `filterSrCompanions()` | Prevents English + Serbian from both appearing |
| Attach route links | Adds `href: \`/${section}/${p.id}\`` | Builds stable post URLs without re-querying the slugger |
| Merge & sort | Concatenates arrays then sorts by `b.data.date.valueOf() - a.data.date.valueOf()` | Produces newest-first ordering expected by readers |
| Serialize | Maps items to `{ title, pubDate, description, link }` and returns `rss(...)` | Final XML output consumed by feed clients |

The handler assumes three frontmatter fields exist on every entry:

- `title` — used as the RSS `<title>` item field.
- `date` — coerced into a `Date` by the schema; used as `pubDate`.
- `excerpt` — used as the RSS `<description>` item field.

A fourth value, `link`, is constructed from the computed `href`, not read from frontmatter.

**Section sources**
- [src/pages/rss.xml.js:6-30](file://src/pages/rss.xml.js#L6-L30)
- [src/content.config.ts:5-15](file://src/content.config.ts#L5-L15)

### The Companion Deduplicator

`filterSrCompanions(posts)` implements the deduplication rule that makes duplicate entries disappear:

1. Build a `Set` of all post IDs for fast lookups.
2. For each post, strip any trailing `.sr` from its ID to derive the *base* ID.
3. Keep the post only if it **is already the base** (`base === post.id`) **or** no other post owns that base ID.

This means:

- If only `post.md` exists → it is kept.
- If only `post.sr.mdx` exists → its base (`post.md`) does not exist elsewhere, so the Serbian version is kept instead of being discarded.
- If both `post.md` and `post.sr.mdx` exist → the base wins and `.sr` is removed.
- Sorting happens in `rss.xml.js` **after** deduplication, so the surviving entry always lands in the correct position.

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/pages/rss.xml.js:7-12](file://src/pages/rss.xml.js#L7-L12)

### The Content Schema Boundary

All four collections share a base schema requiring `title`, `date`, and `excerpt`, while making `draft` optional with a default of `false`. Optional fields such as `tags`, `pinned`, and `coverImage` are added per collection. Notably:

- `date: z.coerce.date()` silently accepts strings and numbers and converts them to dates.
- `draft` defaults to `false`, meaning **any file without an explicit draft flag is published**.
- Each collection extends the base with its own additional optional fields.

If any markdown or MDX file inside the glob-loaded directories fails validation, Astro raises during content resolution — and since `rss.xml.js` calls `getCollection` eagerly, that error propagates out of the `GET(context)` handler.

**Section sources**
- [src/content.config.ts:5-47](file://src/content.config.ts#L5-L47)

## Architecture Overview

```mermaid
sequenceDiagram
    participant Client as "Feed Reader / Browser"
    participant Astro as "Astro Request Router"
    participant Page as "rss.xml.js GET(context)"
    participant Loader as "getCollection()"
    participant Schema as "content.config.ts Zod"
    participant Dedup as "filterSrCompanions()"
    participant Serializer as "@astrojs/rss"

    Client->>Astro: GET /rss.xml
    Astro->>Page: invoke async GET(context)
    Page->>Loader: getCollection('photography', !data.draft)
    Loader->>Schema: resolve & validate entries
    Schema-->>Loader: CollectionEntry[]
    Loader-->>Page: photography entries
    Page->>Dedup: filterSrCompanions(photography)
    Dedup-->>Page: de-duplicated photography
    loop Repeat for code, art, life
        Page->>Loader: getCollection(section, !data.draft)
        Loader->>Schema: resolve & validate
        Schema-->>Loader: CollectionEntry[]
        Loader-->>Page: section entries
        Page->>Dedup: filterSrCompanions(section)
        Dedup-->>Page: de-duplicated section
    end
    Page->>Page: merge & sort descending by date
    Page->>Serializer: rss({ title, description, site, items })
    Serializer-->>Astro: RSS 2.0 XML string
    Astro-->>Client: 200 application/rss+xml
```

**Diagram sources**
- [src/pages/rss.xml.js:6-30](file://src/pages/rss.xml.js#L6-L30)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/content.config.ts:5-47](file://src/content.config.ts#L5-L47)

## Detailed Component Analysis

### Serialization Contract

Every serialized RSS `<item>` receives these four values:

| RSS Field | Source in Code | Validation Expectation |
|---|---|---|
| `title` | `post.data.title` | Required string per base schema |
| `pubDate` | `post.data.date` | Required date; coerced by schema |
| `description` | `post.data.excerpt` | Required string per base schema |
| `link` | `post.href` | Always present after `.map(... href ...)` |

If any required frontmatter key is missing or mis-typed, Zod throws during collection loading rather than at serialization time. This timing difference is the root of many confusing errors.

**Section sources**
- [src/pages/rss.xml.js:22-29](file://src/pages/rss.xml.js#L22-L29)
- [src/content.config.ts:5-15](file://src/content.config.ts#L5-L15)

### Duplicate Resolution Edge Cases

The deduplicator is deterministic but surprising under these inputs:

```mermaid
flowchart TD
    Start(["Receive posts array"]) --> BuildSet["Build Set of all post IDs"]
    BuildSet --> Loop{"For each post"}
    Loop --> Strip["Compute base = id.replace(/\\.?sr$/, '')"]
    Strip --> Test{"base === post.id<br/>OR<br/>!ids.has(base)?"}
    Test -->|"Yes"| Keep["Keep post"]
    Test -->|"No"| Drop["Drop post"]
    Keep --> Next["Next post"]
    Drop --> Next
    Next --> Loop
    Loop -->|Done| Result(["Return filtered posts"])
```

**Diagram sources**
- [src/utils/posts.ts:3-11](file://src/utils/posts.ts#L3-L11)

Edge-case outcomes worth knowing:

| Input IDs | Output | Reason |
|---|---|---|
| `foo.md` | `foo.md` | Base equals itself |
| `foo.sr.mdx` only | `foo.sr.mdx` | No sibling owns base `foo` |
| Both `foo.md` and `foo.sr.mdx` | `foo.md` only | Base wins over `.sr` |
| `bar.sr.mdx` and unrelated `baz.sr.mdx` | Both | Different bases |
| Three files sharing one base | Only the base | All `.sr` variants dropped |

Note that stripping `.` in addition to nothing matters because `.md` ends with a dot suffix that is not matched; the regex covers both `id.sr` and plain `id` correctly since the suffix is optional.

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

### Homepage vs. RSS Parity Check

The homepage and per-section listing pages use the same `getCollection` + `filterSrCompanions` pattern, but they add pinned sorting and slice results to a maximum count. That makes them an excellent comparison surface when diagnosing RSS anomalies.

Key differences between the homepage/aggregators and the RSS handler:

| Aspect | Homepage / Section Pages | RSS Handler |
|---|---|---|
| Pinned ordering | Present — pinned first, then newest | Absent |
| Slicing limit | Present — `[].slice(0, 6)` on homepage | None — all eligible posts |
| Link construction | Per-file inline template literal | Computed `href` property per collection |
| Description field | Used directly in JSX | Uses `excerpts` via `post.data.excerpt` |

Because the RSS handler emits **all** non-draft, non-`.sr` companions while the homepage slices to six, a common surprise is that an entry appears in `/rss.xml` but not on the homepage simply due to recency or pinning — not because of filtering failure.

**Section sources**
- [src/pages/index.astro:8-36](file://src/pages/index.astro#L8-L36)
- [src/pages/photography/index.astro:6-16](file://src/pages/photography/index.astro#L6-L16)
- [src/pages/rss.xml.js:14-18](file://src/pages/rss.xml.js#L14-L18)

### Configuration Touchpoints

| Setting | Value | Relevance to RSS |
|---|---|---|
| `site` | `https://ninobanjaluka.github.io` | Passed into `rss({ site })`; affects generated canonical URLs |
| `@astrojs/rss` | `^4.0.18` | Serializer dependency declared in package manifest |
| Node engine | `22` (GitHub Actions setup) | Must match runtime during `npm run build` |
| Trailing slash | `never` | Ensures generated `href` values do not gain unexpected slashes |

**Section sources**
- [astro.config.mjs:3-15](file://astro.config.mjs#L3-L15)
- [package.json:10-20](file://package.json#L10-L20)
- [.github/workflows/deploy.yml:27-41](file://.github/workflows/deploy.yml#L27-L41)

## Dependency Analysis

```mermaid
graph LR
    RSS["src/pages/rss.xml.js"]
    Posts["src/utils/posts.ts"]
    Config["src/content.config.ts"]
    PKG["package.json"]
    SiteCfg["astro.config.mjs"]
    GH["gh-workflows/deploy.yml"]
    IndexHome["src/pages/index.astro"]
    PhotoIdx["src/pages/photography/index.astro"]

    RSS --> Posts
    RSS --> Config
    RSS --> PKG
    RSS --> SiteCfg
    Config --> PKG
    GH --> PKG
    IndexHome --> Posts
    PhotoIdx --> Posts
    IndexHome -. "same pattern as" .- RSS
    PhotoIdx -. "same pattern as" .- RSS
```

**Diagram sources**
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [.github/workflows/deploy.yml:27-41](file://.github/workflows/deploy.yml#L27-L41)

Coupling notes:

- `rss.xml.js` has a **direct import-only coupling** to `posts.ts` and `@astrojs/rss`, keeping runtime logic isolated.
- `posts.ts` depends only on the Astro content type contract; it has no filesystem access.
- `content.config.ts` is the single source of truth for validation, and failures here shadow the page layer entirely.
- Deployment depends on the `build` script from `package.json`, meaning build-time Zod validation failures surface in CI as failed workflows rather than as runtime warnings.

**Section sources**
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Performance Considerations

The current implementation is straightforward but worth tuning if your content grows significantly:

1. **Eager collection loading.** All four collections are loaded synchronously in sequence within one handler. For hundreds of posts this is usually fine, but consider parallel loading with `Promise.all([getCollection(...), ...])` if requests start competing with page loads.
2. **Single merge plus sort.** Merging four arrays into one and sorting once is O(n log n) overall. There is no per-collection sorting, so the relative order within a collection is preserved until the final sort.
3. **Deduplication is O(n).** Building the ID set and filtering once per collection keeps the cost linear and avoids repeated replacements.
4. **Link construction is O(1) per post.** String interpolation on already-owned `id` is cheap compared to path resolution libraries.
5. **Serialized payload size.** Every eligible post becomes one `<item>` node. Readers may cache or paginate, but very large feeds should be monitored for response latency on slow hosting tiers.

None of these concerns change the correctness semantics; they only affect throughput. For typical portfolio sizes the dominant factor is actually content parsing and Zod validation, which happens during `getCollection`.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Diagnostic Checklist

Run through these steps in order before changing code:

| # | Check | How | Expected Outcome |
|---|---|---|---|
| 1 | Request the endpoint directly | `curl https://your-site.com/rss.xml` or open in a browser | Returns `200` with valid RSS XML |
| 2 | Validate structure | Inspect root `<channel>` and count `<item>` elements | At least one item per published collection |
| 3 | Compare against homepage | Count visible cards on the homepage plus per-section lists | RSS should include every visible card, potentially more |
| 4 | Verify content keys | Confirm every entry has `title`, `date`, `excerpt` | No Zod errors during collection load |
| 5 | Confirm loaders are registered | Review collection definitions and globs | Each glob points at a real directory containing MDX |
| 6 | Diff entries side by side | Export RSS to CSV or JSON and compare with home/list indexes | Diffs surface only pinned/slice effects |
| 7 | Inspect duplicate behavior | Search for paired `.md` and `.md.sr` files | Only one survives per base ID |
| 8 | Check draft flags explicitly | Grep frontmatter for `draft: true` | Entries with `draft: true` are absent |

### Symptom: Empty or Partial Feed

**Most likely cause:** One of the four collections contains at least one file that fails Zod validation, aborting Astro's content resolution before any items reach the serializer.

Common causes:

- A stray character or incorrect YAML indentation in frontmatter.
- `date` written as text rather than a date-like value.
- A collection whose loader glob does not match any existing directory.
- A globally undefined variable or syntax error inside a collection directory that prevents loaders from starting.

Resolution path:

1. Run the local development server and inspect the first Zod error in the terminal.
2. Locate the offending file by matching the collection path in the error message.
3. Align its frontmatter with the base schema requirements.
4. Remember that fixing one file restores the whole endpoint, not just the affected section.

Because GitHub Actions runs `npm run build`, you will also see the failure in the workflow log rather than at runtime — check the build step specifically.

**Section sources**
- [src/content.config.ts:5-47](file://src/content.config.ts#L5-L47)
- [src/pages/rss.xml.js:7-12](file://src/pages/rss.xml.js#L7-L12)
- [.github/workflows/deploy.yml:27-41](file://.github/workflows/deploy.yml#L27-L41)

### Symptom: Draft Posts Appear or Disappear Unexpectedly

Draft semantics in this project are deliberately explicit-default:

- `draft: true` → excluded by the `!data.draft` predicate.
- Missing `draft` → defaults to `false` → **published automatically**.
- A post marked draft in English but omitted in its `.sr` counterpart still participates in deduplication because the base ID is shared.

Diagnosis flow:

```mermaid
flowchart TD
    Q(["Does the post appear in /rss.xml?" ]) --> Y{"Explicit draft: true?"}
    Y -->|"Yes"| Hidden["Excluded by predicate<br/>Not in feed"]
    Y -->|"No"| CheckDefault["Defaults to draft: false"]
    CheckDefault --> Visible["Included in feed"]
    Visible --> HasSR{"Is there a base .md file?"}
    HasSR -->|"Yes"| SRHidden[".sr.mdx removed by dedup"]
    HasSR -->|"No"| SRVisible[".sr.mdx kept as sole representative"]
```

**Diagram sources**
- [src/content.config.ts:11-11](file://src/content.config.ts#L11-L11)
- [src/utils/posts.ts:3-11](file://src/utils/posts.ts#L3-L11)
- [src/pages/rss.xml.js:7-12](file://src/pages/rss.xml.js#L7-L12)

To confirm behavior locally, add `draft: false` explicitly to any post you want guaranteed included, and `draft: true` to any you want hidden from both the homepage and RSS.

**Section sources**
- [src/content.config.ts:11-11](file://src/content.config.ts#L11-L11)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

### Symptom: Duplicate Entries Resurface

This occurs when `.sr.mdx` companions have different metadata from their English counterparts. Since the deduplication key is derived purely from the filename ID — not from `title`, `date`, or any frontmatter field — two otherwise identical stories with divergent dates do not collide on any semantic field; they collide solely on the presence of the `.sr` suffix in the identifier.

Re-emergence scenarios:

1. Renaming or editing the base file so the slug changes.
2. Having multiple copies with slightly different basename capitalization.
3. Adding a third locale variant with a suffix not matched by `.?sr$`.
4. Manually copying and pasting files so the filename drifts from the conventional pair pattern.

Fix strategy:

- Keep companion pairs named as `<slug>.mdx` and `<slug>.sr.mdx`.
- Do not change only the language suffix during renames.
- Confirm the resulting ID pair produces one `base` and one `.sr` suffix by reasoning about `id.replace(/\.?sr$/, "")`.
- Remember that differing `date` values cannot by themselves reintroduce a survivor, provided filename semantics hold.

**Section sources**
- [src/utils/posts.ts:3-11](file://src/utils/posts.ts#L3-L11)

### Symptom: Malformed or Missing Item Fields

Malformation usually comes from frontmatter gaps rather than the serializer:

| Missing Key | Observed Behavior | Fix |
|---|---|---|
| `title` | Zod validation error during collection load | Add a top-level string `title` |
| `date` | Validation error or invalid `pubDate` | Provide an ISO or readable date value |
| `excerpt` | Validation error during collection load | Add a string `excerpt` |
| Unsupported key | Depends on whether Zod allows unknown keys — if strict mode is active, unknown fields raise errors at validation time | Rename or remove the key to match collection schema extensions |

A minimal valid entry satisfies only the base requirements: a `title`, a parseable `date`, and an `excerpt`. Everything else — including `tags`, `pinned`, `coverImage`, and per-collection options — is truly optional.

Reference examples in this repository follow exactly this shape; both the English and Serbian variants of the closing-statement post contain matching required keys while differing in natural-language values.

**Section sources**
- [src/content.config.ts:5-47](file://src/content.config.ts#L5-L47)
- [src/content/life/zavrsna-riječ.mdx:1-8](file://src/content/life/zavrsna-riječ.mdx#L1-L8)
- [src/content/life/zavrsna-riječ.sr.mdx:1-8](file://src/content/life/zavrsna-riječ.sr.mdx#L1-L8)

### Example: Minimal Valid Entry

A minimally sufficient entry includes:

- A frontmatter block declaring `title`.
- A frontmatter block declaring `date`.
- A frontmatter block declaring `excerpt`.

Any MDX body content is optional from the RSS perspective. When adding a new entry, mirror the minimal shape first, then enrich with `tags`, `pinned`, or section-specific fields only after confirming the endpoint serializes cleanly.

**Section sources**
- [src/content.config.ts:5-15](file://src/content.config.ts#L5-L15)
- [src/content/life/zavrsna-riječ.mdx:1-8](file://src/content/life/zavrsna-riječ.mdx#L1-L8)

### Guidance: Extending the Serializer Safely

Adding new fields to the RSS output requires coordinated changes in two places. Use this safe extension checklist:

1. **Decide whether the field belongs in the content schema.**
   If the value is part of the documented content model, extend the corresponding collection schema in `content.config.ts` rather than relying on unvalidated frontmatter.

2. **Guard every new accessor.**
   Optional fields must either be defaulted in the mapper or guarded with `??` before serialization. Never read an unvalidated field directly without a fallback, because an absent value produces `undefined` in the generated `<item>` and may trigger downstream XML validators.

3. **Do not assume `url` or external link fields exist.**
   The current design derives links from `post.href`, which is constructed in the same line that maps `id`. If you add collection-specific slugging, preserve that invariant by attaching the computed link alongside `id` rather than recomputing it later.

4. **Validate ordering assumptions.**
   Any new field that influences sort order must participate in the combined sort callback, not in per-collection pipelines. The current single descending-by-date sort is simple and predictable; introducing partial sorts risks inconsistent regional orderings.

5. **Verify parity across collectors.**
   Replicate changes in the homepage and per-section index patterns if you intend the same data to remain consistent across the site. The RSS page and those pages currently share the same aggregation shape, so diverging them intentionally requires documenting the divergence.

6. **Retest the edge cases.**
   Re-run the empty-feed, draft, and duplicate checks after every modification, because the safest-looking change frequently alters one of those three behaviors.

**Section sources**
- [src/pages/rss.xml.js:7-30](file://src/pages/rss.xml.js#L7-L30)
- [src/content.config.ts:5-47](file://src/content.config.ts#L5-L47)
- [src/pages/index.astro:8-36](file://src/pages/index.astro#L8-L36)
- [src/pages/photography/index.astro:6-38](file://src/pages/photography/index.astro#L6-L38)

## Conclusion

The RSS endpoint is intentionally thin: four collection queries, one deduplicator, one sort, and one serializer call. Its fragility comes from that same thinness — a single broken file inside any globbed collection breaks the whole endpoint, draft defaults are implicit, and deduplication relies exclusively on filename conventions rather than semantic identity.

For reliable operation, prioritize schema-clean frontmatter, keep `.md` / `.sr.mdx` filename pairs consistent, and remember that draft omission means publication rather than suppression. When things go wrong, start with a direct request and the raw XML, diff against the homepage and section listings, verify that all required frontmatter keys exist, and confirm that loaders point at the directories your content actually lives in.

Extending the serializer is safe as long as every new value is validated or guarded, link computation stays attached to the mapped post object, and the homepage and per-section aggregators stay synchronized with the new output contract.

[No sources needed since this section summarizes without analyzing specific files]