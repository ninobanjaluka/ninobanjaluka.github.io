# StructuredData Component

<cite>
**Referenced Files in This Document**
- [StructuredData.astro](file://src/components/StructuredData.astro)
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [index.astro](file://src/pages/index.astro)
- [about/index.astro](file://src/pages/about/index.astro)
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
This document explains the StructuredData component that injects JSON-LD structured data into pages, and how it integrates with BaseLayout, PostLayout, index, and About pages to produce schema.org graphs for a personal portfolio site. The goal is to make the markup clear and verifiable so search engines can index webpages correctly.

The central pattern is:
- A page defines an array of graph nodes (objects following schema.org).
- BaseLayout merges those nodes with a base graph containing WebSite and Person.
- The merged graph is passed to StructuredData, which writes a single `<script type="application/ld+json">` block into the document head at server-side rendering time.

## Project Structure
The structured-data pipeline spans a small set of focused files:

```mermaid
graph TB
    subgraph "Pages"
        INDEX["index.astro<br/>(homepage)"]
        ABOUT["about/index.astro<br/>(AboutPage)"]
    end

    subgraph "Layouts"
        BASE["BaseLayout.astro<br/>(base graph + merge)"]
        POST["PostLayout.astro<br/>(BlogPosting graph)"]
    end

    subgraph "Component"
        SD["StructuredData.astro<br/>(script injection)"]
    end

    INDEX --> BASE
    ABOUT --> BASE
    POST --> BASE
    BASE --> SD
```

**Diagram sources**
- [index.astro:47-60](file://src/pages/index.astro#L47-L60)
- [about/index.astro:2-20](file://src/pages/about/index.astro#L2-L20)
- [BaseLayout.astro:1-115](file://src/layouts/BaseLayout.astro#L1-L115)
- [PostLayout.astro:1-120](file://src/layouts/PostLayout.astro#L1-L120)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

**Section sources**
- [BaseLayout.astro:1-115](file://src/layouts/BaseLayout.astro#L1-L115)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

## Core Components
- StructuredData.astro: accepts a `graph` prop (array of objects), serializes it into a single `{ "@context": "https://schema.org", "@graph": [...] }` object, and injects it via `<script type="application/ld+json" set:html=...>` during SSR.
- BaseLayout.astro: builds `baseGraph` (WebSite + Person) and merges any per-page `jsonLd` prop into a final `fullGraph`. It then passes `fullGraph` as the `graph` prop to StructuredData in the `<head>`.
- PostLayout.astro: constructs a `blogPostingLd` array containing WebPage, BlogPosting, and BreadcrumbList nodes, and forwards it to BaseLayout via `jsonLd`.
- index.astro: defines `homepageLd` with a ProfilePage node that links to the global website and person IDs.
- about/index.astro: defines a minimal `AboutPage` node.

Key prop contract:
- StructuredData expects `{ graph: Record<string, unknown>[] }`.
- BaseLayout exposes `jsonLd?: Record<string, unknown>[]`, which is appended to the base graph and passed as `graph`.

**Section sources**
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [BaseLayout.astro:1-115](file://src/layouts/BaseLayout.astro#L1-L115)
- [PostLayout.astro:40-120](file://src/layouts/PostLayout.astro#L40-L120)
- [index.astro:47-60](file://src/pages/index.astro#L47-L60)
- [about/index.astro:2-20](file://src/pages/about/index.astro#L2-L20)

## Architecture Overview
This section maps the full data flow from page definitions through merging to serialized output.

```mermaid
sequenceDiagram
    participant Page as "Page File"
    participant Base as "BaseLayout"
    participant Post as "PostLayout"
    participant Comp as "StructuredData"
    participant Head as "Document Head"

    Note over Page,Base: Per-page graph is defined
    Page->>Base: <BaseLayout jsonLd={...}> or BaseLayout props
    Base->>Base: build baseGraph (WebSite, Person)
    Base->>Base: fullGraph = [...baseGraph, ...jsonLd]
    Post->>Base: pass blogPostingLd (WebPage, BlogPosting, BreadcrumbList)
    Base->>Comp: <StructuredData graph={fullGraph} />
    Comp->>Head: inject <script type="application/ld+json"> with @context + @graph
```

**Diagram sources**
- [BaseLayout.astro:1-115](file://src/layouts/BaseLayout.astro#L1-L115)
- [PostLayout.astro:40-120](file://src/layouts/PostLayout.astro#L40-L120)
- [index.astro:47-60](file://src/pages/index.astro#L47-L60)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

## Detailed Component Analysis

### StructuredData.astro
Responsibilities:
- Define a `Props` interface requiring a `graph` field of type array of generic objects.
- Serialize the graph into the canonical `{ "@context": "https://schema.org", "@graph": graph }` shape.
- Emit a single script tag with MIME type `application/ld+json` using `set:html` so Astro does not escape the payload.

Important behavior:
- The `@context` is fixed to `https://schema.org` — do not override it on individual nodes unless you know why.
- All graph nodes are collected under the single `@graph` array, which satisfies Google’s preferred JSON-LD form.
- Because injection happens inside the `<head>`, every child layout that renders this component produces one combined block.

Serialization characteristics:
- Uses JavaScript `JSON.stringify` internally via Astro's `set:html`.
- No validation is performed by the component itself; malformed input will become invalid markup.

Integration example reference paths:
- See BaseLayout’s usage where `graph={fullGraph}` is passed, and PostLayout where `jsonLd={blogPostingLd}` is consumed by BaseLayout.

**Section sources**
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [BaseLayout.astro:1-115](file://src/layouts/BaseLayout.astro#L1-L115)

### BaseLayout.astro: base graph and extension pattern
Responsibilities:
- Accept `jsonLd?: Record<string, unknown>[]` as a page-provided extension.
- Construct `baseGraph` containing:
  - WebSite node linked to the site URL and including an ImageObject.
  - Person node (the author) with name, given/family name, description, image, and sameAs links.
- Compute `fullGraph = [...baseGraph, ...jsonLd]`.
- Render `<StructuredData graph={fullGraph} />` in the `<head>`.

Extension semantics:
- Pages may add additional graph nodes without editing base graph definitions.
- The base WebSite and Person IDs must match the IDs referenced from derived nodes (e.g., `isPartOf` and `author` / `publisher`).

```mermaid
flowchart TD
    Start(["BaseLayout Props"]) --> BuildBase["Build baseGraph<br/>[WebSite, Person]"]
    BuildBase --> Merge["Merge: fullGraph = baseGraph + jsonLd"]
    Merge --> Inject["Render StructuredData(graph=fullGraph)"]
    Inject --> End(["Script tag injected into head"])
```

**Diagram sources**
- [BaseLayout.astro:1-115](file://src/layouts/BaseLayout.astro#L1-L115)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

**Section sources**
- [BaseLayout.astro:1-115](file://src/layouts/BaseLayout.astro#L1-L115)

### PostLayout.astro: BlogPosting integration
Responsibilities:
- Build `blogPostingLd`, an array of three nodes:
  - WebPage referencing the post URL and pointing to the site WebSite via `isPartOf`.
  - BlogPosting with headline/description/articleSection/keywords/language/publish and modified dates, author and publisher pointing to the base Person ID, plus an ImageObject.
  - BreadcrumbList enumerating Home > Section > Post in position order.
- Pass this array into BaseLayout via `jsonLd`.

Schema coverage provided:
- WebPage
- BlogPosting
- BreadcrumbList

Reference paths:
- Construction of `blogPostingLd` and its use inside `<BaseLayout jsonLd={...}>` define the complete graph for post pages.

**Section sources**
- [PostLayout.astro:40-120](file://src/layouts/PostLayout.astro#L40-L120)
- [BaseLayout.astro:1-115](file://src/layouts/BaseLayout.astro#L1-L115)

### index.astro: Homepage ProfilePage graph
Responsibilities:
- Define `homepageLd` containing a ProfilePage node whose `mainEntity` references the base Person node and whose `isPartOf` references the site WebSite node.
- Pass `homepageLd` as `jsonLd` to BaseLayout.

Schema coverage provided:
- ProfilePage

Reference paths:
- The `homepageLd` array and its usage via `<BaseLayout jsonLd={homepageLd}>`.

**Section sources**
- [index.astro:47-60](file://src/pages/index.astro#L47-L60)
- [index.astro:58-60](file://src/pages/index.astro#L58-L60)

### About page: AboutPage graph
Responsibilities:
- Define `aboutLd` containing a simple `AboutPage` node with name and description.
- Pass `aboutLd` into BaseLayout via `jsonLd`.

Schema coverage provided:
- AboutPage

Reference paths:
- The `aboutLd` array and its usage within `<BaseLayout jsonLd={aboutLd}>`.

**Section sources**
- [about/index.astro:2-20](file://src/pages/about/index.astro#L2-L20)
- [about/index.astro:13-20](file://src/pages/about/index.astro#L13-L20)

### Supported Schema Types Summary
The project currently implements these schema.org types across its pages:

| Type | Where Defined | Purpose |
|---|---|---|
| WebSite | BaseLayout.astro | Identifies the whole website context |
| Person | BaseLayout.astro | Identifies the site author and links social profiles |
| ProfilePage | index.astro | Identifies the homepage profile tied to the Person |
| AboutPage | about/index.astro | Identifies the About page |
| WebPage | PostLayout.astro | Identifies an individual post page |
| BlogPosting | PostLayout.astro | Provides article metadata (headline, dates, keywords) |
| BreadcrumbList | PostLayout.astro | Declares navigation breadcrumbs for posts |

**Section sources**
- [BaseLayout.astro:1-115](file://src/layouts/BaseLayout.astro#L1-L115)
- [PostLayout.astro:40-120](file://src/layouts/PostLayout.astro#L40-L120)
- [index.astro:47-60](file://src/pages/index.astro#L47-L60)
- [about/index.astro:2-20](file://src/pages/about/index.astro#L2-L20)

## Dependency Analysis
```mermaid
classDiagram
    class StructuredData {
        <<component>>
        +Props.graph : Record~string, unknown~[]
        +render() : void
    }

    class BaseLayout {
        <<layout>>
        +title : string
        +description : string
        +image : string
        +type : string
        +jsonLd : Record~string, unknown~[]
        +baseGraph : Array<object>
        +fullGraph : Array<object>
    }

    class PostLayout {
        <<layout>>
        +blogPostingLd : Array<object>
    }

    class HomePage {
        +homepageLd : Array<object>
    }

    class AboutPage {
        +aboutLd : Array<object>
    }

    PostLayout --> BaseLayout : "extends via <BaseLayout>"
    HomePage --> BaseLayout : "extends via <BaseLayout>"
    AboutPage --> BaseLayout : "extends via <BaseLayout>"
    BaseLayout --> StructuredData : "passes fullGraph"
```

**Diagram sources**
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [BaseLayout.astro:1-115](file://src/layouts/BaseLayout.astro#L1-L115)
- [PostLayout.astro:1-120](file://src/layouts/PostLayout.astro#L1-L120)
- [index.astro:47-60](file://src/pages/index.astro#L47-L60)
- [about/index.astro:2-20](file://src/pages/about/index.astro#L2-L20)

**Section sources**
- [BaseLayout.astro:1-115](file://src/layouts/BaseLayout.astro#L1-L115)
- [PostLayout.astro:1-120](file://src/layouts/PostLayout.astro#L1-L120)

## Performance Considerations
- The component performs a single JSON stringify at render time and inserts one script element into the head. Cost is negligible relative to overall page weight.
- Avoid duplicating graph nodes across multiple injections; merge once in BaseLayout (as done) so only one script block is emitted per response.
- Keep image URLs absolute and stable to reduce re-resolution overhead during indexing.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

Common issues and resolutions:

1. Malformed JSON causing parse errors
   - Symptom: a client or parser cannot read the payload.
   - Cause: an object in `jsonLd` contains invalid literals, trailing commas, unescaped strings, or non-object members inside `@graph`.
   - Fix: ensure every node in the array is a plain object whose values are primitives, nested objects with proper keys (such as `@id`, `url`, `@type`), or arrays of such. Verify there are no trailing commas or undefined values before passing it to BaseLayout.

2. Missing required properties breaking search engine indexing
   - Symptom: rich results do not appear despite correct JSON-LD structure.
   - Cause: schema.org types often require specific properties. For example:
     - BlogPosting typically requires fields like headline, datePublished, and author/publisher when used for rich results.
     - WebSite relies on url and name being present and accurate.
     - BreadcrumbList relies on position ordering and items with item identifiers.
   - Fix: review each node against schema.org recommendations and include representative required/strongly recommended fields. Align property names and casing precisely. Cross-check IDs referenced by `@id` and `isPartOf`/`author`/`publisher`.

3. Incorrect `@context` leading to validation failures
   - Symptom: validators report unrecognized `@context` or unexpected type prefixes.
   - Cause: changing or omitting `@context`, or adding custom namespaces that are not declared.
   - Fix: keep the default `https://schema.org` context used by StructuredData. Do not define per-node context values; rely on the shared `@context` wrapping the entire `@graph`.

4. ID mismatch between nodes
   - Symptom: relationships look valid but remain invisible in tools.
   - Cause: IDs referenced in `isPartOf`, `author`, `publisher`, `mainEntity`, and `breadcrumb` do not match their definitions exactly, including scheme (`https`) and anchor suffixes.
   - Fix: reuse the exact IDs produced by BaseLayout (`.../#website`, `.../#person`) and PostLayout (`...#webpage`, `...#blogposting`, `...#breadcrumb`). Never hard-code different variants.

5. Duplicate script blocks
   - Symptom: more than one `application/ld+json` block appears.
   - Cause: calling StructuredData in multiple places.
   - Fix: always route structured data through BaseLayout’s `jsonLd` prop so only one `fullGraph` is injected.

Validation workflow:
- Use Google’s Structured Data Testing Tool to validate the rendered HTML of a page and confirm that `WebSite`, `Person`, `BlogPosting`, `ProfilePage`, `AboutPage`, and `BreadcrumbList` are detected without warnings or errors.
- When a tool reports a warning about a missing field, inspect the corresponding node definition file for that page type and add the recommended property.

**Section sources**
- [BaseLayout.astro:1-115](file://src/layouts/BaseLayout.astro#L1-L115)
- [PostLayout.astro:40-120](file://src/layouts/PostLayout.astro#L40-L120)
- [index.astro:47-60](file://src/pages/index.astro#L47-L60)
- [about/index.astro:2-20](file://src/pages/about/index.astro#L2-L20)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

## Conclusion
StructuredData.astro provides a minimal, deterministic injection point for JSON-LD, while BaseLayout.astro orchestrates the base graph and per-page extensions. Together they standardize schema.org markup across the site: WebSite and Person in the base, ProfilePage and AboutPage on landing/about pages, and WebPage/BlogPosting/BreadcrumbList on blog posts. Following the ID consistency rules and ensuring required fields for each schema type yields reliable indexing with tools such as Google’s Structured Data Testing Tool.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Integration Reference Paths
- BaseLayout base graph construction and merge: [BaseLayout.astro:1-115](file://src/layouts/BaseLayout.astro#L1-L115)
- StructuredData serialization: [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- BlogPosting graph and BaseLayout forwarding: [PostLayout.astro:40-120](file://src/layouts/PostLayout.astro#L40-L120)
- Homepage ProfilePage graph: [index.astro:47-60](file://src/pages/index.astro#L47-L60)
- AboutPage graph: [about/index.astro:2-20](file://src/pages/about/index.astro#L2-L20)