# PostLayout — Post-Specific Rendering & Section Metadata

<cite>
**Referenced Files in This Document**
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [StructuredData.astro](file://src/components/StructuredData.astro)
- [code/[slug].astro](file://src/pages/code/[slug].astro)
- [tags/[tag].astro](file://src/pages/tags/[tag].astro)
- [posts.ts](file://src/utils/posts.ts)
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

`PostLayout.astro` is the post-specific renderer in the `ninobanjaluka` portfolio and blog (built with Astro 7 on GitHub Pages). It wraps every individual post—whether it belongs to Photography, Code, Life, or Art—and renders a consistent page shell containing: metadata (section tag, date, language toggle), an optional hero cover image, a bilingual prose body, conditional per-section detail fields (Camera/Location, Stack/Repo, Medium/Tools), a tag footer, and an embedded lightbox overlay. It also builds a JSON-LD graph describing the page as both a `WebPage` and a `BlogPosting`, plus a `BreadcrumbList`.

This document explains the Props interface, the computed mapping tables, the structured-data graph construction, the rendering flow, the dual-language mechanism, the lightbox scripts, and the inline SCSS-style styles.

**Section sources**
- [PostLayout.astro:1-30](file://src/layouts/PostLayout.astro#L1-L30)
- [README.md:1-20](file://README.md#L1-L20)

## Project Structure

`PostLayout.astro` lives under `src/layouts/` and is consumed by the section-specific route pages (`photography/[slug].astro`, `code/[slug].astro`, `life/[slug].astro`, `art/[slug].astro`). Those pages read collection data, resolve a companion Serbian `.sr.mdx` file via `import.meta.glob`, and pass the required props down to `PostLayout`.

```mermaid
graph TB
    subgraph "Pages"
        SlugCode["code/[slug].astro"]
        SlugPhoto["photography/[slug].astro"]
        SlugLife["life/[slug].astro"]
        SlugArt["art/[slug].astro"]
    end
    subgraph "Layouts"
        PostLayout["PostLayout.astro"]
        BaseLayout["BaseLayout.astro"]
    end
    subgraph "Components"
        LangToggle["LanguageToggle.astro"]
        StructuredData["StructuredData.astro"]
    end
    SlugCode --> PostLayout
    SlugPhoto --> PostLayout
    SlugLife --> PostLayout
    SlugArt --> PostLayout
    PostLayout --> BaseLayout
    PostLayout --> LangToggle
    BaseLayout --> StructuredData
```

**Diagram sources**
- [PostLayout.astro:1-5](file://src/layouts/PostLayout.astro#L1-L5)
- [BaseLayout.astro:1-3](file://src/layouts/BaseLayout.astro#L1-L3)
- [code/[slug].astro:1-10](file://src/pages/code/[slug].astro#L1-L10)

**Section sources**
- [PostLayout.astro:1-30](file://src/layouts/PostLayout.astro#L1-L30)
- [BaseLayout.astro:1-20](file://src/layouts/BaseLayout.astro#L1-L20)
- [code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)

## Core Components

### PostLayout.astro — Props Interface

The component declares a TypeScript `Props` interface that documents the contract between a consuming route page and the layout. Every prop maps directly to a template value or to the structured-data graph.

| Prop | Type | Required | Purpose |
| --- | --- | --- | --- |
| `title` | `string` | Yes | Post headline; also passed to `BaseLayout` title and used in OG/twitter/jsonLd |
| `date` | `Date` | Yes | Publication date; formatted into `dateStr` and serialized to ISO for jsonLd |
| `excerpt` | `string` | Yes | English subtitle/description; used in OG/twitter/jsonLd |
| `section` | `"photography" \| "code" \| "life" \| "art"` | Yes | Routes the conditional `post__details` block and drives label/href maps |
| `tags` | `string[]` | No | Tag pills footer; also joined into `keywords` for jsonLd |
| `camera` | `string` | No | Displayed alongside `location` when `section` is photography/life |
| `location` | `string` | No | Displayed alongside `camera` when `section` is photography/life |
| `tech` | `string[]` | No | Joined with commas for the "Stack" field when `section` is code |
| `repo` | `string` | No | GitHub URL; rendered as a link stripping the `https://github.com/` prefix |
| `medium` | `string` | No | Rendered as "Medium" field when `section` is art |
| `tools` | `string[]` | No | Joined with commas for the "Tools" field when `section` is art |
| `coverImage` | `string` | No | Hero cover `<img>`; gates `post--has-hero` class and lightbox anchor |
| `SrContent` | `any` | No | Optional Serbian prose component instance; `!!SrContent` becomes `hasSr` |
| `srExcerpt` | `string` | No | Serbian excerpt shown when `hasSr` is true |
| `srTitle` | `string` | No | Serbian headline shown when `hasSr` is true |

### The Bilingual Gate: `hasSr = !!SrContent`

`hasSr` is derived once from the destructured props and acts as the gatekeeper for everything Serbian:

- Conditional second `<h1>` / `<p class="post__excerpt">` blocks are rendered only when `hasSr` is truthy.
- The secondary `<div class="prose">` container holding `<SrContent />` is wrapped in `{hasSr && (...)}`.
- `LanguageToggle` receives `hasTranslation={hasSr}`, so the toggle button is omitted entirely for posts without Serbian content.

This design means a post authored only in English never emits any Serbian markup, which keeps the client-side language toggle logic simple and prevents stale references.

**Section sources**
- [PostLayout.astro:1-30](file://src/layouts/PostLayout.astro#L1-L30)
- [PostLayout.astro:33-33](file://src/layouts/PostLayout.astro#L33-L33)
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

## Architecture Overview

`PostLayout` sits one level below `BaseLayout`. `BaseLayout` owns the document skeleton, meta tags (Open Graph, Twitter Card), canonical link, hreflang alternates, the site-level schema graph (`WebSite` + `Person`), and the persistent `<style is:inline>` that applies `data-lang-pref` CSS overrides. `PostLayout` supplies `type="article"` and a per-post `blogPostingLd` array, which `BaseLayout` concatenates onto its base graph and serializes through `StructuredData`.

```mermaid
sequenceDiagram
    participant Route as "code/[slug].astro"
    participant Layout as "PostLayout.astro"
    participant Parent as "BaseLayout.astro"
    participant SD as "StructuredData.astro"

    Route->>Layout: Props (title, date, excerpt, section, tags, SrContent, ...)
    Layout->>Layout: Compute sectionLabel, sectionHref, dateStr, isoDate, blogPostingLd
    Layout->>Parent: <BaseLayout type="article" jsonLd={blogPostingLd}>
    Parent->>Parent: Merge baseGraph + jsonLd => fullGraph
    Parent->>SD: { graph: fullGraph }
    SD-->>Parent: <script type="application/ld+json">
    Parent-->>Route: Rendered HTML tree
```

**Diagram sources**
- [PostLayout.astro:1-30](file://src/layouts/PostLayout.astro#L1-L30)
- [BaseLayout.astro:1-20](file://src/layouts/BaseLayout.astro#L1-L20)
- [BaseLayout.astro:104-104](file://src/layouts/BaseLayout.astro#L104-L104)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [code/[slug].astro:27-41](file://src/pages/code/[slug].astro#L27-L41)

**Section sources**
- [BaseLayout.astro:1-20](file://src/layouts/BaseLayout.astro#L1-L20)
- [BaseLayout.astro:100-120](file://src/layouts/BaseLayout.astro#L100-L120)

## Detailed Component Analysis

### Computed Mapping Tables

`PostLayout` computes three small lookup objects/values that decouple the template from hardcoded labels and URLs:

- **`sectionLabel`**: maps each `section` slug to its human-readable name (`Photography`, `Code`, `Life`, `Art`). This same map feeds the section breadcrumb item, the article section in `BlogPosting`, and the tag pill text.
- **`sectionHref`**: maps each `section` slug to its index page (`/photography`, `/code`, `/life`, `/art`). Used by the section tag link in the metadata row and by the breadcrumb second item.
- **`dateStr`**: produced via `date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })`, yielding an ordinal-month format such as `12 January 2026`.

Additional URL/date derivations:
- `siteBase` is the hard-coded GitHub Pages origin.
- `postUrl` is built from `Astro.url.pathname` against `Astro.site`; it is the anchor base for every `@id` in the jsonLd graph.
- `sectionUrl` resolves the index page using `sectionHref[section]`.
- `isoDate` comes from `date.toISOString()`, used for `datePublished` and `dateModified`.
- `postImage` falls back to `/nino.jpg` when `coverImage` is absent.
- `fullImageURL` resolves the image path against `Astro.site`.

These values are pure functions of props and `Astro` context, making them deterministic at build time.

**Section sources**
- [PostLayout.astro:35-60](file://src/layouts/PostLayout.astro#L35-L60)
- [PostLayout.astro:52-68](file://src/layouts/PostLayout.astro#L52-L68)

### Blog-Posting JSON-LD Array

`blogPostingLd` is constructed before the JSX body and passed as the `jsonLd` prop to `BaseLayout`. It contains three top-level nodes forming a single cohesive schema graph:

| Node `@type` | Key Fields | Anchor Base |
| --- | --- | --- |
| `WebPage` | `@id`, `url`, `isPartOf`, `name` (= `title`), `inLanguage`, `breadcrumb` | `${postUrl}#webpage` |
| `BlogPosting` | `headline`, `description` (= `excerpt`), `articleSection` (= `sectionLabel[section]`), `keywords` (= `tags.join(", ")`), `inLanguage`, `datePublished`, `dateModified`, `author`, `publisher`, `image` | `${postUrl}#blogposting` |
| `BreadcrumbList` | `itemListElement`: Home → Section → Title | `${postUrl}#breadcrumb` |

All `@id` and `url` values derive from `postUrl` (`Astro.url.pathname` resolved against `Astro.site`) so cross-references are stable across language variants served from the same URL. The `ImageObject` inside `BlogPosting` anchors to `${postUrl}#primaryimage`. Author and publisher reference `${siteBase}/#person`, the person node defined in `BaseLayout`'s `baseGraph`.

`BaseLayout` merges this array into its own `baseGraph` (which already contains `WebSite` and `Person`) via spread: `const fullGraph = [...baseGraph, ...jsonLd]`, then passes it to `StructuredData`. `StructuredData` serializes the graph into a `<script type="application/ld+json">` block set via `set:html`.

```mermaid
flowchart TD
    Start(["Build blogPostingLd"]) --> WPage["Node 1: WebPage<br/>@id = postUrl#webpage"]
    Start --> BPost["Node 2: BlogPosting<br/>headline, description,<br/>articleSection, keywords,<br/>datePublished, dateModified"]
    Start --> BC["Node 3: BreadcrumbList<br/>Home -> Section -> Title"]
    BPost --> IMG["image: ImageObject<br/>@id = postUrl#primaryimage"]
    WPage --> BCRef["breadcrumb @id = postUrl#breadcrumb"]
    BPost --> PageRef["mainEntityOfPage = postUrl#webpage"]
    WPage --> SiteRef["isPartOf = siteBase/#website"]
    BPost --> PersonRef["author/publisher = siteBase/#person"]
    IMG --> End(["Passed as jsonLd to BaseLayout"])
    BCRef --> End
    PersonRef --> End
    SiteRef --> End
```

**Diagram sources**
- [PostLayout.astro:70-145](file://src/layouts/PostLayout.astro#L70-L145)
- [BaseLayout.astro:100-104](file://src/layouts/BaseLayout.astro#L100-L104)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

**Section sources**
- [PostLayout.astro:70-145](file://src/layouts/PostLayout.astro#L70-L145)
- [BaseLayout.astro:100-105](file://src/layouts/BaseLayout.astro#L100-L105)

### Rendering Flow

The render body follows a strict visual order:

1. Call `<BaseLayout title={`${title} — ninobanjaluka`} description={excerpt} image={postImage} type="article" jsonLd={blogPostingLd}>`. The title suffix appends the site brand; `type="article"` propagates to Open Graph as `og:type` and twitter card metadata.

2. Optional hero block: when `coverImage` exists, a `<div class="post__hero">` is rendered containing an `<img>` with `alt={title}`, `class="post__hero-img"`, and `data-lightbox="true"`. The presence of the hero toggles the `post--has-hero` modifier class on the root `<article>`, which reduces top padding.

3. Root `<article class:list={['post', { 'post--has-hero': !!coverImage }]>` with a nested `<header class="post__header">`:
   - **Metadata row** (`post__meta`): a `<a>` tag pill whose `href` is `sectionHref[section]` and class `tag tag--${section}` showing `sectionLabel[section]`; a `<span class="post__date">` showing `dateStr`; and `<LanguageToggle hasTranslation={hasSr} />`.
   - **Headings**: `<h1 class="post__title" data-lang="en">{title}</h1>` always rendered; a second `<h1 class="post__title" data-lang="sr" style="display:none">{srTitle}</h1>` only when `hasSr && srTitle`.
   - **Excerpts**: `<p class="post__excerpt" data-lang="en">{excerpt}</p>` always rendered; a second `<p class="post__excerpt" data-lang="sr" style="display:none">{srExcerpt}</p>` only when `hasSr && srExcerpt`.
   - **Conditional `post__details` block**, branching on `section`:
     - `photography` / `life`: renders `Camera` and `Location` labels when those props exist.
     - `code`: renders `Stack` (joining `tech` with ", ") and a linked `Repo`. The repo `<a>` uses `target="_blank"` and `rel="noopener noreferrer"`, and strips the literal `https://github.com/` prefix from the display text.
     - `art`: renders `Medium` and `Tools` (joining `tools` with ", ").

4. **Dual prose containers**:
   - `<div class="prose" data-lang="en"><slot /></div>` holds the primary prose.
   - `<div class="prose" data-lang="sr" style="display:none">{SrContent}</div>` is rendered only when `hasSr`.

5. **Tag footer**: when `tags` exists and is non-empty, a `<footer class="post__footer">` renders one `<a class="post__tag">` per tag linking to `/tags/${encodeURIComponent(tag)}`. Each tag is URL-encoded to preserve spaces and special characters.

6. A sibling `<div class="lightbox" data-lightbox-overlay hidden>` is placed outside `<BaseLayout>` but inside `PostLayout`'s JSX tree; it contains a close `<button>` and a placeholder `<img>`. Its `hidden` attribute keeps it out of the DOM until opened by script.

**Section sources**
- [PostLayout.astro:147-248](file://src/layouts/PostLayout.astro#L147-L248)
- [PostLayout.astro:250-272](file://src/layouts/PostLayout.astro#L250-L272)
- [PostLayout.astro:274-281](file://src/layouts/PostLayout.astro#L274-L281)

### Language Toggle Behavior

`initLangToggle` performs the following steps:

1. Queries all `[data-lang="en"]` elements and all `[data-lang="sr"]` elements excluding nested toggles.
2. If no Serbian blocks exist, it removes `data-lang-pref` from `document.documentElement` and restores English display, then returns early.
3. Locates the `[data-toggle-lang]` button and reads the saved `post-lang` from `localStorage`.
4. When `saved === 'sr'`, hides English blocks and shows Serbian ones; swaps the visible toggle label between `EN`/`SR`.
5. On click, toggles display of both block sets, persists `post-lang`, and adds/removes `data-lang-pref='sr'` on the root element. The root-level `data-lang-pref` selector (defined in `BaseLayout`'s inline head styles) provides the authoritative override.

Because `BaseLayout` runs an inline script on load that re-applies `data-lang-pref` from `localStorage` before paint, the preference is respected even if it was changed on a prior visit.

Re-binding after navigation is handled by listening for `astro:page-load` and calling `initLangToggle()` again; the lightbox is likewise re-bound.

**Section sources**
- [PostLayout.astro:283-340](file://src/layouts/PostLayout.astro#L283-L340)
- [BaseLayout.astro:150-165](file://src/layouts/BaseLayout.astro#L150-L165)

### Lightbox Overlay Scripts

`initLightbox` builds the interactive fullscreen preview:

1. Selects `[data-lightbox-overlay]`, `[data-lightbox-img]`, and `[data-lightbox-close]`; bails early if any is missing.
2. Gathers candidates with `'.prose img, [data-lightbox="true"]'`. If none, returns early.
3. `centerScroll()` computes `overlayImg.scrollWidth - overlay.clientWidth` and, if positive, sets `scrollLeft` to half the overflow — centering images wider than the viewport.
4. `openLightbox(img)` copies `currentSrc`/`src` and `alt`, un-hides the overlay, resets scroll, locks `document.body.style.overflow = 'hidden'`, then centers either immediately (if the image is already cached/complete) or on its first `load` event (one-shot listener).
5. `closeLightbox()` hides the overlay, clears the image `src`, and restores body overflow.
6. Listeners: clicking any candidate zooms in; clicking the close button closes; clicking anywhere on the overlay (but not the image) closes; pressing `Escape` while visible closes.

The overlay is styled as a fixed full-screen container with dark translucent background and backdrop blur; the close button is absolutely positioned top-right. A media query at `max-width: 640px` or `max-height: 500px` switches the overlay into horizontal-scroll mode (`overflow-x: auto`, `white-space: nowrap`, `-webkit-overflow-scrolling: touch`, hidden scrollbar) with the image rendered inline-block at `height: 100dvh` and `width: auto`.

**Section sources**
- [PostLayout.astro:341-388](file://src/layouts/PostLayout.astro#L341-L388)
- [PostLayout.astro:480-528](file://src/layouts/PostLayout.astro#L480-L528)

### Styles Summary

The module's `<style>` block defines the post visual system in SCSS-like flat CSS (no preprocessor):

| Selector | Role |
| --- | --- |
| `.post__hero` | Fixed 520px height, full width, hidden overflow |
| `.post__hero-img` | Stretches to fill the hero with `object-fit: cover`, centered |
| `.post` | Max-width constraint, auto margin, vertical padding (80px top, 48px sides, 120px bottom) |
| `.post--has-hero` | Reduces top padding to 48px when a hero exists |
| `.post__meta` | Flex row with gap, aligns tag/date/toggle |
| `.post__date` | Mono font, tiny letter-spaced muted label |
| `.post__title` | Fluid clamp(36px, 6vw, 64px), tight tracking |
| `.post__excerpt` | Larger muted italic quote |
| `.post__details` | Flex wrap with border-top separator; grid-like columnar details |
| `.post__detail` | Mono caption + stacked label |
| `.post__detail-label` | Tiny uppercase hint |
| `.post__footer` | Top-border footer with flex-wrapped tags |
| `.post__tag` | Mono pill with 1px border; hover transitions color and accent border |
| `.lightbox` | Fixed inset overlay, z-index 10000, blur backdrop, fade animation |
| `.lightbox__img` | Max dimensions, subtle shadow |
| `.lightbox__close` | Circular absolute button with hover transition |
| `@media (max-width: 640px)` | Shrinks hero to 260px, tighter post padding |
| `@media (max-width: 640px), (max-height: 500px)` | Horizontal-scroll responsive lightbox |

**Section sources**
- [PostLayout.astro:390-528](file://src/layouts/PostLayout.astro#L390-L528)

## Dependency Analysis

`PostLayout` has three direct runtime dependencies:

- **`BaseLayout.astro`** — parent layout providing document shell, meta, og/twitter, hreflang, and structured data serialization.
- **`../components/LanguageToggle.astro`** — the SR/EN toggle button; conditionally rendered based on `hasTranslation`.
- **`Astro` runtime context** — `Astro.props`, `Astro.url.pathname`, and `Astro.site` drive URL resolution and prop access.

Downstream consumers include the section `[slug].astro` pages, which import `PostLayout` and supply props from `astro:content` collections, and the `tags/[tag].astro` page, which consumes the `/tags/${encodeURIComponent(tag)}` links emitted in the footer.

```mermaid
graph LR
    PostLayout["PostLayout.astro"] --> BaseLayout["BaseLayout.astro"]
    PostLayout --> LangToggle["LanguageToggle.astro"]
    SlugCode["code/[slug].astro"] --> PostLayout
    SlugPhoto["photography/[slug].astro"] --> PostLayout
    SlugLife["life/[slug].astro"] --> PostLayout
    SlugArt["art/[slug].astro"] --> PostLayout
    TagsPage["tags/[tag].astro"] -.->|"consumes /tags/... links"| PostLayout
    BaseLayout --> StructuredData["StructuredData.astro"]
```

**Diagram sources**
- [PostLayout.astro:1-5](file://src/layouts/PostLayout.astro#L1-L5)
- [BaseLayout.astro:1-3](file://src/layouts/BaseLayout.astro#L1-L3)
- [code/[slug].astro:1-5](file://src/pages/code/[slug].astro#L1-L5)
- [tags/[tag].astro:1-5](file://src/pages/tags/[tag].astro#L1-L5)

**Section sources**
- [PostLayout.astro:1-5](file://src/layouts/PostLayout.astro#L1-L5)
- [BaseLayout.astro:1-3](file://src/layouts/BaseLayout.astro#L1-L3)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

## Performance Considerations

- **Build-time resolution**: `dateStr`, `isoDate`, `postUrl`, `sectionUrl`, `postImage`, and `fullImageURL` are all computed during static generation, not at runtime. No string formatting happens per request.
- **Empty payload guards**: Both the language toggle and lightbox scripts guard against missing elements (`if (!overlay || !overlayImg || !closeBtn) return;`, `if (srBlocks.length === 0) return;`), preventing unnecessary work or errors.
- **Single-pass listeners**: The lightbox attaches exactly one click listener per candidate image and one resize-agnostic `keydown` listener on `document`. The `load` handler uses `{ once: true }` so it never accumulates.
- **No layout thrashing**: `centerScroll` reads `scrollWidth`/`clientWidth` sequentially; no forced reflow between read operations.
- **CSS-only toggle performance**: The initial visibility switch relies on inline `style.display`, which avoids extra style recalculation compared to class toggling for a small DOM. The root-level `data-lang-pref` selector in `BaseLayout` handles the global case efficiently.
- **Hero sizing**: `object-fit: cover` prevents layout shifts while preserving aspect ratio, avoiding CLS caused by varying cover image dimensions.
- **Inline scripts**: `BaseLayout`'s inline `<script is:inline>` and `PostLayout`'s inline `<script>` avoid render-blocking network requests for these small helpers.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Missing Serbian Content Causes Broken Toggle

**Symptom**: The language toggle button is missing, or switching produces no effect.

**Cause**: `hasSr = !!SrContent` evaluates to `false` when `SrContent` is undefined. The `LanguageToggle` component only renders when `hasTranslation` is truthy. Additionally, `initLangToggle` short-circuits when `srBlocks.length === 0`, removing `data-lang-pref` and leaving English visible.

**Resolution**: Ensure the consuming page loads the companion `.sr.mdx` and forwards `SrContent`, `srExcerpt`, and `srTitle` as props. Verify the `import.meta.glob` glob matches the Serbian files and that the key-matching logic (`baseId.replace(/\.?sr$/, "")`) finds a matching module.

**Section sources**
- [PostLayout.astro:33-33](file://src/layouts/PostLayout.astro#L33-L33)
- [PostLayout.astro:283-300](file://src/layouts/PostLayout.astro#L283-L300)
- [code/[slug].astro:20-26](file://src/pages/code/[slug].astro#L20-L26)

### Empty `jsonLd` Produces Incomplete Schema

**Symptom**: Search results lack `BlogPosting` or breadcrumb entries; the `<script type="application/ld+json">` contains only `WebSite` and `Person`.

**Cause**: `PostLayout` builds `blogPostingLd` from props. If a consumer omits required props (e.g., no `tags`, no `coverImage`, no `section`), the generated graph still includes all three nodes, but fields like `keywords`, `image`, `articleSection`, and `description` may be empty strings or defaults.

**Resolution**: Always pass `section`, `title`, `excerpt`, and `date`. Provide `coverImage` to populate the `ImageObject`; otherwise the default `/nino.jpg` is used. Confirm that `BaseLayout` merges the array via `const fullGraph = [...baseGraph, ...jsonLd]` and that `StructuredData` renders it verbatim.

**Section sources**
- [PostLayout.astro:70-145](file://src/layouts/PostLayout.astro#L70-L145)
- [BaseLayout.astro:104-104](file://src/layouts/BaseLayout.astro#L104-L104)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

### Hero Image Height vs Cover Aspect-Ratio Issues

**Symptom**: The cover image looks cropped awkwardly, squashed, or leaves gaps above/below.

**Cause**: `.post__hero` enforces a fixed height (520px desktop, 260px at ≤640px) while `.post__hero-img` uses `object-fit: cover` with `object-position: center`. Any mismatch between the provided cover aspect ratio and the fixed container causes cropping rather than stretching.

**Resolution**: Use landscape images with an aspect ratio close to the container's (approximately 19:10 at 520px height, or roughly 2x wider). If a portrait image must be used, crop it upstream or provide a different cover variant. Note that when `coverImage` is falsy, `postImage` falls back to `/nino.jpg`, which should also match the expected proportions.

**Section sources**
- [PostLayout.astro:149-159](file://src/layouts/PostLayout.astro#L149-L159)
- [PostLayout.astro:391-401](file://src/layouts/PostLayout.astro#L391-L401)
- [PostLayout.astro:484-500](file://src/layouts/PostLayout.astro#L484-L500)

## Conclusion

`PostLayout.astro` is a self-contained, props-driven renderer that standardizes how every post appears regardless of section. Its design separates concerns cleanly: the layout computes localized labels, dates, and a fully referenced JSON-LD graph; it renders a conditional hero, a bilingual header/metadata row, section-specific detail fields, two prose containers, and a tag footer; and it boots two lightweight clientside scripts — language toggle and image lightbox — both of which defensively handle missing elements and re-bind on `astro:page-load`. By deriving its URLs from `Astro.url.pathname` against `Astro.site` and passing structured data through `BaseLayout`'s shared `StructuredData` component, it stays consistent with the site-wide SEO and accessibility setup without duplicating effort.

[No sources needed since this section summarizes without analyzing specific files]