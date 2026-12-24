# Accessibility Hooks & Semantic Markup

<cite>
**Referenced Files in This Document**
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [PostCard.astro](file://src/components/PostCard.astro)
- [LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [StructuredData.astro](file://src/components/StructuredData.astro)
- [tags/[tag].astro](file://src/pages/tags/[tag].astro)
- [index.astro](file://src/pages/index.astro)
- [posts.ts](file://src/utils/posts.ts)
- [content.config.ts](file://src/content.config.ts)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure Relevant to Accessibility](#project-structure-relevant-to-accessibility)
3. [Core Accessible Features](#core-accessible-features)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Dependency Analysis](#dependency-analysis)
7. [Performance Considerations](#performance-considerations)
8. [Troubleshooting Guide](#troubleshooting-guide)
9. [Conclusion](#conclusion)

## Introduction

The noni-portfolio site is an Astro-powered personal portfolio that renders photography, code, art, and life posts in two languages (English and Serbian). Accessibility is embedded at the structural layer rather than bolted on: a skip-to-content link jumps keyboard users directly into page content, heading levels follow a single-page narrative, landmarks identify regions such as navigation and footer, and semantic list structures describe collections of links. Screen-reader usability is also reinforced by `aria-label` values on interactive controls such as the lightbox close button and by preserving `<h1>` semantics even when duplicated across language siblings.

This document focuses specifically on accessibility-related markup within the SEO layer — that is, the layout and content components that produce both search-engine-facing markup (`<head>` metadata, JSON-LD, canonical/hreflang tags) and screen-reader-facing markup (landmarks, headings, ARIA attributes). The goal is to explain how each feature works, what it satisfies from WCAG 2.4, and where common pitfalls lie.

## Project Structure Relevant to Accessibility

Accessibility markup lives primarily in four files:

| File | Role in Accessibility |
| --- | --- |
| `src/layouts/BaseLayout.astro` | Root HTML shell: skip-link anchor, landmark `<nav>` / `<main>` / `<footer>`, `<html lang="en">`, `<title>`, canonical + hreflang, `<meta name="description">`, and Open Graph / Twitter Card meta. |
| `src/layouts/PostLayout.astro` | Post-level landmarks: hero `<img>`, article header with paired English/Serbian `<h1>`, tag archive footer links, lightbox overlay with close button. |
| `src/components/PostCard.astro` | Navigable post card rendered as a single `<a>` wrapping title (`<h2>`), excerpt, and section tag. |
| `src/components/LanguageToggle.astro` | Language switch control using a native `<button type="button">`. |
| `src/pages/tags/[tag].astro` | Tag archive landing page: `<h1>` for the tag, an ordered `ul` list of post links. |
| `src/pages/index.astro` | Homepage hero: two sibling `<h1>` elements (EN / SR) plus the "From the blog" `<h2>` section header. |
| `src/components/StructuredData.astro` | Serializes Schema.org JSON-LD into `<script type="application/ld+json">` — affects SEO and structured-data consumers. |
| `src/utils/posts.ts` | Filters out Serbian companion documents so each slug surfaces only one entry. |
| `src/content.config.ts` | Defines frontmatter fields including optional `coverImage`; missing values drive the alt-text pitfall. |

```mermaid
flowchart TD
    Base["BaseLayout.astro<br/>root HTML shell"] --> PostLayout["PostLayout.astro<br/>post landmarks + headings"]
    Base --> IndexPage["pages/index.astro<br/>hero h1s + recent h2"]
    Base --> TagPage["pages/tags/[tag].astro<br/>tag h1 + ul list"]
    PostLayout --> PostCard["components/PostCard.astro<br/>navigable card <a>"]
    PostLayout --> LangToggle["components/LanguageToggle.astro<br/>language switch button"]
    PostLayout --> StructuredData["components/StructuredData.astro<br/>JSON-LD script"]
    IndexPage --> PostsFilter["utils/posts.ts<br/>SR companion filter"]
    TagPage --> PostsFilter
```

**Diagram sources**
- [BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [tags/[tag].astro:1-148](file://src/pages/tags/[tag].astro#L1-L148)
- [index.astro:1-200](file://src/pages/index.astro#L1-L200)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

**Section sources**
- [BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [tags/[tag].astro:1-148](file://src/pages/tags/[tag].astro#L1-L148)
- [index.astro:1-200](file://src/pages/index.astro#L1-L200)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Core Accessible Features

### Skip-to-content anchor and main landmark

The root shell renders a skip-to-content link immediately after the opening `<body>` tag, targeting the `id="main-content"` attribute on the `<main>` element. Because this link appears before the navigation in source order, keyboard users can press Tab once and activate it without tabbing through every nav item. Activating it jumps focus to `<main>`, which is the first meaningful interactive region after the page header. The target ID must be unique within the document; the template renders exactly one `<main id="main-content">`, satisfying this constraint.

Note that the CSS class `skip-link` exists but is not defined in this repository's styles — the anchor is still fully usable by screen readers because it contains real text (`Skip to content`) and a valid fragment URL. Adding visible/high-contrast styling for `.skip-link:focus` would improve discoverability, but the underlying behavior already satisfies the core requirement.

**WCAG 2.4 A reference:** Success Criterion 2.4.1 Bypass Blocks (Level A) — "A mechanism is available to bypass blocks of content that are repeated multiple times." The skip link is that mechanism.

### Semantic heading hierarchy

Headings are used to form a single-document outline rather than merely to style titles. The conventions applied across the project are:

| Heading level | Where used | Purpose |
| --- | --- | --- |
| `<h1>` | Page title and post title | Exactly one per logical page surface. Reserved for the most important title on the page. |
| `<h2>` | "From the blog" section header on index; post-card titles in list contexts | Subsection headings and list-item titles that double as headings within the card anchor. |

On the homepage, the hero renders two sibling `<h1 class="hero__title">` elements — one for English and one for Serbian, with the Serbian variant hidden inline. Both carry the same headline text structure, so whichever is visible at render time represents the single page title. On post pages, `PostLayout` emits an `<h1 class="post__title" data-lang="en">` and, only when Serbian translation exists, a second `<h1 class="post__title" data-lang="sr" style="display:none">`. The `hasSr` guard ensures the duplicate `<h1>` appears only when `SrContent` is provided, avoiding stray empty headings.

Recent-posts section headers use `<h2 class="recent__title">` beneath the hero area, keeping the heading hierarchy consistent (`h1` → `h2`).

**Important nuance:** The duplicate-sibling `<h1>` pattern is intentional here precisely because the two languages are mutually exclusive on any given page load — only one is displayed. A pure automated WCAG auditor may flag "more than one h1," but the visible document has only one effective top-level title, which is the correct shape for a bilingual toggle where content is swapped via `display` toggling.

### Landmark roles: `<nav>`, `<main>`, `<footer>`

The root layout defines three primary landmarks:

| Element | Class | ARIA role implied |
| --- | --- | --- |
| `<nav class="nav" id="nav">` | Nav | `navigation` (implicit via semantic element) |
| `<main id="main-content">` | Main | `main` (implicit) |
| `<footer class="footer">` | Footer | `contentinfo` (implicit) |

No explicit `role` attributes are added on these elements, which is deliberate: the native HTML5 semantic elements already map to those implicit roles, and adding redundant `role` attributes increases markup noise without improving semantics. The `<nav>` contains the logo link and a horizontal row of topical section links (Photography, Code, Art, Life, About) plus an RSS link. The `<footer>` contains social/link targets and a location line. The `<main>` wraps the page-specific slot content.

Because `<main>` carries `id="main-content"`, it doubles as both a landmark and a skip-target — a common, efficient pairing.

**Section sources**
- [BaseLayout.astro:130-230](file://src/layouts/BaseLayout.astro#L130-L230)
- [PostLayout.astro:120-170](file://src/layouts/PostLayout.astro#L120-L170)
- [index.astro:80-130](file://src/pages/index.astro#L80-L130)

### Semantic list and tag structures

Posts are rendered using `PostCard.astro`, which emits a single `<a>` whose accessible name comes from the contained `<h2 class="card__title">{title}</h2>`. The card itself is styled as a grid and visually suggests a clickable tile, but semantically it is a navigation anchor containing a heading and an excerpt — making the entire tile jump to the post while exposing the title as the link label for assistive technology.

Tag archives (`src/pages/tags/[tag].astro`) render their post lists as a semantic `<ul class="tag-page__list">` of `<li>` items, each holding an `<a class="tag-page__link">` that wraps the post title and date spans. This is the correct semantic model for an enumerated collection of navigational links, and it allows screen readers to announce "list of X items" before iterating entries.

The tag footer inside `PostLayout` maps over the `tags` array and renders `<a class="post__tag">` entries wrapped in `<footer class="post__footer">`, grouping them under a distinct landmark region. These are individual links rather than a list, which is acceptable since they are not presented as an enumerated set of choices.

**Section sources**
- [PostCard.astro:22-40](file://src/components/PostCard.astro#L22-L40)
- [tags/[tag].astro:55-100](file://src/pages/tags/[tag].astro#L55-L100)
- [PostLayout.astro:245-260](file://src/layouts/PostLayout.astro#L245-L260)

### `aria-label` on the lightbox close button

`PostLayout` renders a lightbox overlay containing a close control:

| Attribute | Value | Reasoning |
| --- | --- | --- |
| `class` | `lightbox__close` | Styling hook |
| `data-lightbox-close` | (present) | DOM query selector used by the lightbox initializer |
| `aria-label` | `Close` | Explicit accessible name for the icon character `✕`, which has no semantic meaning |

Without `aria-label="Close"`, a screen reader would announce the literal `✕` glyph or nothing at all, leaving users unable to determine what pressing the control does. The value "Close" is short, verb-like, and describes the action — fulfilling the WCAG requirement that user interface components have discernible names (WCAG 4.1.2 Name, Role, Value).

The overlay itself uses `hidden` to start off-screen and is un-hidden programmatically; the image inside mirrors the clicked image's `alt` text at runtime. The close button closes both on click and on the Escape key, giving keyboard users two reliable exit paths.

**Section sources**
- [PostLayout.astro:240-260](file://src/layouts/PostLayout.astro#L240-L260)
- [PostLayout.astro:260-360](file://src/layouts/PostLayout.astro#L260-L360)

### Role and tabindex choices on the nav

Across the navigation and nearby controls, the following decisions were made:

| Control | `role`? | `tabindex`? | Rationale |
| --- | --- | --- | --- |
| `<nav>` | None (implicit `navigation`) | Not applicable — not focusable | Semantic element gets its role automatically |
| Nav links (`<a>`) | None (implicit `link`) | Not applicable — naturally focusable and clickable | Anchor elements get keyboard activation and focusability built in |
| Lightbox close (`<button>`) | None (implicit `button`) | Not applicable — buttons are focusable by default | Native `<button>` handles Enter/Space and provides a stable accessible name via `aria-label` |
| Language toggle (`<button type="button">`) | None (implicit `button`) | Not applicable | Native button avoids needing `role="button"` or manual `tabindex` management |
| Post hero `<img>` (lightbox candidate) | None | Not applicable | Decorative/contextual image; relies on `alt` (see alt pitfall below) |

The deliberate absence of `role` and `tabindex` where native semantics suffice is itself an accessibility-positive decision. Redundant `role` attributes can confuse legacy AT implementations, and manually setting `tabindex="0"` on non-focusable elements creates focus traps if handlers do not manage focus correctly. By using semantic, natively focusable elements everywhere, the site sidesteps both problems.

**Section sources**
- [BaseLayout.astro:140-195](file://src/layouts/BaseLayout.astro#L140-L195)
- [PostLayout.astro:240-260](file://src/layouts/PostLayout.astro#L240-L260)
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

## Architecture Overview

The following diagram shows how the accessible markup flows from the root layout through page-specific layouts and components to the final rendered tree.

```mermaid
graph TB
    subgraph "Root Shell"
        Html["html lang=\\\"en\\\""]
        Skip["a.skip-link to #main-content"]
        Head["head:<br/>meta description<br/>canonical / hreflang<br/>og: and twitter: cards<br/>StructuredData JSON-LD"]
        Body["body"]
    end

    subgraph "Layout Layer"
        Nav["nav.nav with links"]
        Main["main#main-content"]
        Footer["footer.footer"]
    end

    subgraph "Page Content"
        Article["article.post"]
        Header["header.post__header<br/>h1 title pairs"]
        Prose["div.prose slot"]
        TagFooter["footer.post__footer tag links"]
        Lightbox["div.lightbox<br/>button.close aria-label=Close"]
    end

    subgraph "Components"
        Card["a.card PostCard<br/>h2 card__title"]
        Toggle["button.lang-toggle<br/>data-toggle-lang"]
    end

    Html --> Skip
    Html --> Head
    Html --> Body
    Body --> Nav
    Body --> Main
    Body --> Footer
    Main --> Article
    Article --> Header
    Article --> Prose
    Article --> TagFooter
    Article --> Lightbox
    Header --> Toggle
    Prose --> Card
```

**Diagram sources**
- [BaseLayout.astro:130-230](file://src/layouts/BaseLayout.astro#L130-L230)
- [PostLayout.astro:120-260](file://src/layouts/PostLayout.astro#L120-L260)
- [PostCard.astro:22-40](file://src/components/PostCard.astro#L22-L40)
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

## Detailed Component Analysis

### BaseLayout.astro — root skeleton and head markup

`BaseLayout.astro` is the foundational component. It receives props for title, description, image, schema type, and optional JSON-LD blocks. Its responsibilities relevant to accessibility include:

1. Declaring `<html lang="en">` — establishes the base language for the document, which speech synthesizers use for pronunciation.
2. Rendering a skip-to-content anchor that targets `#main-content`.
3. Rendering the semantic `<nav>`, `<main>`, and `<footer>` landmarks.
4. Populating `<meta name="description">`, canonical `<link rel="canonical">`, and `<link rel="alternate" hreflang="...">` tags for en/sr/x-default.
5. Injecting Open Graph and Twitter Card meta properties.
6. Rendering `<StructuredData graph={fullGraph} />`, which serializes Schema.org nodes into `<script type="application/ld+json">`.
7. Emitting an inline style block that respects a `data-lang-pref` attribute on `documentElement` to swap English and Serbian visual layers via `display` rules.

For SEO accessibility of the `<head>` tree, the important takeaway is that every post page derives its `<title>`, `description`, canonical URL, and hreflang declarations from this single component — so the `<head>` consistently communicates "this page is about X" to crawlers and browsers regardless of which route produced it.

**Section sources**
- [BaseLayout.astro:1-130](file://src/layouts/BaseLayout.astro#L1-L130)

### PostLayout.astro — headings, tags, and lightbox

`PostLayout.astro` composes a full post page. Its accessible concerns:

1. **Hero image**: Conditionally renders an outer `<div class="post__hero">` containing `<img src={coverImage} alt={title} class="post__hero-img" data-lightbox="true"/>`. Note that the `alt` value is bound to `title`, so omitting `coverImage` means the `<img>` is never emitted at all — there is no broken-image path with a blank alt, but see the troubleshooting section for the case where the *element* is present without `alt`.
2. **Paired `<h1>` siblings**: Emits `<h1 class="post__title" data-lang="en">` unconditionally, then a Serbian twin guarded by `hasSr && srTitle`. Both share the same class and role (top-level heading) so an outline derived from the visible document reads a clean `h1` → rest-of-article hierarchy.
3. **Section detail blocks**: Uses `span` + `span` label/value pairs for Camera, Location, Stack, Repo, Medium, and Tools. The Repo item is an `<a>`, making it focusable and narrated as a link.
4. **Prose containers**: Two `div.prose` wrappers with `data-lang` — one always visible for the primary language, one conditional `display:none` wrapper for `SrContent`.
5. **Tag footer**: Maps `tags` to `<a class="post__tag">` wrapped in `<footer class="post__footer">`.
6. **Lightbox overlay**: Renders the `div.lightbox` with the close button carrying `aria-label="Close"`, plus a mirror `<img class="lightbox__img">` whose `alt` is set dynamically at runtime from the opened image.

```mermaid
sequenceDiagram
    participant Browser as "Browser"
    participant BaseLayout as "BaseLayout.astro"
    participant PostLayout as "PostLayout.astro"
    participant LangToggle as "LanguageToggle.astro"
    participant StructuredData as "StructuredData.astro"

    Browser->>BaseLayout: Render BaseLayout with props
    BaseLayout->>BaseLayout: Build nav data and canonical URL
    BaseLayout->>StructuredData: Pass fullGraph
    StructuredData-->>BaseLayout: <script type="application/ld+json">
    BaseLayout-->>Browser: html/lang/head/body markup
    Browser->>PostLayout: Render PostLayout slots
    PostLayout->>LangToggle: hasTranslation prop
    LangToggle-->>PostLayout: button.lang-toggle if true
    PostLayout-->>Browser: article.header.prose.tag-footer.lightbox
```

**Diagram sources**
- [BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [PostLayout.astro:1-260](file://src/layouts/PostLayout.astro#L1-L260)
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

**Section sources**
- [PostLayout.astro:1-260](file://src/layouts/PostLayout.astro#L1-L260)

### PostCard.astro — navigable card structure

`PostCard.astro` accepts `title`, `date`, `excerpt`, `href`, `section`, `meta`, and `pinned` props. It emits:

- An optional `.pinned-divider` block indicating pinned status.
- A single `<a class="card">` wrapping everything.
- Inside: a date `div`, a section tag `span`, an `<h2 class="card__title">` containing `title`, a paragraph `<p class="card__excerpt">` with `excerpt`, and an optional `.card__meta` div.
- A `.card__right` arrow indicator span.

Because the outer `<a>` encompasses the `<h2>`, the heading becomes part of the link's accessible name automatically — assistive technology announces "Photograph title — photograph title" (heading plus link text merged) followed by the card affordance. This is preferable to splitting the title between heading and separate link content, which would create duplicate announcements.

Critically, the card is *not* wrapped in a `<li>` in isolation; the parent collection is responsible for providing the `ul` context. The tag archive page demonstrates the correct usage with `<ul><li><a>` structure.

**Section sources**
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)

### LanguageToggle.astro — minimal accessible control

`LanguageToggle.astro` conditionally renders a native `<button class="lang-toggle" data-toggle-lang type="button">` containing two spans marked `[data-lang="en"]` and `[data-lang="sr"]`. When there is no translation (`hasTranslation === false`), nothing is rendered at all — this avoids emitting a pointless decorative button. Using a real `<button>` means the control inherits focus behavior, keyboard activation, and role semantics, so no extra `role` or `tabindex` is needed.

**Section sources**
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

### StructuredData.astro — JSON-LD injection

`StructuredData.astro` takes a `graph` array and writes it verbatim into `<script type="application/ld+json">` via `set:html`. This keeps schema markup free of server-side serialization bugs while allowing Astro to interpolate typed values. Every piece of Schema.org in the site — Website, Person, WebPage, BlogPosting, BreadcrumbList, ProfilePage — passes through here.

**Section sources**
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

## Dependency Analysis

The accessible-markup dependency chain is shallow and acyclic:

```mermaid
graph LR
    ContentConfig["content.config.ts"] --> IndexPage["pages/index.astro"]
    PostsUtil["utils/posts.ts"] --> IndexPage
    PostsUtil --> TagPage["pages/tags/[tag].astro"]
    BaseLayout["layouts/BaseLayout.astro"] --> PostLayout["layouts/PostLayout.astro"]
    BaseLayout --> IndexPage
    BaseLayout --> TagPage
    PostLayout --> PostCard["components/PostCard.astro"]
    PostLayout --> LangToggle["components/LanguageToggle.astro"]
    BaseLayout --> StructuredData["components/StructuredData.astro"]
    PostLayout --> StructuredData
```

**Diagram sources**
- [BaseLayout.astro:1-5](file://src/layouts/BaseLayout.astro#L1-L5)
- [PostLayout.astro:1-2](file://src/layouts/PostLayout.astro#L1-L2)
- [PostCard.astro:1-12](file://src/components/PostCard.astro#L1-L12)
- [LanguageToggle.astro:1-5](file://src/components/LanguageToggle.astro#L1-L5)
- [StructuredData.astro:1-5](file://src/components/StructuredData.astro#L1-L5)
- [tags/[tag].astro:1-5](file://src/pages/tags/[tag].astro#L1-L5)
- [index.astro:1-10](file://src/pages/index.astro#L1-L10)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

Key observations:

- `BaseLayout` has no dependency on page-specific layouts, which keeps the root shell reusable and prevents circular imports.
- `PostLayout` depends on both `BaseLayout` and `LanguageToggle`, forming a two-level nesting that is trivial to reason about during audits.
- `filterSrCompanions` is imported by both `index.astro` and `tags/[tag].astro`, centralizing the rule that removes Serbian companion documents and preventing duplicate slugs from polluting lists.
- `content.config.ts` declares `coverImage` as optional across all collections, which directly influences the alt-text pitfall described next.

**Section sources**
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [index.astro:1-20](file://src/pages/index.astro#L1-L20)
- [tags/[tag].astro:1-20](file://src/pages/tags/[tag].astro#L1-L20)

## Performance Considerations

Accessibility features implemented here are generally cheap, but two areas deserve attention:

1. **Inline style swapping for language display.** Both `BaseLayout` and the page scripts toggle `style.display` on `[data-lang="en"]` and `[data-lang="sr"]` elements, and `BaseLayout` exposes an inline style block that re-reads `data-lang-pref`. This forces layout recalculation for every matching element when the preference changes. For a small number of toggled blocks per page this is negligible, but heavy prose pages with many `data-lang` descendants could benefit from applying a single ancestor class instead of per-element style changes.

2. **Lightbox event listeners.** The lightbox initializes once per page-load and attaches listeners to every `.prose img` and `[data-lightbox="true"]` element, plus global listeners for overlay clicks and Escape-key handling. Listeners are attached on `astro:page-load`, so SPA navigation does not leak them. However, images loaded after initial render will not receive the zoom cursor or click handler unless `initLightbox` is re-run for dynamic content.

3. **JSON-LD size.** `BaseLayout` builds a full `WebSite` and `Person` node plus any `jsonLd` payloads, then serializes them with `JSON.stringify`. The graph is written once per page and is static in shape, so its cost is one JSON stringification — trivial relative to layout rendering.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Duplicate `id` values causing skip-link jumps to the wrong element

If another element anywhere in the document claims `id="main-content"` — for example, a client-side router injects a panel with the same ID, or a debugging script adds a placeholder — the browser resolves `href="#main-content"` to the *first* matching ID in source order. That means the skip link could jump to an unexpected element instead of the actual `<main>`.

**Symptoms:** Focus lands on a seemingly unrelated element; the jump happens above the expected content; inspecting `document.getElementById("main-content")` returns a different node than intended.

**Diagnosis:** Search the whole build output for `id="main-content"` and confirm only the `<main>` element matches. In development, add a quick log reading `document.getElementById("main-content")` immediately after hydration.

**Fix:** Ensure IDs are unique. If the component is ever reused more than once per page, derive a suffix from a prop rather than hard-coding the constant. Verify that no third-party script (analytics embeds, chat widgets) appends nodes with the same identifier.

**Section sources**
- [BaseLayout.astro:130-230](file://src/layouts/BaseLayout.astro#L130-L230)

### Headings with missing content on language-toggle duplicates

When a post lacks a Serbian translation, `hasSr` is `false`, so the second `<h1>` is not rendered — the outline stays clean. However, if `SrContent` is truthy but `srTitle` is falsy or an empty string, the `<h1>` renders with no text content. A bare `<h1></h1>` is an empty heading, which is useless and noisy to screen readers and can trip linters that require non-empty headings.

**Symptoms:** Headings panel shows an empty heading entry; the outline appears to "break"; automated auditors report empty headings.

**Diagnosis:** Inspect the post's frontmatter — ensure `srTitle` is a non-empty string whenever `SrContent` is present. Also verify the file naming convention (`*.mdx` and `*.sr.mdx` pairs) so `filterSrCompanions` excludes companions rather than treating them as posts.

**Mitigation in code:** The render already guards on `hasSr && srTitle`, so an empty `srTitle` simply suppresses the heading. If future edits remove this guard, add an explicit length check alongside the `hasSr` check.

**Section sources**
- [PostLayout.astro:120-170](file://src/layouts/PostLayout.astro#L120-L170)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

### `alt` text missing on post hero images when `coverImage` is omitted

The hero image block is guarded by `{coverImage && (<div ...>)}`, so when `coverImage` is absent, the entire hero container and its `<img>` are skipped — there is no `<img>` with a blank `alt`. However, other images in the prose body (`.prose img`) become lightbox candidates via the `[data-lightbox="true"]` selector on the hero plus a general `.prose img` query. If prose contains images without `alt`, the lightbox runtime copies `img.alt || ''`, producing an empty accessible name in the overlay.

**Symptoms:** Screenshots in the lightbox announce nothing; the page's images appear without alternatives in the page's own source.

**Diagnosis:** Confirm whether `coverImage` is set for a given post in its frontmatter. Remember that `content.config.ts` marks `coverImage` optional on all collections, so missing frontmatter is entirely valid and should not break the page — only the narrative.

**Recommendation:** Require `alt` on every `<img>` inside post MDX, and prefer descriptive alt text over generic labels like "photo." For purely decorative images, use empty `alt=""` explicitly rather than leaving the attribute out, so the omission cannot be mistaken for an oversight during an audit.

**Section sources**
- [PostLayout.astro:100-135](file://src/layouts/PostLayout.astro#L100-L135)
- [PostLayout.astro:300-340](file://src/layouts/PostLayout.astro#L300-L340)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

### Practical examples of rendered markup

#### Rendered `<head>` of a post page

A post page produced by `PostLayout` produces a `<head>` containing, in this order: charset and viewport meta, description meta (from the post excerpt), favicon link, manifest link, theme-color meta, Google Fonts preconnect links and stylesheet, the canonical link, three `hreflang` alternates (en, sr, x-default), Open Graph type/url/title/description/image/site_name tags, Twitter card type/url/title/description/image tags, the `<title>` string formatted as `{title} — ninobanjaluka`, the `StructuredData` JSON-LD script block, the page-scoped `<slot name="head">`, the inline language-preference script and style block. The description meta value comes from `PostLayout`'s `description={excerpt}` prop, the title from `${title} — ninobanjaluka`, and the image URLs resolve `coverImage` against `Astro.site`.

**Section sources**
- [BaseLayout.astro:60-130](file://src/layouts/BaseLayout.astro#L60-L130)
- [PostLayout.astro:170-190](file://src/layouts/PostLayout.astro#L170-L190)

#### Rendered landmark tree of a post page

```mermaid
flowchart TD
    Html["html lang=en"] --> Body["body"]
    Body --> SkipLink["a.skip-link: #main-content"]
    Body --> Nav["nav.nav<br/>id=nav"]
    Body --> Main["main<br/>id=main-content"]
    Body --> Footer["footer.footer"]
    Main --> Article["article.post"]
    Article --> Header["header.post__header"]
    Header --> MetaRow["tag + date + LanguageToggle"]
    Header --> H1En["h1.post__title en"]
    Header --> H1Sr["h1.post__title sr<br/>(conditional)"]
    Article --> Prose["div.prose (slotted MDX)"]
    Article --> TagFooter["footer.post__footer<br/>tag links"]
    Article --> Lightbox["div.lightbox<br/>button.close"]
```

**Diagram sources**
- [PostLayout.astro:170-260](file://src/layouts/PostLayout.astro#L170-L260)

#### Rendered landmark tree of the homepage

The homepage renders a hero `section.hero` containing an `<h1 class="hero__title" data-lang="en">` (with nested `em` and mono-styled span) plus a conditional `h1.data-lang="sr"` twin, followed by subtitle paragraphs and call-to-action links. Below that, a `section.recent` holds a header containing a `.section-label` div and `<h2 class="recent__title">` ("From the blog"), an internal `.recent-nav` of links, and a `.recent__list` holding `PostCard` instances.

**Section sources**
- [index.astro:60-150](file://src/pages/index.astro#L60-L150)

#### Rendered landmark tree of a tag archive

A tag archive renders `BaseLayout` with `title={`#${tag} — ninobanjaluka`}`, then a `.tag-page` wrapper containing a `header.tag-page__header` with a label span, `<h1 class="tag-page__title">#<tag></h1>`, and a count paragraph. Beneath it sits `<ul class="tag-page__list">` of `<li class="tag-page__item">` entries, each containing `<a class="tag-page__link">` that wraps a title span and a date span.

**Section sources**
- [tags/[tag].astro:40-100](file://src/pages/tags/[tag].astro#L40-L100)

## Conclusion

The noni-portfolio site implements a focused, low-noise accessibility strategy centered on native semantics rather than excessive ARIA. A single skip-to-content anchor paired with a unique `#main-content` landmark satisfies the WCAG 2.4 A bypass-block requirement without any JavaScript. Headings follow a strict hierarchy — `<h1>` reserved for page/post titles, `<h2>` for recent-posts and card titles — while dual-language variants are preserved as sibling elements sharing the same heading rank, relying on `display` toggling to show only one at a time. Navigation, main content, and footer are expressed with semantic landmarks, and the deliberate omission of redundant `role` and `tabindex` attributes keeps the markup predictable for assistive technologies. Lists and tag archives use proper `ul`/`li`/`a` structure, and the lightbox close control gains clarity through an explicit `aria-label`. The most fragile points for future maintenance are the fixed `main-content` ID, the paired `<h1>` guard against empty Serbian titles, and ensuring `alt` remains descriptive on images that escape the guarded hero block — addressing these three areas keeps the site's accessibility posture solid as new routes and components are added.

[No sources needed since this section summarizes without analyzing specific files]