# Responsive Breakpoints & Grid Behavior

<cite>
**Referenced Files in This Document **
- [src/components/PostCard.astro](file://src/components/PostCard.astro)
- [src/content/photography/styles/global.css](file://src/content/photography/styles/global.css)
- [src/layouts/BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [src/layouts/PostLayout.astro](file://src/layouts/PostLayout.astro)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Breakpoint Strategy](#breakpoint-strategy)
3. [Grid Collapse on Mobile](#grid-collapse-on-mobile)
4. [Responsive Typography and Scaling](#responsive-typography-and-scaling)
5. [Images and Horizontal Overflow](#images-and-horizontal-overflow)
6. [Section Checklist](#section-checklist)
7. [Troubleshooting](#troubleshooting)
8. [Summary](#summary)

## Introduction

This project uses a deliberately minimal responsive strategy. Instead of many device targets, it relies on one primary mobile breakpoint at `max-width: 640px` and scales fluid typography with `clamp()`. The design goal is predictable behavior on phones while keeping desktop layout readable and visually consistent.

The relevant styles live primarily inside:

- A global photography stylesheet that defines baseline rules for typography, images, prose content, horizontal scrolling code blocks, and the section listing pages.
- A post card component that builds each grid row.
- Two page layouts handling main post headers and list-page padding.

Because this documentation analyzes repository code, no external style references are assumed beyond what is present in those files.

[No sources needed since this section describes purpose only]

## Breakpoint Strategy

### Single Mobile Breakpoint

The project applies `@media (max-width: 640px)` as its standard mobile trigger. It appears in:

| Location | Purpose |
|---|---|
| Post card component | Collapses the three-column post card into a single column, hides the arrow indicator, moves date and tag onto one line, and reduces vertical padding. |
| Photography global stylesheet | Reduces `.list-page` padding from `80px 48px 120px` to `48px 20px 80px`. |
| Main index page | Applies an index-specific mobile adjustment block. |
| Tag listing page | Applies a tag-list header adjustment block. |
| Post layout | Toggles hero height and tightens post padding below `640px`; also switches lightbox behavior on small viewports or short viewport heights. |
| Base layout | Applies base-layout spacing adjustments. |

All breakpoints share the same logical meaning: treat anything under or equal to 640 CSS pixels wide as mobile.

```mermaid
flowchart TD
    Viewport["Viewport width"] --> Compare{"Is width <= 640px?"}
    Compare -->|"Yes"| Mobile["Apply mobile styles"]
    Compare -->|"No"| Desktop["Keep desktop layout"]
    Mobile --> Column["Stack cards<br/>hide arrow<br/>tighten padding"]
    Desktop --> Columns["Use three-column grid<br/>show full metadata<br/>preserve large padding"]
```

**Diagram sources **
- [src/components/PostCard.astro:106-111](file://src/components/PostCard.astro#L106-L111)
- [src/content/photography/styles/global.css:174-184](file://src/content/photography/styles/global.css#L174-L184)
- [src/layouts/PostLayout.astro:439-451](file://src/layouts/PostLayout.astro#L439-L451)

**Section sources**
- [src/components/PostCard.astro:106-111](file://src/components/PostCard.astro#L106-L111)
- [src/content/photography/styles/global.css:174-184](file://src/content/photography/styles/global.css#L174-L184)
- [src/layouts/PostLayout.astro:439-504](file://src/layouts/PostLayout.astro#L439-L504)

## Grid Collapse on Mobile

### Post Card Layout

A post card starts as a three-column CSS grid:

| Column | Size | Purpose |
|---|---:|---|
| Date | Fixed `120px` | Shows the formatted publication date. |
| Body | `1fr` | Holds title, excerpt, and optional meta. |
| Arrow | Fixed `48px` | Provides a right-pointing arrow affordance. |

On screens wider than `640px`, the rows keep this layout with a `28px` gap and generous top/bottom padding. On mobile, the grid becomes:

- One column set to `1fr`.
- Reduced `12px` gap.
- Reduced vertical padding from `32px` to `24px`.
- `.card__left` becomes a flex row placing date and tag side by side with `12px` gap.
- `.card__right`, which contains the arrow, is hidden with `display: none`.

```mermaid
flowchart LR
    Desktop["Desktop grid:<br/>date 120px<br/>body 1fr<br/>arrow 48px"] --> Small["Mobile media query"]
    Small --> Stack["Single 1fr column"]
    Stack --> Metadata["Date and tag move onto one row"]
    Stack --> Hide["Arrow column is hidden"]
    Stack --> Padding["Vertical padding drops"]
```

**Diagram sources **
- [src/components/PostCard.astro:106-111](file://src/components/PostCard.astro#L106-L111)

### Why the Change Works

- The fixed date and arrow columns become unnecessary when space is scarce, so removing them avoids unwanted wrapping.
- Making `.card__left` a horizontal flex container keeps both label elements visible without stacking vertically.
- Removing the third column frees the entire width for the title and excerpt.

**Section sources**
- [src/components/PostCard.astro:70-111](file://src/components/PostCard.astro#L70-L111)

## Responsive Typography and Scaling

### Fluid Title Scaling with clamp()

Fluid sizing is applied through `clamp(minimum, preferred, maximum)`. The project uses two notable variants:

| Rule | Minimum | Preferred | Maximum | Where Used |
|---|---:|---:|---:|---|
| List page section title | `36px` | `5vw` | `64px` | Photography global stylesheet |
| Post title | `36px` | `6vw` | `64px` | Post layout |

The `clamp()` call ensures text never shrinks below its minimum nor grows past its maximum, while letting the viewport percentage value scale smoothly between those bounds. Because both titles use the same endpoint values, section headings and individual post headings respond consistently across screen widths.

```mermaid
flowchart LR
    Width["Viewport width increases"] --> Scale["Preferred vw value increases"]
    Scale --> Bounds["Value is clamped"]
    Bounds --> Min["Not smaller than 36px"]
    Bounds --> Max["Not larger than 64px"]
```

**Diagram sources **
- [src/content/photography/styles/global.css:174-178](file://src/content/photography/styles/global.css#L174-L178)
- [src/layouts/PostLayout.astro:390-400](file://src/layouts/PostLayout.astro#L390-L400)

### Smooth Scrolling Flag

Smooth anchor scrolling is enabled once at the root level by setting `scroll-behavior: smooth` on `html` inside the photography global stylesheet. This improves internal navigation anchors such as jump links, without requiring JavaScript.

**Section sources**
- [src/content/photography/styles/global.css:28](file://src/content/photography/styles/global.css#L28)

## Images and Horizontal Overflow

### Fluid Image Baseline

The global rule makes every image shrink inside its container:

- `max-width: 100%` prevents images from exceeding their content width.
- `height: auto` preserves aspect ratio.
- `display: block` removes default inline spacing quirks.

Prose images additionally receive rounded corners and `margin: 2rem 0` for visual breathing room above and below paragraphs. In post-related lightboxes, the image can temporarily override `max-width: none` so the largest available size fits the viewport during zoomed viewing.

```mermaid
flowchart TD
    Image["Raw image"] --> Container["Container width"]
    Container --> Limit{"Image wider than container?"}
    Limit -->|"Yes"| Shrink["Scale down to max-width 100%"]
    Limit -->|"No"| Keep["Keep natural width"]
    Shrink --> Aspect["Height stays proportional"]
    Keep --> Aspect
    Aspect --> Prose["Prose adds margin and border radius"]
```

**Diagram sources **
- [src/content/photography/styles/global.css:45](file://src/content/photography/styles/global.css#L45)
- [src/content/photography/styles/global.css:170-171](file://src/content/photography/styles/global.css#L170-L171)
- [src/layouts/PostLayout.astro:466-472](file://src/layouts/PostLayout.astro#L466-L472)

### Code Blocks May Scroll Horizontally

Both layouts allow long preformatted code to scroll horizontally instead of wrapping awkwardly:

- The photography global stylesheet gives prose `<pre>` elements `overflow-x: auto` and a bottom margin.
- The post layout adds a dedicated overflow-scrolling lightbox region for very narrow or short viewports, hiding its scrollbar but enabling horizontal swipe movement.

This means wide tables, ASCII art, terminal output, or long file paths can remain readable by swiping rather than breaking the grid.

**Section sources**
- [src/content/photography/styles/global.css:139-144](file://src/content/photography/styles/global.css#L139-L144)
- [src/layouts/PostLayout.astro:496-504](file://src/layouts/PostLayout.astro#L496-L504)

## Section Checklist

Use this checklist when adding or updating a component so its mobile behavior matches the rest of the site.

### Before Adding Styles

1. Check whether the existing `@media (max-width: 640px)` pattern already covers the needed case.
2. Do not add a new mobile threshold unless there is a documented layout reason.
3. Prefer one shared breakpoint per feature family.

### For Grids and Rows

1. Start with a desktop grid using explicit columns or flex rows.
2. Inside the `640px` query, switch to `1fr` where appropriate.
3. Reduce gaps proportionally after collapsing.
4. Remove decorative columns such as arrows, icons, or fixed metadata when space is constrained.
5. Move related inline metadata next to each other with flexbox if stacking it would harm readability.

### For Text

1. Use `clamp()` for headlines that must grow naturally.
2. Keep minimum values legible.
3. Keep maximum values within typical reading widths.
4. Avoid absolute `px` font sizes on content meant to scale.
5. Recheck anchor-scrolling dependencies when adding section links.

### For Images

1. Never bypass `max-width: 100%; height: auto;` unless a fullscreen viewer requires it.
2. Wrap large images in containers that define reasonable limits.
3. Preserve aspect ratio rather than forcing fixed dimensions.
4. If an element may exceed its parent, explicitly choose `overflow-x: auto` and test swipe scrolling.

### For Lists and Pages

1. Reduce left and right padding inside the `640px` breakpoint.
2. Preserve top padding required by headers or hero areas.
3. Confirm that margins between sections still feel balanced on small screens.
4. Test headings, excerpts, tags, and actions as stacked stacks.

### Verification Steps

1. Test at `360px`, `480px`, `640px`, and `768px`.
2. Confirm the three-column grid collapses at or before `640px`.
3. Confirm the arrow column is hidden on mobile.
4. Confirm date and tag sit on one row if they belong together.
5. Confirm text remains readable with `clamp()` at both ends of its range.
6. Confirm images do not overflow horizontally.
7. Confirm long code blocks scroll instead of wrapping unpredictably.

**Section sources**
- [src/components/PostCard.astro:106-111](file://src/components/PostCard.astro#L106-L111)
- [src/content/photography/styles/global.css:45](file://src/content/photography/styles/global.css#L45)
- [src/content/photography/styles/global.css:139-171](file://src/content/photography/styles/global.css#L139-L171)
- [src/layouts/PostLayout.astro:439-504](file://src/layouts/PostLayout.astro#L439-L504)

## Troubleshooting

### Grid Refuses to Collapse

If a custom card or listing does not collapse under `640px`:

- Verify the grid uses either CSS grid or flexbox. Fixed children or hard `width` values can prevent switching to `1fr`.
- Ensure the media query uses exactly `max-width: 640px`. A different pixel value will skip the intended mobile branch.
- Replace column widths, `min-width`, or `flex-basis` constraints with relative units inside the query.
- Confirm nested grids inherit column changes or receive their own mobile override.
- Remove hidden decorative columns before testing the collapsed state.

Common symptoms and fixes include:

| Symptom | Likely cause | Fix direction |
|---|---|---|
| Three tiny columns on mobile | Columns kept fixed widths | Switch to `1fr` and remove fixed widths |
| Content wraps irregularly | Hard widths and missing gap adjustment | Use one stack column, adjust `gap` |
| Arrow overlaps title | Third column still present | Hide the arrow column on mobile |
| Date and tag stack badly | No flex arrangement | Make metadata container a flex row with small gap |

### Content Overflows Inside `overflow-x: auto` Code Blocks

When a code block produces unexpected scrollbars or clipped text:

1. Check whether the element has `overflow-x: auto`. That value allows horizontal movement but does not break words automatically.
2. Avoid `white-space: nowrap` unless word-breaking is truly unwanted.
3. Avoid absolute widths that exceed the container.
4. Test long identifiers, URLs, and terminal output.
5. For lightbox regions, confirm touch-friendly scrolling properties are still active on narrow viewports.
6. If content must wrap, add `word-break: break-word` or split long tokens instead of forcing invisible clipping.
7. Remember that prose `<pre>` elements intentionally scroll because syntax highlighting and formatting should stay aligned.

```mermaid
flowchart TD
    Start["Code or table overflows"] --> Inspect["Inspect overflow rule"]
    Inspect --> HasScroll{"Has horizontal scroll?"}
    HasScroll -->|"Yes"| Tokenize["Split or wrap long tokens"]
    HasScroll -->|"No"| AddScroll["Enable overflow-x"]
    Tokenize --> Verify{"Still usable?"}
    AddScroll --> Verify
    Verify -->|"No"| Adjust["Remove nowrap or absolute width"]
    Adjust --> Verify
    Verify -->|"Yes"| Done["Mobile layout acceptable"]
```

**Diagram sources **
- [src/content/photography/styles/global.css:139-144](file://src/content/photography/styles/global.css#L139-L144)
- [src/layouts/PostLayout.astro:496-504](file://src/layouts/PostLayout.astro#L496-L504)

### Images Cause Unexpected Width

If an image pushes layout beyond the viewport:

- Keep `max-width: 100%; height: auto;`.
- Ensure no ancestor forces a larger explicit width.
- Verify prose margins do not combine with padding to create excessive left/right pressure on very small screens.
- Allow lightbox images to override `max-width: none` only inside the modal context.

**Section sources**
- [src/content/photography/styles/global.css:45](file://src/content/photography/styles/global.css#L45)
- [src/content/photography/styles/global.css:139-144](file://src/content/photography/styles/global.css#L139-L144)
- [src/layouts/PostLayout.astro:466-504](file://src/layouts/PostLayout.astro#L466-L504)

## Summary

The responsive strategy for this portfolio is intentionally small:

- Use `@media (max-width: 640px)` as the single mobile breakpoint for component-level layout changes.
- Collapse grids to `1fr`, hide decorative columns like the arrow, place compact metadata on one row, and reduce vertical padding.
- Scale headline text fluidly with `clamp()`, using matching minimum and maximum endpoints so section and post headings behave consistently.
- Keep images fluid with `max-width: 100%; height: auto;`, let prose images gain comfortable vertical margins, and permit horizontal scrolling for wide code content.
- Enable smooth anchor scrolling at the root level.
- Extend components by following the existing pattern rather than introducing new breakpoints.

Following this approach keeps the site predictable, easy to audit, and straightforward to extend as new posts, pages, and components are added.

[No sources needed since this section summarizes without analyzing specific files]