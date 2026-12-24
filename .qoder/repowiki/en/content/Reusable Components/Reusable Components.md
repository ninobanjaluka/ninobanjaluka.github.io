# Reusable Components

<cite>
**Referenced Files in This Document**
- [PostCard.astro](file://src/components/PostCard.astro)
- [LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [StructuredData.astro](file://src/components/StructuredData.astro)
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [index.astro (homepage)](file://src/pages/index.astro)
- [life/index.astro](file://src/pages/life/index.astro)
- [art/index.astro](file://src/pages/art/index.astro)
- [code/index.astro](file://src/pages/code/index.astro)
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

The noni-portfolio project is an Astro-based personal portfolio site composed of four content collections (photography, code, life, art) plus a small number of static pages. Three presentational components live under `src/components/` and are reused across every collection index page, the homepage grid, and single-post layouts:

- **PostCard.astro** — renders a single blog/art entry as a clickable card with section tag, date, title, excerpt, optional meta line, optional pinned badge, and an arrow indicator.
- **LanguageToggle.astro** — conditionally renders a bilingual SR / EN button whose visibility depends on whether the target post has a Serbian companion file.
- **StructuredData.astro** — injects a `<script type="application/ld+json">` block into the document head carrying schema.org JSON-LD markup.

Together these components bridge Markdown content metadata (title, date, excerpt, pinned flag, tags, tech stack) to user-facing UI and to search-engine semantic markup. They are intentionally thin: no JavaScript runtime logic inside the components themselves; interactivity lives in parent layouts and pages.

## Project Structure

All three components sit one level deep under `src/components/`, following Astro's component convention. Each is a standalone `.astro` file with its own top-level `interface Props` declaration, inline `<style>` block, and direct access to `Astro.props`.

```mermaid
graph TB
    subgraph "Components"
        PostCard["PostCard.astro"]
        LangToggle["LanguageToggle.astro"]
        Structured["StructuredData.astro"]
    end

    subgraph "Layouts"
        Base["BaseLayout.astro"]
        Post["PostLayout.astro"]
    end

    subgraph "Pages - List Views"
        Home["pages/index.astro"]
        LifeIdx["pages/life/index.astro"]
        ArtIdx["pages/art/index.astro"]
        CodeIdx["pages/code/index.astro"]
    end

    Base --> Structured
    Post --> LangToggle
    Post --> Base
    Home --> PostCard
    Home --> LangToggle
    Home --> Base
    LifeIdx --> PostCard
    ArtIdx --> PostCard
    CodeIdx --> PostCard
```

**Diagram sources**
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)

**Section sources**
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

## Core Components

This section provides a high-level summary of each component's contract before diving into detail.

| Component | Required Props | Optional Props | Primary Behavior |
| --- | --- | --- | --- |
| PostCard | `title`, `date`, `excerpt`, `href`, `section` | `meta`, `pinned` | Renders a grid-aligned card with section tag + formatted date, title, excerpt, optional pinned divider and meta line. |
| LanguageToggle | `hasTranslation` | none | Renders a bilingual toggle button only when `hasTranslation` is truthy. |
| StructuredData | `graph` | none | Writes a `<script type="application/ld+json">` node with `@context` and `@graph`. |

**Section sources**
- [PostCard.astro:1-16](file://src/components/PostCard.astro#L1-L16)
- [LanguageToggle.astro:1-10](file://src/components/LanguageToggle.astro#L1-L10)
- [StructuredData.astro:1-8](file://src/components/StructuredData.astro#L1-L8)

## Architecture Overview

At build time, Astro compiles each `.astro` file into static HTML. Content comes from the `astro:content` loader (`getCollection`) and is validated against schemas declared in `content.config.ts`, which defines `title`, `date`, `excerpt`, `tags`, `draft`, `pinned`, `coverImage` as the base fields, then extends them per collection. The list pages filter out drafts, strip Serbian companions via `filterSrCompanions`, sort pinned items first, then by descending date, and hand each record into `PostCard`.

```mermaid
sequenceDiagram
    participant Collection as "astro:content getCollection"
    participant Page as "List Page (e.g. life/index.astro)"
    participant Utils as "utils/posts filterSrCompanions"
    participant Card as "components/PostCard.astro"
    participant Layout as "layouts/BaseLayout.astro"
    participant LD as "components/StructuredData.astro"

    Collection-->>Page: CollectionEntry[] (photography|code|life|art)
    Page->>Utils: filterSrCompanions(posts)
    Utils-->>Page: filtered posts
    Page->>Page: .sort(pinned desc, date desc)
    Page->>Card: render each PostCard({...})
    Page->>Layout: wrap with <BaseLayout jsonLd={...}>
    Layout->>LD: <StructuredData graph={fullGraph}/>
    LD-->>Layout: <script type="application/ld+json">
```

**Diagram sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [life/index.astro:1-43](file://src/pages/life/index.astro#L1-L43)
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

## Detailed Component Analysis

### PostCard.astro

PostCard is the primary list-item visualization. It is consumed by the homepage grid and by each of the four collection index pages.

#### Props Interface

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | Yes | — | Post headline rendered inside `<h2 class="card__title">`. |
| `date` | `Date` | Yes | — | Formatted through `toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })` producing output such as `23 Dec 2026`. |
| `excerpt` | `string` | Yes | — | Body copy rendered inside `<p class="card__excerpt">`. No truncation is applied inside the component; truncation is the caller's responsibility if needed. |
| `href` | `string` | Yes | — | Destination URL used as the `href` of the root anchor element. |
| `section` | `'photography' \| 'code' \| 'life' \| 'art'` | Yes | — | Drives both the tag label (`sectionLabel` map) and the dynamic CSS class `tag tag--{section}`. |
| `meta` | `string` | No | `undefined` | When provided, renders `<div class="card__meta">{meta}</div>` beneath the excerpt. Consumers pass technology stacks or medium/tool summaries. |
| `pinned` | `boolean` | No | `false` | When truthy, a `pinned-divider` element is inserted *before* the card root, and the card receives the extra `card--pinned` modifier class. |

Note that `meta` and `pinned` are not destructured with defaults, so `meta` resolves to `undefined` rather than an empty string when omitted. The conditional `{meta && ...}` guard safely prevents rendering when it is `undefined`.

#### Pinned State Rendering

The pinned visual treatment consists of two parts:

1. A preceding divider element with class `pinned-divider` containing a `<span class="pinned-divider__label">pinned</span>`.
2. A CSS rule that hides the divider immediately following a pinned card (`card--pinned + .pinned-divider { display: none }`), ensuring only the first pinned card gets the divider.

The card itself gains `card--pinned`, which increases the title font size from `22px` to `26px` via `.card--pinned .card__title`. Importantly, the component does **not** perform sorting — sorting is entirely handled by the parent list pages, which compare `a.data.pinned` and fall back to `b.data.date.valueOf() - a.data.date.valueOf()` for ordering.

#### Section Tag Display

A local constant maps each allowed section key to its human-readable label (`Photography`, `Code`, `Life`, `Art`). The rendered tag uses a template literal `tag--{section}` to attach a theme token class. This means adding a new section to the union type requires updating this map in exactly one place.

#### Date Formatting

Dates are always localized with `locale: 'en-GB'` with `day: 'numeric', month: 'short', year: 'numeric'`. All list views and the homepage therefore show the same format regardless of the browser locale. Note that this differs from `PostLayout.astro`, which uses `month: 'long'` for full-post detail pages.

#### Excerpt Truncation

The component outputs the full `excerpt` string verbatim. There is no built-in character limit, word cutoff, or line-clamp CSS applied to `.card__excerpt`. If excerpts vary dramatically in length between entries, layout shifts can occur; callers should keep excerpts concise (the schema in `content.config.ts` stores the field as a plain `string`).

#### Link-to-Detail Behavior

The entire card body is wrapped in an `<a href={href} class="...">` element. Clicking anywhere inside the grid cell navigates to the detail page. The default link styles are overridden to remove underline text decoration, and hover states shift `.card__title` and `.card__arrow` color to `var(--color-accent)` while fading the arrow opacity from `0.4` to `1`. There is no `aria-label` on the anchor, so screen readers will announce whatever textual children exist (date, section tag, title, excerpt) — which is generally sufficient but could be improved for clarity.

#### Responsive Design Notes

Inside the `@media (max-width: 640px)` breakpoint:
- The three-column grid collapses to a single column (`grid-template-columns: 1fr`).
- `.card__left` switches to flexbox and horizontally aligns the date and section tag side-by-side.
- `.card__right` (the arrow) is hidden entirely.
- Padding tightens from `32px 0` to `24px 0`.

Because the grid relies on fixed widths (`120px` left column, `48px` right arrow) on desktop, very narrow viewports below 640px are expected to be handled by the media query.

#### Theming and Customization Options

Theming is driven almost exclusively through CSS custom properties, all of which are consumed from the theme layer in `BaseLayout`:

| Variable | Used By |
| --- | --- |
| `--color-border` | Card bottom border and pinned divider line |
| `--color-hint` | Date text and arrow default color |
| `--color-accent` | Hover state for title and arrow |
| `--color-muted` | Excerpt text |
| `--color-code` | Pinned label text |
| `--font-serif` | Title font family |
| `--font-body` | Excerpt font family |
| `--font-mono` | Date, meta, and arrow font family |

Because these variables are inherited from the root stylesheet, overriding them at the page or layout scope changes PostCard appearance without editing the component. The component also exposes the `meta` slot-like prop for injecting secondary information lines.

#### Usage Examples

Homepage grid (slice limited to 6 entries):

```jsx
<PostCard
    title={post.data.title}
    date={post.data.date}
    excerpt={post.data.excerpt}
    href={post.href}
    section={post.section}
    pinned={post.data.pinned}
/>
```

Collection list pages pass a literal section string and derive the href from `post.id`:

```jsx
<PostCard
    title={post.data.title}
    date={post.data.date}
    excerpt={post.data.excerpt}
    href={`/code/${post.id}`}
    section="code"
    meta={post.data.tech?.join(" · ")}
    pinned={post.data.pinned}
/>
```

For the art collection, `meta` is constructed by joining `medium` and filtered `tools`:

```jsx
meta={[post.data.medium, post.data.tools?.join(", ")]
    .filter(Boolean)
    .join(" · ")}
```

**Section sources**
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [home/index.astro:116-124](file://src/pages/index.astro#L116-L124)
- [life/index.astro:31-40](file://src/pages/life/index.astro#L31-L40)
- [art/index.astro:32-45](file://src/pages/art/index.astro#L32-L45)
- [code/index.astro:31-40](file://src/pages/code/index.astro#L31-L40)

### LanguageToggle.astro

LanguageToggle is the smallest presentational component: a conditional SR / EN toggle button.

#### Props

| Prop | Type | Required | Description |
| --- | --- | --- | --- |
| `hasTranslation` | `boolean` | Yes | Controls visibility. The component renders nothing when `false` or `undefined`. |

#### Conditional Rendering Gate

The entire DOM tree is wrapped in `{hasTranslation && (...)}`, so passing `false` produces zero output nodes — no invisible placeholder, no wasted markup. In `PostLayout.astro`, the value derives from `const hasSr = !!SrContent;`, meaning a Serbian translation must exist as a sibling `.sr.mdx` file and be injected into the layout props for the toggle to appear.

#### Interaction with data-lang-pref Storage

The toggle button itself contains two label spans with `data-lang="en"` and `data-lang="sr"` attributes; the latter carries `style="display:none"` by default. Actual click handling, persistence, and preference propagation happen in the consuming page/layout scripts, not in this component:

- `BaseLayout.astro` runs an inline script on load that reads `localStorage.getItem('post-lang')` and, when it equals `'sr'`, sets `data-lang-pref="sr"` on `<html>`.
- An adjacent inline `<style is:inline>` block applies `[data-lang-pref="sr"] [data-lang="en"] { display: none !important; }` and the reverse for `[data-lang="sr"]`, plus the `.lang-toggle` span toggles.
- `index.astro` additionally writes the preference on click, appending/removing the attribute and persisting `"post-lang"` in `localStorage`.

Because the component emits `data-lang` tokens, it participates directly in that preference-resolution mechanism even though it owns none of the behavior.

#### Accessibility Considerations

- The button uses `type="button"` explicitly, preventing accidental form submission semantics.
- It carries the semantic `class="lang-toggle"` and a `data-toggle-lang` attribute that consumers select for click binding.
- There is no accessible name (`aria-label`) describing the current language or the action ("switch to Serbian"). Adding an aria label expressing the *current* state would allow screen reader users to understand the toggle direction.
- The `SR` / `EN` labels rely solely on visual text; they carry no role beyond being child spans.
- When `hasTranslation` is false, no interactive node is emitted, so focus order is unaffected.

#### Usage Examples

Inside `PostLayout.astro`, passed alongside other post metadata:

```jsx
<LanguageToggle hasTranslation={hasSr} />
```

On the homepage hero row, always visible:

```jsx
<LanguageToggle hasTranslation={true} />
```

**Section sources**
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [PostLayout.astro:33-36](file://src/layouts/PostLayout.astro#L33-L36)
- [PostLayout.astro:140-143](file://src/layouts/PostLayout.astro#L140-L143)
- [BaseLayout.astro:110-119](file://src/layouts/BaseLayout.astro#L110-L119)
- [home/index.astro:60-65](file://src/pages/index.astro#L60-L65)

### StructuredData.astro

StructuredData is a dedicated injector for schema.org JSON-LD.

#### Props Shape

| Prop | Type | Required | Description |
| --- | --- | --- | --- |
| `graph` | `Record<string, unknown>[]` | Yes | An array of schema objects. These are placed under the `@graph` key of the generated payload. |

The component destructures `graph` directly from `Astro.props`. The `Record<string, unknown>` type accepts arbitrary keys per object, which matches how the rest of the app builds graph entries (see `BaseLayout.astro` where `baseGraph` contains `WebSite` and `Person` entries, and `PostLayout.astro` where `blogPostingLd` contributes `WebPage`, `BlogPosting`, and `BreadcrumbList`).

#### Markup Injection

The component outputs a single `<script type="application/ld+json">` node whose content is set via `set:html={JSON.stringify(...)}`. The generated object always wraps the consumer-supplied graph under a `@graph` key and adds a standard `"@context": "https://schema.org"`. Because `set:html` bypasses escaping, the payload must already be valid JSON; `JSON.stringify` guarantees structural correctness as long as `graph` is well-formed.

Consumers never construct the `@context` or `@graph` wrapper themselves — that is centralized here, guaranteeing every injected block conforms to the schema.org spec prefix.

#### Integration Point

`BaseLayout.astro` merges incoming `jsonLd` entries onto a `baseGraph` and passes the result as `graph`:

```
fullGraph = [...baseGraph, ...jsonLd]
<StructuredData graph={fullGraph} />
```

Each page or layout supplies its own contribution:

- Homepage `index.astro` supplies `homepageLd` containing a `ProfilePage` entry.
- `PostLayout.astro` supplies `blogPostingLd` containing `WebPage`, `BlogPosting`, and `BreadcrumbList` entries.

The final JSON-LD document therefore contains the site-wide `WebSite` + `Person` records plus any page-specific records, all under a single `@graph` array.

**Section sources**
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [BaseLayout.astro:16-22](file://src/layouts/BaseLayout.astro#L16-L22)
- [BaseLayout.astro:28-76](file://src/layouts/BaseLayout.astro#L28-L76)
- [BaseLayout.astro:117-119](file://src/layouts/BaseLayout.astro#L117-L119)
- [home/index.astro:52-63](file://src/pages/index.astro#L52-L63)
- [PostLayout.astro:56-104](file://src/layouts/PostLayout.astro#L56-L104)

## Dependency Analysis

The three components have minimal coupling among themselves. Both `PostCard` and `LanguageToggle` depend on CSS custom properties inherited from the theme layer, and `StructuredData` is a leaf utility with no outward imports except the Astro compiler API.

```mermaid
graph LR
    PostsTS["utils/posts.ts<br/>filterSrCompanions"] --> IndexHome["pages/index.astro"]
    PostsTS --> LifeIdx["pages/life/index.astro"]
    PostsTS --> ArtIdx["pages/art/index.astro"]
    PostsTS --> CodeIdx["pages/code/index.astro"]
    IndexHome --> PostCard
    IndexHome --> LangToggle
    LifeIdx --> PostCard
    ArtIdx --> PostCard
    CodeIdx --> PostCard
    IndexHome --> Base["layouts/BaseLayout.astro"]
    LifeIdx --> Base
    ArtIdx --> Base
    CodeIdx --> Base
    PostLayout["layouts/PostLayout.astro"] --> LangToggle
    PostLayout --> Base
    Base --> Structured
```

**Diagram sources**
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [index.astro:1-124](file://src/pages/index.astro#L1-L124)
- [life/index.astro:1-43](file://src/pages/life/index.astro#L1-L43)
- [art/index.astro:1-47](file://src/pages/art/index.astro#L1-L47)
- [code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)
- [BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [PostLayout.astro:1-150](file://src/layouts/PostLayout.astro#L1-L150)

There are no circular dependencies between components and pages. Content validation flows unidirectionally from `content.config.ts` → `getCollection` → list pages → components.

## Performance Considerations

- **Zero runtime DOM work inside components.** None of the three components register event listeners or modify the DOM; interactivity is hoisted to page-level scripts. This keeps component re-renders cheap.
- **No client hydration.** These components render purely static markup during Astro's build-time compilation, so the bundle footprint is limited to the resulting HTML and scoped CSS strings.
- **Conditional rendering avoids unnecessary nodes.** `LanguageToggle` emits nothing when `hasTranslation` is falsy, avoiding wasted style calculations for hidden buttons.
- **One JSON serialization per page.** `StructuredData` performs a single `JSON.stringify` per document instance. Graph arrays are typically small (3–5 entries per page).
- **CSS variable lookup is inherited.** Because PostCard reads theme variables rather than hardcoding colors, changing the palette costs no additional layout recalculation on hover beyond the existing transition durations (0.2s).
- **Date formatting runs once per card instance.** `toLocaleDateString` is called per card render; for large lists this is acceptable since it operates on already-resolved `Date` objects.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Undefined Props

**Symptom:** A card shows an empty title, broken date output, or no meta line.

**Cause:** `title`, `date`, `excerpt`, and `href` are required and destructured without defaults. Passing `undefined` propagates straight into JSX, yielding an empty anchor or a thrown `toDateString` error on `undefined`.

**Resolution:** Ensure every call site always supplies all five required props. For `meta` and `pinned`, omitting them is safe because the component guards `meta` conditionally and defaults `pinned` to `false`. The art list page demonstrates safe handling by filtering `null`s before joining `tools`.

**Section sources**
- [PostCard.astro:1-10](file://src/components/PostCard.astro#L1-L10)
- [art/index.astro:36-45](file://src/pages/art/index.astro#L36-L45)

### Pinned Cards Not Sorting

**Symptom:** Cards appear in chronological order and ignored pinned flags, or pinned items scatter among posts.

**Cause:** PostCard does **no sorting**. The sorting logic lives in every list page using `a.data.pinned` and `a.data.date.valueOf()`. If a caller forgets the `.sort(...)` chain, pinned status has no effect. Additionally, the pinned divider only renders if `pinned` is truthy *and* the item appears first in DOM order, so incorrectly sorted cards can produce confusing divider placement.

**Resolution:** Apply the standard sort pattern found in `life/index.astro`, `art/index.astro`, `code/index.astro`, and `index.astro`: return `-1` when the left is pinned and the right is not, `1` for the opposite, otherwise compare dates in descending order.

**Section sources**
- [PostCard.astro:17-36](file://src/components/PostCard.astro#L17-L36)
- [life/index.astro:10-16](file://src/pages/life/index.astro#L10-L16)
- [art/index.astro:9-15](file://src/pages/art/index.astro#L9-L15)
- [code/index.astro:9-15](file://src/pages/code/index.astro#L9-L15)
- [index.astro:35-42](file://src/pages/index.astro#L35-L42)

### Toggle Appearing Without Valid Translations

**Symptom:** The SR / EN button shows up on a page that has no Serbian companion.

**Cause:** The button is guarded by `hasTranslation`, but in `index.astro` it is passed the literal `true`, making it always visible. On post pages, `hasSr` is computed from `!!SrContent`, which is injected only when the layout receives a Serbian content node.

**Resolution:** Verify that the `.sr.mdx` counterpart exists alongside the English file and that the routing layer (`[slug].astro`) populates the `SrContent` prop. Never force `hasTranslation={true}` on pages where translation presence must be dynamic.

**Section sources**
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [PostLayout.astro:33-36](file://src/layouts/PostLayout.astro#L33-L36)
- [index.astro:60-65](file://src/pages/index.astro#L60-L65)

### Invalid JSON-LD Output

**Symptom:** Schema markup fails validation or search consoles report parse errors.

**Cause:** `StructuredData` uses `set:html`, which inserts raw HTML. If `graph` is undefined or contains non-serializable values, `JSON.stringify` still runs but produces malformed payloads.

**Resolution:** Always pass an array of plain objects from `BaseLayout.astro`'s merge logic. Keep graph entries free of function references, symbols, or non-serializable types — the existing entries from `BaseLayout.astro` and `PostLayout.astro` satisfy this.

**Section sources**
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [BaseLayout.astro:70-76](file://src/layouts/BaseLayout.astro#L70-L76)

### Accessible Label Missing on Toggle Button

**Symptom:** Screen readers do not announce what pressing the toggle does.

**Cause:** The component emits a bare `<button class="lang-toggle">` with no `aria-label`.

**Resolution:** Add an `aria-label` that describes the *current* language, dynamically updated alongside the click handler in the consuming page/script.

**Section sources**
- [LanguageToggle.astro:8-12](file://src/components/LanguageToggle.astro#L8-L12)

### Anchor Without Clear Target Announced

**Symptom:** Screen readers enumerate card contents but do not clarify that the whole card navigates somewhere.

**Cause:** The root `<a>` has no `aria-label` describing the destination title.

**Resolution:** Add an `aria-label` derived from the `title` prop (for example, a label combining the title and section) so the navigation intent is explicit.

**Section sources**
- [PostCard.astro:38-56](file://src/components/PostCard.astro#L38-L56)

## Conclusion

The three presentational components form a clean separation of concerns within the portfolio:

- **PostCard.astro** owns visual presentation and CSS variables, accepting strongly-typed props including the discriminated `section` union and leaving sorting, truncation, and localization policy to consumers.
- **LanguageToggle.astro** is a minimal gate keeping a bilingual button's visibility coupled to the presence of Serbian content, delegating all stateful behavior to parent scripts and the `data-lang-pref` system established in `BaseLayout.astro`.
- **StructuredData.astro** centralizes the schema.org wrapper so every JSON-LD injection is consistent across the site, receiving only the `graph` array it forwards under `@graph`.

Keeping the components thin and the behavioral logic in layouts and pages ensures predictable build-time rendering, zero client-side overhead, and straightforward customization through CSS custom properties. When extending the system, the patterns shown above — a strict `interface Props`, conditional gating, CSS variable-driven theming, and parent-owned sorting/interactivity — should be followed for consistency.

[No sources needed since this section summarizes without analyzing specific files]