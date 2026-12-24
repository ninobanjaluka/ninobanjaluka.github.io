# Draft, Pin & Cover Image Workflow

<cite>
**Referenced Files in This Document**
- [content.config.ts](file://src/content.config.ts)
- [index.astro](file://src/pages/index.astro)
- [photography/index.astro](file://src/pages/photography/index.astro)
- [code/index.astro](file://src/pages/code/index.astro)
- [life/index.astro](file://src/pages/life/index.astro)
- [art/index.astro](file://src/pages/art/index.astro)
- [art/[slug].astro](file://src/pages/art/[slug].astro)
- [tags/[tag].astro](file://src/pages/tags/[tag].astro)
- [rss.xml.js](file://src/pages/rss.xml.js)
- [PostCard.astro](file://src/components/PostCard.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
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
10. [Appendices](#appendices)

## Introduction
This document explains the editorial workflow behind three frontmatter flags that control how posts appear across this portfolio and blog:

- `draft`: excludes a post from every public listing and RSS feed while keeping it available for local preview.
- `pinned`: promotes a post above others in listings and adds a visual pinned section with a divider.
- `coverImage`: renders an optional full-width hero image on individual post pages.

The documentation describes where each flag is validated, how each page consumes it, and exactly what happens at build time. It concludes with practical authoring steps and a troubleshooting guide for common mistakes.

[No sources needed since this section provides conceptual orientation]

## Project Structure
The editorial workflow touches four layers:

- Content schema validation lives under content configuration.
- Listing pages filter by draft and sort by pinned date.
- Route generators publish only non-draft entries.
- Rendering components accept pinning and cover data and adjust layout accordingly.

```mermaid
graph TB
    A["Content schema<br/>baseSchema"] --> B["Listing pages<br/>getCollection filters"]
    C["Route pages<br/>getStaticPaths"] --> B
    D["RSS generator"] --> B
    B --> E["PostCard rendering<br/>pinned + layout class"]
    C --> F["PostLayout rendering<br/>coverImage hero"]
    G["Posts utility<br/>filterSrCompanions"] --> B
    G --> C
    G --> D
```

**Diagram sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [index.astro:1-45](file://src/pages/index.astro#L1-L45)
- [art/[slug].astro:1-20](file://src/pages/art/[slug].astro#L1-L20)
- [tags/[tag].astro:1-35](file://src/pages/tags/[tag].astro#L1-L35)
- [rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [PostCard.astro:1-40](file://src/components/PostCard.astro#L1-L40)
- [PostLayout.astro:1-80](file://src/layouts/PostLayout.astro#L1-L80)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

**Section sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [index.astro:1-45](file://src/pages/index.astro#L1-L45)
- [PostCard.astro:1-40](file://src/components/PostCard.astro#L1-L40)
- [PostLayout.astro:1-80](file://src/layouts/PostLayout.astro#L1-L80)

## Core Components
The workflow is defined by three schema fields and three consumption points.

| Field | Type | Default | Purpose |
|---|---|---:|---|
| `draft` | Optional boolean | `false` | Excludes posts from public listings and RSS feeds. |
| `pinned` | Optional boolean | `false` | Surfaces posts first and applies pinned card styling. |
| `coverImage` | Optional string | none | Renders a post-hero image on the detail page. |

These fields originate in the shared base schema. Collection-specific schemas can redefine or extend behavior. For example, photography and code collections redefine `coverImage` as an optional string alongside collection-specific metadata.

**Section sources**
- [content.config.ts:1-20](file://src/content.config.ts#L1-L20)
- [content.config.ts:22-40](file://src/content.config.ts#L22-L40)

### Draft Filtering
Every public listing calls `getCollection` with a filter that requires `data.draft` to be falsy. The homepage collects all four sections, maps each entry into a record carrying `section` and `href`, then filters, sorts, and slices. Section index pages perform the same per-section query. Route pages generate static paths using the identical draft exclusion. The RSS generator uses the same pattern and returns only non-draft entries sorted strictly by date.

| Page | Filter | Notes |
|---|---|---|
| Homepage | All four collections with `!data.draft` | Combined, pinned-first, reverse-date, top 6 |
| Photography index | `photography` collection with `!data.draft` | Pinned-first, reverse-date |
| Code index | `code` collection with `!data.draft` | Pinned-first, reverse-date |
| Life index | `life` collection with `!data.draft` | Pinned-first, reverse-date |
| Art index | `art` collection with `!data.draft` | Pinned-first, reverse-date |
| Tag routes | All collections without draft filter; `draft` removed later | Drafts are filtered after path discovery |
| RSS | All four collections with `!data.draft` | Pure reverse-date order |
| Detail routes | Used only inside `getStaticPaths` | Draft exclusion ensures only published posts receive URLs |

**Section sources**
- [index.astro:1-45](file://src/pages/index.astro#L1-L45)
- [photography/index.astro:1-20](file://src/pages/photography/index.astro#L1-L20)
- [code/index.astro:1-20](file://src/pages/code/index.astro#L1-L20)
- [life/index.astro:1-20](file://src/pages/life/index.astro#L1-L20)
- [art/index.astro:1-20](file://src/pages/art/index.astro#L1-L20)
- [art/[slug].astro:1-20](file://src/pages/art/[slug].astro#L1-L20)
- [tags/[tag].astro:1-35](file://src/pages/tags/[tag].astro#L1-L35)
- [rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

### Pin Sort Logic
The sort function compares two records as follows:

1. If the left post is pinned and the right post is not, the left post wins.
2. If the right post is pinned and the left post is not, the right post wins.
3. Otherwise, the newer date comes first.

```mermaid
flowchart TD
    Start(["Sort comparison"]) --> LeftPinned{"Left pinned?"}
    LeftPinned -->|Yes| RightPinned{"Right pinned?"}
    RightPinned -->|No| ReturnLeft["Return -1<br/>left first"]
    RightPinned -->|Yes| CompareDate["Compare dates descending"]
    LeftPinned -->|No| RightPinnedCheck{"Right pinned?"}
    RightPinnedCheck -->|Yes| ReturnRight["Return 1<br/>right first"]
    RightPinnedCheck -->|No| CompareDate
    CompareDate --> End(["Result returned"])
```

**Diagram sources**
- [index.astro:28-37](file://src/pages/index.astro#L28-L37)
- [photography/index.astro:9-16](file://src/pages/photography/index.astro#L9-L16)
- [code/index.astro:9-16](file://src/pages/code/index.astro#L9-L16)
- [life/index.astro:9-16](file://src/pages/life/index.astro#L9-L16)
- [art/index.astro:9-16](file://src/pages/art/index.astro#L9-L16)
- [tags/[tag].astro:37-48](file://src/pages/tags/[tag].astro#L37-L48)

### Homepage Slice Size
After combining, sorting, and filtering out draft entries, the homepage keeps only the first six entries. This is intentional hero placement: pins rise to the top regardless of position, and the next most recent posts fill the remaining slots up to six.

**Section sources**
- [index.astro:1-45](file://src/pages/index.astro#L1-L45)

## Architecture Overview
The editorial pipeline begins with content validation, proceeds through filtered collection queries, passes normalized route records through sort logic, and ends at a card component that renders either a normal or pinned card.

```mermaid
sequenceDiagram
    participant Author as "Author"
    participant Schema as "Content schema"
    participant Pages as "Astro pages"
    participant PostsUtil as "Posts utility"
    participant Card as "PostCard"
    participant Layout as "PostLayout"

    Author->>Schema: Frontmatter including draft, pinned, coverImage
    Schema-->>Pages: Validated post metadata
    Pages->>Pages: getCollection with draft exclusion
    Pages->>PostsUtil: Optional companion filtering
    PostsUtil-->>Pages: Filtered posts
    Pages->>Pages: Pin-first, reverse-date sort
    Pages->>Card: Record with title, date, excerpt, href, section, pinned
    Card-->>Author: Normal card or pinned card with divider
    Pages->>Layout: Detail props including coverImage
    Layout-->>Author: Post page with optional hero image
```

**Diagram sources**
- [content.config.ts:1-20](file://src/content.config.ts#L1-L20)
- [index.astro:1-45](file://src/pages/index.astro#L1-L45)
- [PostCard.astro:1-40](file://src/components/PostCard.astro#L1-L40)
- [PostLayout.astro:1-100](file://src/layouts/PostLayout.astro#L1-L100)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

## Detailed Component Analysis

### Draft Flag Implementation
Draft status is stored as an optional boolean defaulting to `false`. The frontend does not rely solely on the default: every public query explicitly requests `!data.draft`. Therefore:

- A new post without the flag is treated as published.
- A post with `draft: true` never appears in any listing, tag, or RSS feed.
- The build remains fast because Astro skips mapping unpublished details during route generation.

```mermaid
flowchart TD
    Write["Write frontmatter"] --> HasDraft{"draft set to true?"}
    HasDraft -->|No| Query["Query with !data.draft"]
    HasDraft -->|Yes| Exclude["Post excluded from query"]
    Query --> Include["Post included in list/route/RSS"]
    Exclude --> LocalOnly["Post visible locally but not publicly"]
    Include --> Public["Post visible publicly"]
```

**Diagram sources**
- [content.config.ts:6-10](file://src/content.config.ts#L6-L10)
- [index.astro:6-24](file://src/pages/index.astro#L6-L24)
- [art/[slug].astro:9-16](file://src/pages/art/[slug].astro#L9-L16)
- [tags/[tag].astro:15-31](file://src/pages/tags/[tag].astro#L15-L31)
- [rss.xml.js:5-13](file://src/pages/rss.xml.js#L5-L13)

**Section sources**
- [content.config.ts:6-10](file://src/content.config.ts#L6-L10)
- [index.astro:6-24](file://src/pages/index.astro#L6-L24)
- [art/[slug].astro:9-16](file://src/pages/art/[slug].astro#L9-L16)
- [rss.xml.js:5-13](file://src/pages/rss.xml.js#L5-L13)

### Pin Flag Implementation
Pinning works in three phases:

1. **Query phase**: Pins are kept like any other published post.
2. **Sort phase**: Pinned posts always compare before unpinned posts.
3. **Render phase**: `PostCard` reads the `pinned` prop and switches between normal and pinned rendering.

```mermaid
classDiagram
    class PostData {
        +string title
        +Date date
        +string excerpt
        +boolean pinned
        +string tags
    }
    class PostCard {
        +string title
        +Date date
        +string excerpt
        +string href
        +string section
        +boolean pinned
        +render()
    }
    class HomeListing {
        +getCollection()
        +sortPinnedThenDate()
        +sliceToSix()
        +mapToListRecord()
    }
    class SectionListing {
        +getCollection()
        +sortPinnedThenDate()
        +mapToListRecord()
    }
    class TagsPage {
        +getAllTags()
        +filterByTag()
        +sortPinnedThenDate()
    }
    HomeListing --> PostData : "reads pinned and date"
    SectionListing --> PostData : "reads pinned and date"
    TagsPage --> PostData : "reads pinned and date"
    HomeListing --> PostCard : "passes pinned"
    SectionListing --> PostCard : "passes pinned"
    PostCard --> PostData : "pinned affects layout"
```

**Diagram sources**
- [index.astro:28-37](file://src/pages/index.astro#L28-L37)
- [PostCard.astro:1-40](file://src/components/PostCard.astro#L1-L40)
- [tags/[tag].astro:37-48](file://src/pages/tags/[tag].astro#L37-L48)

#### How PostCard Handles Pinned State
`PostCard` accepts an optional `pinned` boolean. When truthy, it renders a preceding divider labeled “pinned”, applies a more prominent card title size, and attaches a pinned card class to the link element. When false, it renders a standard card row.

Important note: the divider is inserted immediately before the current card when the current card is pinned. Because the surrounding lists place pinned cards first, the divider visually separates promoted work from earlier items.

**Section sources**
- [PostCard.astro:1-40](file://src/components/PostCard.astro#L1-L40)

#### Pinned Cards in Each Section
Every section index applies the same pinned-first, reverse-date sort and passes `post.data.pinned` directly to the card. This ensures consistent behavior whether pinned material lives in photography, code, life, or art.

**Section sources**
- [index.astro:28-37](file://src/pages/index.astro#L28-L37)
- [photography/index.astro:9-16](file://src/pages/photography/index.astro#L9-L16)
- [code/index.astro:9-16](file://src/pages/code/index.astro#L9-L16)
- [life/index.astro:9-16](file://src/pages/life/index.astro#L9-L16)
- [art/index.astro:9-16](file://src/pages/art/index.astro#L9-L16)

### Cover Image Implementation
`coverImage` is declared once in the base schema and re-declared as an optional string in both photography and code collections. It is used only in the detail layout, not in listing cards.

The flow is:

1. The author writes `coverImage` as a relative or site-relative string in frontmatter.
2. The route page forwards `coverImage` into the post layout.
3. The layout conditionally renders a hero image container above the article body.
4. The layout also composes structured data with the resolved image URL.

If no `coverImage` is present, the layout falls back to a default site image in its structured data construction. The card component itself does not display `coverImage`; the hero belongs to the single post view.

```mermaid
flowchart TD
    Frontmatter["Frontmatter coverImage"] --> SchemaValidation["Base schema validation"]
    SchemaValidation --> RoutePassing["Detail route forwards coverImage"]
    RoutePassing --> LayoutProps["PostLayout receives coverImage prop"]
    LayoutProps --> HasCover{"Has coverImage?"}
    HasCover -->|Yes| HeroNode["Render hero image"]
    HasCover -->|No| BodyOnly["Render article without hero"]
    HeroNode --> StructuredData["Compose Open Graph and JSON-LD image URL"]
    BodyOnly --> StructuredData
```

**Diagram sources**
- [content.config.ts:6-12](file://src/content.config.ts#L6-L12)
- [content.config.ts:22-34](file://src/content.config.ts#L22-L34)
- [art/[slug].astro:22-41](file://src/pages/art/[slug].astro#L22-L41)
- [PostLayout.astro:26-50](file://src/layouts/PostLayout.astro#L26-L50)
- [PostLayout.astro:52-100](file://src/layouts/PostLayout.astro#L52-L100)

**Section sources**
- [content.config.ts:6-12](file://src/content.config.ts#L6-L12)
- [art/[slug].astro:22-41](file://src/pages/art/[slug].astro#L22-L41)
- [PostLayout.astro:26-50](file://src/layouts/PostLayout.astro#L26-L50)
- [PostLayout.astro:52-100](file://src/layouts/PostLayout.astro#L52-L100)

### Mapped Route Record
The homepage builds a flat record array containing the raw collection post plus `section` and `href`. Sorting runs over the combined array, so pinned and recent posts are interleaved correctly across categories. After slicing to six, each item is mapped into `PostCard` props.

The table below summarizes the generated values.

| Source collection | Computed `section` | Computed `href` |
|---|---|---|
| Photography | `photography` | `/photography/{id}` |
| Code | `code` | `/code/{id}` |
| Art | `art` | `/art/{id}` |
| Life | `life` | `/life/{id}` |

**Section sources**
- [index.astro:6-45](file://src/pages/index.astro#L6-L45)

### Language Companion Filtering
The shared posts utility removes duplicate language companions based on file identifiers. This utility is applied consistently across listing pages, tag routes, and the RSS generator. It should not confuse draft handling: draft filtering still occurs separately through explicit `!data.draft` checks.

**Section sources**
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [index.astro:6-24](file://src/pages/index.astro#L6-L24)
- [tags/[tag].astro:15-31](file://src/pages/tags/[tag].astro#L15-L31)
- [rss.xml.js:5-13](file://src/pages/rss.xml.js#L5-L13)

## Dependency Analysis
The workflow depends on predictable ordering between validation, querying, sorting, and rendering.

```mermaid
graph LR
    Schema["content.config.ts<br/>baseSchema"] --> Listings["Listings<br/>getCollection"]
    RoutePages["Route pages<br/>getStaticPaths"] --> Listings
    Listings --> Sort["Pinned-first reverse-date sort"]
    Sort --> Slices["Homepage slice to 6"]
    Sort --> Cards["PostCard<br/>pinned branch"]
    RoutePages --> Layout["PostLayout<br/>coverImage branch"]
    Util["posts.ts<br/>filterSrCompanions"] --> Listings
    Util --> RoutePages
    Util --> Rss["rss.xml.js"]
```

**Diagram sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [index.astro:6-45](file://src/pages/index.astro#L6-L45)
- [PostCard.astro:1-40](file://src/components/PostCard.astro#L1-L40)
- [PostLayout.astro:26-100](file://src/layouts/PostLayout.astro#L26-L100)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

## Performance Considerations
- Draft filtering reduces output surface area because Astro only generates routes for published content.
- Sorting is small-array comparison and operates at build time, so runtime cost is negligible.
- The homepage slice limits DOM nodes to six entries instead of rendering the entire post history.
- The tags page builds tag paths across all four collections, but filtering happens at build time, so live pages remain lightweight.
- Cover images are resolved into absolute URLs only for structured data and the hero node, avoiding repeated expensive resolution loops.

## Troubleshooting Guide

### Post builds locally but does not appear on the live site because draft was left on
A post containing `draft: true` is intentionally filtered out by every public collection query. Check each relevant query pattern, especially `getCollection("...")` calls that include `({ data }) => !data.draft`.

Common verification steps:

1. Search for the post filename under each affected collection.
2. Confirm the frontmatter contains `draft: true`.
3. Remove the line entirely or change it to `false`.
4. Rebuild and check the homepage, section, tag, and RSS outputs.

**Section sources**
- [index.astro:6-24](file://src/pages/index.astro#L6-L24)
- [photography/index.astro:7-10](file://src/pages/photography/index.astro#L7-L10)
- [code/index.astro:7-10](file://src/pages/code/index.astro#L7-L10)
- [life/index.astro:7-10](file://src/pages/life/index.astro#L7-L10)
- [art/index.astro:7-10](file://src/pages/art/index.astro#L7-L10)
- [tags/[tag].astro:15-31](file://src/pages/tags/[tag].astro#L15-L31)
- [rss.xml.js:5-13](file://src/pages/rss.xml.js#L5-L13)

### Post does not appear first despite being pinned due to incorrect array syntax in tags or a YAML quoting issue on coverImage
Pinning depends on correct YAML parsing of two unrelated fields. Confusion between them frequently produces misleading symptoms.

For tags:

- Tags must be a valid YAML array or scalar depending on intended use.
- In `tags/[tag].astro`, the route computes tag values using `flatMap` over `p.data.tags` and defaults to an empty array when the value is missing.
- A malformed `tags` array causes `includes` comparisons or `flatMap` iteration to fail or yield unexpected results.
- Avoid quotes around numeric-looking tags unless they should remain strings.
- Validate the array structure in frontmatter.

For `coverImage`:

- A misplaced comma or unquoted value containing spaces or colons can break YAML parsing.
- Even if YAML parses, an invalid image reference will render a broken hero rather than affect pinning.
- Always confirm `coverImage` is a string path that resolves under the site base or project assets.
- If the image has a trailing slash or double segment, resolve it carefully.

Note: neither problem changes pinned sorting. They affect tag routing or hero display independently.

**Section sources**
- [tags/[tag].astro:27-31](file://src/pages/tags/[tag].astro#L27-L31)
- [content.config.ts:6-12](file://src/content.config.ts#L6-L12)
- [PostLayout.astro:52-80](file://src/layouts/PostLayout.astro#L52-L80)

### Mismatched tags break the tags archive route
Tag routes compute their slug from the union of every post’s `tags` array. A mismatch manifests as one of these behaviors:

- No route exists for a manually typed tag because the string does not match any post tag.
- A typo creates an accidental orphan tag route pointing to zero posts.
- Case differences, whitespace, extra hyphens, or nested arrays produce multiple unintended routes.

Recommended fix:

1. Choose stable canonical tag strings.
2. Use lowercased tags when possible.
3. Trim and normalize whitespace.
4. Verify `data.tags` is either omitted or a flat array of strings.
5. Confirm the exact tag spelling in frontmatter matches the target route slug.
6. Regenerate routes and open the expected `/#tag` path.

Because `tags/[tag].astro` performs its own draft filtering after gathering posts, mismatched tags cannot expose draft posts, but they can still create empty tag pages.

**Section sources**
- [tags/[tag].astro:15-31](file://src/pages/tags/[tag].astro#L15-L31)
- [tags/[tag].astro:24-31](file://src/pages/tags/[tag].astro#L24-L31)

## Conclusion
This workflow treats drafts as developer-only state, uses a clear two-stage pin strategy, and confines cover images to post detail views. Every public surface enforces draft exclusion explicitly, so removing `draft` is the reliable publish action. Pinned posts rise first, followed by recency. Authors should treat the workflow as a simple progression: write with `draft: true`, remove it to publish, and apply `pinned: true` only when a post deserves prominent placement. Keep `tags` consistent, keep `coverImage` quoted when necessary, and verify behavior against the homepage, each section index, the tag page, and the RSS feed.

[No sources needed since this section summarizes findings]

## Appendices

### Step-by-Step Authoring Flow
1. Create a new post under the appropriate content folder.
2. Add required frontmatter: `title`, `date`, and `excerpt`.
3. Add `tags` when the post should participate in tagging.
4. While writing, add `draft: true` so no public route is created and no listing includes it.
5. Preview locally with the development server to test layout and links.
6. Remove the `draft` line or set it to `false` when the post is ready.
7. Add `coverImage` only if the post should show a hero image.
8. Rebuild and verify:
   - The post appears in its section.
   - The post appears on the homepage if it fits within the top six after pinning.
   - The post does not appear in RSS unless it is published.
   - Tag routes contain the post when applicable.
9. Add `pinned: true` when the post should be featured above older content.
10. Rebuild and confirm the pinned divider appears above the promoted card.

**Section sources**
- [content.config.ts:1-20](file://src/content.config.ts#L1-L20)
- [index.astro:6-45](file://src/pages/index.astro#L6-L45)
- [art/index.astro:7-44](file://src/pages/art/index.astro#L7-L44)
- [PostCard.astro:1-40](file://src/components/PostCard.astro#L1-L40)