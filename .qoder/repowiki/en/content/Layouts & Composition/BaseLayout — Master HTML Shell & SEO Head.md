# BaseLayout — Master HTML Shell & SEO Head

<cite>
**Referenced Files in This Document**
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [StructuredData.astro](file://src/components/StructuredData.astro)
- [index.astro](file://src/pages/index.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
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
`BaseLayout.astro` is the master HTML shell for `noni-portfolio`. Every page either renders directly through it or indirectly through a higher-level layout such as `PostLayout.astro`. It is responsible for:

- Declaring and normalizing page props (`title`, `description`, `image`, `type`, `jsonLd[]`).
- Computing canonical URLs, full image URLs, and site references.
- Building semantic `<head>` markup: charset, viewport, meta description, favicon, manifest, theme color, Google Fonts, canonical link, `hreflang` links, Open Graph metadata, Twitter Cards, `<title>`, structured data injection, and extensible head slots.
- Injecting inline language-preference behavior that isolates localized content by reading `localStorage.post-lang` and setting `data-lang-pref` on `document.documentElement`.
- Rendering the document skeleton: skip-to-content anchor, fixed navigation with generated links and RSS entry, scroll-collapsed styling hook, main content slot, footer with location and copyright year, and GoatCounter analytics.

Its JSON-LD composition pattern composes a `baseGraph` (website and person entities plus shared images and GitHub accounts) with per-page overrides passed via `jsonLd`, then serializes everything through `StructuredData.astro`.

## Project Structure
The layout file lives under `src/layouts` and imports shared components. Consumers exist at the page root (`pages/index.astro`) and inside another layout (`layouts/PostLayout.astro`). Structured data output is delegated to `components/StructuredData.astro`.

```mermaid
graph TB
    index_page["pages/index.astro"] --> base_layout["layouts/BaseLayout.astro"]
    post_layout["layouts/PostLayout.astro"] --> base_layout
    base_layout --> sd_component["components/StructuredData.astro"]
    base_layout --> body_content["Page body via <slot />"]
    base_layout --> head_slots["Head slot via <slot name='head'>"]
```

**Diagram sources**
- [index.astro:1-10](file://src/pages/index.astro#L1-L10)
- [PostLayout.astro:1-15](file://src/layouts/PostLayout.astro#L1-L15)
- [BaseLayout.astro:1-25](file://src/layouts/BaseLayout.astro#L1-L25)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

**Section sources**
- [BaseLayout.astro:1-25](file://src/layouts/BaseLayout.astro#L1-L25)
- [index.astro:1-10](file://src/pages/index.astro#L1-L10)
- [PostLayout.astro:1-15](file://src/layouts/PostLayout.astro#L1-L15)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

## Core Components
- **Base layout component**: Declares the prop interface, computes URL utilities, builds shared JSON-LD, renders `<html lang="en">`, full `<head>`, semantic `<body>`, and inline locale CSS + scripts.
- **Structured Data component**: Accepts a graph array and emits `application/ld+json` containing `@context` and `@graph`.

| Concept | Responsibility | Source Reference |
|---|---|---|
| Props | Title, description, image, type, and extendable `jsonLd[]` | [BaseLayout.astro:6-18](file://src/layouts/BaseLayout.astro#L6-L18) |
| Normalization | Computes `canonicalURL`, `fullImageURL`, `siteHref` | [BaseLayout.astro:26-32](file://src/layouts/BaseLayout.astro#L26-L32) |
| Navigation | 5 top-level entries plus RSS link | [BaseLayout.astro:20-32](file://src/layouts/BaseLayout.astro#L20-L32) |
| Head block | Charset, viewport, description, favicon, manifest, fonts, canonical, hreflang, OG, Twitter, title, structured data, head slot | [BaseLayout.astro:50-136](file://src/layouts/BaseLayout.astro#L50-L136) |
| Language isolation | Inline script reads `post-lang` and sets `data-lang-pref`; inline CSS hides non-active language nodes | [BaseLayout.astro:136-151](file://src/layouts/BaseLayout.astro#L136-L151) |
| Body structure | Skip link, `<nav id="nav">`, `<main id="main-content">`, footer, GoatCounter | [BaseLayout.astro:152-200](file://src/layouts/BaseLayout.astro#L152-L200) |
| Scroll behavior | Collapsible nav background controlled by class toggle | [BaseLayout.astro:201-214](file://src/layouts/BaseLayout.astro#L201-L214) |
| JSON-LD composition | `baseGraph` merged with `...jsonLd` into `fullGraph` | [BaseLayout.astro:33-85](file://src/layouts/BaseLayout.astro#L33-L85) |
| Serialization | `StructuredData.graph` prop becomes `@graph` | [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11) |

**Section sources**
- [BaseLayout.astro:6-85](file://src/layouts/BaseLayout.astro#L6-L85)
- [BaseLayout.astro:136-151](file://src/layouts/BaseLayout.astro#L136-L151)
- [BaseLayout.astro:152-200](file://src/layouts/BaseLayout.astro#L152-L200)
- [BaseLayout.astro:201-214](file://src/layouts/BaseLayout.astro#L201-L214)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

## Architecture Overview
The layout establishes a single authoritative head and body skeleton. Page content fills the default slot; pages can also fill the named `head` slot for extra tags.

```mermaid
sequenceDiagram
    participant Page as "Page or Post Layout"
    participant Base as "BaseLayout.astro"
    participant SD as "StructuredData.astro"

    Page->>Base: Render with title, description, image, type, jsonLd[]
    Base->>Base: Compute canonicalURL, fullImageURL, siteHref
    Base->>Base: Build baseGraph and fullGraph
    Base->>SD: Pass graph={fullGraph}
    SD-->>Base: Emitted application/ld+json
    Base->>Page: <slot /> renders page content
```

**Diagram sources**
- [BaseLayout.astro:6-85](file://src/layouts/BaseLayout.astro#L6-L85)
- [BaseLayout.astro:50-136](file://src/layouts/BaseLayout.astro#L50-L136)
- [BaseLayout.astro:152-200](file://src/layouts/BaseLayout.astro#L152-L200)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

## Detailed Component Analysis

### Props Interface and Defaults
The layout accepts five optional props:

| Prop | Type | Default | Purpose |
|---|---|---|---|
| `title` | `string` | `"nino: photography, code, art & life"` | Document title and social card headline |
| `description` | `string` | `"Photography, coding adventures, art and life in Banja Luka."` | Meta description and social card description |
| `image` | `string` | `"/nino.jpg"` | Relative path resolved against `Astro.site` for social previews |
| `type` | `string` | `"website"` | Open Graph `og:type` value; posts use `"article"` |
| `jsonLd` | `Record<string, unknown>[]` | `[]` | Per-page schema.org objects appended to `baseGraph` |

Default values are destructured from `Astro.props`, so consumers may override any or all fields while relying on sensible homepage defaults.

**Section sources**
- [BaseLayout.astro:6-18](file://src/layouts/BaseLayout.astro#L6-L18)

### Navigation Array and Active-Link Detection
A static `nav` array defines five primary destinations, and an additional RSS link is rendered separately at the end of the nav list. The active link is detected by comparing the current pathname prefix to each link `href`.

| Entry | Label | Href | Notes |
|---|---|---|---|
| Photography | `"Photography"` | `"/photography"` | Top-level collection landing |
| Code | `"Code"` | `"/code"` | Top-level collection landing |
| Art | `"Art"` | `"/art"` | Top-level collection landing |
| Life | `"Life"` | `"/life"` | Top-level collection landing |
| About | `"About"` | `"/about"` | Static about page |
| RSS | `"RSS"` | `"/rss.xml"` | Feed link, distinct visual style |

Active detection uses `currentPath.startsWith(href)`, where `currentPath` equals `Astro.url.pathname`. Because the match is prefix-based, `/code/medtrak` correctly highlights `"/code"`. Adding new sections means adding an object to this array; existing RSS semantics remain intact.

```mermaid
flowchart TD
    Start["Render <nav>"] --> ForEach["For each {label, href}"]
    ForEach --> Check{"currentPath.startsWith(href) ?"}
    Check -->|Yes| AddActive["Apply active modifier class"]
    Check -->|No| KeepNormal["Apply base link class"]
    AddActive --> Next["Next link"]
    KeepNormal --> Next
    Next --> AfterLinks["Append RSS link"]
    AfterLinks --> End["Close nav"]
```

**Diagram sources**
- [BaseLayout.astro:20-32](file://src/layouts/BaseLayout.astro#L20-L32)
- [BaseLayout.astro:168-188](file://src/layouts/BaseLayout.astro#L168-L188)

**Section sources**
- [BaseLayout.astro:20-32](file://src/layouts/BaseLayout.astro#L20-L32)
- [BaseLayout.astro:168-188](file://src/layouts/BaseLayout.astro#L168-L188)

### Canonical and Image URL Computation
Three derived values centralize absolute URL construction so metadata remains consistent across pages.

| Value | Definition | Resulting Use |
|---|---|---|
| `canonicalURL` | `new URL(Astro.url.pathname, Astro.site).href` | Used by `<link rel="canonical">`, `og:url`, and both `twitter:url` values |
| `fullImageURL` | `new URL(image, Astro.site).href` | Shared by `og:image` and `twitter:image`, and embedded in JSON-LD ImageObject URLs |
| `siteHref` | `Astro.site.href.replace(/\/$/, "")` | Trailing slash stripped to build `@id` fragments such as `/#website`, `/#person`, and website/person `url` targets |

These computations appear immediately after prop normalization, before `baseGraph`, ensuring downstream JSON-LD values resolve consistently.

**Section sources**
- [BaseLayout.astro:26-32](file://src/layouts/BaseLayout.astro#L26-L32)
- [BaseLayout.astro:33-85](file://src/layouts/BaseLayout.astro#L33-L85)

### Head Block Specification
The `<head>` block enforces rendering order suitable for crawlers and previewers.

| Element / Attribute | Behavior |
|---|---|
| `<meta charset="UTF-8">` | Sets character encoding first |
| `<meta name="viewport">` | Mobile scale set to device width |
| `<meta name="description">` | Populated from `description` prop |
| Favicon | `<link rel="icon" type="image/svg+xml" href="/favicon.svg">` |
| PWA hint | `<link rel="manifest" href="/manifest.json">` |
| Theme color | `<meta name="theme-color" content="#fbbf24">` |
| Google Fonts | Preconnect to `fonts.googleapis.com` and `fonts.gstatic.com` (crossOrigin), followed by stylesheet loading Cormorant Garamond, Crimson Pro, and IBM Plex Mono |
| Canonical | `<link rel="canonical" href={canonicalURL}>` |
| Hreflang | Alternate links for `en`, `sr`, and `x-default`, all pointing at `canonicalURL` |
| Open Graph | `og:type`, `og:url`, `og:title`, `og:description`, `og:image`, `og:site_name` populated from props and computed URLs |
| Twitter Cards | `twitter:card=summary_large_image`, with matching `url`, `title`, `description`, and `image` |
| Title | `<title>{title}</title>` |
| Structured data | `<StructuredData graph={fullGraph} />` |
| Head slot | `<slot name="head" />` allows child layouts to inject extra head markup |
| Inline language script | Reads `localStorage.getItem("post-lang")`, applies `data-lang-pref="sr"` when value is `"sr"` |
| Inline language CSS | Rules hide English content and show Serbian content when `documentElement` has `data-lang-pref="sr"`; `.lang-toggle` nodes are also toggled |

Because `canonicalURL`, `og:url`, and `twitter:url` all derive from the same computed value, mismatched social URLs should not occur unless a consumer changes `Astro.url.pathname` at runtime without regenerating the page.

**Section sources**
- [BaseLayout.astro:50-136](file://src/layouts/BaseLayout.astro#L50-L136)

### Language Preference Script and Locale CSS Isolation
Two small inline pieces work together:

1. **Script (inline execution)**: Reads `post-lang` from `localStorage` and, when equal to `"sr"`, sets `data-lang-pref="sr"` on `document.documentElement`.
2. **Style (inline)**: Selectors hide `[data-lang="en"]`, reveal `[data-lang="sr"]`, and similarly toggle controls under `.lang-toggle`.

This design lets statically generated pages serve both English and Serbian markup while keeping one DOM tree. Child layouts should mark localized blocks with `data-lang="en"` or `data-lang="sr"`.

**Section sources**
- [BaseLayout.astro:136-151](file://src/layouts/BaseLayout.astro#L136-L151)

### Document Body Skeleton
The body maintains consistent landmarks and navigation across every page:

- Skip-to-content anchor: `<a href="#main-content" class="skip-link">Skip to content</a>` provides an immediate keyboard-accessible jump target.
- Navigation: Fixed `<nav id="nav">` contains the site logo link, generated link list, and RSS link. It receives a scroll-driven background transition based on its `nav--scrolled` class.
- Main content: `<main id="main-content">` wraps `<slot />` so children render page-specific content beneath the fixed nav.
- Footer: Renders logo text with accent dot, GitHub external link with `target="_blank"` and `rel="noopener noreferrer"`, internal RSS link, and location line including a dynamically generated copyright year via `new Date().getFullYear()`.
- Analytics: A GoatCounter inline async script carries `data-goatcounter="https://ninobanjaluka.goatcounter.com/count"` and loads `//gc.zgo.at/count.js`.

#### Scroll-Collapsing Nav Logic
A script registers a window scroll listener, compares the new scroll position against the last recorded position, and toggles `nav--scrolled` whenever scrolling up occurs or when the page is within the initial viewport region below `60px`. Its styles add a translucent background, blur effect, and bottom border when scrolled.

```mermaid
flowchart TD
    ScrollStart["Window scroll event"] --> ReadScroll["Read window.scrollY"]
    ReadScroll --> Compare["Compare with lastScrollY"]
    Compare --> Determine{"Scrolling up OR scrollY below 60?"}
    Determine -->|Yes| AddClass["Add 'nav--scrolled'"]
    Determine -->|No| RemoveClass["Remove 'nav--scrolled'"]
    AddClass --> UpdateLast["Store current scrollY"]
    RemoveClass --> UpdateLast
    UpdateLast --> Continue["Continue next frame"]
```

**Diagram sources**
- [BaseLayout.astro:201-214](file://src/layouts/BaseLayout.astro#L201-L214)
- [BaseLayout.astro:215-240](file://src/layouts/BaseLayout.astro#L215-L240)

**Section sources**
- [BaseLayout.astro:152-200](file://src/layouts/BaseLayout.astro#L152-L200)
- [BaseLayout.astro:201-214](file://src/layouts/BaseLayout.astro#L201-L214)
- [BaseLayout.astro:215-240](file://src/layouts/BaseLayout.astro#L215-L240)

### JSON-LD Composition Pattern
`baseGraph` provides shared schema objects reused by every page:

| Object | Purpose |
|---|---|
| `WebSite` | Defines `@id`, `url`, `name`, `description`, `inLanguage`, `publisher`, and nested `ImageObject` referenced as `#/website-image` |
| `Person` | Defines author identity including `givenName`, `familyName`, `description`, `sameAs` GitHub handles, and nested `ImageObject` |
| Image objects | Two `ImageObject` entries reference `fullImageURL` at defined dimensions |
| GitHub accounts | `sameAs` contains two repository-hosting profiles |

The merged graph is produced by spreading `baseGraph` and appending any per-page `jsonLd`:

```javascript
const fullGraph = [...baseGraph, ...jsonLd];
```

`StructuredData.astro` serializes `fullGraph` into `@context: "https://schema.org"` and `@graph`, emitting a single valid JSON-LD block. Pages can therefore provide targeted overrides or complementary entries without repeating shared website/person data.

```mermaid
classDiagram
    class BaseLayout {
        +Props title
        +Props description
        +Props image
        +Props type
        +Props jsonLd
        -computed canonicalURL
        -computed fullImageURL
        -computed siteHref
        -array baseGraph
        -array fullGraph
        -render head()
        -render body()
    }

    class StructuredData {
        +Props graph
        +emit ld_plus_json()
    }

    BaseLayout --> StructuredData : "passes fullGraph"
    BaseLayout --> Body : "renders <nav>, <main>, <footer>"
```

**Diagram sources**
- [BaseLayout.astro:6-85](file://src/layouts/BaseLayout.astro#L6-L85)
- [BaseLayout.astro:50-151](file://src/layouts/BaseLayout.astro#L50-L151)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

Consumers demonstrate this pattern explicitly:

- **Homepage example**: declares `homepageLd` describing a `ProfilePage` attached to the site `#website` and person entities, and passes it to `<BaseLayout jsonLd={...}>`.
- **Post layout example**: constructs blog-oriented objects (`WebPage`, `BlogPosting`, `BreadcrumbList`), resolves `postUrl`, `sectionUrl`, and image URL, and forwards them through `<BaseLayout ... jsonLd={blogPostingLd}>`.

**Section sources**
- [BaseLayout.astro:33-85](file://src/layouts/BaseLayout.astro#L33-L85)
- [BaseLayout.astro:137-145](file://src/layouts/BaseLayout.astro#L137-L145)
- [index.astro:39-56](file://src/pages/index.astro#L39-L56)
- [index.astro:58-64](file://src/pages/index.astro#L58-L64)
- [PostLayout.astro:58-112](file://src/layouts/PostLayout.astro#L58-L112)
- [PostLayout.astro:114-127](file://src/layouts/PostLayout.astro#L114-L127)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

### Customization Points
- **Adding navigation entries**: Append an `{ label, href }` object to the static `nav` array. Existing active-link detection automatically applies the active modifier if `currentPath.startsWith(href)` matches.
- **Changing social image**: Override the `image` prop when consuming `<BaseLayout>`. `fullImageURL` recomputes an absolute URL against `Astro.site`, affecting OG, Twitter, and JSON-LD ImageObject references.
- **Inserting custom head tags**: Use `<BaseLayout><BaseLayout #head>{...}</BaseLayout></BaseLayout>` to append tags after structured data but before closing `</head>`.
- **Adding languages**: Add a corresponding `hreflang` alternate link alongside `en` and `sr`, and extend inline locale CSS rules under `data-lang-pref` accordingly.
- **Adjusting locale behavior**: Update the inline script that writes `data-lang-pref` and the related CSS selectors; child content must still mark elements with `data-lang`.
- **Changing analytics endpoint**: Update the `data-goatcounter` attribute value of the inline GoatCounter script in the footer.

[No sources needed since this section summarizes existing extension mechanisms]

### SEO Pitfalls to Watch
| Risk | Why it matters | Mitigation in this layout |
|---|---|---|
| Duplicate meta tags | Crawlers may ignore duplicates or choose unpredictably | `<head>` adds only one of each critical tag (`description`, `canonical`, `title`); child pages should not redeclare them |
| Mismatched `og:url` | Social previews point at wrong endpoints | All three social URL attributes reuse the same computed `canonicalURL` |
| Trailing-slash differences | Relative URLs may resolve inconsistently | `siteHref` strips the trailing slash before embedding in JSON-LD identifiers |
| Missing `hreflang` coverage | Bilingual content can be indexed twice or shown in the wrong language | `en`, `sr`, and `x-default` are emitted against `canonicalURL` |
| Inconsistent image URL | Small thumbnail instead of hero image appears in previews | `fullImageURL` always expands relative `image` against `Astro.site` |
| Untrusted external links | Security risk and reduced trust signals | Footer links use `rel="noopener noreferrer"` when opening externally |

**Section sources**
- [BaseLayout.astro:50-136](file://src/layouts/BaseLayout.astro#L50-L136)
- [BaseLayout.astro:168-188](file://src/layouts/BaseLayout.astro#L168-L188)
- [BaseLayout.astro:189-200](file://src/layouts/BaseLayout.astro#L189-L200)

### Accessibility Hooks
- **Skip-to-content**: The anchor points at `<main id="main-content">`, allowing keyboards and assistive technology to bypass navigation.
- **Semantic landmarks**: `<nav>`, `<main>`, and `<footer>` expose structural regions.
- **Focus-visible link reveal**: `.skip-link` slides into view on focus rather than appearing visually cluttered in normal flow.
- **External link safety**: Links opened in a new tab declare `target="_blank"` with `rel="noopener noreferrer"`.
- **Language selection markers**: Elements carry `data-lang` attributes so the language preference mechanism can isolate content for screen readers without removing markup.

**Section sources**
- [BaseLayout.astro:152-162](file://src/layouts/BaseLayout.astro#L152-L162)
- [BaseLayout.astro:189-200](file://src/layouts/BaseLayout.astro#L189-L200)
- [BaseLayout.astro:215-227](file://src/layouts/BaseLayout.astro#L215-L227)

## Dependency Analysis
`BaseLayout.astro` depends on:

- **Astro runtime**: `Astro.props`, `Astro.url`, and `Astro.site` compute derived metadata.
- **Local components**: `StructuredData.astro` serializes JSON-LD.
- **Styling scope**: Global photography styles are imported so image-focused pages retain presentation expectations, while navigation/footer visuals live in the layout’s own `<style>` block.
- **Page consumers**: Both `pages/index.astro` and `layouts/PostLayout.astro` consume `BaseLayout` with different `jsonLd` payloads and media values.

```mermaid
graph LR
    astros["Astro Runtime"] --> base["BaseLayout.astro"]
    structured["StructuredData.astro"] --> base
    base --> index_page["pages/index.astro"]
    base --> post_layout["layouts/PostLayout.astro"]
    base --> style_deps["Photography global.css"]
```

**Diagram sources**
- [BaseLayout.astro:1-4](file://src/layouts/BaseLayout.astro#L1-L4)
- [BaseLayout.astro:50-145](file://src/layouts/BaseLayout.astro#L50-L145)
- [index.astro:1-4](file://src/pages/index.astro#L1-L4)
- [PostLayout.astro:1-3](file://src/layouts/PostLayout.astro#L1-L3)

**Section sources**
- [BaseLayout.astro:1-4](file://src/layouts/BaseLayout.astro#L1-L4)
- [BaseLayout.astro:50-145](file://src/layouts/BaseLayout.astro#L50-L145)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [index.astro:1-4](file://src/pages/index.astro#L1-L4)
- [PostLayout.astro:1-3](file://src/layouts/PostLayout.astro#L1-L3)

## Performance Considerations
- **Inline language behavior**: The inline language script runs immediately and performs a minimal `localStorage` read plus one DOM mutation, keeping client-side interactivity cheap.
- **Font preloading**: Separate `<link rel="preconnect">` resources reduce DNS and TLS handshakes before the stylesheet download.
- **CSS-only language toggling**: Locale visibility relies on lightweight CSS selectors evaluated once the `data-lang-pref` attribute exists, avoiding JavaScript reflows for common switching scenarios.
- **Scroll listener cost**: The scroll handler updates only a class list based on numeric comparisons; it does not cause forced synchronous layout beyond class toggling and is bounded by browser scroll events.
- **JSON-LD duplication risk**: Because `baseGraph` is duplicated in every page instance, large per-page `jsonLd` arrays increase payload size; prefer passing only overriding or supplementary objects.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
| Symptom | Likely Cause | Where to Inspect |
|---|---|---|
| Social preview shows wrong image | Relative `image` did not resolve against site root | Confirm `fullImageURL` derivation and the consumed `image` prop |
| Open Graph URL differs from canonical | Non-computed URL used for `og:url` | Ensure `og:url` reads `canonicalURL` rather than a string literal |
| Duplicate `<title>` or meta description | Page added its own tags inside `<head>` | Prefer `<slot name="head"/>` only for non-head-tag extras |
| Serbian content still hidden despite preference | Page elements lack `data-lang="sr"` markers | Mark localized blocks explicitly |
| Active navigation state does not highlight | `href` does not match the beginning of `Astro.url.pathname` | Verify nav `href` prefixes and nested slug paths |
| Scroll behavior jumps unexpectedly | Initial offset threshold or scroll direction logic changed | Inspect scroll handler comparison and `lastScrollY` update |
| GoatCounter metrics missing | Endpoint or script source changed | Confirm `data-goatcounter` value and `src` URL |

**Section sources**
- [BaseLayout.astro:26-32](file://src/layouts/BaseLayout.astro#L26-L32)
- [BaseLayout.astro:50-136](file://src/layouts/BaseLayout.astro#L50-L136)
- [BaseLayout.astro:136-151](file://src/layouts/BaseLayout.astro#L136-L151)
- [BaseLayout.astro:168-188](file://src/layouts/BaseLayout.astro#L168-L188)
- [BaseLayout.astro:201-214](file://src/layouts/BaseLayout.astro#L201-L214)

## Conclusion
`BaseLayout.astro` is the canonical shell for the entire portfolio. By centralizing metadata, social graphs, language isolation, navigation semantics, and structured data composition, it gives pages a predictable surface: pass a title, description, image, type, and optionally extendable JSON-LD, and the layout produces consistent SEO-ready markup. The strongest extensions are the `jsonLd[]` merge pattern, the named head slot, and the `data-lang` language isolation scheme—all designed so individual pages customize content without duplicating head structure or social metadata.