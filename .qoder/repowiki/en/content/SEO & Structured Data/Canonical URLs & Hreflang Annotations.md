# Canonical URLs & Hreflang Annotations

<cite>
**Referenced Files in This Document **
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [StructuredData.astro](file://src/components/StructuredData.astro)
- [LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [astro.config.mjs](file://astro.config.mjs)
- **[slug].astro](file://src/pages/code/[slug].astro)
- [README.md](file://README.md)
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
This document explains the canonical and bilingual discoverability signals used by this Astro portfolio site, with emphasis on:

- How `BaseLayout.astro` builds one absolute canonical URL per page.
- Why the project intentionally publishes no trailing-slash variants.
- The three `<link rel="alternate" hreflang="...">` annotations for English, Serbian, and the default fallback.
- Why both language variants share the same URL path while content visibility toggles at render time.
- How `Astro.site` relates to the `siteBase` constant inside `PostLayout.astro` when building structured data IDs.
- Concrete examples of the rendered `<head>` snippet for an English post and its Serbian sibling.
- Common issues such as duplicated canonical tags, stale `hreflang` after adding a new language pair, and host-relative vs host-absolute behavior.

The documentation is designed to be readable by developers and non-developers alike, progressing from high-level concepts to precise implementation details.

**Section sources**
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [astro.config.mjs](file://astro.config.mjs)
- [README.md](file://README.md)

## Project Structure
The discoverability signals live in the layout and structured-data layers rather than individual route files:

- `src/layouts/BaseLayout.astro` provides the shared `<head>` with the canonical link and `hreflang` annotations.
- `src/layouts/PostLayout.astro` injects post-specific structured data into `BaseLayout`.
- `src/components/StructuredData.astro` renders the JSON-LD graph passed by layouts.
- Route files such as `src/pages/code/[slug].astro` import `PostLayout`, which wraps every blog/art photo/collection page.

```mermaid
graph TB
    A["Route file<br/>src/pages/code/[slug].astro"] --> B["PostLayout<br/>src/layouts/PostLayout.astro"]
    B --> C["BaseLayout<br/>src/layouts/BaseLayout.astro"]
    C --> D["StructuredData<br/>src/components/StructuredData.astro"]
    C --> E["LanguageToggle<br/>src/components/LanguageToggle.astro"]
    C --> F["Browser stylesheet for<br/>[data-lang] toggling"]
```

**Diagram sources **
- [**[slug].astro](file://src/pages/code/[slug].astro#L1-L41)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [StructuredData.astro](file://src/components/StructuredData.astro)
- [LanguageToggle.astro](file://src/components/LanguageToggle.astro)

**Section sources**
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [**[slug].astro](file://src/pages/code/[slug].astro#L1-L41)
- [StructuredData.astro](file://src/components/StructuredData.astro)
- [LanguageToggle.astro](file://src/components/LanguageToggle.astro)

## Core Components
The following components define the canonical and bilingual signal stack:

| File | Responsibility | Discoverability-Relevant Behavior |
|---|---|---|
| `BaseLayout.astro` | Global HTML shell and `<head>` | Computes canonical URL via `new URL(Astro.url.pathname, Astro.site).href`, emits one canonical tag, and emits `en`, `sr`, and `x-default` alternate links pointing at the same URL. It also embeds a script and inline style that toggle `[data-lang="en"]` versus `[data-lang="sr"]` content based on the stored language preference. |
| `PostLayout.astro` | Post wrapper and structured data preparation | Builds `postUrl` through `Astro.url.pathname` plus `Astro.site`, defines `siteBase = "https://ninobanjaluka.github.io"`, and attaches `WebPage`, `BlogPosting`, and `BreadcrumbList` blocks referencing these IDs. These are supplied to `BaseLayout` as JSON-LD. |
| `StructuredData.astro` | JSON-LD renderer | Renders `application/ld+json` containing `@context` and the combined `@graph`. |
| `LanguageToggle.astro` | Language selector UI | Emits an `SR` / `EN` button only when a Serbian translation is available, using the same `data-lang` convention as the base layout’s toggle styles. |
| `astro.config.mjs` | Site configuration | Declares `site` as `https://ninobanjaluka.github.io` and disables trailing slashes through `trailingSlash: "never"`. |

**Section sources**
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [StructuredData.astro](file://src/components/StructuredData.astro)
- [LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [astro.config.mjs](file://astro.config.mjs)

## Architecture Overview
At publish time, each content collection produces one route path independent of the active language. `BaseLayout` computes an absolute canonical URL from that path plus the configured site. Structured data extends that same identity. The `hreflang` block advertises that English and Serbian variants exist at that single URL, while client-side CSS decides which content nodes are visible.

```mermaid
flowchart TD
    Start(["Render page"]) --> Path["Read Astro.url.pathname"]
    Path --> Canonical["Build canonical URL<br/>from pathname and Astro.site"]
    Canonical --> Head["Emit head sections"]
    Head --> CanonicalTag["Emit <link rel=\"canonical\">"]
    Canonical --> Hreflang["Emit en, sr, x-default alternates"]
    Hreflang --> JsonLd["Pass graph into StructuredData"]
    JsonLd --> RenderJsonLd["Render application/ld+json"]
    Head --> ToggleScript["Inject language-preference script"]
    ToggleScript --> Css["Apply [data-lang] visibility rules"]
    RenderJsonLd --> Done(["Completed head"])
    Css --> Done
```

**Diagram sources **
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [StructuredData.astro](file://src/components/StructuredData.astro)

## Detailed Component Analysis

### BaseLayout Canonical and Hreflang Signals
`BaseLayout` computes the canonical URL by combining `Astro.url.pathname` with `Astro.site`. The resulting value is an absolute URL because `new URL(path, origin)` resolves relative parts against the origin. The layout then emits:

- One canonical tag bound to that absolute URL.
- Three alternate links using `rel="alternate"` with `hreflang` values `en`, `sr`, and `x-default`.
- Open Graph and Twitter metadata pointing at the same canonical URL for consistency.

Because `Astro.site` comes from `astro.config.mjs`, the canonical URL becomes fully qualified at build time rather than depending on runtime hostname resolution. This keeps social sharers and search crawlers seeing the correct destination URL even when the page is hosted in a subpath or mirrored.

The `hreflang` annotations all target the same canonical URL. This is deliberate: English and Serbian articles share one path, so there is only one canonical address per piece of content. Instead of maintaining two published URIs, the layout shows either the English or Serbian node based on the `data-lang-pref` attribute applied by the inline script and matched by the inline CSS selectors.

```mermaid
flowchart LR
    A["Astro.url.pathname"] --> B["new URL(..., Astro.site)"]
    C["Astro.site"] --> B
    B --> D["canonicalURL string"]
    D --> E["<link rel=\"canonical\">"]
    D --> F["<link rel=\"alternate\" hreflang=\"en\">"]
    D --> G["<link rel=\"alternate\" hreflang=\"sr\">"]
    D --> H["<link rel=\"alternate\" hreflang=\"x-default\">"]
```

**Diagram sources **
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)

Why trailing-slash variants are not required here:

- `astro.config.mjs` sets `trailingSlash: "never"`.
- `BaseLayout` uses `Astro.url.pathname` directly.
- Every canonical, Open Graph, Twitter, and JSON-LD `url` points at that same resolved URL.
- Therefore the built site has exactly one address per route; no `/`-terminated alternative is served.

A useful consequence is that the same canonical strategy works regardless of whether GitHub Pages serves `https://ninobanjaluka.github.io/project/path` or any other hosting environment. Because the URL is resolved against `Astro.site`, the produced href value does not silently become a malformed relative URL under a custom hostname.

**Section sources**
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [astro.config.mjs](file://astro.config.mjs)

### Relationship Between Astro.site and PostLayout siteBase
Two constants contribute to structured-data identities:

| Constant | Declared In | Purpose | Example Shape |
|---|---|---|---|
| `Astro.site` | Astro configuration | Represents the deployed origin, currently `https://ninobanjaluka.github.io`. Used by `BaseLayout` to resolve absolute URLs for canonical and metadata targets. | `https://ninobanjaluka.github.io` |
| `siteBase` | `PostLayout.astro` | Holds the same origin as a plain string for constructing JSON-LD `@id` values and breadcrumb items. | `"https://ninobanjaluka.github.io"` |

`PostLayout` builds:

- `postUrl` from `Astro.url.pathname` plus `Astro.site`.
- `WebPage.@id` as `${postUrl}#webpage`.
- `BlogPosting.@id` as `${postUrl}#blogposting`.
- `BreadcrumbList.item[].item` entries for Home, section index, and the post itself.
- Person and website anchors using `siteBase`.

Both values must stay synchronized with `astro.config.mjs`. If the deployment origin changes, only the configuration entry requires updating; `BaseLayout` derives its canonical URL automatically, while `PostLayout` still hard-codes `siteBase`. Maintaining this alignment prevents `@id` fragments such as `#website` or `#person` from becoming mismatched with the actual deployed host.

```mermaid
flowchart TD
    Conf["astro.config.mjs<br/>site property"] --> Base["BaseLayout.Astro.site"]
    Base --> Canonical["Canonical URL"]
    Post["PostLayout.Astro.url.pathname + Astro.site"] --> PostUrl["postUrl"]
    SiteBase["PostLayout.siteBase"] --> Ids["@id anchors"]
    Canonical --> StructuredData["StructuredData.graph"]
    PostUrl --> StructuredData
    Ids --> StructuredData
    StructuredData --> Ld["application/ld+json"]
```

**Diagram sources **
- [astro.config.mjs](file://astro.config.mjs)
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [StructuredData.astro](file://src/components/StructuredData.astro)

**Section sources**
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [astro.config.mjs](file://astro.config.mjs)
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)

### How Language Variants Share One URL
A typical post file imports `PostLayout` and supplies both English and Serbian props. `PostLayout` determines whether a Serbian companion exists, passes it down, and then renders:

- One primary English title and excerpt node with `data-lang="en"`.
- Optional Serbian title and excerpt nodes with `data-lang="sr"`, initially hidden until `data-lang-pref="sr"` is present.
- The `LanguageToggle` button that allows visitors to switch the preference.

`BaseLayout` writes the selected preference early in `<head>` using a small inline script. The matching inline CSS selects `[data-lang="en"]` or `[data-lang="sr"]` nodes accordingly. As a result, crawlers and sharing tools receive one page at one URL, but human visitors can read their preferred language immediately.

```mermaid
sequenceDiagram
    participant Route as "Route file"
    participant Post as "PostLayout"
    participant Base as "BaseLayout"
    participant Browser as "Browser"
    Route->>Post: "Render page with English and optional Serbian props"
    Post->>Base: "Supply title, description, type, and jsonLd"
    Base->>Browser: "Render <head> with canonical and hreflang links"
    Base->>Browser: "Run language-preference script"
    Base->>Browser: "Apply [data-lang] CSS rules"
    Browser->>Browser: "Show EN or SR nodes without changing URL"
```

**Diagram sources **
- [**[slug].astro](file://src/pages/code/[slug].astro#L1-L41)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [LanguageToggle.astro](file://src/components/LanguageToggle.astro)

**Section sources**
- [**[slug].astro](file://src/pages/code/[slug].astro#L1-L41)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [LanguageToggle.astro](file://src/components/LanguageToggle.astro)

### Rendered Head Snippet Examples
These examples describe the structure of the emitted `<head>` for an English post and its Serbian sibling. Neither example alters the page URI; the difference is which `data-lang` content and `@language` cues apply.

#### English post
The rendered head contains:

- Charset, viewport, and description meta tags.
- Icon and manifest links.
- One `<link rel="canonical">` pointing at the absolute page URL.
- Three `<link rel="alternate" hreflang="...">` entries for `en`, `sr`, and `x-default`, all pointing at the same absolute URL.
- Open Graph and Twitter Card metadata derived from the page title, description, image, and canonical URL.
- `application/ld+json` declaring `WebPage`, `BlogPosting`, and `BreadcrumbList`.
- The language-preference script and `[data-lang]` style block.
- Slots for child content and head extensions.

#### Serbian sibling
The Serbian version emits the same structural head as the English version:

- The canonical link remains the same absolute URL.
- The `hreflang` annotations remain identical, because the two languages share one path.
- Structured data still declares an `inLanguage` value appropriate to the rendering context.
- Content nodes under `data-lang="sr"` become visible once the user’s language preference selects them.

Because the canonical address does not differ between language siblings, search engines treat them as one resource with supported-language variations.

[No sources needed since this section describes conceptual output shapes derived from documented components]

## Dependency Analysis
Discoverability dependencies form a thin chain from routes to global layout and back to JSON-LD rendering.

```mermaid
graph LR
    R["Route: src/pages/code/[slug].astro"] --> PL["PostLayout.astro"]
    PL --> BL["BaseLayout.astro"]
    BL --> SD["StructuredData.astro"]
    BL --> LG["LanguageToggle.astro"]
    PL -.->|"uses"| Bl["Astro.site and Astro.url.pathname"]
    SD -.->|"receives"| Bl
```

**Diagram sources **
- [**[slug].astro](file://src/pages/code/[slug].aspx#L1-L41)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [StructuredData.astro](file://src/components/StructuredData.astro)
- [LanguageToggle.astro](file://src/components/LanguageToggle.astro)

Coupling characteristics:

- `BaseLayout` depends only on Astro globals and the imported `StructuredData` component.
- `PostLayout` composes `BaseLayout` and injects structured data computed from props and static site configuration.
- Routes depend on `PostLayout` and pass localized content rather than controlling canonical behavior directly.
- `hreflang` duplication risk grows only if multiple layout wrappers insert additional `<link>` elements.

**Section sources**
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [**[slug].astro](file://src/pages/code/[slug].astro#L1-L41)

## Performance Considerations
Canonical and `hreflang` generation is pure computation during static rendering:

- Building a `URL` object and producing `<head>` markup is effectively constant-time work per page.
- No network request occurs; `Astro.site` is resolved at build time.
- JSON-LD is serialized into the HTML payload once per page.
- The `[data-lang]` toggling runs on the client with lightweight DOM queries and attribute manipulation.

Recommended optimizations when extending the layout:

- Avoid regenerating the canonical or `hreflang` block inside loops or repeated includes.
- Keep `hreflang` entries minimal and one-per-supported-language pair.
- Avoid large JSON-LD graphs unless they improve structured-data recognition.
- Cache reusable site configuration through the existing `Astro.site` and `PostLayout.siteBase` pattern instead of re-computing origins.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Duplicated canonical tags appear
Duplicate `<link rel="canonical">` tags usually indicate that more than one layout or component adds a canonical entry. Check whether:

- A parent layout emits its own canonical tag before importing `BaseLayout`.
- A page overrides `<head>` without clearing inherited content.
- A third-party integration appends extra link elements.

Resolution: ensure only the topmost global layout responsible for SEO metadata emits the canonical tag, and keep nested layouts focused on content and JSON-LD composition.

**Section sources**
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)

### Stale hreflang after adding a new language pair
`hreflang` should list every supported language plus `x-default` for the fallback. Currently the layout emits `en`, `sr`, and `x-default`. When adding another language, remember to add the corresponding alternate entry to `BaseLayout`; otherwise crawlers will assume the original three are complete and may underindex newly added pages. Also verify that every published variant exposes the same canonical URL so search engines understand the relationship.

**Section sources**
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)

### Canonical URLs become absolute versus relative incorrectly
If the site is later moved behind a proxy or renamed domain, make sure `astro.config.mjs` reflects the final `site` origin. `BaseLayout` computes the absolute URL from `Astro.site`, so an outdated configuration can produce incorrect canonical links. Conversely, if a developer manually switches to a relative href, social readers and some crawlers may resolve it against the wrong origin. Keep `new URL(Astro.url.pathname, Astro.site).href` as the canonical source and avoid mixing relative canonical paths.

**Section sources**
- [astro.config.mjs](file://astro.config.mjs)
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)

### Mismatched @id URLs in structured data
If `PostLayout.siteBase` differs from `Astro.site`, JSON-LD `@id` anchors may point at a different host than the canonical URL. Update only `astro.config.mjs` where possible, or keep `PostLayout.siteBase` aligned when deploying to a changed origin.

**Section sources**
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [astro.config.mjs](file://astro.config.mjs)

### Serbian content does not display
Serbian content is guarded by `hasSr` and initially hidden by inline style. Ensure:

- A Serbian companion file exists and is detected by the route.
- The corresponding props reach `PostLayout`.
- The `LanguageToggle` button appears and toggles `data-lang-pref`.
- `[data-lang="sr"]` nodes are unhidden by the base layout’s inline CSS.

**Section sources**
- [**[slug].astro](file://src/pages/code/[slug].astro#L1-L41)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [LanguageToggle.astro](file://src/components/LanguageToggle.astro)

## Conclusion
This site implements canonical and bilingual discoverability through one clear pattern:

- Compute a single absolute canonical URL from the current pathname and the configured site origin.
- Publish exactly one canonical tag and three `hreflang` alternate entries per page.
- Support English and Serbian at the same URL by toggling `[data-lang]` content rather than duplicating routes.
- Keep structured-data `@id` anchors aligned with the same origin as `Astro.site`.

Following these rules avoids duplicate-content confusion, supports both human readers and crawlers, and keeps migration between hosting environments straightforward. The most important operational rule is synchronization: update `astro.config.mjs` as the canonical source of truth, keep `PostLayout.siteBase` aligned when necessary, and keep the `hreflang` list current whenever a new language pair is added.