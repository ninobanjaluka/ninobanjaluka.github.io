# Theme Tokens & Color System

<cite>
**Referenced Files in This Document**
- [global.css](file://src/content/photography/styles/global.css)
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [PostCard.astro](file://src/components/PostCard.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [astro.config.mjs](file://astro.config.mjs)
- [content.config.ts](file://src/content.config.ts)
- [photography/index.astro](file://src/pages/photography/index.astro)
- [code/index.astro](file://src/pages/code/index.astro)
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
This document describes the theme token system behind noni-portfolio's visual design. All CSS custom properties live in the `:root` block of `src/content/photography/styles/global.css`. From this single definition point, every color, font family, and spacing width flows outward into layout components (BaseLayout), post cards (PostCard), prose styling, tag badges, and open-graph metadata. The design intentionally leans dark — near-black backgrounds with white text and a small set of accent colors — which is anchored by the GitHub Dark Shiki syntax highlighting theme configured globally in Astro.

The value of this system is consistency and maintainability: component files never hard-code hex values for semantics like "accent" or "muted". Instead they reference variables, so changing one token updates every place it is used.

## Project Structure
The token system is centered on a single stylesheet that is imported once from the root layout. Pages and components then consume the variables via CSS classes already present in that sheet.

```mermaid
graph TB
  subgraph "Global Token Layer"
    Root[":root { --color-*, --font-* }"]
  end

  subgraph "Consumers"
    Base["BaseLayout.astro<br/>imports global.css, sets theme-color"]
    PostCard["PostCard.astro<br/>tag--section badges"]
    Prose["global.css<br/>.prose links, blockquote, code, pre"]
    Tag[".tag--{photography,code,life,art}"]
  end

  Root --> Prose
  Root --> Tag
  Root --> Base
  Root --> PostCard
  Base --> Prose
  PostCard --> Tag
```

**Diagram sources**
- [global.css:1-30](file://src/content/photography/styles/global.css#L1-L30)
- [BaseLayout.astro:1-20](file://src/layouts/BaseLayout.astro#L1-L20)
- [PostCard.astro:20-60](file://src/components/PostCard.astro#L20-L60)

**Section sources**
- [global.css:1-30](file://src/content/photography/styles/global.css#L1-L30)
- [BaseLayout.astro:1-20](file://src/layouts/BaseLayout.astro#L1-L20)

## Core Components
This section catalogs every token declared in `:root` and explains its role.

### Background Layers
Three background variables create the layered dark palette. They are applied in ascending z-order: page body → deeper panels → elevated elements such as code blocks.

| Variable | Value | Purpose | Where Used |
| --- | --- | --- | --- |
| `--color-bg` | `#080808` | Deepest page background. | `body { background: var(--color-bg); }` |
| `--color-bg2` | `#0f0f0f` | Secondary elevation (used where needed). | Not directly referenced; reserved for future layers. |
| `--color-bg3` | `#161616` | Code block and inline-code backdrop. | `.prose pre`, `.prose code:not(pre code)` |

The subtle increase from `#080808` to `#161616` provides visual depth without introducing saturation, which keeps the dark aesthetic cohesive.

**Section sources**
- [global.css:10-22](file://src/content/photography/styles/global.css#L10-L22)
- [global.css:120-140](file://src/content/photography/styles/global.css#L120-L140)

### Text and Muted Colors
| Variable | Value | Purpose | Where Used |
| --- | --- | --- | --- |
| `--color-text` | `#ffffff` | Primary readable text. | `body { color: ... }`, headings, titles |
| `--color-muted` | `rgba(255,255,255,0.45)` | Secondary / descriptive copy. | `.prose p`, blockquotes, `.list-page__sub` |
| `--color-hint` | `rgba(255,255,255,0.45)` | Low-emphasis hints (dates, meta, arrows). | `.card__date`, `.card__meta`, `.card__arrow` |

Both `--color-muted` and `--color-hint` share the same RGBA value, which means they are interchangeable where opacity only matters. Use `--color-text` for legible headings and body copy, and the two muted/hint tokens for anything secondary.

**Section sources**
- [global.css:10-22](file://src/content/photography/styles/global.css#L10-L22)
- [global.css:100-118](file://src/content/photography/styles/global.css#L100-L118)

### Borders
| Variable | Value | Purpose | Where Used |
| --- | --- | --- | --- |
| `--color-border` | `rgba(255,255,255,0.07)` | Subtle separation line. | `.prose hr`, `.card { border-bottom }`, pinned divider |

Because the alpha is only `0.07`, borders stay visible but never compete with content — critical against `#080808`.

**Section sources**
- [global.css:10-22](file://src/content/photography/styles/global.css#L10-L22)
- [global.css:158-170](file://src/content/photography/styles/global.css#L158-L170)
- [PostCard.astro:60-75](file://src/components/PostCard.astro#L60-L75)

### Section-Specific Accent Colors
| Variable | Value | Meaning | Where Used |
| --- | --- | --- | --- |
| `--color-accent` | `#fbbf24` | Global brand accent (amber). | Links, blockquote left border, focus outline, `.section-label`, Open Graph `theme-color` |
| `--color-code` | `#6ee7b7` | Cyan/green for code-related items. | Inline `code`, `.pinned-divider__label`, `.tag--code` |
| `--color-life` | `#c084fc` | Purple for the Life section. | `.tag--life` |
| `--color-art` | `#f87171` | Red/pink for the Art section. | `.tag--art` |

These four variables drive both semantic meaning (which section a card belongs to) and decorative emphasis (links, quotes, badges). Note that `--color-accent` doubles as the default branding tone, while `--color-code`, `--color-life`, and `--color-art` are per-section tones.

**Section sources**
- [global.css:10-22](file://src/content/photography/styles/global.css#L10-L22)
- [global.css:60-70](file://src/content/photography/styles/global.css#L60-L70)
- [global.css:75-82](file://src/content/photography/styles/global.css#L75-L82)
- [global.css:108-120](file://src/content/photography/styles/global.css#L108-L120)

### Typography Tokens
| Variable | Value | Purpose | Where Used |
| --- | --- | --- | --- |
| `--font-serif` | `'Cormorant Garamond', Georgia, serif` | Headings, section labels, longform titles. | `h1..h4`, `.section-label` (mono fallback chain shown), `.card__title` |
| `--font-body` | `'Crimson Pro', Georgia, serif` | Main body copy. | `body`, `.prose`, list page subtitle |
| `--font-mono` | `ui-monospace, 'SF Mono', monospace` | Labels, dates, tags, meta. | `.tag`, `.section-label`, `.card__date`, `.card__meta`, `.card__arrow` |

Font families are loaded through Google Fonts preconnect/stylesheet links inside `<head>` in the base layout, and referenced here so any font swap is a single-variable change.

**Section sources**
- [global.css:20-24](file://src/content/photography/styles/global.css#L20-L24)
- [BaseLayout.astro:80-95](file://src/layouts/BaseLayout.astro#L80-L95)

### Layout Widths
| Variable | Value | Purpose | Where Used |
| --- | --- | --- | --- |
| `--max-w` | `1100px` | Max width for section listing pages. | `.list-page` |
| `--max-w-text` | `680px` | Optimal reading width for prose. | `.prose` |

**Section sources**
- [global.css:25-28](file://src/content/photography/styles/global.css#L25-L28)
- [global.css:152-170](file://src/content/photography/styles/global.css#L152-L170)

## Architecture Overview
Tokens are defined once and consumed everywhere else. The base layout imports the stylesheet, and all downstream components inherit them automatically.

```mermaid
sequenceDiagram
  participant Client as "Browser"
  participant Base as "BaseLayout.astro"
  participant CSS as "global.css (:root)"
  participant Card as "PostCard.astro"
  participant Page as "photography/index.astro"

  Client->>Base: Request page HTML
  Base->>CSS: @import global.css (via JS import)
  CSS-->>Client: :root variables resolved
  Page->>Card: Render <PostCard> with section="photography"
  Card->>CSS: Read .tag--photography / --color-accent
  Card-->>Client: Card rendered with amber badge
```

**Diagram sources**
- [BaseLayout.astro:1-5](file://src/layouts/BaseLayout.astro#L1-L5)
- [global.css:10-28](file://src/content/photography/styles/global.css#L10-L28)
- [PostCard.astro:20-45](file://src/components/PostCard.astro#L20-L45)
- [photography/index.astro:1-30](file://src/pages/photography/index.astro#L1-L30)

## Detailed Component Analysis

### Tag Badges (`.tag--section`)
Tag badges are the clearest example of token-driven per-section theming. Each section class pairs a translucent colored border with a solid variable-based text color:

- `.tag--photography` uses `rgba(251,191,36,0.3)` border and `var(--color-accent)` text.
- `.tag--code` uses `rgba(110,231,183,0.3)` border and `var(--color-code)` text.
- `.tag--life` uses `rgba(192,132,252,0.3)` border and `var(--color-life)` text.
- `.tag--art` uses `rgba(248,113,113,0.3)` border and `var(--color-art)` text.

The mapping between Astro `section` prop and the `tag--{section}` class comes from `PostCard`'s `sectionLabel` map and from the string-interpolated `class={`tag tag--${section}`}` expression. Sections themselves are typed as `'photography' | 'code' | 'life' | 'art'`.

```mermaid
classDiagram
  class PostCard {
    +string title
    +Date date
    +string excerpt
    +string href
    +string section
    +string meta
    +boolean pinned
  }

  class TagBadge {
    +border_color()
    +text_color()
  }

  class GlobalCSS {
    +--color-accent
    +--color-code
    +--color-life
    +--color-art
    +.tag--photography
    +.tag--code
    +.tag--life
    +.tag--art
  }

  PostCard --> TagBadge : "renders via tag--section"
  TagBadge --> GlobalCSS : "reads color variables"
```

**Diagram sources**
- [PostCard.astro:1-45](file://src/components/PostCard.astro#L1-L45)
- [global.css:75-82](file://src/content/photography/styles/global.css#L75-L82)

Note that the translucent border hex values are **hard-coded per-class** (e.g., `rgba(251,191,36,0.3)` for photography), whereas the text color uses variables. This is a deliberate split: the border tint matches the exact accent hue, while the text pulls from the central token so hover/focus states remain consistent. If you prefer full variability, see the "Adding a New Section Color Token" recipe below.

**Section sources**
- [PostCard.astro:20-45](file://src/components/PostCard.astro#L20-L45)
- [global.css:75-82](file://src/content/photography/styles/global.css#L75-L82)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

### Prose Links and Blockquotes
Prose styling demonstrates how accents propagate beyond tags:

- `.prose a` draws text from `var(--color-accent)` with a bottom border using `rgba(251,191,36,0.3)`, which transitions to the full accent on hover.
- `.prose blockquote` gets a 2px left border in `var(--color-accent)` and muted (`rgba(255,255,255,0.45)`) italic text.
- `.prose pre` takes `var(--color-bg3)` background plus `var(--color-border)` outline — making code fences visually distinct from paragraphs.
- `.prose code:not(pre code)` takes `var(--color-code)` text and a `var(--color-bg3)` background, matching the Shiki "github-dark" foreground conventions.

This is why `--color-code` must stay close to the cyan/green tone of the GitHub Dark theme: inline code would otherwise clash with highlighted output.

**Section sources**
- [global.css:108-140](file://src/content/photography/styles/global.css#L108-L140)
- [astro.config.mjs:10-15](file://astro.config.mjs#L10-L15)

### BaseLayout and Open Graph Theme Color
BaseLayout performs two token-related jobs:

1. It imports `../content/photography/styles/global.css`, which installs the `:root` variables on every page.
2. It sets `<meta name="theme-color" content="#fbbf24" />` — the *exact* hex literal of `--color-accent`. Because the base layout cannot read CSS variables at build time, this value is duplicated. Any change to the accent must be reflected in two places: the CSS variable and the `theme-color` attribute.

The Google Fonts preconnect/stylesheet lines load Cormorant Garamond, Crimson Pro, and IBM Plex Mono (the monospace fallback chain mirrors the project's `--font-mono` preference).

**Section sources**
- [BaseLayout.astro:1-5](file://src/layouts/BaseLayout.astro#L1-L5)
- [BaseLayout.astro:80-95](file://src/layouts/BaseLayout.astro#L80-L95)

### Language Toggle Contrast Constraint
The language toggle button currently uses hard-coded `#39ff14` for both text and border, with a `none` background. On `#080808`, this high-luminance neon green meets WCAG contrast requirements, but because it bypasses tokens, it will not participate in any future theme switch. It also does not follow the `--color-accent` branding path. For strict token governance, consider replacing these literals with `var(--color-accent)` (or a new `--color-toggle` token), though the resulting orange may lose some visibility against black and require an adjusted alpha.

**Section sources**
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [global.css:83-98](file://src/content/photography/styles/global.css#L83-L98)

## Dependency Analysis
The token dependency graph shows a single-source-of-truth at `:root`. No component owns a color; they only read it.

```mermaid
flowchart TD
  A[":root variables in global.css"] --> B[".prose links / blockquote / code / pre"]
  A --> C[".tag--{photography,code,life,art}"]
  A --> D["base layout <meta theme-color>"]
  A --> E[".section-label"]
  A --> F["body / headings / margins"]

  B -.->|"consumed by"| PostLayout
  C -.->|"consumed by"| PostCard
  D -.->|"set by"| BaseLayout
  E -.->|"consumed by"| photography/index, code/index
```

**Diagram sources**
- [global.css:10-28](file://src/content/photography/styles/global.css#L10-L28)
- [global.css:60-140](file://src/content/photography/styles/global.css#L60-L140)
- [BaseLayout.astro:80-95](file://src/layouts/BaseLayout.astro#L80-L95)
- [PostCard.astro:20-45](file://src/components/PostCard.astro#L20-L45)

**Section sources**
- [global.css:10-188](file://src/content/photography/styles/global.css#L10-L188)

## Performance Considerations
- **Single import**: `global.css` is imported once from `BaseLayout.astro`; browsers cache it across all pages, so token resolution cost is negligible after first load.
- **No runtime computation**: Variables are pure static strings; no `calc()` chains or JS-driven colors exist, keeping paint fast.
- **Shiki theme**: `github-dark` produces tokens with luminance tuned for dark backgrounds; pairing it with the documented color tokens avoids extra overrides that would force reflow/reflow on code blocks.
- **Alpha borders**: Using `rgba(...)` for borders and muted text reduces overdraw compared to fully opaque fills, which is beneficial on low-power devices.

## Troubleshooting Guide

### Inconsistent or Missing Colors
If a card badge appears black, invisible, or mismatched:

1. Verify the `section` prop passed to `<PostCard>` exactly matches one of `'photography' | 'code' | 'life' | 'art'`. A typo breaks `class={`tag tag--${section}`}` and yields no `.tag--` rule.
2. Confirm the corresponding `.tag--X` rule exists in `global.css` and references a variable that is still defined in `:root`.
3. Remember that `.tag--X` borders are hard-coded per-class. If a badge's border looks wrong, check the explicit `rgba(...)` for that class rather than assuming it reads a variable.

### Contrast Ratios Against the Dark Background
All visible tokens use `#080808` as the deepest background. When introducing new colors:

- Prefer fully opaque `#ffffff` (or near-white) for primary text.
- Keep muted text at ~45% alpha (`rgba(255,255,255,0.45)`) as established by `--color-muted` and `--color-hint`.
- Do not drop text alpha below roughly `rgba(255,255,255,0.3)` — it fails readability targets on `#080808`.
- Test accent-on-background combinations (e.g., `#fbbf24` on `#080808`) before committing; if contrast is marginal, reduce size or darken the background layer locally rather than lowering text alpha.

### Changing the Accent Breaks `theme-color`
The `<meta name="theme-color">` in `BaseLayout.astro` holds a raw hex literal. Updating `--color-accent` requires also updating that attribute. If the browser tab bar color drifts away from the site accent, this duplication is the most likely cause.

### Hard-Coded Literals That Should Be Tokens
Wherever you find a raw hex inside a component's style block instead of a `var(...)`, evaluate whether it should become a token. Two current examples worth reviewing:

- `.tag--{photography,code,life,art}` border `rgba(...)` values (keep only when tied to an exact brand hue; otherwise centralize).
- `.lang-toggle` text and border `#39ff14`.
- `<meta name="theme-color" content="#fbbf24" />`.

**Section sources**
- [global.css:75-82](file://src/content/photography/styles/global.css#L75-L82)
- [global.css:83-98](file://src/content/photography/styles/global.css#L83-L98)
- [BaseLayout.astro:88](file://src/layouts/BaseLayout.astro#L88)

## Conclusion
noni-portfolio's theme token system is a compact, single-source model: `:root` in `src/content/photography/styles/global.css` defines background layers, text/muted/hint colors, borders, four accent tones, typography names, and reading widths. Every consumer — prose, blockquotes, tag badges, the base layout's OG theme color, and component styles — reads those tokens rather than duplicating hex literals. Paired with the GitHub Dark Shiki theme, the palette reinforces a dark-first reading experience while keeping each section semantically distinguishable. Following the recipes below keeps the system coherent as the site grows.

## Appendices

### Appendix A: Adding a New Section Color Token (Step-by-Step)
Use this workflow whenever a new content section needs its own badge color.

1. **Declare the token** in the `:root` block of `global.css`, following the existing naming convention: e.g., `--color-<section>: <value>;`.
2. **Add the badge class** alongside `.tag--photography`, `.tag--code`, `.tag--life`, `.tag--art`, using a semi-transparent border whose RGB matches the hex of your new token, and pointing the text color at `var(--color-<section>)`.
3. **Wire it into `PostCard`** by extending the `section` TypeScript union type and adding a key to the `sectionLabel` map so the label renders correctly.
4. **Wire it into collection index pages** by adding a `{ label, href }` entry to the top-level navigation array (if it deserves a nav item) and, ideally, an index page under `src/pages/<section>/index.astro` modeled on `photography/index.astro` and `code/index.astro`.
5. **Update `content.config.ts`** to add a new `defineCollection` for the section, mirroring the existing `photography`, `code`, `life`, and `art` schemas.
6. **Check contrast** against `#080808` (and `#161616` where code blocks sit) to ensure readability.
7. **Verify no hard-codes** were introduced outside the two allowed places: the `:root` definition and the per-class border tints.

```mermaid
flowchart TD
  Start([New Section]) --> AddVar["Add --color-<section> in :root"]
  AddVar --> AddClass["Add .tag--<section> with rgba border + var(--color-<section>)"]
  AddClass --> UpdateTypes["Extend section type in PostCard.astro"]
  UpdateTypes --> UpdateIndex["Add sectionLabel entry"]
  UpdateIndex --> AddCollection["Add defineCollection in content.config.ts"]
  AddCollection --> VerifyContrast["Verify contrast vs #080808"]
  VerifyContrast --> Done([Done])
```

### Appendix B: Concrete Example Paths
- Token declarations: `:root` block at [global.css:10-28](file://src/content/photography/styles/global.css#L10-L28)
- Badge classes: [global.css:75-82](file://src/content/photography/styles/global.css#L75-L82)
- Tag interpolation in PostCard: [PostCard.astro:35-40](file://src/components/PostCard.astro#L35-L40)
- Section props and labels in PostCard: [PostCard.astro:1-30](file://src/components/PostCard.astro#L1-L30)
- Section types in content schema: [content.config.ts:17-49](file://src/content.config.ts#L17-L49)
- List pages consuming tokens: [photography/index.astro:20-44](file://src/pages/photography/index.astro#L20-L44), [code/index.astro:20-44](file://src/pages/code/index.astro#L20-L44)
- Prose link/blockquote usage: [global.css:110-135](file://src/content/photography/styles/global.css#L110-L135)
- OG theme-color in BaseLayout: [BaseLayout.astro:88](file://src/layouts/BaseLayout.astro#L88)

**Section sources**
- [global.css:10-28](file://src/content/photography/styles/global.css#L10-L28)
- [global.css:75-82](file://src/content/photography/styles/global.css#L75-L82)
- [PostCard.astro:1-45](file://src/components/PostCard.astro#L1-L45)
- [content.config.ts:17-49](file://src/content.config.ts#L17-L49)
- [photography/index.astro:20-44](file://src/pages/photography/index.astro#L20-L44)
- [code/index.astro:20-44](file://src/pages/code/index.astro#L20-L44)