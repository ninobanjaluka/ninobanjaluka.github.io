# Post Card Layout & List Pages

<cite>
**Referenced Files in This Document**
- [PostCard.astro](file://src/components/PostCard.astro)
- [global.css](file://src/content/photography/styles/global.css)
- [index.astro](file://src/pages/index.astro)
- [photography/index.astro](file://src/pages/photography/index.astro)
- [code/index.astro](file://src/pages/code/index.astro)
</cite>

## Table of Contents
1. Introduction
2. Project Structure
3. Core Components
4. Architecture Overview
5. Detailed Component Analysis
6. Dependency Analysis
7. Performance Considerations
8. Troubleshooting Guide
9. Conclusion

## Introduction

The post card system renders uniform project or blog entry rows inside section listing pages and the homepage. Each row displays a date, a colored section tag, the title with an optional excerpt and metadata line, and a navigation arrow. Pinned items can insert a labeled divider before their row. Section listing pages share a responsive container and header layout for their titles.

This document explains how `PostCard.astro` defines the three-column grid, hover states, pinned dividers, and the section label mapping used by the tag classes. It also documents the shared list-page layout and its `clamp()`-based responsive titles, plus the usage patterns in the homepage and per-section listing pages.

## Project Structure

The relevant implementation is split between one reusable component, one global stylesheet, and several Astro page templates:

| Item | Responsibility |
|---|---|
| `src/components/PostCard.astro` | Card component props, HTML structure, CSS, hover transitions, pinned divider, mobile breakpoint |
| `src/content/photography/styles/global.css` | CSS variables, typography, `.tag--*` modifiers, `.list-page`, title/subtitle styles |
| `src/pages/index.astro` | Aggregates all sections, sorts pinned entries, renders six most recent cards |
| `src/pages/photography/index.astro` | Photography section list; computes camera/location metadata |
| `src/pages/code/index.astro` | Code section list; computes tech metadata |

```mermaid
graph TB
  IndexPage["pages/index.astro"]
  PhotoIndex["pages/photography/index.astro"]
  CodeIndex["pages/code/index.astro"]
  PostCard["components/PostCard.astro"]
  GlobalCss["content/photography/styles/global.css"]
  MarkdownPosts["Collection markdown posts"]

  IndexPage --> PostCard
  PhotoIndex --> PostCard
  CodeIndex --> PostCard
  PostCard --> GlobalCss
  IndexPage --> MarkdownPosts
  PhotoIndex --> MarkdownPosts
  CodeIndex --> MarkdownPosts
```

**Diagram sources**
- [index.astro:1-127](file://src/pages/index.astro#L1-L127)
- [photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)
- [code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [global.css:1-188](file://src/content/photography/styles/global.css#L1-L188)

**Section sources**
- [index.astro:1-127](file://src/pages/index.astro#L1-L127)
- [photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)
- [code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)

## Core Components

### PostCard Component

The component accepts `title`, `date`, `excerpt`, `href`, `section`, optional `meta`, and an optional `pinned` boolean. The four supported sections are photography, code, life, and art. A localized short date string is produced for display.

The rendered anchor uses a three-column grid with fixed left and right columns and a flexible center column. The left cell holds the formatted date and a tag element whose class derives from `sectionLabel`. The center cell contains the title, excerpt, and optional metadata div. The right cell contains the arrow character.

Hovering the anchor applies a subtle background change and highlights the title and arrow using the accent color variable. Pinned state adds a `card--pinned` modifier that increases the title size and hides any immediately following pinned-divider through the adjacent sibling selector.

The mobile breakpoint collapses the grid into a single column, moves the date and tag onto one horizontal line, and hides the arrow column entirely.

**Section sources**
- [PostCard.astro:1-33](file://src/components/PostCard.astro#L1-L33)
- [PostCard.astro:34-111](file://src/components/PostCard.astro#L34-L111)

### Shared Styles for Tags and List Pages

The global stylesheet supplies base color, font, and spacing design tokens. The `.tag` element is a small mono-spaced label, and the four `.tag--*` variants apply distinct thin borders and foreground colors:

| Modifier | Border color | Text color |
|---|---|---|
| `.tag--photography` | Semi-transparent amber border | Accent color |
| `.tag--code` | Semi-transparent green border | Code token color |
| `.tag--life` | Semi-transparent purple border | Life token color |
| `.tag--art` | Semi-transparent red border | Art token color |

The same stylesheet defines `.list-page` as a centered block with top, side, and bottom padding, a constrained maximum width, and reduced horizontal padding on narrow viewports. The header receives generous bottom spacing. The title uses `clamp(36px, 5vw, 64px)` so it scales fluidly while staying within readable bounds. The subtitle is italic body text at muted color.

**Section sources**
- [global.css:9-30](file://src/content/photography/styles/global.css#L9-L30)
- [global.css:86-98](file://src/content/photography/styles/global.css#L86-L98)
- [global.css:162-188](file://src/content/photography/styles/global.css#L162-L188)

## Architecture Overview

The component tree for a typical listing page begins with the BaseLayout, wraps content in `.list-page`, includes `.list-page__header`, and maps each collection entry to a PostCard. The card’s tag class comes from the `section` prop via the local section label map, and the tag style comes from the shared stylesheet. Hover behavior is scoped to the card itself, so interactions do not leak into neighboring rows.

```mermaid
flowchart TD
  Collection["Collection data"] --> Sorter["Sort pinned first, then newest"]
  Sorter --> Renderer["Per-post renderer"]
  Renderer --> MetaLine["Build meta text when available"]
  Renderer --> Card["PostCard"]
  Card --> Grid["Three-column card grid"]
  Card --> Tag["Tag variant from section"]
  Card --> Divider{"Pinned?"}
  Divider -->|Yes| PinnedNode["Render pinned divider"]
  Divider -->|No| TitleOnly["Render title and excerpt"]
  PinnedNode --> Grid
  Grid --> HoverState["Title and arrow respond to accent color"]
  Grid --> NarrowScreen["Single column below breakpoint"]
```

[No sources needed since this diagram shows conceptual interaction flow, not exact source structure]

## Detailed Component Analysis

### Post Card Grid and Layout

The root `.card` element establishes:

- `grid-template-columns: 120px 1fr 48px`
- `gap: 28px`
- `align-items: start`
- Bottom border using the shared border token
- Pointer cursor, link styling, and a transitionable background
- Vertical padding above and below each row

The layout contains three explicit regions:

1. **Left region** — formatted date and section tag.
2. **Body region** — title, excerpt, and optional meta div.
3. **Right region** — the arrow.

On viewports narrower than 640 pixels, the grid becomes a single column, gap shrinks to 12 pixels, left region becomes a flex row aligning date and tag, and the right region is hidden.

```mermaid
flowchart LR
  Start["PostCard DOM"] --> LeftCell["Left cell<br/>Date + tag"]
  Start --> BodyCell["Body cell<br/>Title, excerpt, meta"]
  Start --> RightCell["Right cell<br/>Arrow"]
  LeftCell --> DateText["Short English GB date"]
  LeftCell --> TagSpan["tag--section"]
  BodyCell --> Heading["h2 card__title"]
  BodyCell --> Excerpt["p card__excerpt"]
  BodyCell --> MetaDiv["Optional card__meta"]
  RightCell --> Arrow["monospace arrow character"]
```

**Diagram sources**
- [PostCard.astro:26-45](file://src/components/PostCard.astro#L26-L45)
- [PostCard.astro:46-70](file://src/components/PostCard.astro#L46-L70)

#### Hover Transitions

The card hover state:

- Changes the anchor background to a low-opacity white overlay.
- Transitions the title color to the accent variable over 0.2 seconds.
- Transitions the arrow color and opacity together to the accent color.

The arrow starts at reduced opacity and hint color, so it only becomes prominent on hover. Both transitions use existing CSS variables instead of hard-coded color literals.

**Section sources**
- [PostCard.astro:46-56](file://src/components/PostCard.astro#L46-L56)

#### Pinned State Behavior

A pinned card does not change its own grid or box model. Instead:

1. When `pinned` is true, a preceding `.pinned-divider` is rendered.
2. The divider contains a `pinned-divider__label` reading “pinned”.
3. Its pseudo-element draws a full-width horizontal rule behind the label.
4. The selector `.card--pinned + .pinned-divider { display: none }` hides the divider after the first pinned card.
5. The pinned modifier increases the title font size from 22 pixels to 26 pixels.

```mermaid
flowchart TD
  PropReceived["Receive pinned prop"] --> Conditional{"Is pinned true?"}
  Conditional -->|No| RenderCard["Render anchor with default card class"]
  Conditional -->|Yes| RenderDivider["Render pinned-divider"]
  RenderDivider --> RenderPinnedCard["Render anchor with card--pinned"]
  RenderPinnedCard --> AdjacentCheck["Adjacent selector hides next pinned-divider"]
  RenderPinnedCard --> BiggerTitle["Apply larger pinned title"]
  DefaultFlow["Default rendering flow"] --> RenderCard
  RenderCard --> End(["DOM ready"])
  AdjacentCheck --> End
  BiggerTitle --> End
```

**Diagram sources**
- [PostCard.astro:24-45](file://src/components/PostCard.astro#L24-L45)
- [PostCard.astro:56-92](file://src/components/PostCard.astro#L56-L92)

**Section sources**
- [PostCard.astro:24-45](file://src/components/PostCard.astro#L24-L45)
- [PostCard.astro:56-92](file://src/components/PostCard.astro#L56-L92)

### Section Label Mapping and Tag Modifiers

`PostCard.astro` defines `sectionLabel` as a lookup from `photography`, `code`, `life`, and `art` to human-readable names. The span element combines a static `tag` class with a dynamic `tag--${section}` suffix. The actual border and text color come from `.tag--photography`, `.tag--code`, `.tag--life`, and `.tag--art`.

Because the mapped values match exactly the four permitted union members, TypeScript-like validation happens at the interface level even though runtime keys cannot be validated there. If a new section is added, both the props union and the mapping must be updated.

| Section value | Display label | Tag modifier | Typical visual effect |
|---|---|---|---|
| `photography` | Photography | `.tag--photography` | Amber-tinted border and text |
| `code` | Code | `.tag--code` | Green-tinted border and text |
| `life` | Life | `.tag--life` | Purple-tinted border and text |
| `art` | Art | `.tag--art` | Red-tinted border and text |

**Section sources**
- [PostCard.astro:1-23](file://src/components/PostCard.astro#L1-L23)
- [global.css:86-98](file://src/content/photography/styles/global.css#L86-L98)

### List-Page Container and Responsive Header

Each section index template wraps its content in a `.list-page` element with a `.list-page__header` child. Inside the header:

- A section-specific label row precedes the title.
- An `h1` uses `list-page__title`.
- A paragraph uses `list-page__sub`.

The title’s font size is computed with `clamp(36px, 5vw, 64px)`, producing a minimum of 36 pixels, a preferred viewport-relative size of five percent of the viewport width, and a maximum of 64 pixels. This avoids overflow on very wide monitors while remaining readable on small screens.

The container reduces its padding below 640 pixels to preserve more horizontal space for cards. No additional wrapper is required around the heading because these classes are intended to be applied by listing pages rather than by the card component.

**Section sources**
- [global.css:162-188](file://src/content/photography/styles/global.css#L162-L188)

### Usage Patterns

#### Homepage

The homepage gathers collection entries from photography, code, art, and life, filters out companion language duplicates and drafts, attaches a static `section` and `href`, sorts pinned posts first, and limits output to the six most recent items. Each item is rendered through PostCard with `pinned={post.data.pinned}`.

Sorting considers only whether an entry is pinned, followed by descending date comparison. Duplicate filtering happens before collection construction.

#### Per-Section Listing Pages

The photography and code index pages retrieve drafts-free entries, filter companions, apply the same pinned-first-and-newest ordering, and render PostCard entries directly.

Photography builds its optional metadata line by joining non-empty camera and location values. Code joins an array of technology tags when present. These two pages use `section="photography"` and `section="code"`, which select the corresponding tag modifier classes.

Both pages wrap content in `.list-page` and supply `.list-page__header`, `list-page__title`, and `list-page__sub`. The live content of those elements differs per section, but the structure matches across pages.

```mermaid
sequenceDiagram
  participant Route as "Listing route"
  participant Posts as "Content collection"
  participant Sort as "Pinned sorter"
  participant Card as "PostCard"

  Route->>Posts: Load draft-free entries
  Posts-->>Route: Entry records
  Route->>Sort: Apply pinned-first and descending date order
  Sort-->>Route: Ordered entries
  loop One per entry
    Route->>Card: Pass title, date, excerpt, href, section, pinned, meta
    Card->>Card: Format date and section label
    Card-->>Route: Styled row markup
  end
```

**Diagram sources**
- [index.astro:7-50](file://src/pages/index.astro#L7-L50)
- [index.astro:103-127](file://src/pages/index.astro#L103-L127)
- [photography/index.astro:7-44](file://src/pages/photography/index.astro#L7-L44)
- [code/index.astro:7-44](file://src/pages/code/index.astro#L7-L44)
- [PostCard.astro:1-45](file://src/components/PostCard.astro#L1-L45)

**Section sources**
- [index.astro:7-50](file://src/pages/index.astro#L7-L50)
- [index.astro:103-127](file://src/pages/index.astro#L103-L127)
- [photography/index.astro:7-44](file://src/pages/photography/index.astro#L7-L44)
- [code/index.astro:7-44](file://src/pages/code/index.astro#L7-L44)

## Dependency Analysis

The card depends on CSS variables supplied by the global stylesheet rather than inline values. Its `section` prop determines both the visible label and the generated tag class. Pages depend on the content collection API and the companion-filter utility for generating clean cross-language lists. Sorting logic is duplicated across the homepage and per-section indexes; it should stay consistent if later moved into a shared helper.

```mermaid
graph LR
  Variables["CSS variables and tag modifiers"]
  Cards["PostCard"]
  HomePage["pages/index.astro"]
  PhotoPage["pages/photography/index.astro"]
  CodePage["src/pages/code/index.astro"]
  Collections["Astro content collections"]

  HomePage --> Cards
  PhotoPage --> Cards
  CodePage --> Cards
  Cards --> Variables
  Collections --> HomePage
  Collections --> PhotoPage
  Collections --> CodePage
```

**Diagram sources**
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [global.css:9-98](file://src/content/photography/styles/global.css#L9-L98)
- [index.astro:1-127](file://src/pages/index.astro#L1-L127)
- [photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)
- [code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)

**Section sources**
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [global.css:86-98](file://src/content/photography/styles/global.css#L86-L98)

## Performance Considerations

The card uses minimal reflows: CSS-only hover effects, one small transition, and no JavaScript. The three-column grid may trigger column recalculation on width changes, but the media query limit keeps mobile layout simple. Hover transitions operate only on `color`, `opacity`, and `background`, which the compositor can usually handle efficiently.

List pages sort in memory after loading matching posts. For large archives, pagination would reduce initial render cost. The pinned sorting currently performs only a pairwise comparison; maintaining pinned consistency requires keeping every consumer of the same sort function aligned.

## Troubleshooting Guide

### Cards Collapse Unexpectedly on Narrow Screens

If a row appears stacked when a wider layout was expected, check the following:

- The collapse happens at `max-width: 640px`.
- Viewports equal to or smaller than that threshold replace the three-column grid with a single column and hide the arrow.
- Content overflowing the left flex row could push the tag below the date because `align-items` changes behavior inside a single-line flex context.
- Very long titles can cause the single-row layout to exceed available width. Limit metadata length when necessary, or allow natural wrapping.

**Section sources**
- [PostCard.astro:103-111](file://src/components/PostCard.astro#L103-L111)

### Pinned Dividers Overlap or Appear After the First Pinned Card

Verify the relationship between the divider and the card:

1. Only pinned cards receive the `card--pinned` class.
2. The divider is rendered only when `pinned` is true.
3. The adjacent sibling rule targets `.card--pinned + .pinned-divider`, so it hides a pinned divider that follows another pinned card.
4. A pinned divider before the first pinned card remains visible.

If multiple dividers appear where only one is expected, confirm that the card and divider siblings remain direct children and that no extra wrapper element has been inserted between them. Removing either the conditional divider or the `card--pinned` class will break the hiding behavior.

**Section sources**
- [PostCard.astro:24-45](file://src/components/PostCard.astro#L24-L45)
- [PostCard.astro:56-70](file://src/components/PostCard.astro#L56-L70)

### Section Tags Show Wrong Colors

Ensure the `section` prop passes one of the allowed values. If an unexpected tag class appears, update both the props interface and the `sectionLabel` mapping. The CSS relies on the exact modifier suffix; missing `.tag--<section>` rules leave the default `.tag` border and text color in place.

**Section sources**
- [PostCard.astro:1-23](file://src/components/PostCard.astro#L1-L23)
- [global.css:86-98](file://src/content/photography/styles/global.css#L86-L98)

### Titles Do Not Scale Correctly

Confirm that the heading carries `list-page__title`. The responsive sizing is applied only to that class. Replacing it with plain `<h1>` without the class will revert to the theme default and ignore `clamp(36px, 5vw, 64px)`.

**Section sources**
- [global.css:162-188](file://src/content/photography/styles/global.css#L162-L188)

## Conclusion

PostCard provides a compact, grid-based row that adapts cleanly from three columns to one. The pinned feature is handled by DOM order and an adjacent sibling selector rather than by layout tricks. Section labels are centralized in the component while visual identity lives in the shared stylesheet, which makes tag appearance consistent across all listings. The shared `.list-page` styles deliver responsive headings without requiring per-page overrides. Maintaining alignment among the props interface, label mapping, sorting helpers, and section pages is the primary maintenance concern for this feature set.