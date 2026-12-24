# Styling & Design System

<cite>
**Referenced Files in This Document**
- [global.css](file://src/content/photography/styles/global.css)
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [PostCard.astro](file://src/components/PostCard.astro)
- [LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [index.astro (home page)](file://src/pages/index.astro)
- [astro.config.mjs](file://astro.config.mjs)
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

This document describes the styling approach and design system powering the portfolio site. The project uses a single, centralized global stylesheet that defines CSS custom properties (theme tokens), typography variables, and shared utility classes, together with component-scoped styles inside Astro components. A dark aesthetic is the default visual theme, and the Shiki code block rendering is anchored to the `github-dark` theme through the Astro config. Bilingual content (English/Serbian) is switched at runtime using `[data-lang]` attributes plus a `[data-lang-pref="sr"]` attribute on `<html>`.

The goal of this guide is to help you understand where colors, spacing, and fonts are defined, how styles are scoped so they do not leak between sections, how responsive grids behave on mobile and desktop, and how to add new theme tokens consistently — including step-by-step customization recipes for retheming colors, fonts, and card layouts.

## Project Structure

Styling lives primarily in three places:

| Location | Responsibility |
|---|---|
| `src/content/photography/styles/global.css` | Global CSS custom properties, base resets, typography scale, section labels, tags, prose, and listing page layout. Also contains the `.lang-toggle` base style. |
| `src/layouts/BaseLayout.astro` | Imports the global stylesheet, ships inline HTML/CSS for skip-link, navigation, footer, scroll behavior, and an inline `<style>` block for language-preference hiding. |
| `src/components/*.astro` | Component-scoped `<style>` blocks for cards (`PostCard.astro`) and toggle button markup (`LanguageToggle.astro`). Page layouts (`PostLayout.astro`, `index.astro`) use the shared prose/tags tokens. |

```mermaid
graph TB
    subgraph "Global"
        GC["src/content/photography/styles/global.css<br/>tokens + base + utilities"]
    end
    subgraph "Layouts"
        BL["src/layouts/BaseLayout.astro<br/>imports global.css<br/>nav/footer/skip-link style"]
        PL["src/layouts/PostLayout.astro<br/>post content layout<br/>language switch logic"]
    end
    subgraph "Components"
        PC["src/components/PostCard.astro<br/>card grid + pinned indicator"]
        LT["src/components/LanguageToggle.astro<br/>toggle button markup"]
    end
    subgraph "Pages"
        IDX["src/pages/index.astro<br/>hero blocks<br/>language switch logic"]
    end
    AC["astro.config.mjs<br/>Shiki 'github-dark' theme"]
    BL --> GC
    PL --> GC
    IDX --> GC
    PC --> GC
    IDX --> PL
    PL --> LT
```

**Diagram sources**
- [BaseLayout.astro:1-5](file://src/layouts/BaseLayout.astro#L1-L5)
- [global.css:1-50](file://src/content/photography/styles/global.css#L1-L50)
- [PostCard.astro:1-20](file://src/components/PostCard.astro#L1-L20)
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

**Section sources**
- [BaseLayout.astro:1-5](file://src/layouts/BaseLayout.astro#L1-L5)
- [global.css:1-40](file://src/content/photography/styles/global.css#L1-L40)
- [PostCard.astro:1-20](file://src/components/PostCard.astro#L1-L20)
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

## Core Components

### Theme Tokens (Custom Properties)

All design tokens live as CSS custom properties declared on `:root` inside the global stylesheet. These include background layers, text/accent/code/colors per section, font families, and max-width constraints used throughout the app.

Key token groups:

| Token | Meaning | Notes |
|---|---|---|
| `--color-bg`, `--color-bg2`, `--color-bg3` | Layered backgrounds (base, secondary, code block) | Used by body, prose pre, and card backgrounds |
| `--color-border` | Faint border color for cards, header rules, nav divider | Transparent-ish white at low opacity |
| `--color-text`, `--color-muted`, `--color-hint` | Text levels with descending emphasis | `muted` / `hint` share the same muted value in the token file |
| `--color-accent` | Primary accent (golden) | Used for links, headings hover, nav active state, focus rings |
| `--color-code`, `--color-life`, `--color-art` | Per-section semantic colors | `code` → green, `life` → purple, `art` → red/pink |
| `--font-serif`, `--font-body`, `--font-mono` | Type scales | Serif for headings, Crimson Pro for body, IBM Plex Mono via Google Fonts for mono |
| `--max-w`, `--max-w-text` | Content width caps | `max-w` for list pages, `max-w-text` for long prose |

These tokens are consumed by the global stylesheet, the base layout (navigation and footer), and every component-scoped `<style>` block. Because they are inherited from `:root`, no selector specificity is needed to read them.

### Typography Scale

Headings (`h1`–`h4`) use the serif family with light weight and tight leading, while paragraphs and body text use the body font at 18px with generous line-height. Prose text is slightly larger (19px) and narrower (680px max). Headings inside prose use 32px/24px for h2/h3 with clear vertical rhythm.

### Section Badges and Tags

A small set of tag modifiers encodes the content section visually:

| Modifier | Color | Border |
|---|---|---|
| `.tag--photography` | Accent gold | Semi-transparent gold |
| `.tag--code` | Green | Semi-transparent green |
| `.tag--life` | Purple | Semi-transparent purple |
| `.tag--art` | Red/pink | Semi-transparent pink |

### Dark Theme Anchored on `github-dark`

Code blocks are rendered by Shiki using the `github-dark` theme configured in the Astro configuration file, which pairs naturally with the dark background tokens defined globally. There is no separate "light theme" override layer — the whole palette is dark-first.

### Global Stylesheet Import Strategy

The global stylesheet is imported exactly once, in the top-level layout, rather than per page. This guarantees the tokens exist before any component renders. Component scopes cannot import sibling files directly; instead, components rely on inheriting `var(--*)` tokens from `:root`.

**Section sources**
- [global.css:5-30](file://src/content/photography/styles/global.css#L5-L30)
- [global.css:74-130](file://src/content/photography/styles/global.css#L74-L130)
- [astro.config.mjs:7-12](file://astro.config.mjs#L7-L12)
- [BaseLayout.astro:1-5](file://src/layouts/BaseLayout.astro#L1-L5)

## Architecture Overview

The styling architecture has four layers, each progressively more specific:

1. **Tokens** — CSS custom properties on `:root` in the global stylesheet.
2. **Base/Prose** — Reset box model, smooth scrolling, body type, section label/tag primitives, prose rules for rendered markdown.
3. **Layout** — Navigation, footer, skip link, fixed nav with blur backdrop on scroll, and the inline language-preference rules that hide/show translated blocks.
4. **Components** — Scoped card grid, pinned indicators, and arrow affordances.

```mermaid
flowchart TD
    Root[":root tokens<br/>colors + fonts + widths"] --> Base["Base resets + body + heading scale"]
    Base --> Utilities[".section-label / .tag / .prose"]
    Base --> LangPref["Inline lang-preference rules<br/>hide en when sr is preferred"]
    Utilities --> Layout["Nav / Footer / Skip link"]
    Utilities --> Components["PostCard scoped styles"]
    Layout --> Pages["Photography / Code / Art / Life index pages"]
    Components --> Pages
    Shiki["Shiki github-dark<br/>(astro.config)"] --> Prose[".prose pre + code"]
```

**Diagram sources**
- [global.css:1-130](file://src/content/photography/styles/global.css#L1-L130)
- [BaseLayout.astro:120-135](file://src/layouts/BaseLayout.astro#L120-L135)
- [PostCard.astro:40-110](file://src/components/PostCard.astro#L40-L110)
- [astro.config.mjs:7-12](file://astro.config.mjs#L7-L12)

## Detailed Component Analysis

### PostCard.astro — Card Grid, Pinned Indicators, and Hover States

The card component composes a 3-column grid: date/label column, title/excerpt column, and a right-aligned arrow column. It accepts a `pinned` boolean that inserts a "pinned" divider row above the card and additionally wraps the card itself in the `card--pinned` modifier.

Key behaviors:

- The `.card` rule establishes `grid-template-columns: 120px 1fr 48px` and `align-items: start`, giving independent vertical control over the left, center, and right columns.
- Hover swaps the title color to the accent and fades the arrow in from 0.4 to full opacity.
- The pinned divider uses a flex row with a pseudo-element bar that expands to fill remaining space, and its label is colored with `--color-code` to differentiate it from other accent usage.
- On screens 640px or smaller, the grid collapses to a single column: the date and tag move onto one horizontal row, and the right arrow column is hidden entirely.
- The `card--pinned` modifier enlarges the heading size to distinguish pinned items.

```mermaid
flowchart TD
    Start(["Card render"]) --> CheckPinned{"pinned prop?"}
    CheckPinned -->|Yes| InsertDivider["Insert pinned-divider row"]
    CheckPinned -->|No| RenderCard["Render standard card"]
    InsertDivider --> RenderCard
    RenderCard --> Grid["grid: 120px 1fr 48px"]
    Grid --> Hover{"User hovers?"}
    Hover -->|Yes| Highlight["Accent title + arrow fade-in"]
    Hover -->|No| Idle["Default state"]
    Grid --> Media["@media <=640px: single-col, hide right col"]
    Media --> Mobile["card__left: flex row<br/>card__right: none"]
    Highlight --> End(["Resolved layout"])
    Idle --> End
    Mobile --> End
```

**Diagram sources**
- [PostCard.astro:40-110](file://src/components/PostCard.astro#L40-L110)

**Section sources**
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)

### LanguageToggle.astro — Toggle Button Markup

The toggle button is intentionally minimal: it outputs a `<button class="lang-toggle">` that conditionally renders two spans carrying `data-lang` attributes — one labeled "SR" and one labeled "EN". The English span is always visible in markup, while the Serbian span is initially hidden with inline `display:none`. Whether the button appears at all depends on the `hasTranslation` prop.

This markup is meant to be paired with JavaScript at the page/layout level that sets or removes `data-lang-pref` on `<html>`.

**Section sources**
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

### BaseLayout.astro — Global Stylesheet Import, Nav/Footer, and Language Preference Hiding

The top-level layout performs three styling-related duties:

1. **Imports the global stylesheet** via an ES module import statement, placing all tokens and base rules in the document head before content renders.
2. **Schedules an inline script** that reads a stored language preference and applies `data-lang-pref="sr"` to `<html>` if Serbian was previously chosen.
3. **Injects an inline `<style>` block** that hides English blocks and shows Serbian blocks when `data-lang-pref="sr"` is present, using strong selectors that target descendant elements and overriding inline `display:none` set by markup. It also toggles the visibility of the two span labels inside the `.lang-toggle` button itself.

Beyond styling, the layout also ships the complete navigation and footer with their own scoped CSS: a fixed nav with blurred translucent background after scrolling past 60vh, underlined active link states, and a responsive footer that wraps on narrow viewports.

**Section sources**
- [BaseLayout.astro:1-5](file://src/layouts/BaseLayout.astro#L1-L5)
- [BaseLayout.astro:118-135](file://src/layouts/BaseLayout.astro#L118-L135)
- [BaseLayout.astro:201-351](file://src/layouts/BaseLayout.astro#L201-L351)

### PostLayout.astro and Home Page — `data-lang` Block Scoping

Both the post layout and the home page follow the same bilingual pattern:

- Every translated paragraph/heading/`div` carries either `data-lang="en"` or `data-lang="sr"`.
- The "other" language's element is given inline `style="display:none"` so it is hidden by default without needing CSS.
- When the user toggles, the page runs a routine that queries both sets, hides one group, shows the other, and updates the toggle button labels. On some pages it also restores `data-lang="en"` blocks first before applying the inverse mapping, then finally clears the root attribute so subsequent refreshes fall back to the JS-driven toggle rather than the `data-lang-pref` preset.

The important detail for styling is that these blocks are plain DOM nodes annotated with attributes; nothing requires extra classes beyond the existing prose/tag utilities.

**Section sources**
- [PostLayout.astro:140-282](file://src/layouts/PostLayout.astro#L140-L282)
- [index.astro:60-175](file://src/pages/index.astro#L60-L175)

## Dependency Analysis

Styles flow downward from the global stylesheet into every component and page. The following diagram shows which files depend on the global token surface.

```mermaid
graph LR
    Global["global.css<br/>tokens + base + prose + tags"] --> Base["BaseLayout.astro<br/>nav + footer + lang pref style"]
    Global --> Post["PostLayout.astro<br/>post prose + tags"]
    Global --> Index["index.astro<br/>hero blocks"]
    Global --> Card["PostCard.astro<br/>scoped <style>"]
    Base -->|imports| Global
    Card -->|uses var(--*)| Global
    Post -->|uses prose/tag tokens| Global
    Index -->|uses prose/tag tokens| Global
    Shiki["astro.config.mjs<br/>shikiConfig.theme = github-dark"] --> ProseStyle[".prose pre + code<br/>from global.css"]
```

**Diagram sources**
- [BaseLayout.astro:1-5](file://src/layouts/BaseLayout.astro#L1-L5)
- [global.css:1-130](file://src/content/photography/styles/global.css#L1-L130)
- [PostCard.astro:40-110](file://src/components/PostCard.astro#L40-L110)
- [astro.config.mjs:7-12](file://astro.config.mjs#L7-L12)

**Section sources**
- [BaseLayout.astro:1-5](file://src/layouts/BaseLayout.astro#L1-L5)
- [PostCard.astro:40-110](file://src/components/PostCard.astro#L40-L110)
- [astro.config.mjs:7-12](file://astro.config.mjs#L7-L12)

## Performance Considerations

- **Single stylesheet import.** The global CSS is imported only once from the top layout, so there is no duplicated stylesheet payload across routes.
- **Component-scoped styles.** Astro compiles each component's `<style>` into isolated output with unique class names, preventing accidental leakage from page-level utilities into cards and vice versa.
- **Zero-layout-shift language switching.** Translated blocks carry inline `display:none` by default, so the toggle does not trigger reflows caused by moving unstyled content later in the DOM.
- **Token inheritance.** Reading `var(--*)` is cheap and needs no CSS-in-JS runtime, keeping the client-side CSS bundle small.
- **Scroll-driven nav transitions.** The nav transition relies on CSS `transition` declarations with short durations, avoiding unnecessary JavaScript animation frames.
- **Font loading.** Typefaces are loaded via Google Fonts `preconnect` hints declared in the layout head, minimizing render-blocking paint.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Style Leakage Between Sections

**Symptom:** A utility such as `.tag` or `.prose` affects a component it should not, or vice versa.

**Cause:** Global.css defines broadly-scoped selectors (for example, `body`, `h1`–`h4`, `a`, and `.prose`) that apply to the entire document. If a child component nests its own `.prose`, those rules cascade down unless the nested scope uses distinct class names.

**Fix:** Give component-specific blocks explicit naming conventions — prefix with a component name or use BEM-style variants like `.list-page__header` — rather than relying on generic class names. Avoid adding additional global-class definitions to the global stylesheet; keep global.css limited to tokens, base, and cross-cutting utilities. If you must override a global rule, scope it through a parent wrapper already owned by the owning page or layout.

### Broken Responsive Grids

**Symptom:** On narrow screens the card grid does not collapse, or the arrow column overlaps content.

**Cause:** The `@media (max-width: 640px)` block changes the grid to `grid-template-columns: 1fr` but also hides the right column. If a card is placed outside the `.card` ancestor chain (for example, inside a floated container), the media query will not reach it.

**Fix:** Ensure every card row is wrapped in the intended container and that the `.card` class is applied consistently. Confirm that the viewport meta tag is present so media queries compute correctly. Verify that no parent rule forces `white-space: nowrap` or `overflow` that would clip the collapsed row.

### Language Toggle Visual Glitches

**Symptom:** After toggling, some translated blocks remain visible, or the toggle label never switches to show "EN".

**Cause 1 — Inline style precedence.** The `data-lang="sr"` spans are given `style="display:none"` in markup. If JavaScript sets `display: block` without also removing that inline declaration, both rules can interact unexpectedly depending on browser parsing order. The layout's inline `<style>` block explicitly overrides this with `!important`, which is why that fallback exists.

**Cause 2 — Stale `data-lang-pref`.** If the root `data-lang-pref` attribute is set to `sr` (either by the inline script reading `localStorage` or by manual editing of the page source) while the page-level script later removes it, the order of execution matters. The cleanup step calls `removeAttribute('data-lang-pref')` after performing the DOM swap so the toggle becomes authoritative.

**Cause 3 — Toggle button state out of sync.** The `.lang-toggle` button contains both a "SR" and an "EN" span. The base stylesheet alone does not hide either; the layout's inline rules select `*.lang-toggle [data-lang="en"]` and `*.lang-toggle [data-lang="sr"]` independently. If a custom style matches these spans with equal specificity, it can win the `display` decision.

**Fixes:** Always update both the block visibility and the toggle labels in the same event handler, and prefer querying by `[data-lang]` rather than by position so new translated nodes are included automatically. Keep the layout's inline `data-lang-pref` rules untouched, and avoid adding competing selectors that match `.lang-toggle [data-lang="..."]`.

### Code Blocks Do Not Use `github-dark`

**Symptom:** Code blocks render with unexpected syntax highlighting colors.

**Cause:** Shiki's theme is selected at build time through the Astro config. If someone tries to override code colors solely via `--color-code` without updating the Shiki theme option, only the inline code token changes — block highlighting remains tied to the configured Shiki theme.

**Fix:** Set the theme through the Shiki configuration object, alongside `wrap`, to keep block and inline code consistent. Pair any custom `--color-code` token adjustments with the same hex values used by `github-dark` for readability.

**Section sources**
- [BaseLayout.astro:120-135](file://src/layouts/BaseLayout.astro#L120-L135)
- [LanguageToggle.astro:10-13](file://src/components/LanguageToggle.astro#L10-L13)
- [PostLayout.astro:248-282](file://src/layouts/PostLayout.astro#L248-L282)
- [astro.config.mjs:7-12](file://astro.config.mjs#L7-L12)

## Conclusion

The styling system of this portfolio is intentionally small and predictable: a single global stylesheet declares every token and shared primitive, a top-level layout imports it once and handles the language-preference presentation layer, and each component owns only its local visual details. The dark-first palette, the per-section semantic colors, and the `github-dark` Shiki theme form a cohesive aesthetic. By keeping tokens in `:root`, scoping component styles, and driving language switching exclusively through `data-*` attributes, the system stays maintainable, performant, and easy to retheme — whether you want to swap colors, change fonts, or adjust the card grid layout.

[No sources needed since this section summarizes without analyzing specific files]