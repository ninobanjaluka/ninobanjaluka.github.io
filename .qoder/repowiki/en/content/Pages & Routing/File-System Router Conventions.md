# File-System Router Conventions

<cite>
**Referenced Files in This Document**
- [astro.config.mjs](file://astro.config.mjs)
- [src/content.config.ts](file://src/content.config.ts)
- [src/pages/index.astro](file://src/pages/index.astro)
- [src/pages/about/index.astro](file://src/pages/about/index.astro)
- [src/pages/dashboard.astro](file://src/pages/dashboard.astro)
- [src/pages/photography/index.astro](file://src/pages/photography/index.astro)
- [src/pages/photography/[slug].astro](file://src/pages/photography/[slug].astro)
- [src/pages/code/[slug].astro](file://src/pages/code/[slug].astro)
- [src/pages/tags/[tag].astro](file://src/pages/tags/[tag].astro)
- [src/layouts/BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [src/layouts/PostLayout.astro](file://src/layouts/PostLayout.astro)
- [src/utils/posts.ts](file://src/utils/posts.ts)
- [src/components/PostCard.astro](file://src/components/PostCard.astro)
</cite>

## Table of Contents
1. Introduction
2. Project Structure
3. Core Components
4. Architecture Overview
5. Detailed Component Analysis
6. Dependency Analysis
7. Performance Considerations
8. Troubleshooting Guide
9. Conclusion

## Introduction

Astro's file-system router maps files directly to URLs, which makes noni-portfolio fast to reason about and easy to extend. Every file under `src/pages` becomes part of the route graph at build time. The repository uses this behavior for three kinds of routes:

| Route category | Example path | Resolved URL |
|---|---|---|
| Root page | `src/pages/index.astro` | `/` |
| Static section index | `src/pages/photography/index.astro` | `/photography` |
| Static nested page | `src/pages/about/index.astro` | `/about` |
| Dynamic section post | `src/pages/photography/[slug].astro` | `/photography/<post-id>` |
| Tag collection | `src/pages/tags/[tag].astro` | `/tags/<tag-name>` |
| Flat top-level page | `src/pages/dashboard.astro` | `/dashboard` |

The portfolio is configured with trailing slash behavior disabled, so all generated URLs use a *no-trailing-slash* format such as `/photography/some-post`. There are no manual route registration entries; instead, Astro reads the directory tree and infers paths during static generation.

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/pages/index.astro:1-20](file://src/pages/index.astro#L1-L20)

## Project Structure

The routing surface lives primarily in `src/pages`, while layout reuse, content configuration, and shared filtering logic provide supporting infrastructure.

```mermaid
graph TB
    Pages["Pages Router<br/>src/pages"]
    Layouts["Layout Layer<br/>src/layouts"]
    Content["Content Collections<br/>src/content/*"]
    Config["Collection Configuration<br/>src/content.config.ts"]
    Utils["Shared Utilities<br/>src/utils"]
    Components["Reusable UI<br/>src/components"]

    Pages --> Layouts
    Pages --> Content
    Pages --> Utils
    Layouts --> BaseLayout["BaseLayout.astro"]
    Layouts --> PostLayout["PostLayout.astro"]
    Content --> Config
    Pages --> Components
```

The relevant pages follow a clear structure:

- Root entry point at `src/pages/index.astro`.
- Section roots require an explicit `index.astro`, for example `src/pages/photography/index.astro` or `src/pages/code/index.astro`.
- Each content section has both a list page and a dynamic `[slug]` route.
- A dedicated tag index lives at `src/pages/tags/[tag].astro`.
- Top-level flat routes such as `src/pages/dashboard.astro` resolve directly to `/dashboard`.

**Diagram sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/pages/index.astro:1-20](file://src/pages/index.astro#L1-L20)
- [src/pages/photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/pages/tags/[tag].astro:1-148](file://src/pages/tags/[tag].astro#L1-L148)
- [src/pages/about/index.astro:1-148](file://src/pages/about/index.astro#L1-L148)
- [src/pages/dashboard.astro:1-139](file://src/pages/dashboard.astro#L1-L139)

**Section sources**
- [src/pages/index.astro:1-20](file://src/pages/index.astro#L1-L20)
- [src/pages/about/index.astro:1-20](file://src/pages/about/index.astro#L1-L20)
- [src/pages/dashboard.astro:1-10](file://src/pages/dashboard.astro#L1-L10)
- [src/pages/photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/pages/tags/[tag].astro:1-40](file://src/pages/tags/[tag].astro#L1-L40)

## Core Components

### Routing Entry Points

`src/pages/index.astro` renders the homepage and composes content from multiple content collections. It does not define custom routes; it imports layouts, components, and content helpers to display recent posts.

Static section roots must declare their own `index.astro`:

- `src/pages/photography/index.astro` builds a list page.
- `src/pages/code/index.astro` would serve its equivalent list.
- `src/pages/art/index.astro` provides art section navigation.
- `src/pages/life/index.astro` lists life entries.

The root slug pattern is applied through dynamic children, not through the root file.

**Section sources**
- [src/pages/index.astro:1-20](file://src/pages/index.astro#L1-L20)
- [src/pages/photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)

### Dynamic Slug Routes

A square-bracket filename declares a dynamic segment. For example:

- `src/pages/photography/[slug].astro` generates one route per eligible photography post.
- `src/pages/code/[slug].astro` generates one route per eligible code post.
- `src/pages/tags/[tag].astro` generates one route per unique tag across all sections.

Dynamic routes export a static paths function that supplies params and props at build time. Astro then serializes each combination into a concrete URL. The current implementation derives parameter values from collection IDs and post metadata rather than scanning filesystem filenames manually.

**Section sources**
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/tags/[tag].astro:1-40](file://src/pages/tags/[tag].astro#L1-L40)

### Layout Hierarchy

`BaseLayout.astro` supplies the global HTML shell, structured data, navigation state, Open Graph metadata, and social card information. All visible pages import this layout directly.

`PostLayout.astro` extends base layout behavior with article-specific concerns, including section labels, date rendering, cover images, stack details, breadcrumbs, and multilingual Serbian support slots.

```mermaid
classDiagram
    class BaseLayout {
        +title string
        +description string
        +image string
        +type string
        +jsonLd Record
    }

    class PostLayout {
        +title string
        +date Date
        +excerpt string
        +section string
        +tags string[]
        +camera string
        +location string
        +tech string[]
        +repo string
        +medium string
        +tools string[]
        +SrContent any
        +srExcerpt string
        +srTitle string
    }

    PostLayout --> BaseLayout : "wraps"
```

**Diagram sources**
- [src/layouts/BaseLayout.astro:1-20](file://src/layouts/BaseLayout.astro#L1-L20)
- [src/layouts/PostLayout.astro:1-60](file://src/layouts/PostLayout.astro#L1-L60)

**Section sources**
- [src/layouts/BaseLayout.astro:1-40](file://src/layouts/BaseLayout.astro#L1-L40)
- [src/layouts/PostLayout.astro:1-60](file://src/layouts/PostLayout.astro#L1-L60)

### Shared Filtering Utility

`filterSrCompanions` removes duplicate companion entries when English and Serbian Markdown variants share a base ID. The utility normalizes an entry identifier by removing an optional `.sr` suffix before checking whether a base form already exists.

This keeps lists like homepages, index pages, and tag indexes deterministic instead of listing both language companions.

```mermaid
flowchart TD
    Start["Receive collection posts"]
    Normalize["Normalize post.id by stripping optional .sr suffix"]
    BuildSet["Build set of normalized ids"]
    Filter{"Is normalized id unchanged<br/>or absent from set?"}
    Keep["Keep post"]
    Drop["Drop companion post"]
    Result["Return filtered array"]

    Start --> Normalize
    Normalize --> BuildSet
    BuildSet --> Filter
    Filter -->|"True"| Keep
    Filter -->|"False"| Drop
    Keep --> Result
    Drop --> Result
```

**Diagram sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

## Architecture Overview

The router architecture separates routing, layout, content schema, and presentation.

```mermaid
graph TB
    Browser["Browser Request"]
    AstroRouter["Astro File-System Router"]
    PageRoutes["Page Files<br/>src/pages/*"]
    Layouts["Layouts<br/>BaseLayout, PostLayout"]
    Collections["Astro Content Collections"]
    CollectionConfig["content.config.ts"]
    PostsUtils["filterSrCompanions"]
    GeneratedOutput["Static HTML Pages"]

    Browser --> AstroRouter
    AstroRouter --> PageRoutes
    PageRoutes --> Layouts
    PageRoutes --> Collections
    Collections --> CollectionConfig
    PageRoutes --> PostsUtils
    PageRoutes --> GeneratedOutput
```

Key architectural points:

- File paths define routes without a separate routing table.
- Dynamic parameters come from exported static path generators.
- Global presentation is centralized in `BaseLayout.astro`.
- Article pages depend on `PostLayout.astro`.
- Content collections are declared in `src/content.config.ts`.
- Language companion deduplication goes through `filterSrCompanions`.

**Diagram sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/layouts/BaseLayout.astro:1-20](file://src/layouts/BaseLayout.astro#L1-L20)
- [src/layouts/PostLayout.astro:1-40](file://src/layouts/PostLayout.astro#L1-L40)

## Detailed Component Analysis

### Static Route Mapping

Astro maps these structural conventions to URLs:

| File convention | Generated URL | Notes |
|---|---|---|
| `src/pages/index.astro` | `/` | Default page |
| `src/pages/about/index.astro` | `/about` | Requires `index.astro` as entrypoint |
| `src/pages/photography/index.astro` | `/photography` | Section list |
| `src/pages/photography/[slug].astro` | `/photography/<id>` | One built route per eligible post |
| `src/pages/tags/[tag].astro` | `/tags/<tag>` | One built route per discovered tag |
| `src/pages/dashboard.astro` | `/dashboard` | Top-level flat route |

The project also includes an RSS route (`src/pages/rss.xml.js`) and a 404 fallback (`src/pages/404.astro`). Those are additional page-type examples rather than content-driven routes.

**Section sources**
- [src/pages/index.astro:1-20](file://src/pages/index.astro#L1-L20)
- [src/pages/about/index.astro:1-20](file://src/pages/about/index.astro#L1-L20)
- [src/pages/photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)
- [src/pages/dashboard.astro:1-10](file://src/pages/dashboard.astro#L1-L10)

### Dynamic Parameter Generation

Each section's `[slug]` route follows the same pattern:

1. Import the collection API and the section's post layout.
2. Export `getStaticPaths`.
3. Fetch collection entries through `getCollection`.
4. Optionally filter drafts.
5. Map results to `{ params, props }`.
6. Use `post.id` as the slug value.
7. Resolve the Markdown content through `render`.
8. Mount content inside `PostLayout`.

```mermaid
sequenceDiagram
    participant Builder as "Astro Build"
    participant Route as "[slug].astro"
    participant Collection as "astro:content"
    participant Layout as "PostLayout.astro"
    participant Output as "Generated Page"

    Builder->>Route: Evaluate getStaticPaths()
    Route->>Collection: Get collection entries
    Collection-->>Route: Post metadata arrays
    Route->>Route: Deduplicate via filterSrCompanions
    Route-->>Builder: Params and props for each slug
    Builder->>Route: Render resolved route
    Route->>Collection: Render post content
    Route->>Layout: Receive post metadata and content
    Layout-->>Output: Final serialized HTML
```

**Diagram sources**
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/layouts/PostLayout.astro:1-60](file://src/layouts/PostLayout.astro#L1-L60)

**Section sources**
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)

### Tags Route Algorithm

The tags route discovers every tag across four content collections, deduplicates them, and creates one route per tag. It then filters posts by matching tags and sorts pinned entries first before newest.

```mermaid
flowchart TD
    Start["Start tags route"]
    LoadCollections["Load all collections in parallel"]
    Combine["Combine entries and attach section metadata"]
    FilterDrafts{"Remove draft entries"}
    ExtractTags["Extract unique tags"]
    GenerateRoutes["Create params and props for each tag"]
    SortPosts{"Pinned entries<br/>before newest"}
    Render["Render tag list"]

    Start --> LoadCollections
    LoadCollections --> Combine
    Combine --> FilterDrafts
    FilterDrafts --> ExtractTags
    ExtractTags --> GenerateRoutes
    GenerateRoutes --> SortPosts
    SortPosts --> Render
```

**Diagram sources**
- [src/pages/tags/[tag].astro:1-60](file://src/pages/tags/[tag].astro#L1-L60)

**Section sources**
- [src/pages/tags/[tag].astro:1-148](file://src/pages/tags/[tag].astro#L1-L148)

### Trailing Slash Behavior

Trailing slash handling is configured once at the top level rather than per route. The site disables trailing slashes, so generated routes do not add a final slash. This matters for:

- Manual links constructed with template literals.
- Canonical URLs derived from request paths.
- Social sharing and crawler expectations.
- Sitemap output.

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/layouts/BaseLayout.astro:1-40](file://src/layouts/BaseLayout.astro#L1-L40)

### Relationship Between Routes and Layouts

Route files are intentionally thin. They obtain data and forward props to layout components. `BaseLayout.astro` handles universal shell concerns, while `PostLayout.astro` adds post-specific presentation and structured data. The composition chain is therefore:

`[page].astro → BaseLayout.astro → PostLayout.astro → Section-specific metadata`

Presentation-only UI such as `PostCard.astro` remains decoupled from routing logic but is rendered by list pages.

**Section sources**
- [src/pages/photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)
- [src/components/PostCard.astro:1-25](file://src/components/PostCard.astro#L1-L25)
- [src/layouts/PostLayout.astro:1-60](file://src/layouts/PostLayout.astro#L1-L60)

## Dependency Analysis

Routing dependencies form a predictable hierarchy.

```mermaid
graph LR
    IndexPage["src/pages/index.astro"]
    AboutIndex["src/pages/about/index.astro"]
    PhotoIndex["src/pages/photography/index.astro"]
    PhotoSlug["src/pages/photography/[slug].astro"]
    CodeSlug["src/pages/code/[slug].astro"]
    TagSlug["src/pages/tags/[tag].astro"]
    Dashboard["src/pages/dashboard.astro"]

    Base["src/layouts/BaseLayout.astro"]
    Post["src/layouts/PostLayout.astro"]
    PostsUtil["src/utils/posts.ts"]
    PostCard["src/components/PostCard.astro"]

    IndexPage --> Base
    IndexPage --> PostCard
    IndexPage --> PostsUtil

    AboutIndex --> Base
    PhotoIndex --> Base
    PhotoIndex --> PostCard
    PhotoIndex --> PostsUtil

    PhotoSlug --> Post
    PhotoSlug --> PostsUtil

    CodeSlug --> Post
    CodeSlug --> PostsUtil

    TagSlug --> Base
    TagSlug --> PostsUtil

    Dashboard --> Base

    Post --> Base
```

Notable dependency characteristics:

- Every visible page depends on `BaseLayout`.
- Only article routes depend on `PostLayout`.
- Nearly all list and detail pages depend on `filterSrCompanions`.
- List pages additionally depend on `PostCard`.
- Content access flows through the collection configuration rather than direct file system reads.

**Diagram sources**
- [src/pages/index.astro:1-20](file://src/pages/index.astro#L1-L20)
- [src/pages/photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/tags/[tag].astro:1-148](file://src/pages/tags/[tag].astro#L1-L148)
- [src/pages/about/index.astro:1-20](file://src/pages/about/index.astro#L1-L20)
- [src/pages/dashboard.astro:1-10](file://src/pages/dashboard.astro#L1-L10)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/layouts/BaseLayout.astro:1-20](file://src/layouts/BaseLayout.astro#L1-L20)
- [src/layouts/PostLayout.astro:1-40](file://src/layouts/PostLayout.astro#L1-L40)
- [src/components/PostCard.astro:1-25](file://src/components/PostCard.astro#L1-L25)

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/layouts/BaseLayout.astro:1-40](file://src/layouts/BaseLayout.astro#L1-L40)
- [src/layouts/PostLayout.astro:1-60](file://src/layouts/PostLayout.astro#L1-L60)

## Performance Considerations

File-system routing in this project performs well because most work is done at build time:

- **Static path generation** collects collection data once per route generator rather than on every request.
- **Parallel collection loading** occurs in the tags route, avoiding sequential fetch overhead.
- **Deduplicated slugs** prevent duplicate pages from language companions.
- **Explicit draft filtering** reduces generated page count and client payload size.
- **Thin page files** keep route parsing cheap.

Optimization opportunities include:

- Reusing sorted post lists where several pages consume identical collections.
- Limiting slice depth for homepage cards, already present on the root page.
- Avoiding eager locale module resolution unless required by the current route.
- Keeping dynamic queries scoped to the minimal needed collection rather than querying everything on unrelated pages.

[No sources needed since this section provides general guidance based on already analyzed files]

## Troubleshooting Guide

### Missing index.astro Causes 404s on Section Roots

If a section contains only `[slug].astro`, requesting its root folder will not match the intended list route. Astro does not create a default list page automatically. Create `src/pages/{section}/index.astro` to serve the section root. Without it, visitors see either the project’s 404 page or an unhandled response depending on build settings.

Recommended checks:

- Confirm the section directory contains `index.astro`.
- Confirm navigation links target the folder name, not a hidden trailing slash.
- Verify the link format matches `trailingSlash: never`.

**Section sources**
- [src/pages/photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

### Slug Casing Mismatches

Slugs are derived from collection identifiers. Changing a Markdown filename changes the slug, while changing only frontmatter does not. Common mismatches appear when:

- A filename contains uppercase characters.
- A file is renamed after initial creation.
- The English and Serbian companions have different names.
- A link was written manually using a title rather than the actual identifier.

Fix by aligning the filename with the expected ID and ensuring list pages build links from `post.id` rather than human-friendly titles.

**Section sources**
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)

### Filter Logic That Hides Drafts

Every dynamic and list route applies a draft filter. This means setting `draft: true` in frontmatter removes a post from all generated routes and lists. That is correct for development previews, but it can feel surprising if a published markdown file does not appear.

Checklist:

- Remove or set `draft` to `false` in frontmatter.
- Confirm the post exists in the correct `src/content/{section}` folder.
- Confirm `content.config.ts` declares the corresponding collection.
- Ensure the parent section has an `index.astro` if the list page must render.

**Section sources**
- [src/pages/photography/[slug].astro:1-20](file://src/pages/photography/[slug].astro#L1-L20)
- [src/pages/photography/index.astro:1-20](file://src/pages/photography/index.astro#L1-L20)
- [src/pages/tags/[tag].astro:1-40](file://src/pages/tags/[tag].astro#L1-L40)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

### Duplicate Entries from Language Companions

When both an English and Serbian Markdown file exist, `filterSrCompanions` removes one companion so that lists remain unique. If new content appears twice or links break, verify:

- Companion files share the expected base filename.
- `.sr` markers stay immediately before the extension.
- No unrelated files accidentally match the normalization pattern.

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

## Conclusion

Noni-portfolio demonstrates a clean Astro file-system router design:

- Paths map directly to URLs with zero manual registry.
- Static folders handle named sections.
- Square brackets create predictable dynamic routes.
- Index pages are required for every section root.
- Trailing slashes are disabled globally, keeping canonical links consistent.
- Layouts centralize presentation and structured data.
- Shared utility functions keep list and detail views free of duplication.
- Extending the site involves adding Markdown content, declaring a collection, and creating an index plus slug page.

Following these conventions produces maintainable routes and stable URLs while keeping the build process straightforward and predictable.

[No sources needed since this section summarizes without analyzing specific files]