# Customization & Retheming Guide

<cite>
**Referenced Files in This Document **
- [global.css](file://src/content/photography/styles/global.css)
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [PostCard.astro](file://src/components/PostCard.astro)
- [content.config.ts](file://src/content.config.ts)
- [index.astro](file://src/pages/index.astro)
- [photography-index.astro](file://src/pages/photography/index.astro)
- [flow-fields.mdx](file://src/content/art/flow-fields.mdx)
- [package.json](file://package.json)
- [README.md](file://README.md)
</cite>

## Table of Contents

1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Theme Tokens](#core-theme-tokens)
4. [Theming Workflow](#theming-workflow)
5. [Adding a New Section](#adding-a-new-section)
6. [Component Style Scope and Global Resets](#component-style-scope-and-global-resets)
7. [Performance Considerations](#performance-considerations)
8. [Retheming Verification Checklist](#retheming-verification-checklist)
9. [Conclusion](#conclusion)

## Introduction

This guide explains how to retheme the `nino-portfolio` end-to-end. It covers changing the color palette, switching fonts, adjusting spacing and density, adding a new content section, injecting a custom section stylesheet, and understanding how scoped component styles interact with global resets. The goal is a repeatable process that keeps theme variables, typography, navigation labels, layout tokens, collection metadata, and visual polish consistent.

The project is an Astro site with four curated sections: photography, code, art, and life. Most visual changes are made through CSS custom properties rather than scattered hard-coded colors or font declarations. Collection structure lives in one TypeScript configuration file, and label maps in `PostLayout.astro` and `PostCard.astro` tie tags to display text.

**Section sources**
- [README.md:1-20](file://README.md#L1-L20)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [package.json:1-21](file://package.json#L1-L21)

## Project Structure

The relevant customization points live in predictable locations:

| Area | Responsible files | Purpose |
|---|---|---|
| Global theme | [global.css](file://src/content/photography/styles/global.css) | Color palette, typography variables, prose layout, tags, base reset |
| Base layout | [BaseLayout.astro](file://src/layouts/BaseLayout.astro) | Head, Google Fonts link, language preferences, navigation array |
| Post layout | [PostLayout.astro](file://src/layouts/PostLayout.astro) | Section label map, breadcrumb data, per-section post details |
| Card component | [PostCard.astro](file://src/components/PostCard.astro) | Collection card markup, local label map, scoped card styles |
| Collection schema | [content.config.ts](file://src/content.config.ts) | Content folders, file matching, validation fields per collection |
| Index pages | [index.astro](file://src/pages/index.astro), [photography-index.astro](file://src/pages/photography/index.astro) | Page headings, listing composition, navigation entry points |

```mermaid
graph TB
    base["BaseLayout.astro"] --> head["Document head<br/>Google Fonts + inline language script"]
    base --> nav["Navigation array"]
    base --> global["Imported global.css"]

    globalReset["Global Reset<br/>box-sizing, margin, padding"] --> cssVars[":root Variables"]
    cssVars --> palette["Colors"]
    cssVars --> typography["Fonts"]
    cssVars --> spacing["Spacing and density"]

    postLayout["PostLayout.astro"] --> sectionLabel["sectionLabel Map"]
    postCard["PostCard.astro"] --> cardLabel["sectionLabel Map"]

    contentConfig["content.config.ts"] --> collections["Define collections"]
    indexPage["Index pages"] --> postCard
    indexPage --> nav

    collections --> contentFolder["src/content/*/"]
    contentFolder --> mdx["MDX posts"]
```

**Diagram sources **
- [global.css:1-60](file://src/content/photography/styles/global.css#L1-L60)
- [BaseLayout.astro:1-30](file://src/layouts/BaseLayout.astro#L1-L30)
- [PostLayout.astro:30-50](file://src/layouts/PostLayout.astro#L30-L50)
- [PostCard.astro:1-18](file://src/components/PostCard.astro#L1-L18)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [photography-index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)

**Section sources**
- [global.css:1-188](file://src/content/photography/styles/global.css#L1-L188)
- [BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [index.astro:1-200](file://src/pages/index.astro#L1-L200)

## Core Theme Tokens

The central theme surface is the `:root` block in [global.css](file://src/content/photography/styles/global.css). It defines three background layers, borders, text tones, accent and section colors, three font families, and two width constraints used by list pages and prose.

### Palette

Edit these values to change the entire color experience:

| Variable | Current role | Recommended change approach |
|---|---|---|
| `--color-bg` | Main background | Use a dark or light solid color depending on the target contrast |
| `--color-bg2` | Secondary background | Keep slightly different from `--color-bg` for layering |
| `--color-bg3` | Code blocks and inline code backgrounds | Keep readable against `--color-code` |
| `--color-border` | Subtle structural borders | Test links and cards over the new background |
| `--color-text` | Primary text | Must meet WCAG contrast against `--color-bg` |
| `--color-muted` | Description and meta text | Usually lighter than `--color-text` |
| `--color-hint` | Dates and secondary hints | Ensure sufficient contrast at small sizes |
| `--color-accent` | Links, focus outlines, buttons | Must reach target contrast on the chosen background |
| `--color-code` | Inline code text | Should be distinct from `--color-bg3` |
| `--color-life` | Life tag border and text | Used by `.tag--life` |
| `--color-art` | Art tag border and text | Used by `.tag--art` |

Current code references accent-dependent styling throughout `.prose a`, `.section-label`, `.tag--photography`, and focus-outline rules. Any new section color should follow the existing pattern so existing tag selectors remain useful.

### Typography

Typography variables control body text, headers, and monospace elements:

| Variable | Default family stack | Impact |
|---|---:|---|
| `--font-serif` | Cormorant Garamond with Georgia fallback | Headers |
| `--font-body` | Crimson Pro with Georgia fallback | Body text and prose paragraphs |
| `--font-mono` | System monospace with SF Mono fallback | Tags, section labels, dates, UI hints |

The base body uses a large type size, so reducing density means lowering both `body` font-size and `.prose` font-size while preserving line-height and paragraph spacing.

### Spacing and Density

Density is controlled mostly through global CSS rather than isolated design tokens. Key levers include:

- `html` scroll behavior
- `body` font-size, line-height, and default font-family
- `.prose` heading sizes and bottom margins
- `.prose p` paragraph margin
- `.list-page` top, horizontal, and bottom padding
- `.list-page__header` bottom margin
- `.card` vertical padding and grid gap
- Tag, date, and meta element font sizes

Because there is no shared spacing token map, density changes require updating related components together rather than changing one token alone.

### Visual Texture

A grain overlay is applied as a fixed pseudo-element behind other interactive content. Its opacity, tiling size, and SVG noise definition belong to this file. Keep opacity low when introducing lighter backgrounds so texture remains subtle.

**Section sources**
- [global.css:1-188](file://src/content/photography/styles/global.css#L1-L188)

## Theming Workflow

### Changing the Palette

1. Open [global.css](file://src/content/photography/styles/global.css).
2. Replace the `:root` values with your new palette.
3. Verify links, buttons, focus outlines, and tagged badges against the new background.
4. Verify muted text and hint text do not become too similar to the primary text.
5. If you add a fifth section, add a corresponding `--color-*` variable and `.tag--*` selector following existing patterns.

The current implementation already derives most colors from variables, so palette updates should cascade into links, tags, prose accents, hover states, and focus outlines.

### Switching Fonts

Font switching has two parts:

1. Update or replace the Google Fonts link in [BaseLayout.astro](file://src/layouts/BaseLayout.astro).
2. Adjust `--font-serif`, `--font-body`, and `--font-mono` in [global.css](file://src/content/photography/styles/global.css).

Keep each variable stack short and include a reliable fallback. Prefer preconnect links only when the new domain differs from the existing one, since the current layout already includes Google Fonts preconnect directives. Avoid loading heavy font-display alternatives without testing perceived load speed.

### Adjusting Density

To make the site feel denser:

- Reduce `body` font-size.
- Reduce `.prose h2` and `.prose h3` sizes.
- Reduce `.prose p` bottom margin.
- Reduce `.list-page` and `.list-page__header` margins.
- Reduce `.card` vertical padding.
- Keep `line-height` large enough for readability.

To make the site more spacious:

- Increase `body` font-size.
- Increase heading sizes and gaps.
- Increase paragraph and header spacing.
- Add breathing room around `.section-listing` containers if needed.
- Preserve minimum readable sizes and tap targets for mobile.

**Section sources**
- [global.css:1-188](file://src/content/photography/styles/global.css#L1-L188)
- [BaseLayout.astro:1-30](file://src/layouts/BaseLayout.astro#L1-L30)
- [BaseLayout.astro:65-100](file://src/layouts/BaseLayout.astro#L65-L100)

## Adding a New Section

Adding a new content section touches five areas. Follow the sequence below to keep content, routing, navigation, labels, and styles synchronized.

### Step 1 — Create the Content Folder

Create a folder under [src/content](file://src/content/photography/styles/global.css) using the desired slug. Place at least one MDX document there, following the existing format seen in [flow-fields.mdx](file://src/content/art/flow-fields.mdx).

### Step 2 — Register the Collection

Add a `defineCollection` entry in [content.config.ts](file://src/content.config.ts). Extend the base schema with any unique fields, such as `medium` for art or `tech` for code. Export the updated `collections` object.

### Step 3 — Create or Edit Navigation

Register the new section in the navigation array inside [BaseLayout.astro](file://src/layouts/BaseLayout.astro). Choose a stable path like `/new-section`. If it appears on the home page, also register the collection query and mapping in [index.astro](file://src/pages/index.astro), matching the pattern already used for photography, code, art, and life.

### Step 4 — Register the Layout Route and Listing Page

Create a listing page and single-post route under [src/pages](file://src/pages/index.astro). Copy the pattern from the existing photography routes in [photography-index.astro](file://src/pages/photography/index.astro): filter drafts, sort pinned items first, then newest, and render [PostCard.astro](file://src/components/PostCard.astro) entries.

### Step 5 — Add Labels and Styles

Add the new section label to `sectionLabel` in both [PostLayout.astro](file://src/layouts/PostLayout.astro) and [PostCard.astro](file://src/components/PostCard.astro). Then add a matching `.tag--<slug>` selector and optional `--color-<slug>` token in [global.css](file://src/content/photography/styles/global.css).

```mermaid
flowchart TD
    Start(["Start new section"]) --> CreateFolder["Create src/content/<section>/"]
    CreateFolder --> AddMdx["Add MDX frontmatter"]
    AddMdx --> DefineCollection["Define collection in content.config.ts"]
    DefineCollection --> AddNav["Add nav entry in BaseLayout.astro"]
    AddNav --> AddHomeQuery["Add collection query in pages/index.astro"]
    AddHomeQuery --> AddRoutes["Create listing and slug routes"]
    AddRoutes --> AddLabels["Extend sectionLabel maps in PostLayout.astro and PostCard.astro"]
    AddLabels --> AddTagStyle["Add .tag--<slug> style in global.css"]
    AddTagStyle --> BuildTest["Run build and test"]
    BuildTest --> Done(["Section is themed"])
```

**Diagram sources **
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [BaseLayout.astro:20-30](file://src/layouts/BaseLayout.astro#L20-L30)
- [index.astro:1-40](file://src/pages/index.astro#L1-L40)
- [photography-index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)
- [PostLayout.astro:30-50](file://src/layouts/PostLayout.astro#L30-L50)
- [PostCard.astro:10-18](file://src/components/PostCard.astro#L10-L18)
- [global.css:95-105](file://src/content/photography/styles/global.css#L95-L105)

**Section sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [BaseLayout.astro:20-30](file://src/layouts/BaseLayout.astro#L20-L30)
- [index.astro:1-100](file://src/pages/index.astro#L1-L100)
- [photography-index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)
- [PostLayout.astro:1-50](file://src/layouts/PostLayout.astro#L1-L50)
- [PostCard.astro:1-40](file://src/components/PostCard.astro#L1-L40)
- [flow-fields.mdx:1-40](file://src/content/art/flow-fields.mdx#L1-L40)

## Component Style Scope and Global Resets

Astro component `<style>` blocks are scoped to their template unless explicitly marked otherwise. However, the imported global stylesheet applies a universal reset before scoped styles take effect.

### Global Reset Behavior

The reset sets `box-sizing: border-box`, `margin: 0`, and `padding: 0` for all elements and pseudo-elements. This gives consistent baseline box model behavior across browsers. Scoped component styles can safely rely on normalized sizing without guessing browser defaults.

### Scoped vs Global Interaction

- Use global CSS for things that must apply universally: fonts, root variables, base typography, list-page wrappers, prose formatting, and tags.
- Use scoped styles in components for component-local layout, hover effects, and responsive grid adjustments.
- Do not assume that a scoped rule will override a broad global selector without higher specificity or `!important`.
- Prefer extending `:root` variables from global CSS rather than overriding base selectors in a component unless the override is intentionally scoped.
- Be cautious with global image, anchor, and focus-visible rules, because they affect every page.

```mermaid
sequenceDiagram
    participant Browser as "Browser"
    participant Base as "BaseLayout.astro"
    participant Global as "global.css"
    participant Component as "Scoped Component Styles"
    participant Element as "Rendered Element"

    Browser->>Base: Load layout HTML
    Base->>Global: Import stylesheet
    Global->>Element: Apply reset<br/>box-sizing, margin, padding
    Global->>Element: Set :root variables
    Component->>Element: Apply scoped class rules
    Element-->>Browser: Paint with reset base and scoped overrides
```

**Diagram sources **
- [global.css:1-6](file://src/content/photography/styles/global.css#L1-L6)
- [BaseLayout.astro:1-3](file://src/layouts/BaseLayout.astro#L1-L3)
- [PostCard.astro:80-111](file://src/components/PostCard.astro#L80-L111)

**Section sources**
- [global.css:1-188](file://src/content/photography/styles/global.css#L1-L188)
- [BaseLayout.astro:1-3](file://src/layouts/BaseLayout.astro#L1-L3)
- [PostCard.astro:80-111](file://src/components/PostCard.astro#L80-L111)

## Performance Considerations

### Shadows and Visual Effects

Heavy shadows and complex drop-shadows increase paint work, especially on list pages with many cards. Prefer layered backgrounds, subtle borders, and color transitions. The current code leans on light borders, faint hover backgrounds, and muted gradients, which is generally cheaper than deep shadows.

### Font Loading

Google Fonts requests can block first paint if handled poorly. Keep the preconnect links present in [BaseLayout.astro](file://src/layouts/BaseLayout.astro). Avoid adding multiple competing font files or large italic/bold subsets unless actually used. Test with a real network simulation.

### Inline Scripts

The base layout includes minimal inline scripts for language preference and analytics. Keep them focused:

- Read-only initialization.
- No layout-triggering synchronous DOM manipulation during initial paint.
- Defer noncritical interactions where possible.
- Remove unused logic before building for production.

### CSS Containment and Re-render Cost

Large static lists benefit from predictable containment boundaries. When adding sections:

- Keep section markup containerized.
- Avoid scattering critical styles across unrelated selectors.
- Use CSS classes instead of heavy attribute selectors on large subtrees.
- Limit repeated inline styles; prefer CSS variables or helper classes.
- Consider `contain: content` or `contain: layout` only after measuring repaint cost for long listings.

### Images and Backgrounds

Keep hero images optimized and avoid excessively large uncompressed assets. The site already uses relative paths and separate cover images per post. Do not introduce full-screen animated gradients or canvas-based textures unless benchmarked.

**Section sources**
- [BaseLayout.astro:65-140](file://src/layouts/BaseLayout.astro#L65-L140)
- [global.css:1-188](file://src/content/photography/styles/global.css#L1-L188)
- [index.astro:1-200](file://src/pages/index.astro#L1-L200)

## Retheming Verification Checklist

### Contrast

- [ ] Primary text on `--color-bg` meets WCAG AA for normal text.
- [ ] Accent links meet AA at normal size or AAA for larger text.
- [ ] Muted and hint text remain distinguishable from primary text.
- [ ] Focus outlines remain visible over backgrounds and images.
- [ ] Tags use accessible foreground/background combinations.

### Typography

- [ ] Serif fonts still look sharp at heading sizes.
- [ ] Monospace fallback appears correctly when the web font fails.
- [ ] Line-height allows comfortable reading.
- [ ] Paragraph spacing feels balanced after density changes.
- [ ] Small code text remains readable against `--color-bg3`.

### Layout and Density

- [ ] Navigation links retain adequate spacing.
- [ ] List pages do not overlap on mobile widths.
- [ ] Card rows wrap cleanly on narrow screens.
- [ ] Heading hierarchy matches perceived size hierarchy.
- [ ] Section label spacing preserves visual rhythm.

### Section Styles

- [ ] New tags match the selected `.tag--*` pattern.
- [ ] Section headings display correctly.
- [ ] Per-section metadata renders only when fields are provided.
- [ ] Breadcrumb labels use the updated `sectionLabel` value.

### Texture and Polish

- [ ] Grain overlay is present but does not compete with main content.
- [ ] Hover states are visible without excessive animation cost.
- [ ] Code blocks have enough contrast between text, background, and border.
- [ ] Quotes, links, and horizontal rules remain visually distinct.
- [ ] Language toggles and footer links remain usable on the new palette.

**Section sources**
- [global.css:60-188](file://src/content/photography/styles/global.css#L60-L188)
- [PostLayout.astro:30-120](file://src/layouts/PostLayout.astro#L30-L120)
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [BaseLayout.astro:100-200](file://src/layouts/BaseLayout.astro#L100-L200)

## Conclusion

Effective retheming depends on treating `:root` variables as the single source of truth for colors and fonts, keeping density changes coordinated across body, prose, list pages, and cards, and synchronizing label maps with collection definitions. By editing global variables, updating the base layout font import, registering collections and navigation consistently, and verifying contrast, texture, and performance after every change, you can retheme the portfolio without breaking existing collection flows or accessibility targets.