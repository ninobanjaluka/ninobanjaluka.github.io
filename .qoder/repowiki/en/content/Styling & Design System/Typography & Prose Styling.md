# Typography & Prose Styling

<cite>
**Referenced Files in This Document**
- [global.css](file://src/content/photography/styles/global.css)
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [PostCard.astro](file://src/components/PostCard.astro)
- [golden-hour-vrbas.mdx](file://src/content/photography/golden-hour-vrbas.mdx)
- [code-slug.astro](file://src/pages/code/[slug].astro)
- [package.json](file://package.json)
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

This document explains how typography and prose styling are implemented across the noni-portfolio site. It covers the type scale, the `.prose` rendering rules for MDX content, the Google Fonts preconnect/loading strategy inside `BaseLayout`, the font-family fallback stacks, and the grain-overlay noise texture applied via the `body::after` pseudo-element. It also gives practical guidance on writing correctly-styled MDX and on introducing a new typeface consistently through design tokens only.

The goal is to make the system understandable for readers who are not deeply familiar with CSS or Astro, while remaining precise enough for implementers who need to extend it.

## Project Structure

Typography and prose styling live in two primary places:

- A single global stylesheet (`global.css`) that defines every design token (CSS custom properties), resets, body font settings, heading baseline rules, the grain overlay, tags, labels, and the `.prose` class used for MDX content.
- Layout components (`BaseLayout.astro`, `PostLayout.astro`, `PostCard.astro`) that wire Google Fonts into the `<head>` and apply type scale utilities throughout the page shell.
- Content written as MDX under `src/content/*` that is rendered into the `.prose` container by Astro's MDX runtime.

```mermaid
graph TB
    subgraph "Styles"
        G["global.css<br/>design tokens, body, headings,<br/>.prose, tags, labels"]
    end

    subgraph "Layouts"
        B["BaseLayout.astro<br/>Google Fonts preconnect & load"]
        P["PostLayout.astro<br/>post header, dates, tags"]
        C["PostCard.astro<br/>card titles, dates, meta"]
    end

    subgraph "Content"
        M["MDX files<br/>under src/content/*"]
        R["[slug].astro<br/>renders MDX"]
    end

    B --> G
    P --> G
    C --> G
    M --> R
    R --> P
    P --> B
```

**Diagram sources**
- [global.css:1-188](file://src/content/photography/styles/global.css#L1-L188)
- [BaseLayout.astro:1-80](file://src/layouts/BaseLayout.astro#L1-L80)
- [PostLayout.astro:300-528](file://src/layouts/PostLayout.astro#L300-L528)
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [code-slug.astro:1-41](file://src/pages/code/[slug].astro#L1-L41)

**Section sources**
- [global.css:1-188](file://src/content/photography/styles/global.css#L1-L188)
- [BaseLayout.astro:1-80](file://src/layouts/BaseLayout.astro#L1-L80)
- [PostLayout.astro:300-528](file://src/layouts/PostLayout.astro#L300-L528)
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [code-slug.astro:1-41](file://src/pages/code/[slug].astro#L1-L41)

## Core Components

### Type Scale

The entire type scale is derived from three font families declared as CSS custom properties in the `:root` block of the global stylesheet:

| Variable | Value | Purpose |
|---|---|---|
| `--font-serif` | `'Cormorant Garamond', Georgia, serif` | Used for headings `h1`–`h4` plus card titles and post titles |
| `--font-body` | `'Crimson Pro', Georgia, serif` | Used for all paragraph-level reading text |
| `--font-mono` | `ui-monospace, 'SF Mono', monospace` | Used for labels, tags, dates, metadata, and inline code |

The base reading experience lives on `html { scroll-behavior: smooth; }` and `body`:

- Font size: 18px
- Line height: 1.7
- Font family: `var(--font-body)`
- Antialiasing enabled via `-webkit-font-smoothing: antialiased`

Headings share a unified rule:

- Font family: `var(--font-serif)`
- Font weight: 300
- Line height: 1.1

These three values (size, family, weight, line-height) form the anchor point for every other type decision in the site. There is no explicit `h1`–`h4` sizing in the global stylesheet; sizing is delegated to component-specific contexts such as `.prose h2`, `.prose h3`, and the layout components' own heading rules.

**Section sources**
- [global.css:8-62](file://src/content/photography/styles/global.css#L8-L62)

### The `.prose` Class

The `.prose` class is the single source of truth for rendering MDX content. It is applied automatically when Astro's MDX renderer output is placed inside an element with this class — in practice, by the route pages that wrap `<Content />` or its children.

Key behaviors:

| Element / Selector | Behavior |
|---|---|
| `.prose` | `font-family: var(--font-body)`, `font-size: 19px`, `line-height: 1.8`, muted text color, max-width constrained to `var(--max-w-text)` |
| `.prose h2` | `font-size: 32px`, full-color heading, generous top/bottom spacing |
| `.prose h3` | `font-size: 24px`, full-color heading, moderate spacing |
| `.prose p` | `margin-bottom: 1.4rem` |
| `.prose a` | Accent color with a subtle dashed-style bottom border that fully highlights on hover |
| `.prose pre` | Dark background from `var(--color-bg3)`, bordered box using `var(--color-border)`, rounded corners, horizontal overflow scrolling, compact `14px` text |
| `.prose code:not(pre code)` | Monospace family, relative `0.85em` size, dark background, small padding, accent color from `var(--color-code)` |
| `.prose blockquote` | Left accent-colored border, left padding, italic muted text |
| `.prose img` | Rounded corners, vertical margin |
| `.prose hr` | Horizontal divider using `var(--color-border)` with no visible border shape |

The distinction between `.prose code:not(pre code)` and `.prose pre` is important: inline code uses the accent color and compact sizing, whereas fenced code blocks get a prominent bordered panel.

**Section sources**
- [global.css:118-188](file://src/content/photography/styles/global.css#L118-L188)

### Labels, Tags, and Dates

Mono-type elements at the smallest sizes are standardized:

| Class | Size | Letter-spacing | Transform | Notes |
|---|---|---|---|---|
| `.section-label` | 11px | 0.2em | uppercase | Section headings; accent color |
| `.tag` | 10px | 0.12em | uppercase | Category pills with per-section borders |
| `.lang-toggle` | 10px | 0.15em | uppercase | Language toggle button |
| `.post__date` | 11px | 0.1em | none | Post date, muted hint color |
| `.post__detail-label` | 9px | 0.15em | uppercase | Detail field labels (Camera, Location, Stack, Repo) |
| `.card__date` | 9px | 0.15em | uppercase | Card listing date |
| `.pinned-divider__label` | 9px | 0.15em | uppercase | Pinned section marker |

Per-section tag colors come from semantic variables: `--color-accent` (photography), `--color-code` (code), `--color-life` (life), `--color-art` (art). Each gets a matching semi-transparent border.

**Section sources**
- [global.css:64-116](file://src/content/photography/styles/global.css#L64-L116)
- [PostLayout.astro:400-470](file://src/layouts/PostLayout.astro#L400-L470)
- [PostCard.astro:40-110](file://src/components/PostCard.astro#L40-L110)

### Grain Overlay

A subtle visual texture is layered over the entire viewport using `body::after`. This creates a fine film-grain feel without affecting any descendant element:

- `position: fixed` + `inset: 0` cover the viewport regardless of scroll.
- `pointer-events: none` so clicks pass through to content below.
- `z-index: 9999` ensures the overlay sits above everything but below interactive focus outlines that would otherwise be hidden behind it.
- `opacity: 0.025` makes the texture extremely faint.
- Background is an inline SVG data URL containing a `<filter id="noise">` built with `feTurbulence` using `fractalNoise`, `baseFrequency='0.9'`, `numOctaves='4'`, and `stitchTiles='stitch'`, tiled across a 256×256 viewBox.
- `background-repeat: repeat` + `background-size: 128px` tile the texture at half its native resolution for a softer look.

Because the filter is embedded as a data URL, there is no additional network request for the noise image.

**Section sources**
- [global.css:63-79](file://src/content/photography/styles/global.css#L63-L79)

## Architecture Overview

The typography architecture is deliberately flat: one stylesheet owns all tokens and prose rules, while layouts compose them. There is no CSS-in-JS layer or design-system package.

```mermaid
flowchart TD
    Start(["Page Render"]) --> Base["BaseLayout.astro head<br/>preconnect + google fonts stylesheet"]
    Base --> Global["global.css :root<br/>--font-*, --color-*"]
    Global --> Body["body<br/>font-size 18px, line-height 1.7"]
    Body --> Headings["h1-h4<br/>font-family var(--font-serif), weight 300, lh 1.1"]
    Body --> Prose[".prose<br/>font-size 19px, lh 1.8"]
    Prose --> H2[".prose h2 = 32px"]
    Prose --> H3[".prose h3 = 24px"]
    Prose --> InlineCode[".prose code (not pre)<br/>var(--font-mono), var(--color-code)"]
    Prose --> PreBlock[".prose pre<br/>var(--color-bg3), var(--color-border)"]
    Prose --> Blockquote[".prose blockquote<br/>accent left border"]
    Prose --> Images[".prose img"]
    Prose --> Divider[".prose hr"]
    Global --> Grain["body::after<br/>SVG fractalNoise 0.025 opacity"]
```

**Diagram sources**
- [global.css:8-188](file://src/content/photography/styles/global.css#L8-L188)
- [BaseLayout.astro:52-60](file://src/layouts/BaseLayout.astro#L52-L60)

## Detailed Component Analysis

### Google Fonts Preconnection and Loading

Google Fonts are loaded from `BaseLayout.astro`'s `<head>`:

1. Two `preconnect` links are emitted for `https://fonts.googleapis.com` and `https://fonts.gstatic.com` (the latter with `crossorigin`). This reduces DNS/TLS handshakes for the actual font fetches.
2. A single `rel="stylesheet"` link loads a concatenated Google Fonts API URL requesting three families:
   - **Cormorant Garamond**: italics and weights `0,300; 0,400; 0,600; 1,300; 1,400`
   - **Crimson Pro**: regular and italic `0,400; 1,400`
   - **IBM Plex Mono**: weights `400; 500`
3. The request uses `display=swap`, which returns a fast-loading fallback immediately and swaps in the web font once ready, avoiding invisible text during load.

Note that the IBM Plex Mono family is requested but the active `--font-mono` variable falls back to `ui-monospace` and `SF Mono` first, so the remote download only acts as a final backup for users without local monospace fonts.

The CDN URLs are hard-coded constants rather than configurable variables, which is acceptable because the set of families is intentionally tiny and rarely changes.

**Section sources**
- [BaseLayout.astro:52-60](file://src/layouts/BaseLayout.astro#L52-L60)
- [global.css:14-16](file://src/content/photography/styles/global.css#L14-L16)

### MDX Rendering Pipeline

MDX content is authored as `.mdx` files under `src/content/{photography,code,life,art}`. Each has a corresponding `[slug].astro` route that renders it. The flow is:

```mermaid
sequenceDiagram
    participant Browser as "Browser"
    participant Route as "[slug].astro"
    participant Astro as "astro:content render()"
    participant Layout as "PostLayout.astro"
    participant Styles as "global.css"
    participant Page as ".prose element"

    Browser->>Route: Visit /code/:slug
    Route->>Astro: getCollection("code")
    Astro-->>Route: CollectionEntry[]
    Route->>Astro: render(post)
    Astro-->>Route: { Content }
    Route->>Layout: props (title, date, excerpt, tags, tech, repo...)
    Layout->>Styles: import global.css
    Layout->>Page: <Content /> rendered inside wrapper
    Note over Page: .prose styles apply (h2/h3/p/pre/code/blockquote/hr)
    Layout-->>Browser: Final HTML with styled prose
```

**Diagram sources**
- [code-slug.astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [PostLayout.astro:1-60](file://src/layouts/PostLayout.astro#L1-L60)
- [global.css:118-188](file://src/content/photography/styles/global.css#L118-L188)

The `[slug].astro` routes perform two notable operations relevant to typography:

- They call `render(post)` from `astro:content` and destructure `Content`, then inject it into `PostLayout`.
- They resolve companion `.sr.mdx` files using `import.meta.glob`, extract the Serbian title/excerpt, and pass them down as `SrContent`, `srTitle`, and `srExcerpt` props so both language versions can be toggled on the same page.

The SR companion resolution itself does not affect prose styles, but it does influence which headline/excerpt gets shown based on the language preference attribute set by `BaseLayout.astro`.

**Section sources**
- [code-slug.astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [BaseLayout.astro:70-100](file://src/layouts/BaseLayout.astro#L70-L100)

### Writing MDX That Produces Correctly Styled Prose

To take advantage of the `.prose` rules, write standard Markdown/MDX and let the renderer produce the default elements. No extra classes are needed. Examples of what works out of the box:

- Paragraphs → `.prose p` gets the 19px / 1.8 spacing rhythm.
- `## Heading` → `.prose h2` at 32px.
- `### Subheading` → `.prose h3` at 24px.
- `**bold text**` → bolded within body font.
- `` `inline code` `` → `.prose code:not(pre code)` with monospace + accent color.
- Fenced code blocks → `.prose pre` with dark panel.
- `> quote` → `.prose blockquote` with left accent border.
- `![alt](url)` → `.prose img` with radius and margin.
- `---` → `.prose hr` horizontal rule.

A representative article structure is shown in [golden-hour-vrbas.mdx](file://src/content/photography/golden-hour-vrbas.mdx): it uses frontmatter (title, date, excerpt, camera, location, tags) followed by paragraphs and second-level headings — all of which map directly onto `.prose p` and `.prose h2`.

When adding content, keep these practices:

- Use semantic heading levels (`h2` → `###`, `h3` → `####`) so nesting preserves hierarchy.
- Avoid inline `style=""` attributes on prose elements; prefer overriding through dedicated classes if absolutely necessary.
- Keep images descriptive for accessibility; the prose rules already size them.
- Prefer fenced code blocks for anything more than a couple of words, since `pre` gets much better contrast and spacing than inline code.

**Section sources**
- [golden-hour-vrbas.mdx:1-35](file://src/content/photography/golden-hour-vrbas.mdx#L1-L35)
- [global.css:118-188](file://src/content/photography/styles/global.css#L118-L188)

### Introducing a New Typeface Consistently

Introduce a new typeface through the existing token surface rather than scattering `font-family` literals:

1. Add the family to the Google Fonts stylesheet link in `BaseLayout.astro`'s `<head>` (request the weights you actually use, ideally including a thin weight to match the 300-heading style).
2. Declare a new custom property (for example `--font-accent`) alongside `--font-serif`, `--font-body`, and `--font-mono` in the `:root` block of `global.css`, providing a sensible fallback stack of locally available fonts.
3. Apply the new variable wherever that role occurs — e.g., give a new decorative heading class `font-family: var(--font-accent)`, or add it to a `h5`/`h6` rule if those ever get defined.
4. If the new typeface needs a distinct color identity, pair it with a new color token under `:root` (for example a new entry in the `--color-*` set) so contrast and accents remain consistent.

The reason for this order is that `:root` tokens are the single source of truth consumed by body, headings, tags, labels, cards, and prose. Changing a token updates every consumer instantly, and removing the old usage eliminates stale `font-family:` strings.

**Section sources**
- [BaseLayout.astro:52-60](file://src/layouts/BaseLayout.astro#L52-L60)
- [global.css:8-16](file://src/content/photography/styles/global.css#L8-L16)

### Component-Level Typography Details

#### PostLayout

The post layout composes several mono-typed utilities around the main prose content:

| Class | Size | Weight / Variant | Spacing |
|---|---|---|---|
| `.post__date` | 11px | mono, hint color | right-aligned alongside the tag and language toggle |
| `.post__title` | fluid via `clamp(36px, 6vw, 64px)` | serif, text color | `margin-bottom: 24px`, slight negative tracking (`letter-spacing: -0.01em`) |
| `.post__excerpt` | 20px | body, muted, italic | `margin-bottom: 32px` |
| `.post__details` | inherited | — | flex row, gap 28px, bordered top at 24px |
| `.post__detail` | 12px | mono, muted | stacked column with 4px gap |
| `.post__detail-label` | 9px | mono, uppercase, hint | label above each detail value |
| `.post__footer` | 10px | mono, hint-colored tags | wrapped row of bordered tag pills |

The hero image area uses fixed 520px height with `object-fit: cover`; on screens ≤640px this collapses to 260px.

**Section sources**
- [PostLayout.astro:400-528](file://src/layouts/PostLayout.astro#L400-L528)

#### PostCard

List cards follow the same token vocabulary:

| Class | Size | Family | Notes |
|---|---|---|---|
| `.card__date` | 9px | mono, uppercase, hint | compact date at the top of the card |
| `.card__title` | 22px (26px when pinned) | serif, weight 400 | transitions to accent color on hover |
| `.card__excerpt` | 16px | body, muted | shorter body copy |
| `.card__meta` | 10px | mono, hint | optional metadata row |
| `.card__arrow` | 18px | mono | navigation cue, fades in on hover |

Cards switch to a single-column grid on screens ≤640px and hide the arrow column entirely.

**Section sources**
- [PostCard.astro:40-111](file://src/components/PostCard.astro#L40-L111)

## Dependency Analysis

The typography chain has very few layers, which keeps it predictable.

```mermaid
graph LR
    PF["package.json<br/>@astrojs/mdx"] --> CR["Content Router<br/>[slug].astro"]
    CR --> PL["PostLayout.astro"]
    PL --> BL["BaseLayout.astro"]
    BL --> GF["Google Fonts<br/>Garamond / Pro / Plex Mono"]
    GF --> GC["fonts.googleapis.com"]
    PL --> GS["global.css<br/>tokens + prose"]
    CR --> GS
    GS --> T["Type Scale<br/>body/h2/h3/pre/code/hr"]
```

**Diagram sources**
- [package.json:1-21](file://package.json#L1-L21)
- [code-slug.astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [BaseLayout.astro:52-60](file://src/layouts/BaseLayout.astro#L52-L60)
- [global.css:8-188](file://src/content/photography/styles/global.css#L8-L188)

Notable observations:

- The only third-party dependency involved in typography is the `@astrojs/mdx` runtime listed in `package.json`, which turns MDX into React-like JSX that Astro can hydrate and style.
- `BaseLayout.astro` imports `StructuredData.astro`, but the structured-data component has no influence on typography; it only emits JSON-LD.
- There are no circular imports between layout components, and the stylesheet is imported exactly once at the top of `BaseLayout.astro`, so CSS specificity conflicts are minimal.

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [BaseLayout.astro:1-8](file://src/layouts/BaseLayout.astro#L1-L8)

## Performance Considerations

Several choices favor fast perceived rendering of text:

- **Preconnect to the Fonts CDN.** Two `preconnect` hints remove TCP/DNS negotiation from the critical path before the stylesheets arrive.
- **`display=swap`.** Text becomes visible immediately with the system fallback stack, then swaps in the designed typeface. Users never see blank or delayed text.
- **Inline SVG noise data URL.** The grain overlay contains its own SVG filter; there is no secondary HTTP request for the texture asset, and because `background-size: 128px` tiles a smaller pattern, compositing cost stays low.
- **Low opacity texture.** At 2.5% opacity the browser composites a near-transparent layer, which is cheap on most GPUs.
- **System-first monospace stack.** `--font-mono` resolves to OS monospace fonts before falling back to the remote IBM Plex Mono, so almost all labels and code samples render from locally cached fonts.
- **Fluid heading sizing.** `.post__title` uses `clamp()` rather than media queries, avoiding layout jank during resize.

Potential downsides worth knowing:

- The font request URL is static and includes many weights (including italics and heavier weights) that may never be used on a given post, which slightly inflates payload for pages that don't need those variants.
- Because the `--font-mono` fallback points to remote IBM Plex Mono, a user on a device without `ui-monospace` or `SF Mono` will trigger that network round-trip regardless of page context.
- The `body::after` overlay applies at `z-index: 9999`. If you later introduce a modal, tooltip, or floating panel with a higher z-index, verify it still appears above the grain — currently `9999` wins over typical dropdown menus.

## Troubleshooting Guide

| Symptom | Likely Cause | Fix |
|---|---|---|
| Headings render with default serif instead of the intended typeface | A newer or more specific rule overrides `h1`–`h4`; or a scoped style targets `h2`/`h3` specifically | Ensure your override targets `.prose h2` / `.prose h3` so it scopes to MDX content, and check for `!important` elsewhere |
| Inline code is too large | Code inherits from parent prose scaling | Confirm you're using `` `inline code` `` inside `.prose`; fenced blocks go through `.prose pre` |
| Code blocks have no background | Not wrapped in a fence block | Use triple backticks fences so Astro emits `<pre>` rather than raw text |
| Quotes appear as plain paragraphs without the accent border | Missing `>` blockquote syntax | Write `> quote` in the MDX so the selector `.prose blockquote` matches |
| Grain texture covers buttons or tooltips unexpectedly | Overlay `z-index: 9999` | Raise the affected component's z-index above 9999, or lower the overlay if appropriate |
| New fonts still show a different fallback after load | Family name mismatch or weight not requested | Verify the exact family name in the Google Fonts request and ensure the weight used exists |
| Prose paragraphs feel too narrow | `max-width: var(--max-w-text)` constrains it | Wrap the content in a wider container if prose should span the page, but resist this outside `.prose` |

**Section sources**
- [global.css:63-188](file://src/content/photography/styles/global.css#L63-L188)
- [BaseLayout.astro:52-60](file://src/layouts/BaseLayout.astro#L52-L60)

## Conclusion

Typography in noni-portfolio is driven by a deliberately small design surface:

- Three font families exposed as `--font-serif`, `--font-body`, and `--font-mono` in `:root`.
- A unified `body` rule anchoring 18px / 1.7 line-height prose.
- A shared `h1`–`h4` rule locking serif family, 300 weight, and 1.1 tight line-height.
- A single `.prose` class governing paragraph spacing, 32px/24px headings, inline code, dark fenced code panels, blockquotes with an accent left border, images, and horizontal rules.
- Small-caps-style labels, tags, and dates using 9–11px mono families with 0.05–0.2em letter-spacing and uppercase transforms where appropriate.
- Google Fonts preconnected and loaded from `BaseLayout.astro`'s `<head>` with `display=swap`.
- A near-invisible `body::after` grain texture built from an inline SVG `feTurbulence` noise filter.

To change the look, edit the tokens in `global.css` and the family list in `BaseLayout.astro` only — never individual inline `font-family` calls. To author styled content, write plain MDX and rely on the `.prose` class already in place. This keeps the site readable, maintainable, and visually consistent across photography, code, life, and art posts.