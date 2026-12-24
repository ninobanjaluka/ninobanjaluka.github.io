# PostCard Component

<cite>
**Referenced Files in This Document**
- [PostCard.astro](file://src/components/PostCard.astro)
- [index.astro (homepage)](file://src/pages/index.astro)
- [index.astro (photography section)](file://src/pages/photography/index.astro)
- [posts.ts](file://src/utils/posts.ts)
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

The `PostCard` component is an Astro React-like functional component that renders a single blog/portfolio entry as a visually distinct, clickable card. It is the primary building block used across both the homepage "From the blog" grid and per-section listing pages (for example the photography section). Each card exposes a concise data contract: a title, publication date, short excerpt, destination URL, category tag, optional metadata line, and an optional pinned flag that elevates the card above its siblings. The component also owns all of its visual presentation — including the pinned-divider separator, color-coded section tags, hover accents, and mobile-responsive layout — so consumers never need to supply any CSS themselves.

This document explains the TypeScript Props interface, the pinned rendering logic, section-tag coloring, date formatting and localization, excerpt truncation behavior, anchor-element generation for detail pages, responsive design breakpoints, usage examples, customization hooks via CSS classes and theme variables, and common troubleshooting issues such as undefined props causing build failures, mis-sorted pinned cards, and broken links from malformed `href` values.

## Project Structure

`PostCard.astro` lives under `src/components/`, where it consumes no external UI library; it only relies on Astro's component syntax, built-in template expressions, and local `<style>` blocks. Its only runtime dependency is the native `Date.toLocaleDateString` API, which means there are no third-party date-filters or i18n packages involved.

Consumers import it directly:

| Consumer | File | Usage Pattern |
| --- | --- | --- |
| Homepage "From the blog" | [index.astro (homepage)](file://src/pages/index.astro) | Maps the aggregated `allPosts` array into `PostCard` entries, supplying `title`, `date`, `excerpt`, `href`, `section`, and `pinned`. |
| Section listing pages | [index.astro (photography section)](file://src/pages/photography/index.astro) | Filters out drafts via `getCollection`, applies the same pinned-first sorting, then maps each post into a `PostCard` with an additional `meta` field derived from frontmatter. |
| Shared post utilities | [posts.ts](file://src/utils/posts.ts) | `filterSrCompanions` strips `.sr` language suffixes so companion translations do not render twice. |

```mermaid
graph TB
    subgraph "Content Layer"
        CC["content.config.ts<br/>Zod schemas"]
        C1["src/content/<br/>mdx files"]
    end

    subgraph "Page Layer"
        PH["pages/index.astro<br/>homepage aggregation"]
        PS["pages/photography/index.astro<br/>section listing"]
    end

    subgraph "Component Layer"
        PC["components/PostCard.astro"]
    end

    subgraph "Utility Layer"
        PU["utils/posts.ts<br/>filterSrCompanions"]
    end

    CC --> C1
    PH --> PU
    PS --> PU
    PH --> PC
    PS --> PC
```

**Diagram sources**
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [index.astro (homepage):1-200](file://src/pages/index.astro#L1-L200)
- [index.astro (photography section):1-44](file://src/pages/photography/index.astro#L1-L44)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

**Section sources**
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [index.astro (homepage):1-200](file://src/pages/index.astro#L1-L200)
- [index.astro (photography section):1-44](file://src/pages/photography/index.astro#L1-L44)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Core Components

The component declares a strict TypeScript `Props` interface at the top of the file, followed by destructuring and pure, side-effect-free calculations before any markup. This ordering ensures that every prop is validated by Astro's type system before rendering, which makes undefined-prop errors surface during development rather than silently producing empty DOM nodes.

### Props Interface

| Prop | Type | Required | Description |
| --- | --- | --- | --- |
| `title` | `string` | Yes | Primary heading shown inside the card body. Styled with the serif font variable. |
| `date` | `Date` | Yes | Publication timestamp. Converted internally using `toLocaleDateString('en-GB', ...)`. |
| `excerpt` | `string` | Yes | Short summary rendered in muted body text. Not truncated by the component itself. |
| `href` | `string` | Yes | Destination URL used as the outer `<a>` element's `href`. Must be absolute to the site root (e.g., `/code/my-post`). |
| `section` | `'photography' \| 'code' \| 'life' \| 'art'` | Yes | Literal union that drives the visible label and the CSS tag modifier class. |
| `meta` | `string` | Optional | An extra hint line (for example camera/location or tech stack), only rendered when truthy. |
| `pinned` | `boolean` | Optional | When true, the card gains the `card--pinned` modifier class and renders a preceding divider labeled "pinned". |

The `meta` prop follows a standard falsy-check pattern in the markup: `{meta && <div class="card__meta">{meta}</div>}`, so passing `undefined` or an empty string simply omits the div entirely.

**Section sources**
- [PostCard.astro:1-10](file://src/components/PostCard.astro#L1-L10)
- [PostCard.astro:55-80](file://src/components/PostCard.astro#L55-L80)

## Architecture Overview

The component's architecture is intentionally thin: a declarative template plus scoped styles. There are no helper functions beyond the two module-level constants (`dateStr` and `sectionLabel`) and no stateful logic. All visual differentiation is driven through CSS custom properties (theme variables) and BEM-derived class names.

```mermaid
flowchart TD
    Start(["Astro props received"]) --> Validate{"All required<br/>props present?"}
    Validate -->|"No"| ThrowError["TypeScript/Astro<br/>build error"]
    Validate -->|"Yes"| BuildDate["date.toLocaleDateString<br/>(en-GB, short month)"]
    BuildDate --> ResolveLabel["Resolve sectionLabel[<br/>section]"]
    ResolveLabel --> BranchPinned{"pinned?"}
    BranchPinned -->|"Yes"| RenderDivider["Render .pinned-divider<br/>+ .card--pinned"]
    BranchPinned -->|"No"| SkipDivider["Skip divider"]
    RenderDivider --> RenderAnchor["Render &lt;a&gt; with<br/>grid 120px / 1fr / 48px"]
    SkipDivider --> RenderAnchor
    RenderAnchor --> MaybeMeta{"meta truthy?"}
    MaybeMeta -->|"Yes"| RenderMeta["Render .card__meta"]
    MaybeMeta -->|"No"| End(["DOM emitted"])
    RenderMeta --> End
```

[No sources needed since this diagram shows conceptual workflow, not actual code structure]

## Detailed Component Analysis

### Pinned State Rendering Logic

The pinned mechanism works through three cooperating pieces: a boolean prop, a conditional wrapper element, and a CSS sibling-selector rule.

When `pinned` is `true`, a `<div class="pinned-divider">` containing a `<span class="pinned-divider__label">` is injected **before** the anchor. The divider draws a full-width horizontal line using a pseudo-element (`::after`) whose background is the `--color-border` theme variable. Simultaneously, the anchor receives the `card--pinned` class, which enlarges the title font size from `22px` to `26px`. A subtle CSS rule hides the divider when it immediately follows a pinned card (`.card--pinned + .pinned-divider { display: none }`), preventing duplicate separators between adjacent pinned items.

The **sorting behavior** is implemented upstream in the consumers, not inside the component. Both the homepage aggregation and the section listing page apply a comparator that returns `-1` when `a.data.pinned` is set and `b.data.pinned` is not, returns `1` when the reverse holds, and otherwise sorts descending by `b.data.date.valueOf() - a.data.date.valueOf()`. This guarantees pinned posts always appear first, then the remaining posts are ordered newest-first.

```mermaid
sequenceDiagram
    participant Page as "Home Page index.astro"
    participant Sort as "Array.sort()"
    participant PC as "PostCard.astro"
    participant CSS as "Local Styles"

    Page->>Sort: map(allPosts) with pinned flag
    Sort->>Sort: compare(a.data.pinned, b.data.pinned)
    Sort->>Sort: fallback to date.valueOf() desc
    Sort-->>Page: pinned posts first, then newest
    Page->>PC: render card with pinned=true
    PC->>CSS: apply card--pinned + pinned-divider
    CSS-->>PC: enlarge title, draw divider
```

**Diagram sources**
- [PostCard.astro:12-55](file://src/components/PostCard.astro#L12-L55)
- [index.astro (homepage):14-34](file://src/pages/index.astro#L14-L34)
- [index.astro (photography section):8-13](file://src/pages/photography/index.astro#L8-L13)

**Section sources**
- [PostCard.astro:12-55](file://src/components/PostCard.astro#L12-L55)
- [PostCard.astro:64-66](file://src/components/PostCard.astro#L64-L66)
- [index.astro (homepage):14-34](file://src/pages/index.astro#L14-L34)

### Section Tag Display and Colors

The `section` prop is typed as a literal union of exactly four strings, and a plain object maps each to a human-readable label: `photography → 'Photography'`, `code → 'Code'`, `life → 'Life'`, `art → 'Art'`. The label is interpolated into a span carrying a class derived from the `section` value using a template literal: `` `tag tag--${section}` ``. The resulting class names (`tag--photography`, `tag--code`, `tag--life`, `tag--art`) are then styled by global CSS using `var(--color-code)` for the code section and other semantic colors, keeping the mapping centralized and extensible without touching the component.

Because the type is a literal union rather than a free `string`, Astro will fail the build if an invalid section value is passed, which prevents orphaned `tag--unknown` classes from leaking into production.

**Section sources**
- [PostCard.astro:1-10](file://src/components/PostCard.astro#L1-L10)
- [PostCard.astro:12-13](file://src/components/PostCard.astro#L12-L13)
- [PostCard.astro:38-44](file://src/components/PostCard.astro#L38-L44)

### Date Formatting and Localization Handling

Dates are formatted with the native `Date.toLocaleDateString` method called with the locale identifier `'en-GB'` and an options object specifying `day: 'numeric'`, `month: 'short'`, and `year: 'numeric'`. This produces output like `23 Dec 2026`. The choice of `en-GB` over `en-US` places the day before the month, which is consistent with international audiences but does not yet perform full locale-aware translation — the labels are still English-only.

There is no client-side i18n swap inside the component; language switching is handled elsewhere in the application (notably in the homepage script that toggles `[data-lang="en"]` and `[data-lang="sr"]` blocks and persists a preference in `localStorage`). Consequently, the posted date string remains fixed in `en-GB` regardless of the active UI language. This is acceptable because dates are inherently numeric, but it is a notable limitation for purely textual content.

```mermaid
flowchart LR
    Input["post.data.date<br/>(Date object)"] --> TLD["toLocaleDateString<br/>('en-GB')"]
    TLD --> Options["day: numeric,<br/>month: short,<br/>year: numeric"]
    Options --> Output["Formatted string<br/>(e.g. 23 Dec 2026)"]
    Output --> Card[".card__date span"]
```

**Diagram sources**
- [PostCard.astro:12-16](file://src/components/PostCard.astro#L12-L16)
- [PostCard.astro:35](file://src/components/PostCard.astro#L35)

**Section sources**
- [PostCard.astro:12-16](file://src/components/PostCard.astro#L12-L16)
- [index.astro (homepage):200-321](file://src/pages/index.astro#L200-L321)

### Excerpt Truncation Behavior

The component renders `excerpt` verbatim: `{excerpt}` inside a `<p class="card__excerpt">`. There is **no** character limit, word-count strategy, or ellipsis applied inside `PostCard`. Truncation must therefore be performed by the consumer or by the underlying content layer (the MDX frontmatter itself). This design keeps the component deterministic and avoids introducing fragile cut-off points that could differ per language (the repository ships paired English and Serbian `.sr.mdx` companions). If truncation is desired, it should be added consistently at the collection level in the consuming page rather than inside the card.

**Section sources**
- [PostCard.astro:41](file://src/components/PostCard.astro#L41)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

### Anchor Element Generation and Routing

Each card is wrapped in a single `<a href={href}>` element that spans the entire card area, making the whole rectangle clickable. The `href` value is supplied by the consumer using the site root prefix, for example `/photography/${post.id}`, `/code/${post.id}`, `/art/${post.id}`, or `/life/${post.id}`. Astro treats these as relative paths resolved against the site base, so they resolve correctly regardless of the hosting domain.

Detail pages are generated by Astro's file-based routing: each section contains a `[slug].astro` page (for example `src/pages/photography/[slug].astro`) that receives the matched segment and resolves the corresponding content entry via `getEntry`. Because `href` is constructed from the post's stable `id`, the link is resilient to slug renames as long as the content ID remains unchanged. Malformed `href` values — such as missing leading slashes, protocol prefixes, or trailing path segments that do not match a route — will produce 404 navigation results rather than component errors, which is why the Troubleshooting section below warns about them.

```mermaid
flowchart TD
    Post["Post content id<br/>(e.g. golden-hour-vrbas)"] --> BuildHref["Consumer builds<br/>/section/id"]
    BuildHref --> Anchor["&lt;a href=...&gt;"]
    Anchor --> Route["Astro route matching<br/>/section/[slug]"]
    Route --> Detail["[slug].astro page"]
    Detail --> Entry["getEntry(id)"]
    Entry --> Render["PostLayout renders article"]
```

**Diagram sources**
- [PostCard.astro:37](file://src/components/PostCard.astro#L37)
- [index.astro (photography section):30-32](file://src/pages/photography/index.astro#L30-L32)

**Section sources**
- [PostCard.astro:37-55](file://src/components/PostCard.astro#L37-L55)
- [index.astro (photography section):30-32](file://src/pages/photography/index.astro#L30-L32)

### Responsive Design and Mobile Breakpoints

The card uses a three-column CSS Grid with explicit track sizes: `120px` for the date column, `1fr` for the body column, and `48px` for the arrow column. On screens narrower than `640px` the breakpoint kicks in:

- The grid collapses to a single `1fr` column.
- The left column switches to a flex row with a `12px` gap, placing the date inline with the tag.
- The right arrow column is hidden entirely with `display: none`.
- Vertical padding tightens from `32px 0` to `24px 0` and the gap shrinks to `12px`.

This yields a stacked, finger-friendly layout on mobile while preserving the compact tabular view on desktop. The card itself has no width constraint beyond its container, so it inherits whatever sizing the parent grid provides.

```mermaid
stateDiagram-v2
    [*] --> Desktop : default
    Desktop --> Stacked : max-width 640px
    Stacked --> Desktop : min-width 641px
    Desktop --> Hovered : mouseover .card
    Hovered --> Desktop : mouseout
    Stacked --> Hovered : touch/click
    Hovered --> Stacked : resize
```

[No sources needed since this diagram shows conceptual state transitions, not actual code structure]

**Section sources**
- [PostCard.astro:57-63](file://src/components/PostCard.astro#L57-L63)
- [PostCard.astro:98-103](file://src/components/PostCard.astro#L98-L103)

## Dependency Analysis

`PostCard.astro` has zero runtime dependencies. Its only coupling is structural — it expects the host environment to provide a small set of CSS custom properties and fonts referenced throughout its stylesheet.

| Dependency | Kind | Purpose |
| --- | --- | --- |
| `var(--color-border)` | Theme variable | Bottom border and divider line |
| `var(--color-accent)` | Theme variable | Title and arrow accent on hover |
| `var(--color-muted)` | Theme variable | Excerpt text color |
| `var(--color-hint)` | Theme variable | Date and secondary hint color |
| `var(--color-text)` | Theme variable | Title text color |
| `var(--font-mono)` | Theme variable | Date, hint, arrow, meta typography |
| `var(--font-serif)` | Theme variable | Title typography |
| `var(--font-body)` | Theme variable | Excerpt typography |
| `var(--color-code)` | Theme variable | Pinned label and related code accent |

```mermaid
graph LR
    PC["PostCard.astro"] --> Vars["CSS custom properties"]
    PC --> Fonts["Font family variables"]
    PC -.->|"consumed by"| PH["pages/index.astro"]
    PC -.->|"consumed by"| PS["pages/photography/index.astro"]
    PH -.->|"sorts"| PU["utils/posts.filterSrCompanions"]
```

**Diagram sources**
- [PostCard.astro:57-103](file://src/components/PostCard.astro#L57-L103)
- [index.astro (homepage):1-6](file://src/pages/index.astro#L1-L6)
- [index.astro (photography section):1-4](file://src/pages/photography/index.astro#L1-L4)

**Section sources**
- [PostCard.astro:57-103](file://src/components/PostCard.astro#L57-L103)

## Performance Considerations

- **Zero runtime cost**: The component performs no loops, no network requests, and no third-party imports. The only computation is a single `toLocaleDateString` call and a constant lookup.
- **Single anchor optimization**: Wrapping the card in one `<a>` instead of individual child anchors avoids nested interactive-element bugs and reduces layout recalculations.
- **Hover-only style updates**: Hover effects mutate only `background`, `color`, and `opacity`, all of which are cheap composite layers. No transforms or reflows are triggered.
- **Conditional `meta` node**: The `meta` div is only allocated when `meta` is truthy, avoiding unnecessary DOM nodes for posts that lack extras.
- **Excerpt storage**: Since excerpts live in frontmatter rather than being computed at render time, they are cached by the content loader. Long excerpts are stored once in the compiled JSON payload rather than duplicated in memory per render.

For very large collections, consider paginating or lazy-loading cards further up the chain, since the current components render the full list in a single pass.

## Troubleshooting Guide

### Undefined props cause build failures

Because `title`, `date`, `excerpt`, `href`, and `section` are all declared as required, passing `undefined` for any of them produces a TypeScript/Astro type error at build time. If you see a build failure mentioning an `IndexSignature` or a type mismatch on `PostCard` props, check the calling page's mapping expression — a common culprit is accessing a field that may be absent on some entries (for example reading `post.data.excerpt` when a content file omits the `excerpt` key). Add a fallback or filter those entries out before mapping.

**Section sources**
- [PostCard.astro:1-10](file://src/components/PostCard.astro#L1-L10)
- [index.astro (homepage):164-171](file://src/pages/index.astro#L164-L171)

### Pinned cards do not appear first

If pinned posts remain sorted after their date instead of appearing at the top, verify the sort comparator in the consuming page. The expected order is: pinned first, then descending date. A frequent mistake is negating the return values or comparing ascending dates (`a.date - b.date`), which reverses non-pinned ordering. Also confirm that `pinned` originates from the content frontmatter (`z.boolean().optional().default(false)`) rather than being accidentally coerced.

**Section sources**
- [index.astro (homepage):14-34](file://src/pages/index.astro#L14-L34)
- [index.astro (photography section):8-13](file://src/pages/photography/index.astro#L8-L13)
- [content.config.ts:4-12](file://src/content.config.ts#L4-L12)

### Broken links from malformed `href` values

The component renders `href` verbatim with no validation. Links pointing to non-existent routes (for example a typo in the path segment or a missing leading slash) navigate to Astro's generic 404. Always construct `href` by prefixing the section name and appending the post `id`, as seen in the consumers: `/photography/${post.id}`, `/code/${post.id}`, etc. Note that `post.id` includes the filename suffix, so ensure it matches the route's slug expectation.

**Section sources**
- [PostCard.astro:37](file://src/components/PostCard.astro#L37)
- [index.astro (photography section):30-32](file://src/pages/photography/index.astro#L30-L32)
- [index.astro (homepage):5-33](file://src/pages/index.astro#L5-L33)

### Duplicate translation entries render twice

The homepage aggregates all collections and then passes them through `filterSrCompanions`, which removes entries whose IDs end in `.sr` when their English counterpart already exists. If this utility is removed from a consumer, both the English and Serbian posts appear side by side. Keep `filterSrCompanions` in place whenever aggregating multiple collections.

**Section sources**
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [index.astro (homepage):5-33](file://src/pages/index.astro#L5-L33)

### Empty or overflowing excerpts break the layout

Since `excerpt` is inserted untruncated, very long summaries can stretch the card body and distort the grid. Enforce a reasonable length when writing frontmatter or truncate in the page layer before passing the value to `PostCard`.

**Section sources**
- [PostCard.astro:41](file://src/components/PostCard.astro#L41)

### Customization through CSS classes and theme variables

The component is fully customizable without editing its source:

| Customization Point | Mechanism | Example |
| --- | --- | --- |
| Section tag color | BEM class `tag--{section}` | Add styles for `tag--photography`, `tag--code`, `tag--life`, `tag--art` in global CSS |
| Hover accent color | Theme variable `--color-accent` | Redefine the variable to change title and arrow highlight |
| Divider styling | Class `pinned-divider` and pseudo `::after` | Adjust `gap`, `padding-top`, `height`, and `background` |
| Typography | Font variables `--font-serif`, `--font-mono`, `--font-body` | Swap font stacks globally |
| Spacing and grid | Local `.card` grid rules | Override `grid-template-columns`, `gap`, `padding` in a child scope |
| Mobile breakpoint | Media query `max-width: 640px` | Shift the breakpoint to adapt to different device ranges |
| Pinned title size | Modifier `.card--pinned` | Override the inherited `font-size` from `22px` to `26px` |

Because the styles are scoped to the component's local `<style>` block, overrides must be applied in a parent or global stylesheet, not inline on a specific card.

**Section sources**
- [PostCard.astro:57-103](file://src/components/PostCard.astro#L57-L103)

## Conclusion

`PostCard.astro` is a lean, strongly-typed, self-contained card component that balances expressive presentation with minimal responsibility. Its `Props` interface enforces correctness at build time, the pinned flag drives both a visual separator and an enlarged title, section tags are mapped through a central label table, dates are formatted natively in `en-GB`, and excerpts are rendered verbatim so truncation stays the consumer's decision. Anchors are generated directly from an `href` string, leaving routing concerns to the surrounding Astro file structure. Consumers gain rich customization through CSS classes and theme variables while relying on sensible defaults, and the documented sorting convention ensures pinned posts reliably lead each list. By keeping these contracts — required props, exact section literals, root-relative `href` construction, and pre-computed excerpts — teams can extend the component safely without breaking the card's predictable rendering behavior.