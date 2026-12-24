# JSON-LD Schema Graphs

<cite>
**Referenced Files in This Document **
- [StructuredData.astro](file://src/components/StructuredData.astro)
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [index.astro](file://src/pages/index.astro)
- [about index.astro](file://src/pages/about/index.astro)
- [posts.ts](file://src/utils/posts.ts)
- [package.json](file://package.json)
- [astro.config.mjs](file://astro.config.mjs)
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
10. [Appendices](#appendices)

## Introduction

This document explains the JSON-LD structured-data implementation in the **noni-portfolio** project, an Astro 7 personal portfolio and blog built by Nino Katić that hosts four curated sections: photography, code, art, and life. The site serves as a central hub for work, thoughts, and creative projects, hosted on GitHub Pages at `https://ninobanjaluka.github.io`.

The structured-data layer is implemented as a single reusable component (`components/StructuredData.astro`) that injects a `<script type="application/ld+json">` block into every page via its layout system. A shared base graph containing the `WebSite` and `Person` nodes lives in `layouts/BaseLayout.astro`, while each page or post composes its own per-page override object (e.g., `HomepageProfilePage`, `AboutPage`, or a `BlogPosting` + `WebPage` + `BreadcrumbList` graph) and passes it to `BaseLayout` through the `jsonLd` prop. The layout then merges them with `fullGraph = [...baseGraph, ...jsonLd]` and renders the combined graph into a single `@graph` array.

Understanding this pipeline is essential for maintaining valid search-engine-readable markup across a multilingual, multi-section static site, and for safely extending the schema with new page types.

[No sources needed since this section provides a conceptual overview]

## Project Structure

The JSON-LD feature touches three architectural layers:

- **Component layer**: `src/components/StructuredData.astro` — the renderless injector of the `<script type="application/ld+json">` block.
- **Layout layer**: `src/layouts/BaseLayout.astro` (shared shell) and `src/layouts/PostLayout.astro` (post-specific shell).
- **Page layer**: `src/pages/index.astro` (homepage), `src/pages/about/index.astro` (about), and `[slug].astro` pages under `photography|code|life|art` directories (driven by `PostLayout`).

```mermaid
graph TB
    subgraph "Pages"
        HomePage["pages/index.astro<br/>homepageLd"]
        AboutPage["pages/about/index.astro<br/>aboutLd"]
        PostSlugs["content/code|photography|life|art/<br/>[slug].astro via PostLayout"]
    end

    subgraph "Layouts"
        BaseLayout["layouts/BaseLayout.astro<br/>baseGraph + fullGraph"]
        PostLayout["layouts/PostLayout.astro<br/>blogPostingLd"]
    end

    subgraph "Component"
        StructuredData["components/StructuredData.astro<br/>set:html injection"]
    end

    Config["astro.config.mjs<br/>site: https://ninobanjaluka.github.io"]

    HomePage --> BaseLayout
    AboutPage --> BaseLayout
    PostSlugs --> PostLayout --> BaseLayout

    BaseLayout --> StructuredData
    PostLayout --> BaseLayout
    BaseLayout --> Config
```

**Diagram sources**
- [index.astro:63-78](file://src/pages/index.astro#L63-L78)
- [about index.astro:3-8](file://src/pages/about/index.astro#L3-L8)
- [BaseLayout.astro:20-97](file://src/layouts/BaseLayout.astro#L20-L97)
- [PostLayout.astro:75-145](file://src/layouts/PostLayout.astro#L75-L145)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

**Section sources**
- [README.md:1-36](file://README.md#L1-L36)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

## Core Components

### StructuredData.astro — The `@graph` Injector

`StructuredData.astro` is deliberately minimal. It declares a single typed prop:

- `graph: Record<string, unknown>[]` — an array of schema node objects.

At render time it destructures `Astro.props.graph` and injects a JSON-LD `<script>` element using Astro's `set:html` directive:

```
set:html={JSON.stringify({
  "@context": "https://schema.org",
  "@graph": graph,
})}
```

This produces output equivalent to `{"@context":"https://schema.org","@graph":[...]}` directly inside the script body.

#### Why `set:html` Is Required

Astro escapes text content by default, so string interpolation would serialize the object as literal escaped text rather than executable JSON. `set:html` tells Astro to render the value verbatim without escaping, which is mandatory for JSON-LD because:

1. Browsers and crawlers expect raw JSON text, not escaped HTML entities.
2. Google Rich Results and other tools parse the `<script type="application/ld+json">` body as raw JSON; any escaping breaks parsing.
3. `JSON.stringify` ensures deterministic key ordering and safe quoting of special characters (e.g., accented names such as `Nino Katić`).

Because the payload is generated server-side, no client-side serialization occurs and no runtime dependencies are introduced.

**Section sources**
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

### BaseLayout.astro — Shared `baseGraph` and Composition

`BaseLayout.astro` owns all globally shared schema nodes through the `baseGraph` array and composes the final graph through the `fullGraph` expression.

Key elements:

- **Props interface** accepts `title`, `description`, `image`, `type`, and crucially `jsonLd?: Record<string, unknown>[]` (defaulting to `[]`).
- **Derived values**: `siteHref` is computed from `Astro.site.href` with a trailing slash stripped; `canonicalURL`, `fullImageURL`, and `currentPath` are also derived.
- **`baseGraph`** contains two top-level nodes:
  - `WebSite` with `@id: ${siteHref}/#website`, `name`, `description`, `inLanguage`, `publisher: { @id: ${siteHref}/#person }`, and an `image` child `ImageObject` whose `width: 3018` / `height: 2656` describe the actual hero photo dimensions.
  - `Person` with `@id: ${siteHref}/#person`, `url`, `name`, `givenName`, `familyName`, `description`, an `image` child `ImageObject` (same width/height), and `sameAs` pointing at both GitHub profiles (`https://github.com/ninobanjaluka` and `https://github.com/katnino`).
- **Composition**: `const fullGraph = [...baseGraph, ...jsonLd];` appends page-supplied nodes after the base nodes, guaranteeing the base nodes always win identity conflicts where necessary.
- **Rendering**: `<StructuredData graph={fullGraph} />` is placed in the `<head>` after Open Graph/Twitter meta tags.

Note: `BaseLayout` sets `type = "website"` by default; `PostLayout.astro` overrides this to `"article"` when rendering posts.

```mermaid
flowchart TD
    Start([BaseLayout invoked]) --> ReadProps["Read title, description,<br/>image, type, jsonLd props"]
    ReadProps --> Compute["Compute siteHref, canonicalURL,<br/>fullImageURL, currentPath"]
    Compute --> BuildBase["Build baseGraph:<br/>- WebSite node<br/>- Person node"]
    BuildBase --> Compose["Compose fullGraph = [...baseGraph, ...jsonLd]"]
    Compose --> Inject["Inject <script type='application/ld+json'><br/>via StructuredData"]
    Inject --> End([Rendered in &lt;head&gt;])
```

**Diagram sources**
- [BaseLayout.astro:1-97](file://src/layouts/BaseLayout.astro#L1-L97)
- [BaseLayout.astro:100-140](file://src/layouts/BaseLayout.astro#L100-L140)

**Section sources**
- [BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)

## Architecture Overview

The overall data flow moves page-level graph definitions up into a shared base, then down into a renderless component. Crawlers receive one compact `@graph` per page that may contain between 2 and ~5 top-level nodes depending on the page type.

```mermaid
sequenceDiagram
    participant Page as "Page (index | about | [slug])"
    participant Layout as "BaseLayout / PostLayout"
    participant Merge as "fullGraph composition"
    participant Component as "StructuredData.astro"
    participant Browser as "Browser / Crawler"

    Page->>Layout: Pass jsonLd prop (per-page graph array)
    Layout->>Merge: Spread baseGraph and jsonLd
    Merge-->>Layout: fullGraph
    Layout->>Component: graph={fullGraph}
    Component->>Component: JSON.stringify({@context, @graph})
    Component-->>Browser: <script type="application/ld+json">
    Note over Browser: Single @graph block parsed by<br/>Google Rich Results / Schema.org validator
```

**Diagram sources**
- [BaseLayout.astro:94-97](file://src/layouts/BaseLayout.astro#L94-L97)
- [BaseLayout.astro:140-145](file://src/layouts/BaseLayout.astro#L140-L145)
- [StructuredData.astro:4-10](file://src/components/StructuredData.astro#L4-L10)

## Detailed Component Analysis

### Homepage ProfilePage Graph

The homepage defines a `homepageLd` array containing a single `ProfilePage` node:

- `@type: "ProfilePage"`
- `@id: "https://ninobanjaluka.github.io/#webpage"`
- `url` and `name` describing the profile
- `inLanguage: "en"`
- `isPartOf: { @id: "https://ninobanjaluka.github.io/#website" }` — links the profile to the shared `WebSite` node
- `mainEntity: { @id: "https://ninobanjaluka.github.io/#person" }` — links back to the shared `Person` node defined in `baseGraph`

The `homepageLd` array is passed to `<BaseLayout jsonLd={homepageLd}>`, which places it as the second segment of `fullGraph`. Because it uses the same `@id` suffixes (`#website`, `#person`) produced by `BaseLayout`'s `${siteHref}` prefix, the references resolve correctly within the merged `@graph`.

**Section sources**
- [index.astro:63-78](file://src/pages/index.astro#L63-L78)
- [index.astro:80-82](file://src/pages/index.astro#L80-L82)
- [BaseLayout.astro:20-97](file://src/layouts/BaseLayout.astro#L20-L97)

### AboutPage Graph

The about page defines a simpler `aboutLd` array with a single `AboutPage` node carrying only `@type`, `name`, and `description`. It is spread into `BaseLayout` via `jsonLd={aboutLd}` alongside other `title`/`description`/`image` props.

The resulting `@graph` therefore contains the base `WebSite` and `Person` nodes plus this lightweight `AboutPage` node, keeping the markup minimal while still signaling to search engines that this page describes a person.

**Section sources**
- [about index.astro:3-8](file://src/pages/about/index.astro#L3-L8)
- [about index.astro:9-22](file://src/pages/about/index.astro#L9-L22)

### BlogPosting + WebPage + BreadcrumbList Graph (PostLayout.astro)

The most elaborate graph is constructed in `PostLayout.astro`, driven by MDX collection entries for the `code`, `photography`, `life`, and `art` sections.

#### Derived identifiers and URLs

- `siteBase = "https://ninobanjaluka.github.io"`
- `postUrl` built from `new URL(Astro.url.pathname, Astro.site).href`
- `sectionUrl` built from the section's base href
- `isoDate = date.toISOString()` used for `datePublished` and `dateModified`

#### The `blogPostingLd` array contains three nodes:

1. **`WebPage`**
   - `@id: ${postUrl}#webpage`
   - `url: postUrl`
   - `isPartOf: { @id: ${siteBase}/#website }`
   - `name: title`, `inLanguage: "en"`
   - `breadcrumb: { @id: ${postUrl}#breadcrumb }`

2. **`BlogPosting`**
   - `@id: ${postUrl}#blogposting`
   - `url: postUrl`
   - `mainEntityOfPage: { @id: ${postUrl}#webpage }` — ties the posting to its owning page
   - `isPartOf: { @id: ${siteBase}/#website }`
   - `headline: title`, `description: excerpt`
   - `articleSection: sectionLabel[section]` — maps the TypeScript union to a human-readable label (e.g., "Code")
   - `keywords: tags?.join(", ")` — joins optional tag arrays into a comma-separated string
   - `datePublished` / `dateModified`: both set to `isoDate`
   - `author: { @id: ${siteBase}/#person }` and `publisher: { @id: ${siteBase}/#person }` — reference the base `Person` node
   - `image`: an inline `ImageObject` with `@id: ${postUrl}#primaryimage`, `url: fullImageURL`, `width: 1200`, `height: 630`

3. **`BreadcrumbList`**
   - `@id: ${postUrl}#breadcrumb`
   - `itemListElement`: an array of three `ListItem` objects with sequential `position` values (1 → Home, 2 → section label, 3 → post title) linking to the home URL, the section base URL, and the post URL respectively.

These three nodes together form a self-referential but valid graph where `@id` strings act as cross-references resolved by the containing `@graph`. The entire `blogPostingLd` is then passed to `<BaseLayout ... jsonLd={blogPostingLd}>`, overriding the default `type="article"` and ensuring the `WebSite`/`Person` base nodes are prepended.

```mermaid
flowchart TD
    Entry([PostLayout entry]) --> Derive["Derive siteBase, postUrl,<br/>sectionUrl, isoDate, cover image"]
    Derive --> BuildNodes["Build blogPostingLd array"]
    BuildNodes --> WpNode["Node 1: WebPage<br/>@id #webpage<br/>isPartOf #website"]
    WpNode --> BpNode["Node 2: BlogPosting<br/>@id #blogposting<br/>articleSection / keywords / dates<br/>author + publisher -> #person<br/>image ImageObject 1200x630"]
    BpNode --> BrNode["Node 3: BreadcrumbList<br/>@id #breadcrumb<br/>ListItem position 1..3"]
    BrNode --> Compose["Compose with baseGraph -> fullGraph"]
    Compose --> Render("<script type=application/ld+json>")
```

**Diagram sources**
- [PostLayout.astro:34-73](file://src/layouts/PostLayout.astro#L34-L73)
- [PostLayout.astro:75-145](file://src/layouts/PostLayout.astro#L75-L145)
- [PostLayout.astro:147-156](file://src/layouts/PostLayout.astro#L147-L156)

**Section sources**
- [PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)

### Concrete Generated JSON-LD Snippets

Below are the shapes of the generated JSON-LD blocks. Specific field values come from the files analyzed above; refer to the cited lines for exact constants.

#### Homepage snippet (profile page)

The rendered block begins with `{"@context":"https://schema.org","@graph":[...]}` where the first segment is the base `WebSite` node (with `@id: "${siteHref}/#website"`, `publisher: {"@id":"${siteHref}/#person"}`, and an `image` `ImageObject` of 3018×2656), followed by the base `Person` node (with `@id: "${siteHref}/#person"`, `sameAs` array of two GitHub links, and its own 3018×2656 `image` `ImageObject`), then the page-supplied `ProfilePage` node referencing both `#website` and `#person` via `isPartOf` and `mainEntity`.

See: [BaseLayout.astro:24-97](file://src/layouts/BaseLayout.astro#L24-L97), [index.astro:63-78](file://src/pages/index.astro#L63-L78).

#### About page snippet (about page)

Same base `WebSite` + `Person` nodes, followed by a small `AboutPage` object with `@type`, `name`, and `description` — no self-references needed since the base nodes already carry the identities.

See: [BaseLayout.astro:24-97](file://src/layouts/BaseLayout.astro#L24-L97), [about index.astro:3-8](file://src/pages/about/index.astro#L3-L8).

#### Code post snippet (blog post)

The block contains four top-level nodes: the base `WebSite` and `Person`, plus the page-supplied `WebPage` (`@id: ${postUrl}#webpage`), `BlogPosting` (`@id: ${postUrl}#blogposting`, with `articleSection`, `keywords`, `datePublished`, `dateModified`, `author`, `publisher`, and an inline `ImageObject` 1200×630), and `BreadcrumbList` (`@id: ${postUrl}#breadcrumb` with three `ListItem` objects at positions 1, 2, 3).

See: [PostLayout.astro:34-73](file://src/layouts/PostLayout.astro#L34-L73), [PostLayout.astro:75-145](file://src/layouts/PostLayout.astro#L75-L145), [BaseLayout.astro:24-97](file://src/layouts/BaseLayout.astro#L24-L97).

**Section sources**
- [BaseLayout.astro:24-97](file://src/layouts/BaseLayout.astro#L24-L97)
- [index.astro:63-78](file://src/pages/index.astro#L63-L78)
- [about index.astro:3-8](file://src/pages/about/index.astro#L3-L8)
- [PostLayout.astro:75-145](file://src/layouts/PostLayout.astro#L75-L145)

### Extending the Graph With New Page Types

To add a new page type to the schema graph:

1. **Define the node(s)** in the page file (or in `PostLayout` if it applies to many posts) as a plain JavaScript object conforming to the Schema.org vocabulary.
2. **Reference shared identities** using the `${siteHref}/#...` or `${siteBase}/#...` patterns so they resolve against the base `WebSite`/`Person` nodes. Never invent new `@id` fragments for entities that must match the base graph.
3. **Pass the array** via the `jsonLd` prop to `<BaseLayout jsonLd={...}>`. The `fullGraph = [...baseGraph, ...jsonLd]` expression handles the merge automatically.
4. **Validate** the output against both Google Rich Results Test and the Schema.org validator before publishing.
5. If the new page is a post-like content type, follow the `PostLayout` pattern: include a `WebPage` wrapper, a semantic node (e.g., `BlogPosting` or another `CreativeWork` subtype), and optionally a `BreadcrumbList` with numbered `ListItem` entries.

Because `BaseLayout.astro` accepts `jsonLd?: Record<string, unknown>[]` with a default of `[]`, adding a new page never requires editing the layout — only supplying the prop.

[No sources needed since this section provides general guidance based on the existing structure]

## Dependency Analysis

The JSON-LD subsystem has no runtime dependencies beyond Astro itself. The module chain is straightforward and acyclic.

```mermaid
graph LR
    IndexPg["pages/index.astro"] --> BaseLayout
    AboutPg["pages/about/index.astro"] --> BaseLayout
    SlugPg["pages/*/[slug].astro"] --> PostLayout
    PostLayout --> BaseLayout
    BaseLayout --> StructuredData
    BaseLayout -.->|"uses"| AstroConfig["astro.config.mjs<br/>site"]
    IndexPg --> PostsUtil["utils/posts.ts<br/>filterSrCompanions"]
    PostLayout -->|"reads"| ContentType["MDX collections"]
    Package["package.json"] -.->|"Astro 7"@> IndexPg
```

**Diagram sources**
- [index.astro:1-5](file://src/pages/index.astro#L1-L5)
- [about index.astro:1-2](file://src/pages/about/index.astro#L1-L2)
- [BaseLayout.astro:1-2](file://src/layouts/BaseLayout.astro#L1-L2)
- [PostLayout.astro:1-2](file://src/layouts/PostLayout.astro#L1-L2)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [package.json:1-21](file://package.json#L1-L21)

**Section sources**
- [index.astro:1-5](file://src/pages/index.astro#L1-L5)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [package.json:1-21](file://package.json#L1-L21)

## Performance Considerations

- **Server-side generation**: All graph construction happens during Astro's build-time render, so there is no client-side JavaScript overhead for serialization.
- **Minimal payload size**: Each page emits exactly one `<script type="application/ld+json">` block. Even the richest post (base nodes + `WebPage` + `BlogPosting` + `BreadcrumbList`) stays small, keeping the head clean.
- **Single source of truth**: By keeping `WebSite` and `Person` in `BaseLayout`'s `baseGraph`, duplicate declarations across pages are avoided, reducing memory churn during partial regeneration.
- **`set:html` efficiency**: Bypassing Astro's text escaping avoids a round-trip re-decoding step that string interpolation would incur; the value is written directly to the stream.
- **No external network calls**: The component does not fetch schema metadata, so render performance is independent of third-party availability.
- **Static output**: Since the site is fully static, these payloads are baked into the delivered HTML once and served cold.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Duplicated or Missing `@id` References

**Symptom**: Schema validator reports a broken reference or duplicate identifier.

**Causes and fixes**:
- A page uses a hardcoded `@id` fragment that does not start with the base URL prefix. Always use `${siteHref}/#${fragment}` (as in `BaseLayout`) or the stable `${siteBase}` constant (as in `PostLayout`) so the fragment resolves unambiguously.
- A `isPartOf`, `mainEntity`, `author`, `publisher`, `mainEntityOfPage`, `image`, or `breadcrumb` reference points at an `@id` that does not exist in the merged `@graph`. Verify that every referenced `@id` appears either in `baseGraph` or in the page-supplied node list.
- A page re-declares the same `@id` twice (for example, declaring both a `WebSite` and an `Article` at `/#website`). Keep identity unique per logical entity; let `BaseLayout` own `#website` and `#person`.

### Mismatched `publisher` / `author` IDs Between Posts and the Base Person Node

**Symptom**: Google Rich Results shows missing author/publisher or invalid `Person` linkage.

**Cause**: The post node uses an `@id` for `author` or `publisher` that differs from `${siteBase}/#person` (the one `BaseLayout` generates), so the resolver cannot find the matching `Person`.

**Fix**: Ensure both `author` and `publisher` in the `BlogPosting` node point at exactly `{ "@id": "${siteBase}/#person" }`, matching the `Person` node declared in `baseGraph`. Do not derive the author ID from the post URL.

### Schema Validation Failures Against Rich Results and Schema.org Validators

**Symptom**: Google Rich Results Test fails or Schema.org validator rejects the graph.

**Common causes and fixes**:
- **Invalid `@context`**: Must be exactly `https://schema.org`; do not alter it. This is centralized in `StructuredData.astro`.
- **Invalid property types**: For example, `keywords` must be an array or a string; `datePublished` must be a valid ISO 8601 datetime string (use `toISOString()` as done in `PostLayout.astro`).
- **Missing required fields**: `BlogPosting` needs `headline`, `datePublished`, and `author` at minimum; `BreadcrumbList` needs a non-empty `itemListElement` with numeric `position` values starting at 1.
- **Orphaned `@id` fragments**: Every `@id` used inside the `@graph` must be present; otherwise the graph is ill-formed.
- **Escaped vs. raw JSON**: If JSON-LD ever looks like escaped text in the inspector, the `set:html` directive was replaced by text interpolation — revert to `set:html` as implemented in `StructuredData.astro`.

**Diagnostic workflow**:
1. Run the live URL through Google Rich Results Test and review the reported errors.
2. Run the raw JSON-LD through the Schema.org validator.
3. Inspect the rendered `<script type="application/ld+json">` block in DevTools to confirm the `@graph` shape matches the expected node count and all `@id` references resolve.

**Section sources**
- [StructuredData.astro:4-10](file://src/components/StructuredData.astro#L4-L10)
- [BaseLayout.astro:24-97](file://src/layouts/BaseLayout.astro#L24-L97)
- [PostLayout.astro:75-145](file://src/layouts/PostLayout.astro#L75-L145)

## Conclusion

The noni-portfolio JSON-LD implementation follows a clean, layered design: a tiny renderless component (`StructuredData.astro`) that depends only on `set:html`, a shared base graph (`baseGraph`) in `BaseLayout.astro` that owns the `WebSite` and `Person` identities, and per-page graphs supplied through a well-typed `jsonLd` prop. Composition is explicit and declarative (`fullGraph = [...baseGraph, ...jsonLd]`), which makes the system easy to reason about, extend with new page types, and validate against search-engine tooling. The primary maintenance concerns are consistent `@id` naming, correct cross-reference resolution between nodes, and keeping required fields populated for each Schema.org type used — all of which the existing conventions already enforce.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Appendix A: Props and Interface Reference

| Item | Location | Description |
| --- | --- | --- |
| `StructuredData.astro` prop `graph` | `src/components/StructuredData.astro` | `Record<string, unknown>[]` — array of schema node objects |
| `BaseLayout.astro` prop `jsonLd` | `src/layouts/BaseLayout.astro` | `Record<string, unknown>[] | undefined` — page-supplied nodes appended to `baseGraph` |
| `BaseLayout.astro` props `title`, `description`, `image`, `type` | `src/layouts/BaseLayout.astro` | Used for SEO/OG/Twitter tags and as default schema context |
| `PostLayout.astro` props `title`, `date`, `excerpt`, `section`, `tags`, `coverImage`, ... | `src/layouts/PostLayout.astro` | Drive `BlogPosting` fields (`headline`, `articleSection`, `keywords`, `datePublished`, `image`) |

**Section sources**
- [StructuredData.astro:1-3](file://src/components/StructuredData.astro#L1-L3)
- [BaseLayout.astro:1-18](file://src/layouts/BaseLayout.astro#L1-L18)
- [PostLayout.astro:1-33](file://src/layouts/PostLayout.astro#L1-L33)

### Appendix B: Key File Roles Summary

| File | Role in JSON-LD Pipeline |
| --- | --- |
| `src/components/StructuredData.astro` | Renders `<script type="application/ld+json">` with `@context` and `@graph` |
| `src/layouts/BaseLayout.astro` | Holds `baseGraph`, computes `fullGraph`, injects `StructuredData` |
| `src/layouts/PostLayout.astro` | Builds the `blogPostingLd` array (WebPage + BlogPosting + BreadcrumbList) |
| `src/pages/index.astro` | Supplies `homepageLd` (`ProfilePage`) |
| `src/pages/about/index.astro` | Supplies `aboutLd` (`AboutPage`) |
| `src/utils/posts.ts` | Filters Serbian companion posts so only canonical English entries contribute to homepage listing |
| `astro.config.mjs` | Declares `site`, which drives `siteHref` used in all `@id` references |

**Section sources**
- [Structu redData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [index.astro:1-82](file://src/pages/index.astro#L1-L82)
- [about index.astro:1-22](file://src/pages/about/index.astro#L1-L22)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)