# Directory Architecture Reference

<cite>
**Referenced Files in This Document**
- [astro.config.mjs](file://astro.config.mjs)
- [package.json](file://package.json)
- [.prettierrc](file://.prettierrc)
- [.editorconfig](file://.editorconfig)
- [.npmrc](file://.npmrc)
- [PRODUCT.md](file://PRODUCT.md)
- [README.md](file://README.md)
- [src/content.config.ts](file://src/content.config.ts)
- [src/utils/posts.ts](file://src/utils/posts.ts)
- [src/layouts/BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [src/layouts/PostLayout.astro](file://src/layouts/PostLayout.astro)
- [src/pages/index.astro](file://src/pages/index.astro)
- [src/pages/rss.xml.js](file://src/pages/rss.xml.js)
- [src/components/LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [public/manifest.json](file://public/manifest.json)
- [public/robots.txt](file://public/robots.txt)
- [public/breathe/index.html](file://public/breathe/index.html)
- [public/struja-codemap/index.html](file://public/struja-codemap/index.html)
- [.github/workflows/deploy.yml](file://.github/workflows/deploy.yml)
- [.github/workflows/pr-check.yml](file://.github/workflows/pr-check.yml)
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

This repository is a static personal portfolio and blog published to GitHub Pages with Astro 7. It contains four curated content sections—Photography, Code, Art, and Life—and supports bilingual English–Serbian posts through companion MDX files. The site is authored as Markdown and MDX, validated with Zod schemas, rendered at build time, and distributed as static HTML, RSS, sitemap, PWA manifest, and robots configuration.

Two standalone microsites are hosted alongside the main application under `public/`: a breathing practice interface and a Struja code map visualisation. These files are served directly without compilation.

The architecture separates authoring (`content/`), layout composition (`layouts/`, `components/`), page routing (`pages/`), reusable helpers (`utils/`), collection schemas (`content.config.ts`), root build/runtime metadata (configuration files in the repository root), and GitHub Actions workflows for pull-request validation and production deployment.

## Project Structure

The repository follows Astro’s file-based conventions: directory names under `src/pages/` become URL paths, content folder names mirror navigation labels, and collections are defined centrally rather than per route.

| Area | Responsibility |
|---|---|
| Root configuration | Site identity, integrations, dependencies, formatting, package scripts, npm behavior, and product intent |
| `src/content/` | Author-written MDX divided into photography, code, art, and life; each post may have an `.sr.mdx` Serbian translation |
| `src/content.config.ts` | Central collection definitions and Zod schemas that validate every front-matter field |
| `src/layouts/` | Shared page chrome and post-specific wrappers |
| `src/components/` | Reusable partials such as post cards, language toggle, and structured data |
| `src/pages/` | Dynamic and static routes including index pages for every section, slug-detail pages, tag view, about, dashboard, 404, and generated RSS |
| `src/utils/` | Language-pair filtering helper used by list views and RSS |
| `public/` | Static assets, PWA manifest, robots configuration, and two standalone microsite applications |
| `.github/workflows/` | Pull-request build check and GitHub Pages deployment |

```mermaid
graph TB
    Author["Author writes<br/>MDX with front matter"] --> ContentConfig["Collection definitions<br/>and Zod schemas"]
    ContentConfig --> Validation["Front-matter validation"]
    Validation --> CollectionRuntime["Astro content runtime"]
    CollectionRuntime --> PageRoutes["Section index and slug pages"]
    CollectionRuntime --> RssRoute["rss.xml.js"]
    PageRoutes --> BaseLayout["BaseLayout"]
    PageRoutes --> PostLayout["PostLayout"]
    BaseLayout --> BrowserOutput["Static browser output"]
    PostLayout --> BrowserOutput
    RssRoute --> BrowserOutput
    BuildTooling["Astro build process"] --> BrowserOutput
    StandaloneApps["Standalone microsites"] --> BrowserOutput
```

**Diagram sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/index.astro:1-200](file://src/pages/index.astro#L1-L200)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)

### Top-level Files

| File | Role |
|---|---|
| `astro.config.mjs` | Declares the site URL, removes trailing slashes, enables MDX and sitemap integration, and configures Shiki syntax highlighting |
| `package.json` | Defines module type, build scripts, Astro dependencies, and the Prettier development dependency |
| `.prettierrc` | Formatter settings applied to source content |
| `.editorconfig` | Editor-wide indentation, encoding, and whitespace defaults |
| `.npmrc` | npm behaviour used during install and CI |
| `PRODUCT.md` | Product positioning, audience, parity promise, capabilities, and constraints |
| `README.md` | Public project description, live link, and copyright notice |

The build uses `@astrojs/mdx` to render posts, `@astrojs/sitemap` for discovery, and `@astrojs/rss` for feed generation. `github-slugger` provides stable slug generation for dynamic detail pages. Development is driven by `dev`, `build`, `preview`, and `format` scripts.

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [package.json:1-21](file://package.json#L1-L21)
- [PRODUCT.md:1-60](file://PRODUCT.md#L1-L60)
- [README.md:1-36](file://README.md#L1-L36)

### Content Directory

`src/content/` groups MDX by domain rather than by route depth. Each domain corresponds to one navigation label and one pair of Astro routes. Photography and Life share optional `camera` and `location` fields. Code adds optional `tech` and `repo`. Art adds `medium` and `tools`. All collections inherit the shared title, date, excerpt, tags, draft status, pinned status, and cover image metadata.

A naming convention pairs translations: a file such as `flow-fields.mdx` has a Serbian counterpart named `flow-fields.sr.mdx`. The `.sr.` marker identifies translation companions and is filtered out when constructing URLs or comparing posts.

| Collection | Optional Fields | Navigation Label |
|---|---|---|
| photography | camera, location | Photography |
| code | tech, repo | Code |
| life | camera, location | Life |
| art | medium, tools | Art |

The `photography/styles/global.css` asset supports photography-specific styling imported by the base layout.

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [PRODUCT.md:25-60](file://PRODUCT.md#L25-L60)

### Layouts and Components

`BaseLayout` owns shared `<html>` and `<head>` structure, navigation, footer, Open Graph, Twitter Card, canonical URLs, hreflang entries, structured data wrapper, and client-side language persistence. `PostLayout` composes `BaseLayout`, maps section identifiers to labels and URLs, formats publication dates, and renders section-specific metadata such as camera, location, technology stack, or repository link.

Components include a post card renderer for list grids, a client-side language toggle, and a structured-data component consumed by layout props.

```mermaid
classDiagram
    class BaseLayout {
        +string title
        +string description
        +string image
        +string type
        +jsonLd[] jsonLd
        +renderHead()
        +renderNavigation()
        +renderFooter()
    }

    class PostLayout {
        +string title
        +Date date
        +string excerpt
        +string section
        +string[] tags
        +string camera
        +string location
        +string[] tech
        +string repo
        +string medium
        +string[] tools
        +any SrContent
        +string srExcerpt
        +string srTitle
        +wrap(BaseLayout)
    }

    class LanguageToggle {
        +boolean hasTranslation
        +render()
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

    PostLayout --> BaseLayout : "wraps"
    BaseLayout --> LanguageToggle : "uses"
    BaseLayout --> StructuredData : "uses"
    IndexRoute : "renders" --> PostCard : "uses"
```

**Diagram sources**
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)

**Section sources**
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)

### Routing Convention

The routing model uses folder names as URL segments:

| Folder | Resulting URL Pattern |
|---|---|
| `pages/index.astro` | `/` |
| `pages/about/index.astro` | `/about` |
| `pages/code/index.astro` | `/code` |
| `pages/code/[slug].astro` | `/code/:slug` |
| `pages/photography/[slug].astro` | `/photography/:slug` |
| `pages/art/[slug].astro` | `/art/:slug` |
| `pages/life/[slug].astro` | `/life/:slug` |
| `pages/tags/[tag].astro` | `/tags/:tag` |
| `pages/404.astro` | Fallback for missing pages |
| `pages/dashboard.astro` | Dashboard route |
| `rss.xml.js` | RSS generator at `/rss.xml` |

Every section also exports an `index.astro` listing page. Slug routes receive the filename-derived identifier, which becomes both the URL segment and part of the collection entry ID. The home and section list pages compute relative links using the same slug values produced by the collection loader.

**Section sources**
- [src/pages/index.astro:1-200](file://src/pages/index.astro#L1-L200)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

### Static Assets and Microsites

`public/` is copied verbatim into the build output. It holds:

- Image and audio assets
- `manifest.json` for the PWA name, description, start URL, display mode, colors, and favicon
- `robots.txt` allowing all paths and pointing to the generated sitemap
- A breathing microsite under `public/breathe/`
- A Struja code map microsite under `public/struja-codemap/`

Because these folders do not live under `src/`, they remain independent single-page applications. They are useful for embedding external tooling within the same hosting environment without extending the Astro collection system.

**Section sources**
- [public/manifest.json:1-16](file://public/manifest.json#L1-16)
- [public/robots.txt:1-4](file://public/robots.txt#L1-L4)
- [public/breathe/index.html:1-1116](file://public/breathe/index.html#L1-L1116)
- [public/struja-codemap/index.html:1-1508](file://public/struja-codemap/index.html#L1-L1508)

### GitHub Actions Pipelines

| Workflow | Trigger | Purpose | Key Steps |
|---|---|---|---|
| `deploy.yml` | Push to `main`, manual dispatch | Publish static output to GitHub Pages | Checkout, setup Node 22, install dependencies, build, upload artifact, deploy |
| `pr-check.yml` | Pull requests targeting `main` | Prevent broken builds from merging | Checkout, setup Node 22, install dependencies, run build |

Both pipelines use `npm ci --legacy-peer-deps`, matching the peer-resolution requirements declared in `package.json`. The production workflow grants read access to contents, write access to Pages, and OIDC token permissions before uploading the `dist/` directory.

```mermaid
sequenceDiagram
    participant Developer as "Developer"
    participant GitHub as "GitHub Actions"
    participant Runtime as "Node 22 Environment"
    participant Build as "Astro Build"
    participant Pages as "GitHub Pages"

    Developer->>GitHub: Push main or open pull request
    GitHub->>Runtime: Start runner job
    Runtime->>Runtime: Checkout repository
    Runtime->>Runtime: Setup Node 22 with cache
    Runtime->>Build: npm ci --legacy-peer-deps
    Build-->>Runtime: Install tree
    Runtime->>Build: npm run build
    Build-->>Runtime: dist output
    Note over Build,Runtime: PR pipeline fails on build error
    GitHub->>Pages: Upload artifact and deploy
    Pages-->>Developer: Published site URL
```

**Diagram sources**
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [package.json:1-21](file://package.json#L1-L21)

## Core Components

### Content Schema Layer

`content.config.ts` exports four collections derived from the same base schema. Every post must supply `title`, `date`, and `excerpt`; optional fields include `tags`, `draft`, `pinned`, and `coverImage`. Collections extend this base with domain-specific metadata.

Validation occurs during collection loading. Invalid front matter prevents the collection from resolving successfully, making schema errors visible during development and builds rather than after rendering.

| Field | Type | Default | Description |
|---|---|---:|---|
| title | string | Required | Human-readable post title |
| date | date | Required | Publication date, coerced from string or number |
| excerpt | string | Required | Short summary shown in lists and RSS |
| tags | string[] | Empty array | Topic labels used for indexing and tags route |
| draft | boolean | false | Excludes posts from feeds, lists, and public routes |
| pinned | boolean | false | Elevates posts above others in sorted lists |
| coverImage | string | None | Cover photograph or illustration path |
| camera | string | None | Photography and Life camera information |
| location | string | None | Photography and Life recording location |
| tech | string[] | None | Code project technologies |
| repo | url | None | Code project repository URL |
| medium | string | None | Art creation medium |
| tools | string[] | None | Art tools used |

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

### List Filtering Helper

`posts.ts` exports `filterSrCompanions`, which receives typed collection entries from the four domains and returns only English originals. It builds a set of all post IDs, strips any `.sr` suffix, and keeps a post when either it is already the stripped form or its companion does not exist.

This function guarantees that list and feed pages show exactly one representative per translation pair without requiring duplicate metadata across language files.

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

## Architecture Overview

The data flow is unidirectional: authors write MDX, the central configuration validates it, the runtime exposes typed collection entries, pages compose layouts, and the build emits static resources. No runtime database exists because the product operates as a static site.

```mermaid
flowchart LR
    MDX["Author MDX<br/>with front matter"] --> Loader["astro/loaders glob"]
    Loader --> ZSchemas["Zod schemas<br/>from content.config.ts"]
    ZSchemas --> Entries["Typed CollectionEntries"]
    Entries --> Filters["filterSrCompanions"]
    Filters --> IndexPage["Section index and home pages"]
    Filters --> RssRoute["rss.xml.js"]
    IndexPage --> DetailPages["Dynamic [slug] pages"]
    DetailPages --> PostLayout
    IndexPage --> PostLayout
    PostLayout --> BaseLayout
    BaseLayout --> Output["Static HTML, CSS,<br/>RSS, sitemap, PWA, robots"]
```

**Diagram sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/pages/index.astro:1-200](file://src/pages/index.astro#L1-L200)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)

The base layout contributes global JSON-LD graph nodes for the website and person. Post layout appends WebPage, BlogPosting, and BreadcrumbList fragments. The home page contributes a ProfilePage node. Sitemap and RSS are supplied by Astro integrations and the RSS generator.

**Section sources**
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/pages/index.astro:1-200](file://src/pages/index.astro#L1-L200)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

## Detailed Component Analysis

### BaseLayout

BaseLayout is the structural foundation for nearly every rendered page. It receives title, description, image, type, and JSON-LD graph data through props, computes canonical and full media URLs, defines navigation entries, and merges default structured data with page-specific JSON-LD.

Responsibilities include:

- Head injection for meta, fonts, icons, canonical URL, and social metadata
- Hreflang declarations for English and Serbian at the same URL
- Inline script that restores the last stored language preference
- Inline styles controlling visibility of `data-lang` blocks
- Accessible skip-to-content link and keyboard-friendly navigation
- Section active state based on current pathname prefix
- Footer with GitHub links, RSS shortcut, and location
- GoatCounter analytics script reference

It imports photography global CSS so the style sheet is loaded once, regardless of which specific post layout or page consumes it.

**Section sources**
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)

### PostLayout

PostLayout specializes BaseLayout for single articles. Its props explicitly enumerate every possible collection field plus Serbian translation content and titles. It calculates:

- Section label and URL mapping
- English GB-style date string
- Absolute post and section URLs
- ISO publication date
- Effective cover image default
- Complete BlogPosting JSON-LD structure

The template displays optional hero imagery, the translated title and excerpt, camera and location metadata, technology stack with repository link, and art medium with tools. It also passes `SrContent` to enable language switching beyond visible metadata.

```mermaid
flowchart TD
    Entry["Page renders PostLayout"] --> ResolveProps["Resolve section, date, excerpt, tags,<br/>translation content, and domain fields"]
    ResolveProps --> HasSr{"Serbian content present?"}
    HasSr -->|Yes| EnableToggle["Enable LanguageToggle<br/>and render Serbian variants"]
    HasSr -->|No| ShowEnglishOnly["Render only English variants"]
    EnableToggle --> RenderMeta["Render date, section label,<br/>and optional metadata"]
    ShowEnglishOnly --> RenderMeta
    RenderMeta --> RenderBody["Render MDX body through slot"]
    RenderBody --> Output["Final article HTML"]
```

**Diagram sources**
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)

**Section sources**
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)

### List and Feed Logic

The home page retrieves each collection, filters drafts, applies `filterSrCompanions`, attaches section identifiers and slugs, pins selected entries first, sorts remaining entries descending by date, and limits the preview to six items. It then maps these results to `PostCard` props for consistent rendering.

The RSS generator performs the same collection retrieval and companion filter, appends absolute slugs, merges them into one chronological array, and serialises title, publication date, excerpt, and link into an RSS item set. Draft exclusion and translation pairing therefore follow identical rules in both outputs.

```mermaid
flowchart TD
    Start["Load collections"] --> FilterDrafts["Exclude entries where data.draft is true"]
    FilterDrafts --> FilterPairs["filterSrCompanions removes .sr duplicates"]
    FilterPairs --> AttachMetadata["Attach section identifier and /section/id href"]
    AttachMetadata --> Merge["Concatenate photography, code, art, life"]
    Merge --> Sort["Sort by pinned and date"]
    Sort --> HomeSlice["Home page slices first six entries"]
    Sort --> RssFeed["RSS feeds entire chronological list"]
    HomeSlice --> RenderCards["Render PostCard components"]
    RssFeed --> SerializeXml["@astrojs/rss builds XML"]
```

**Diagram sources**
- [src/pages/index.astro:1-200](file://src/pages/index.astro#L1-L200)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

**Section sources**
- [src/pages/index.astro:1-200](file://src/pages/index.astro#L1-L200)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

### Data Flow Model

The mental model for navigating the repository is sequential:

1. An MDX file lives under `src/content/{photography,code,life,art}`.
2. The file matches `glob({ pattern: '**/*.{md,mdx}', base })` in `content.config.ts`.
3. The file’s front matter is validated against the inherited base schema and collection extension.
4. `getCollection(name)` returns typed `CollectionEntry` objects.
5. Route pages map these entries to slugs and pass them into `PostCard` or `PostLayout`.
6. Lists use `filterSrCompanions` to prevent showing both English and Serbian variants.
7. `PostLayout` wraps content in `BaseLayout`.
8. Astro builds static HTML, RSS, and sitemap output.
9. Static assets and microsites under `public/` are served unchanged.

```mermaid
flowchart LR
    MdFile["MDX Front Matter"] --> Config["content.config.ts"]
    Config --> ZodCheck["Zod Validation"]
    ZodCheck --> Runtime["Astro Content Runtime"]
    Runtime --> PageRoute["Section or Slug Route"]
    PageRoute --> PostsHelper["utils/posts.ts"]
    PostsHelper --> View["PostCard or PostLayout"]
    View --> Base["BaseLayout"]
    Base --> Dist["dist static output"]
```

**Diagram sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)

## Dependency Analysis

The repository relies on Astro as the compiler, MDX for rich posts, Sitemap for discovery, and RSS for subscriptions. Client-only concerns depend on standard web APIs accessed through inline Astro scripts rather than Node server functions.

```mermaid
graph TB
    PackageJson["package.json"]
    AstroCore["astro"]
    Mdx["@astrojs/mdx"]
    Sitemap["@astrojs/sitemap"]
    Rss["@astrojs/rss"]
    Slugger["github-slugger"]
    PrettierDev["prettier"]

    PackageJson --> AstroCore
    PackageJson --> Mdx
    PackageJson --> Sitemap
    PackageJson --> Rss
    PackageJson --> Slugger
    PackageJson --> PrettierDev
    AstroCore --> Mdx
    AstroCore --> Sitemap
    AstroCore --> Rss
```

**Diagram sources**
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

### Internal Dependencies

| Module | Depends On | Why |
|---|---|---|
| `pages/index.astro` | `BaseLayout`, `PostCard`, `LanguageToggle`, `getCollection`, `filterSrCompanions` | Aggregates recent non-draft posts and renders the homepage grid |
| `rss.xml.js` | `@astrojs/rss`, `getCollection`, `filterSrCompanions` | Produces chronological feed without duplicates |
| `PostLayout.astro` | `BaseLayout`, `LanguageToggle` | Adds article-specific metadata and section handling |
| `BaseLayout.astro` | `StructuredData` and photography global CSS | Provides site chrome, JSON-LD, navigation, and shared style |
| `posts.ts` | `CollectionEntry` type only | Provides pure filtering helper without runtime dependencies |
| `content.config.ts` | `defineCollection`, `glob`, `z` | Defines loaders and schemas |

There are no circular import chains between collections. The only cross-cutting logic is the translation companion filter in `posts.ts`.

**Section sources**
- [src/pages/index.astro:1-200](file://src/pages/index.astro#L1-L200)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Performance Considerations

The build is statically generated, so most performance characteristics depend on input size and asset volume rather than database queries or runtime caching. Important considerations include:

- **Collection filtering happens at build time**, not per request. `filterSrCompanions` runs once per collection during route evaluation.
- **Pinned posts sort before date sort**, reducing unnecessary reordering overhead and preserving editorial intent.
- **Draft filtering avoids publishing incomplete work** and reduces output footprint.
- **Cover images are optional**; absent covers fall back to a fixed default image, avoiding undefined asset references.
- **Inline scripts and styles in layouts** remove extra network requests for small, critical interactions such as language preference restoration.
- **Standalone microsites are prebuilt**. Serving them from `public/` bypasses Astro processing entirely.
- **Syntax highlighting uses Shiki in dark mode**, which affects build-time processing rather than client CPU usage.

If the archive grows beyond dozens of posts, consider lazy-loading heavy cover images, splitting very large MDX collections, and ensuring images are optimised before adding them to `src/assets/`.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

| Symptom | Likely Cause | Resolution |
|---|---|---|
| Build fails after adding a new post | Missing or invalid front matter | Verify title, date, and excerpt exist; ensure YAML format matches Zod expectations |
| Serbian post appears twice in RSS | Translation companion filter failed | Confirm the file is named with `.sr.mdx` and shares the stem with its English original |
| Tag or slug route returns nothing | Slug does not match filename | Remove or rename `.sr.mdx` from being interpreted as a slug segment |
| Draft post appears in listings | `draft` flag missing or set to true | Add `draft: true` or remove the property if the value is truthy |
| Language toggle shows no effect | No `SrContent` provided | Ensure the corresponding `.sr.mdx` exists and is loaded |
| Pull request build passes locally but fails in CI | Peer dependency resolution difference | Keep `--legacy-peer-deps` and avoid mixing package managers with different lockfiles |
| Custom microsite not updating | Files edited outside `public/` | Edit `public/breathe/index.html` or `public/struja-codemap/index.html` directly |
| New collection fields ignored | Not added to collection schema | Extend the relevant collection in `content.config.ts` before using the front-matter key |

Because every collection is validated centrally, the fastest diagnosis starts at `content.config.ts`. If a front-matter key is absent from the appropriate schema, the build surface will reject it immediately.

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)

## Conclusion

The repository is organized around four clear principles:

1. **Content is king and schema-driven.** Every post lives under one of four topic directories and is validated by a single central schema.
2. **Routing mirrors navigation.** Folder names become URL segments and match navigation labels exactly.
3. **Layouts are layered.** BaseLayout supplies global chrome and structured data; PostLayout adapts it for article details; list pages consume both through small focused components.
4. **Deployment is deterministic.** PR checks prevent broken merges, and the production workflow builds from Node 22 and publishes `dist/` to GitHub Pages.

New contributions should preserve the existing MDX naming convention, update only the collection extension required by the new front-matter fields, rely on `filterSrCompanions` for translation deduplication, and keep standalone applications under `public/` when they do not need Astro compilation.

[No sources needed since this section summarizes without analyzing specific files]