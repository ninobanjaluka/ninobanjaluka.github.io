# Content Collections Tree

<cite>
**Referenced Files in This Document**
- [content.config.ts](file://src/content.config.ts)
- [posts.ts](file://src/utils/posts.ts)
- [art/[slug].astro](file://src/pages/art/[slug].astro)
- [code/[slug].astro](file://src/pages/code/[slug].astro)
- [life/[slug].astro](file://src/pages/life/[slug].astro)
- [photography/[slug].astro](file://src/pages/photography/[slug].astro)
- [PostCard.astro](file://src/components/PostCard.astro)
- [flow-fields.mdx](file://src/content/art/flow-fields.mdx)
- [medtrak.mdx](file://src/content/code/medtrak.mdx)
- [shooting-full-frame-2026.mdx](file://src/content/photography/shooting-full-frame-2026.mdx)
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
This page documents how author-written MDX material under src/content/ is discovered, validated, and turned into site routes. It explains the pairing convention between content folders and dynamic routes, the frontmatter contract enforced by Zod, how pinned and draft flags affect listing order, and how bilingual .sr.mdx companions are discovered. It concludes with a concrete example of writing a new post and what happens during the build.

## Project Structure
The content system is built around a one-to-one mapping between content folders and route modules:
- Every folder under src/content/ has a corresponding defineCollection(...) entry in the central config file.
- Every collection has a matching dynamic route under src/pages/<section>/[slug].astro.

At build time:
- The global loader pattern loads MDX files from each content folder.
- The collection’s Zod schema validates frontmatter.
- The route’s getStaticPaths generates one static page per eligible post id, optionally resolving an .sr.mdx bilingual companion.

```mermaid
graph TB
    CC["content.config.ts"]
    A["src/content/art/"]
    C["src/content/code/"]
    L["src/content/life/"]
    P["src/content/photography/"]
    RA["pages/art/[slug].astro"]
    RC["pages/code/[slug].astro"]
    RL["pages/life/[slug].astro"]
    RP["pages/photography/[slug].astro"]
    U["utils/posts.ts"]
    PC["components/PostCard.astro"]

    CC --> A
    CC --> C
    CC --> L
    CC --> P
    A --> RA
    C --> RC
    L --> RL
    P --> RP
    U --> RA
    U --> RC
    U --> RL
    U --> RP
    RA --> PC
    RC --> PC
    RL --> PC
    RP --> PC
```

**Diagram sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [art/[slug].astro:1-41](file://src/pages/art/[slug].astro#L1-L41)
- [code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [life/[slug].astro:1-41](file://src/pages/life/[slug].astro#L1-L41)
- [photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)

**Section sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

## Core Components
- Central configuration: registers each collection and its frontmatter schema.
- Dynamic route pages: generate static paths, apply filtering, inject bilingual companions, and pass data to the shared post layout.
- Shared utility: removes .sr.mdx entries when their base-language sibling also exists, preventing duplicate routes for translated siblings.
- Listing component: consumes pinned/draft semantics via presentation props.

Key responsibilities:
- Validation boundary: frontmatter fields defined in the configuration govern valid inputs.
- Routing generation: getStaticPaths in each [slug].astro creates the set of static URLs.
- Listing presentation: components reflect pinning and metadata supplied by routes.

**Section sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [art/[slug].astro:1-41](file://src/pages/art/[slug].astro#L1-L41)
- [code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [life/[slug].astro:1-41](file://src/pages/life/[slug].astro#L1-L41)
- [photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)

## Architecture Overview
The architecture separates concerns across three layers:
1. Data discovery and validation in the content configuration.
2. Static path generation in section-specific [slug].astro files.
3. Rendering and presentation through the shared post layout and card components.

Bilingual handling is layered on top of the same mechanism without introducing a separate content tree; .sr.mdx siblings are located via the route’s eager import map.

```mermaid
flowchart TD
    Start["Write MDX in src/content/&lt;section&gt;/"] --> Discover["glob({ pattern, base })"]
    Discover --> Validate["Zod validation per collection schema"]
    Validate --> Success{"Valid?"}
    Success -->|Yes| Paths["getStaticPaths() builds static routes"]
    Success -->|No| Fail["Build error"]
    Paths --> Filter["filterSrCompanions() removes duplicates"]
    Filter --> Render["Render via PostLayout"]
```

**Diagram sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [art/[slug].astro:1-41](file://src/pages/art/[slug].astro#L1-L41)
- [code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [life/[slug].astro:1-41](file://src/pages/life/[slug].astro#L1-L41)
- [photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)

## Detailed Component Analysis

### Collection Contracts (Frontmatter Schemas)
Each collection shares a common base and extends it:
- Base fields available to all collections:
  - title: string (required)
  - date: parsed to Date
  - excerpt: string (required)
  - tags: optional string array
  - draft: boolean, defaults to false
  - pinned: boolean, defaults to false
  - coverImage: optional string

- Art extras:
  - medium: optional string
  - tools: optional string array

- Code extras:
  - tech: optional string array
  - repo: optional URL string
  - coverImage: optional string

- Life extras:
  - camera: optional string
  - location: optional string

- Photography extras:
  - camera: optional string
  - location: optional string
  - coverImage: optional string

Impact on building:
- Any missing required base field or malformed type (e.g., non-parsable date, non-array where an array is expected) causes a validation failure for that file.
- Unknown extra keys do not break validation unless your Zod setup is configured strictly; otherwise they are ignored or accepted depending on integration behavior. Keep to declared fields for clarity.

**Section sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

### Draft and Pinned Behavior
- Draft filtering occurs in getStaticPaths: drafts are excluded from the generated paths, meaning they receive no static route even though they remain in the collection.
- Pinned affects presentation:
  - The listing card component renders a “pinned” divider above pinned items and highlights them visually.
  - Ordering of pinned vs unpinned is determined by the listing pages that aggregate posts; the pinned flag is used in the component to group and emphasize pinned posts.
- Practical usage:
  - Set draft: true while iterating on a post.
  - Set pinned: true to feature important posts near the top of listings and render distinct visuals.

**Section sources**
- [art/[slug].astro:1-41](file://src/pages/art/[slug].astro#L1-L41)
- [code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [life/[slug].astro:1-41](file://src/pages/life/[slug].astro#L1-L41)
- [photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)

### Bilingual .sr.mdx Companion Discovery
- Each [slug].astro eagerly imports all sibling .sr.mdx files for its section via import.meta.glob.
- After getStaticPaths resolves posts, each route computes a baseId by stripping any trailing .sr suffix and searches the srModules map for a key ending with /baseId.sr.mdx.
- If found, the route extracts the SrContent component and the companion’s frontmatter fields (title and excerpt) and passes them to the shared layout so the UI can show bilingual content.
- Duplicate suppression:
  - filterSrCompanions removes a .sr.mdx entry when its base-language sibling also exists. Only one route is emitted per logical article id, typically the non-.sr base id, keeping routing canonical.

Practical guidance:
- Name pairs consistently: topic-slug.mdx and topic-slug.sr.mdx under the same content folder.
- Ensure both files use matching frontmatter shapes. Even though the .sr.mdx file is loaded as a module and not treated as a standalone content entry, its frontmatter must match expectations (excerpt and title specifically) to feed the layout cleanly.

**Section sources**
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [art/[slug].astro:1-41](file://src/pages/art/[slug].astro#L1-L41)
- [code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [life/[slug].astro:1-41](file://src/pages/life/[slug].astro#L1-L41)
- [photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)

### How glob({ pattern, base }) Registers MD Loaders
- In content.config.ts, each collection uses:
  - glob({ pattern: '**/*.{md,mdx}', base: './src/content/<section>' })
- This instructs the content system to:
  - Scan the given base directory recursively for MD/MDX files.
  - Parse each file’s frontmatter with Markdown processing.
  - Validate the resulting data against the specified Zod schema.
  - Register the files as content entries in the named collection accessible via getCollection(...).

If the schema validation fails, that file triggers a build error. If it passes, the entries become part of the collection and are enumerated in getStaticPaths for route generation.

**Section sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

### Adding a New Collection Requires Changes in Three Places
To introduce a brand-new content category (for example, “essays/”):
1. Create a folder under src/content/:
   - Add author-written MDX/MDX files following the same conventions.
2. Register a schema and loader in content.config.ts:
   - Call defineCollection with a glob loader targeting the new folder and a Zod schema extending baseSchema.
   - Export the new collection alongside existing ones.
3. Create a corresponding route:
   - Add src/pages/<section>/[slug].astro modeled on existing [slug].astro pages.
   - Eager-import .sr.mdx companions if needed, run getCollection("<section>", filter non-draft), apply filterSrCompanions, and wire props to the shared layout.

Optional supporting updates:
- Update listing/index pages and any tag or RSS aggregators to include the new collection.
- Extend any UI that enumerates sections for labels and navigation.

Without all three pieces in place, the new folder will either not be registered as a collection or will not generate routes.

**Section sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [art/[slug].astro:1-41](file://src/pages/art/[slug].astro#L1-L41)
- [code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [life/[slug].astro:1-41](file://src/pages/life/[slug].astro#L1-L41)
- [photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)

## Dependency Analysis
At build time, dependencies flow from content configuration to route generation:
- content.config.ts declares loaders and schemas that determine which files become entries.
- Each [slug].astro depends on getCollection for entries and on filterSrCompanions for deduplicating .sr siblings.
- PostLayout receives structured props (including bilingual fields) prepared in [slug].astro.
- Listing cards consume metadata such as pinned and section tags.

```mermaid
graph LR
    Config["content.config.ts"]
    ArtFiles["content/art/*.md(x)"]
    CodeFiles["content/code/*.md(x)"]
    LifeFiles["content/life/*.md(x)"]
    PhotoFiles["content/photography/*.md(x)"]
    ArtRoute["pages/art/[slug].astro"]
    CodeRoute["pages/code/[slug].astro"]
    LifeRoute["pages/life/[slug].astro"]
    PhotoRoute["pages/photography/[slug].astro"]
    Utils["utils/posts.ts"]
    Card["components/PostCard.astro"]

    Config --> ArtFiles
    Config --> CodeFiles
    Config --> LifeFiles
    Config --> PhotoFiles
    ArtFiles --> ArtRoute
    CodeFiles --> CodeRoute
    LifeFiles --> LifeRoute
    PhotoFiles --> PhotoRoute
    Utils --> ArtRoute
    Utils --> CodeRoute
    Utils --> LifeRoute
    Utils --> PhotoRoute
    ArtRoute --> Card
    CodeRoute --> Card
    LifeRoute --> Card
    PhotoRoute --> Card
```

**Diagram sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [art/[slug].astro:1-41](file://src/pages/art/[slug].astro#L1-L41)
- [code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [life/[slug].astro:1-41](file://src/pages/life/[slug].astro#L1-L41)
- [photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)

**Section sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

## Performance Considerations
- Eager-loading .sr.mdx companions is scoped per section via import.meta.glob patterns; this keeps the build’s resource graph predictable and avoids pulling entire trees into memory unnecessarily.
- filterSrCompanions performs a single pass per collection to remove .sr duplicates, avoiding redundant route generation.
- Schema validation is executed during build; malformed frontmatter fails fast, reducing wasted build steps on invalid content.

## Troubleshooting Guide
Common issues and resolutions:
- Missing required fields (e.g., title, date, excerpt) cause a Zod validation failure and a build error pointing to the offending file. Fix by completing the frontmatter.
- Incorrect types (e.g., non-URL for a repo, non-array for tags/tools/tech) result in schema errors. Align with the declared schema fields.
- Unexpected behavior from .sr.mdx:
  - If a translation sibling exists and its base sibling also exists, filterSrCompanions prevents duplicate routes; ensure naming pairs are correct.
  - If only a .sr.mdx file exists without a base counterpart, that file’s id becomes the canonical route. This may be intentional but requires consistent slugs.
- Draft posts not appearing in production: drafts are intentionally excluded in getStaticPaths; set draft to false to publish.

## Conclusion
The content system enforces a clean contract:
- Folders hold MDX material with explicit schemas.
- Dynamic routes transform validated entries into static pages.
- Bilingual support piggybacks via eager-loading and id-based lookups without duplicating route outputs.
Adding a new collection is a mechanical process requiring coordination among the content folder, schema registration, and a matching dynamic route—ensuring predictable behavior and maintainability.