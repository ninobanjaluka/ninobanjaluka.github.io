# Homepage Aggregation Route (/)

<cite>
**Referenced Files in This Document**
- [index.astro](file://src/pages/index.astro)
- [posts.ts](file://src/utils/posts.ts)
- [PostCard.astro](file://src/components/PostCard.astro)
- [LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [content.config.ts](file://src/content.config.ts)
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
The homepage route at `src/pages/index.astro` acts as the site's front door: it aggregates recent posts across four content collections (photography, code, art, life), de-duplicates Serbo-Croatian `.sr` companion entries, sorts pinned items to the top and the rest by descending date, caps the result set to six cards, renders them via `PostCard`, emits a JSON-LD `ProfilePage` graph into `BaseLayout`, and wires an inline hero language-toggle script that persists the user's preferred language in `localStorage`.

This document explains every stage of that pipeline with concrete references to the actual implementation, plus diagrams, failure modes, and optimization notes.

**Section sources**
- [index.astro:1-321](file://src/pages/index.astro#L1-L321)

## Project Structure
The homepage lives inside the Astro pages layer alongside per-collection index/slug routes. It depends on three sibling concerns: collection querying (`astro:content`), post utilities (`utils/posts.ts`), and shared UI components (`PostCard`, `LanguageToggle`) plus a layout wrapper (`BaseLayout`).

```mermaid
graph TB
    Page["src/pages/index.astro"] --> Collect["astro:content getCollection()"]
    Page --> Utils["src/utils/posts.ts filterSrCompanions"]
    Page --> PostCard["src/components/PostCard.astro"]
    Page --> LangToggle["src/components/LanguageToggle.astro"]
    Page --> Layout["src/layouts/BaseLayout.astro"]
    Layout --> Structured["src/components/StructuredData.astro"]
    Config["src/content.config.ts"] --> Collect
```

**Diagram sources**
- [index.astro:1-10](file://src/pages/index.astro#L1-L10)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [PostCard.astro:1-40](file://src/components/PostCard.astro#L1-L40)
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [BaseLayout.astro:1-14](file://src/layouts/BaseLayout.astro#L1-L14)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

**Section sources**
- [index.astro:1-10](file://src/pages/index.astro#L1-L10)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Core Components
- **`src/pages/index.astro`** — builds the aggregation array from four collections, applies de-duplication, enriches each entry with `section` and `href`, sorts, slices, renders the grid, injects `jsonLd` to the layout, and attaches an inline `<script>` for hero toggling.
- **`src/utils/posts.ts`** — exports `filterSrCompanions`, which removes secondary `.sr` files when both `foo.mdx` and `foo.sr.mdx` exist for the same base id.
- **`src/components/PostCard.astro`** — presentational card consuming typed props `title`, `date`, `excerpt`, `href`, `section`, and optional `pinned`.
- **`src/components/LanguageToggle.astro`** — conditionally renders the SR/EN toggle button only when `hasTranslation={true}` is passed.
- **`src/layouts/BaseLayout.astro`** — owns the HTML shell, canonical/hreflang tags, Open Graph/Twitter meta, constructs the base JSON-LD graph (`#website` and `#person`), accepts a `jsonLd` prop, and appends caller-provided nodes before passing the merged graph to `StructuredData`.

**Section sources**
- [index.astro:1-120](file://src/pages/index.astro#L1-L120)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [PostCard.astro:1-40](file://src/components/PostCard.astro#L1-L40)
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [BaseLayout.astro:1-90](file://src/layouts/BaseLayout.astro#L1-L90)

## Architecture Overview
The homepage follows a data-first, then template pipeline:

1. `getCollection()` loads each collection with `!data.draft` predicate → non-draft entries only.
2. `filterSrCompanions()` collapses pairs like `foo.mdx` / `foo.sr.mdx` so only one logical post enters the array.
3. `map()` annotates each entry with its source section name and permanent `href`.
4. `sort()` implements pinned-then-descending-date semantics using numeric timestamp subtraction.
5. `slice(0, 6)` limits render output to six cards.
6. The template renders `allPosts` through `PostCard` and passes `homepageLd` into `BaseLayout.jsonLd`.
7. `BaseLayout` merges `homepageLd` into the global graph, referencing `#website` and `#person`.

```mermaid
flowchart TD
    Start(["Route execution"]) --> Fetch["getCollection(per collection)<br/>predicate !data.draft"]
    Fetch --> Dedup["filterSrCompanions()"]
    Dedup --> Enrich["map(): add section + href"]
    Enrich --> Sort["sort(): pinned first, then b.date - a.date"]
    Sort --> Slice["slice(0, 6)"]
    Slice --> Render["Render <PostCard x6>"]
    Render --> Ld["Pass jsonLd to BaseLayout"]
    Ld --> Merge["BaseLayout merges #website/#person<br/>with ProfilePage node"]
    Merge --> Output(["HTML + structured data"])
```

**Diagram sources**
- [index.astro:12-50](file://src/pages/index.astro#L12-L50)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [BaseLayout.astro:25-90](file://src/layouts/BaseLayout.astro#L25-L90)

**Section sources**
- [index.astro:12-120](file://src/pages/index.astro#L12-L120)

## Detailed Component Analysis

### Data Aggregation Pipeline in `src/pages/index.astro`
The module-level constant `allPosts` is the single source of truth for rendered cards. Each collection block awaits `getCollection(collectionName, ({ data }) => !data.draft)` and immediately pipes through `filterSrCompanions(...).map(...)`, so enrichment happens collection-by-collection rather than in one pass. The spread-syntax concatenation preserves collection order: photography → code → art → life — and sorting afterward normalizes the final ordering regardless of input order.

Key behaviors implemented here:
- Draft exclusion via the `!data.draft` predicate ensures drafts never reach the UI.
- `filterSrCompanions` uses a `Set` of all ids for O(1) lookup; base-id stripping (`\.?sr$`) keeps matching cost linear over the collection size.
- `map` assigns `section` as a literal union type and computes `href` from `p.id` under `/collection/:id`.
- The comparator first distinguishes pinned vs non-pinned, then falls back to numeric timestamp comparison.
- `slice(0, 6)` guarantees a maximum of six cards regardless of how many entries survive.

Common pitfalls covered by this code:
- Because pins are handled as a separate branch in the comparator, pinned entries always precede others even if a later item has an older timestamp.
- Numeric `valueOf()` comparison avoids lexicographic string bugs with ISO date strings.

**Section sources**
- [index.astro:12-50](file://src/pages/index.astro#L12-L50)

#### Sorting Comparator
The comparator returns `-1` when `a` is pinned and `b` is not, `1` when `b` is pinned and `a` is not, and otherwise subtracts timestamps. A stable sort would preserve pre-order among ties, but the current implementation is not guaranteed stable — see Troubleshooting for mitigations.

| Condition | Return value | Effect |
|---|---|---|
| `a.pinned` true, `b.pinned` false | `-1` | `a` placed before `b` |
| `a.pinned` false, `b.pinned` true | `1` | `b` placed before `a` |
| Both pinned or both non-pinned | `b.data.date.valueOf() - a.data.date.valueOf()` | Newer dates first |

**Section sources**
- [index.astro:42-48](file://src/pages/index.astro#L42-L48)

#### Template Rendering
Each post is mapped into `<PostCard>` with these props:
- `title` ← `post.data.title`
- `date` ← `post.data.date`
- `excerpt` ← `post.data.excerpt`
- `href` ← computed `post.href`
- `section` ← `'photography' \| 'code' \| 'art' \| 'life'`
- `pinned` ← `post.data.pinned`

`PostCard` formats the date with `en-GB` locale and derives a human-readable tag label from the section map. Pinned cards receive a `card--pinned` modifier and a preceding divider element controlled by component-scoped CSS.

**Section sources**
- [index.astro:150-172](file://src/pages/index.astro#L150-L172)
- [PostCard.astro:1-40](file://src/components/PostCard.astro#L1-L40)

#### Hero Copy (English / Serbo-Croatian)
The hero block declares two parallel copy paths keyed by `data-lang`:

- **Serbian headline** — `<h1 class="hero__title" data-lang="sr">` renders `Fotografija,<br /><span ...>kod</span> &amp; <em>umjetnost</em>.` The word `Fotografija` (previously `Fotke`) is now the canonical Serbian term used in the sr variant of the hero title.
- **English headline** — `<h1 class="hero__title" data-lang="en">` renders `Photographs,<br /><span ...>coding</span> &amp; <em>Art</em>.`
- **English sub-paragraph** — `<p class="hero__sub" data-lang="en">` currently reads: *"I'm Nino from Banja Luka, and I do not know what boredom is. I love to steal moments from time, occasionally make art and I occasionally put snippets of my life into blog posts since 2011. Enjoy the ride."* The second half carries the "snippets of my life … since 2011. Enjoy the ride." phrasing.
- **Serbian sub-paragraph** — `<p class="hero__sub" data-lang="sr">` currently reads: *"Ja sam Nino iz Banjaluke i pojma nemam šta je dosada. Volim da kradem momente od zaborava, ponekad se bavim programiranjem i umjetnošću i kad me ne mrzi stavljam to sve u blog još od 2011. Uživajte."* The trailing clause "i kad me ne mrzi stavljam to sve u blog još od 2011. Uživajte." is the Serbian counterpart of the "occasionally put snippets … Enjoy the ride." line.

Both `.sr` elements carry `style="display:none"` at build time so the SSR payload defaults to the English variant; the inline script below flips visibility once `localStorage['post-lang'] === 'sr'`. Editing any of these four copy blocks requires updating only `src/pages/index.astro`; no other page shares them.

```mermaid
classDiagram
    class HeroEn {
        data-lang="en"
        title : Photographs, coding & Art.
        sub : "…snippets of my life into blog posts since 2011. Enjoy the ride."
    }
    class HeroSr {
        data-lang="sr"
        title : Fotografija, kod & umjetnost.
        sub : "…kad me ne mrzi stavljam to sve u blog još od 2011. Uživajte."
        display : none
    }
    HeroEn <---> HeroSr : "inline script swaps display"
```

**Diagram sources**
- [index.astro:60-105](file://src/pages/index.astro#L60-L105)

**Section sources**
- [index.astro:60-105](file://src/pages/index.astro#L60-L105)

### JSON-LD `ProfilePage` Graph
`BaseLayout` defines two root entities:
- `WebSite` at `${siteHref}/#website`
- `Person` at `${siteHref}/#person`

`index.astro` declares `homepageLd` as a single `ProfilePage` node whose `isPartOf` points to `#website` and whose `mainEntity` points to `#person`. The layout spreads `[...baseGraph, ...jsonLd]` into `fullGraph`, guaranteeing that `#website` and `#person` appear before the page-specific profile node. `StructuredData` renders the combined graph as a `<script type="application/ld+json">` block.

This produces a self-referencing profile for the home URL while keeping per-post graphs isolated.

```mermaid
classDiagram
    class WebSite {
        "@type" "WebSite"
        "@id" "#website"
        url : string
        name : string
        publisher : "#person"
    }
    class Person {
        "@type" "Person"
        "@id" "#person"
        name : string
        givenName : string
        familyName : string
        sameAs : string[]
    }
    class ProfilePage {
        "@type" "ProfilePage"
        "@id" "#webpage"
        isPartOf : "#website"
        mainEntity : "#person"
        url : string
        name : string
        inLanguage : string
    }
    WebSite --> Person : "publisher"
    ProfilePage --> WebSite : "isPartOf"
    ProfilePage --> Person : "mainEntity"
```

**Diagram sources**
- [BaseLayout.astro:25-75](file://src/layouts/BaseLayout.astro#L25-L75)
- [index.astro:52-66](file://src/pages/index.astro#L52-L66)

**Section sources**
- [BaseLayout.astro:25-90](file://src/layouts/BaseLayout.astro#L25-L90)
- [index.astro:52-66](file://src/pages/index.astro#L52-L66)

### Language Toggle Wiring
Two cooperating pieces control language display:

1. **Server-side toggle switch** — `<LanguageToggle hasTranslation={true} />` renders the SR/EN button because the homepage always supports both hero variants (the two-language hero copy above is hard-coded here). On pages where no `.sr.mdx` exists, `hasTranslation` is `false` and the button is not emitted.
2. **Inline init script** — the `<script>` at the bottom of `index.astro` queries `[data-lang="en"]` and `[data-lang="sr"]:not([data-toggle-lang] [data-lang="sr"])`, reads `localStorage['post-lang']`, applies visibility rules, binds click handlers, writes back `post-lang`, and sets/removes `data-lang-pref` on `<html>`.
3. **CSS fallback** — `BaseLayout` runs an inline `<style is:inline>` that hides `data-lang="en"` blocks and shows `data-lang="sr"` blocks when `data-lang-pref="sr"` is present, applying `!important` so it out-rules other declarations. An inline `<script is:inline>` also re-applies the attribute during page load.

Together these layers ensure: server-side default visibility (English), persistent preference restoration (Serbian), and CSS-driven overrides when JS is disabled or after hydration.

```mermaid
sequenceDiagram
    participant User as "Browser"
    participant BaseLayout as "BaseLayout.astro"
    participant Index as "index.astro"
    participant Storage as "localStorage"

    BaseLayout->>Storage: getItem('post-lang')
    alt saved === 'sr'
        BaseLayout->>BaseLayout: setAttribute('data-lang-pref', 'sr')
        BaseLayout->>BaseLayout: apply hide/show CSS rules
    else not 'sr'
        BaseLayout->>BaseLayout: removeAttribute('data-lang-pref')
    end
    Index->>Index: querySelectorAll('[data-lang]')
    Index->>Storage: getItem('post-lang')
    alt saved === 'sr'
        Index->>Index: show sr blocks, hide en blocks
    end
    Index->>Index: bind click handler on '[data-toggle-lang]'
    User->>Index: click toggle
    Index->>Storage: setItem('post-lang', en or sr)
    Index->>BaseLayout: set/remove data-lang-pref
```

**Diagram sources**
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [index.astro:174-244](file://src/pages/index.astro#L174-L244)
- [BaseLayout.astro:115-140](file://src/layouts/BaseLayout.astro#L115-L140)

**Section sources**
- [index.astro:174-244](file://src/pages/index.astro#L174-L244)
- [BaseLayout.astro:115-140](file://src/layouts/BaseLayout.astro#L115-L140)
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

## Dependency Analysis
The homepage depends on a small, well-bounded set of collaborators:

```mermaid
graph LR
    index["index.astro"] --> posts["utils/posts.ts"]
    index --> cards["components/PostCard.astro"]
    index --> lang["components/LanguageToggle.astro"]
    index --> layout["layouts/BaseLayout.astro"]
    posts -.type-only.-> contentCfg["content.config.ts schema"]
    layout -.uses.-> structComp["components/StructuredData.astro"]
```

Notable observations:
- `posts.ts` imports `CollectionEntry` from `astro:content` as a type guard; at runtime it knows nothing about Astro internals.
- `index.astro` consumes `getCollection` directly from `astro:content`, bypassing any shared service layer — there is no central aggregator function today.
- `BaseLayout` pulls in `StructuredData`; the layout is the only consumer of the full JSON-LD graph construction.
- No circular dependencies exist: pages → utils/components/layout is a strict DAG.

**Diagram sources**
- [index.astro:1-10](file://src/pages/index.astro#L1-L10)
- [posts.ts:1-2](file://src/utils/posts.ts#L1-L2)
- [BaseLayout.astro:1-2](file://src/layouts/BaseLayout.astro#L1-L2)
- [content.config.ts:1-14](file://src/content.config.ts#L1-L14)

**Section sources**
- [index.astro:1-10](file://src/pages/index.astro#L1-L10)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [BaseLayout.astro:1-14](file://src/layouts/BaseLayout.astro#L1-L14)

## Performance Considerations
- **Collection count**: Four sequential `await getCollection(...)` calls are executed at build time; total cost scales with the number of content files. For large sites, batch querying or a dedicated aggregation helper can reduce repetition.
- **Filtering efficiency**: `filterSrCompanions` performs two passes — one to build the `Set` of ids (O(n)) and one `Array.filter` (O(n)) — giving O(n) overall per collection, which is optimal.
- **Sorting cost**: `.sort(...)` is O(n log n) where `n` is the union of all collection sizes. With six cards sliced afterward, the effective cost is low, but early `slice` cannot be applied before `sort` because pinning must evaluate across the whole set.
- **Comparison cost**: `valueOf()` resolves `Date` to a primitive number once per comparison path, avoiding repeated parsing overhead.
- **Rendering budget**: `slice(0, 6)` bounds DOM output; avoid moving slice earlier without preserving sort correctness.
- **JSON-LD payload**: Adding extra nodes per page inflates the initial payload slightly; keep `homepageLd` minimal (one `ProfilePage` node today) and reuse the layout machinery for per-post graphs.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Sorting instability when dates collide
If two posts share an identical `date`, the comparator reaches the numeric subtraction branch which yields `0`. The ECMAScript spec leaves stable ordering undefined for zero-return comparisons, so equal-dated entries may shuffle between builds and browsers. Mitigations available within the current design:
- Add a deterministic tiebreaker such as `p.id.toLowerCase().localeCompare(b.id.toLowerCase())`.
- Ensure frontmatter dates are precise enough to disambiguate when chronological uniqueness matters.

Evidence location: the comparator is defined in one contiguous block returning `-1`, `1`, or a timestamp difference.

**Section sources**
- [index.astro:42-48](file://src/pages/index.astro#L42-L48)

### Drafts accidentally appearing on the homepage
Drafts surface if either:
- The `!data.draft` predicate in `getCollection` is removed or altered.
- A draft's `draft` frontmatter key is missing and the schema defaults to something unexpected.

Both protections come from `content.config.ts`, which defines `draft: z.boolean().optional().default(false)` — meaning files without the key are treated as non-drafts. Verify frontmatter keys are literally named `draft`, not typos, and that the predicate remains intact in every `getCollection` call.

**Section sources**
- [index.astro:12-40](file://src/pages/index.astro#L12-L40)
- [content.config.ts:5-13](file://src/content.config.ts#L5-L13)

### LanguageToggle not showing on pages without `.sr.mdx` companions
The toggle button is conditional on the `hasTranslation` prop. Pages that do not pass `hasTranslation={true}` emit nothing. On the homepage, the parent always passes it because both English and Serbo-Croatian hero headings are embedded directly in `index.astro`. If you add new routes, explicitly pass `hasTranslation={true}` only when both language variants are present — otherwise the toggle should remain hidden. A second concern: the init script guards against missing toggle buttons with `if (!toggle) return;`, so orphaned data attributes without a button are harmless.

**Section sources**
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [index.astro:68-78](file://src/pages/index.astro#L68-L78)
- [index.astro:180-186](file://src/pages/index.astro#L180-L186)

### Duplicate posts caused by both `.mdx` and `.sr.mdx` being emitted
`filterSrCompanions` strips trailing `.sr` from ids and keeps an entry only when `base === post.id || !ids.has(base)`. A malformed id lacking the `.sr` suffix, or an inconsistent basename, will cause the filter to treat both as distinct documents. Validate basenames match exactly across both languages.

**Section sources**
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

### Hero headline mismatch between English and Serbian variants
When adjusting the hero copy, keep the English and Serbian pairs semantically parallel: the `data-lang="sr"` headline should open with `Fotografija,` (not the previous `Fotke,`), and its sub-paragraph should end with `Uživajte.` mirroring the English `Enjoy the ride.` A mismatch confuses screen readers and search crawlers that index both variants side-by-side. The pairing is enforced visually only — there is no compile-time validation — so verify both `data-lang` blocks in tandem whenever touching this section.

**Section sources**
- [index.astro:60-105](file://src/pages/index.astro#L60-L105)

## Conclusion
The homepage aggregation route is a compact, declarative pipeline: four filtered collections are de-duplicated, annotated, sorted, truncated, and rendered through typed components, while a JSON-LD `ProfilePage` graph is composed alongside site-wide metadata in `BaseLayout`. Its most important correctness guarantees come from the `!data.draft` predicate, the `.sr` companion filter, the pinned-first comparator, the explicit `slice(0, 6)`, and the paired EN/SR hero copy that opens with `Fotografija,` in the Serbian variant. Extending the feature — adding a collection, adjusting sort order, refreshing the hero copy, or enabling bilingual toggles on new routes — requires touching only the corresponding `getCollection` block, the comparator, the hero `<h1>` / `<p>` pairs, and the `hasTranslation` flag respectively.

[No sources needed since this section summarizes without analyzing specific files]