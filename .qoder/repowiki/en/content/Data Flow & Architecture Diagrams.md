# Data Flow & Architecture Diagrams

<cite>
**Referenced Files in This Document **
- [package.json](file://package.json)
- [astro.config.mjs](file://astro.config.mjs)
- [src/content.config.ts](file://src/content.config.ts)
- [src/utils/posts.ts](file://src/utils/posts.ts)
- [src/layouts/BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [src/layouts/PostLayout.astro](file://src/layouts/PostLayout.astro)
- [src/components/PostCard.astro](file://src/components/PostCard.astro)
- [src/components/LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [src/components/StructuredData.astro](file://src/components/StructuredData.astro)
- [src/pages/code/[slug].astro](file://src/pages/code/[slug].astro)
- [src/pages/code/index.astro](file://src/pages/code/index.astro)
- [src/pages/photography/[slug].astro](file://src/pages/photography/[slug].astro)
- [src/pages/rss.xml.js](file://src/pages/rss.xml.js)
- [.github/workflows/deploy.yml](file:.github/workflows/deploy.yml)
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

This document explains how the portfolio site transforms author-authored Markdown and MDX files into static HTML, RSS feeds, and a GitHub Pages deployment. It focuses on three main data paths:

- Build-time content compilation path from MDX through schema validation, collection loading, page rendering, layout composition, structured data injection, and final output.
- Request-time RSS data path that queries collections, removes duplicate language variants, converts entries into feed items, and returns an XML feed.
- Component relationship graph showing how BaseLayout wraps pages, how PostLayout composes BaseLayout, and how leaf components such as PostCard, LanguageToggle, and StructuredData participate in rendering.

The system is built with Astro 7, MDX, a Zod-powered content schema, and GitHub Actions. Content is organized by category under `src/content`, where each entry can have an English sibling file plus an optional Serbian `sr` variant. The site intentionally renders HTML at build time rather than hydrating client-side JavaScript, which keeps runtime payload minimal and makes caching predictable.

[No sources needed since this section summarizes project scope without analyzing specific files]

## Project Structure

The repository is an Astro application that separates configuration, content, layouts, pages, reusable components, utilities, and deployment automation:

- Configuration lives in the root (`astro.config.mjs`, `package.json`) and declares integrations, markdown options, and scripts.
- Content schemas live in `src/content.config.ts`. Each category defines its own loader and base or extended Zod schema.
- Layouts live in `src/layouts`. BaseLayout provides shell, head metadata, navigation, and footer; PostLayout adds post-specific markup and structured data.
- Page routes live in `src/pages`, including list pages, dynamic `[slug]` routes, a sitemap-like RSS endpoint, utility routing, and error handling.
- Reusable UI components live in `src/components`.
- Shared helpers live in `src/utils`.
- CI automation lives in `.github/workflows`.

```mermaid
graph TB
    subgraph "Build Configuration"
        Config["astro.config.mjs"]
        Package["package.json"]
    end

    subgraph "Content Layer"
        ContentConfig["src/content.config.ts"]
        MdxFiles["Author-authored *.mdx and sr.md* files"]
    end

    subgraph "Routing Layer"
        IndexPages["List pages under src/pages/*/<category>/index.astro"]
        SlugPages["Dynamic pages under src/pages/*/<category>/[slug].astro"]
        RssPage["RSS endpoint src/pages/rss.xml.js"]
    end

    subgraph "Presentation Layer"
        BaseLayout["BaseLayout.astro"]
        PostLayout["PostLayout.astro"]
        PostCard["PostCard.astro"]
        LanguageToggle["LanguageToggle.astro"]
        StructuredData["StructuredData.astro"]
    end

    subgraph "Utilities"
        PostsUtil["utils/posts.ts"]
    end

    subgraph "Deployment"
        Actions[".github/workflows/deploy.yml"]
        Dist["dist/ static output"]
    end

    Config --> ContentConfig
    ContentConfig --> MdxFiles
    Package --> Config

    ContentConfig --> IndexPages
    ContentConfig --> SlugPages
    ContentConfig --> RssPage

    IndexPages --> BaseLayout
    SlugPages --> PostLayout
    PostLayout --> BaseLayout
    BaseLayout --> StructuredData

    IndexPages --> PostCard
    PostLayout --> LanguageToggle

    IndexPages --> PostsUtil
    SlugPages --> PostsUtil
    RssPage --> PostsUtil

    IndexPages --> Dist
    SlugPages --> Dist
    RssPage --> Dist

    Package --> Actions
    Actions --> Dist
```

**Diagram sources **
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [package.json:1-21](file://package.json#L1-L21)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [.github/workflows/deploy.yml:1-50](file:.github/workflows/deploy.yml#L1-L50)

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Core Components

### Content Schema Layer

`src/content.config.ts` defines four collections: `photography`, `code`, `life`, and `art`. A shared `baseSchema` declares common frontmatter fields such as title, date, excerpt, tags, draft status, pinned flag, and coverImage. Each collection registers a glob loader scoped to its content directory and extends the base schema with domain-specific fields:

- Photography extends schema with optional camera, location, and cover image.
- Code extends schema with tech array and optional repository URL.
- Life extends schema with optional camera and location.
- Art extends schema with medium and tools array.

This design creates a single type-safe content contract while allowing category-specific variation. Because the same schema drives both list pages and detail pages, adding a field requires updating only one place.

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

### Utility Filter

`src/utils/posts.ts` exports `filterSrCompanions`. Its purpose is to remove duplicate language variants so each logical post appears once across lists, slugs, and RSS items. It builds a set of all post IDs, then keeps a post if its base identifier equals its own identifier or if no sibling companion exists. The base identifier strips any trailing `.sr` suffix.

This helper is reused consistently by index pages, slug pages, and the RSS endpoint, which reduces duplication and keeps bilingual behavior centralized.

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

### Presentation Components

`PostCard.astro` is a presentational card used by category index pages. It receives normalized props including title, date, excerpt, href, section, optional meta text, and pinned flag. It renders date, section tag, title, excerpt, optional meta, and arrow indicator. Its styles are scoped to the component, which keeps list styling isolated.

`LanguageToggle.astro` is a conditional toggle button. When translations exist, it emits a button with labels for both languages and uses inline presentation logic instead of running Astro's interactive framework. The parent layout applies CSS selectors driven by a stored language preference to control visibility.

`StructuredData.astro` renders JSON-LD from a prop graph. It escapes object data safely and injects it as typed application/ld+JSON. BaseLayout builds the website graph, while PostLayout contributes per-post graph pieces.

**Section sources**
- [src/components/PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [src/components/StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

## Architecture Overview

The site follows a content-collection-first architecture. Author-authored files are treated as immutable content contracts. Collections provide strongly typed access to those files, and routes derive their routes and props directly from collection results. Layouts are pure presentation wrappers with structured-data generation, and leaf components are rendered by server-side templates.

Two major flows emerge:

- **Build-time compilation**: `npm run build` runs Astro, loads collections, resolves MDX via the configured integration, renders every page route, and writes static files into `dist`.
- **Request-time RSS generation**: Astro treats `rss.xml.js` as an endpoint. During build, it executes the GET function, gathers all non-draft posts, removes `sr` companions, sorts by date, and serializes the result into an RSS XML document.

```mermaid
graph TB
    Author["Author-authored MDX files"] --> Loader["Astro content loaders<br/>glob-based loaders per category"]
    Loader --> Schema["Zod schema in content.config.ts"]
    Schema --> Collection["Astro getCollection()"]
    Collection --> ListRoute["Category index pages"]
    Collection --> DetailRoute["Slug pages"]
    Collection --> RssRoute["RSS endpoint"]

    ListRoute --> Card["PostCard.astro"]
    ListRoute --> Shell["BaseLayout.astro"]
    DetailRoute --> PostShell["PostLayout.astro"]
    PostShell --> Shell
    PostShell --> Toggle["LanguageToggle.astro"]
    Shell --> JsonLd["StructuredData.astro"]

    RssRoute --> Filter["filterSrCompanions()"]
    Filter --> Xml["@astrojs/rss serialization"]

    Shell --> Html["Static HTML"]
    PostShell --> Html
    Card --> Html
    Xml --> Feed["rss.xml"]

    Html --> Artifact["dist/ static artifact"]
    Feed --> Artifact
```

**Diagram sources **
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/components/PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [src/components/StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

## Detailed Component Analysis

### Build-Time Content Compilation Flow

A detail page like `src/pages/code/[slug].astro` demonstrates the full build-time compilation chain. The route imports `getCollection` and `render` from Astro content, imports PostLayout, and eagerly imports Serbian MDX siblings. During static-path resolution, it collects all code posts filtered by draft exclusion, maps each post into a parameterized slug entry, and passes the post object as a prop. At render time, it extracts English content and optionally resolves Serbian metadata by matching the slug's base name.

```mermaid
sequenceDiagram
    participant Author as "Author-authored .mdx files"
    participant Loader as "Astro glob loader"
    participant Schema as "Zod schema"
    participant Route as "[slug].astro"
    participant Renderer as "Astro render()"
    participant PostLayout as "PostLayout.astro"
    participant BaseLayout as "BaseLayout.astro"
    participant JsonLd as "StructuredData.astro"
    participant Output as "Static HTML"

    Author->>Loader: Category MDX and optional sr.md* variants
    Loader->>Schema: Frontmatter validated per collection
    Schema-->>Route: Typed collection entries
    Route->>Route: getStaticPaths() filters drafts
    Route->>Renderer: render(post)
    Renderer-->>Route: Content component and resolved data
    Route->>Route: Resolve Serbian module by base ID
    Route->>PostLayout: Render props and optional SrContent
    PostLayout->>BaseLayout: Title, description, image, type, jsonLd
    BaseLayout->>JsonLd: Pass computed graph
    JsonLd-->>BaseLayout: Inline JSON-LD
    BaseLayout-->>Output: Complete static page
```

**Diagram sources **
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [src/components/StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

#### Key Technical Characteristics

| Step | Responsibility | Output | Risk Area |
| --- | --- | --- | --- |
| Author-authored MDX | Provide human-readable content and frontmatter | File source | Missing required frontmatter breaks schema validation during collection load |
| Glob loader | Discover category-scoped content files | File list | Changing pattern excludes valid content |
| Zod schema | Validate and type-frontmatter | Validated entry objects | Adding required fields requires content updates |
| getStaticPaths | Generate slugs excluding drafts | Static route params | Draft posts still appear in SSR endpoints unless explicitly excluded |
| Render | Convert MDX to component tree | Resolved content | Eager importing sibling modules increases bundle size if overused |
| Layouts | Add metadata, navigation, footers, and structured data | HTML shell | Incorrect graph merging produces invalid SEO payloads |
| Static output | Persist final artifacts | `dist/` files | Deployment depends on correct artifact path in CI |

**Section sources**
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [src/components/StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

### Request-Time RSS Generation Flow

`src/pages/rss.xml.js` defines an async GET function. It calls `getCollection` for each category, filters out drafts, applies `filterSrCompanions`, and appends a stable `href` derived from post ID. All results are concatenated, sorted newest first, and serialized with `@astrojs/rss`.

```mermaid
flowchart TD
    Start(["GET rss.xml.js"]) --> FetchPhotography["getCollection('photography')<br/>exclude drafts"]
    FetchPhotography --> FilterP["filterSrCompanions()"]
    FilterP --> MapP["Map href /photography/{id}"]

    FetchPhotography --> FetchCode["getCollection('code')<br/>exclude drafts"]
    FetchCode --> FilterC["filterSrCompanions()"]
    FilterC --> MapC["Map href /code/{id}"]

    FetchPhotography --> FetchArt["getCollection('art')<br/>exclude drafts"]
    FetchArt --> FilterA["filterSrCompanions()"]
    FilterA --> MapA["Map href /art/{id}"]

    FetchPhotography --> FetchLife["getCollection('life')<br/>exclude drafts"]
    FetchLife --> FilterL["filterSrCompanions()"]
    FilterL --> MapL["Map href /life/{id}"]

    MapP --> Combine["Combine all categories"]
    MapC --> Combine
    MapA --> Combine
    MapL --> Combine

    Combine --> Sort["Sort by date descending"]
    Sort --> Serialize["@astrojs/rss serialization"]
    Serialize --> End(["Return rss.xml"])
```

**Diagram sources **
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

#### RSS Endpoint Behavior Notes

- Draft posts are excluded before filtering companions, preventing unpublished variants from leaking into feeds.
- Companion filtering occurs independently for each collection. If a new collection is added, it must be explicitly included here.
- Sorting uses epoch value comparison, making sort order deterministic regardless of locale-specific date formatting.
- `@astrojs/rss` performs XML escaping, reducing manual sanitization effort but requiring careful handling of special characters in titles and excerpts.

**Section sources**
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

### Component Relationship Graph

The presentation layer follows a clear wrapper/composition model.

```mermaid
classDiagram
    class BaseLayout {
        +title string
        +description string
        +image string
        +type string
        +jsonLd Record[]
        +nav NavigationItem[]
        +currentPath string
        +canonicalURL string
        +fullImageURL string
        +siteHref string
        +baseGraph Object[]
        +fullGraph Object[]
    }

    class PostLayout {
        +title string
        +date Date
        +excerpt string
        +section Category
        +tags string[]
        +camera string
        +location string
        +tech string[]
        +repo string
        +medium string
        +tools string[]
        +coverImage string
        +SrContent Component
        +srExcerpt string
        +srTitle string
        +hasSr boolean
        +postUrl string
        +sectionUrl string
        +isoDate string
        +blogPostingLd Object[]
    }

    class PostCard {
        +title string
        +date Date
        +excerpt string
        +href string
        +section Category
        +meta string
        +pinned boolean
    }

    class LanguageToggle {
        +hasTranslation boolean
    }

    class StructuredData {
        +graph Record[]
    }

    class RouteSlug {
        +params slug
        +props post
        +srModules Object
    }

    PostLayout --> BaseLayout : "wraps"
    RouteSlug --> PostLayout : "renders"
    PostLayout --> LanguageToggle : "composes"
    BaseLayout --> StructuredData : "consumes"
    RouteSlug --> PostCard : "uses indirectly through list pages"
```

**Diagram sources **
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/components/PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [src/components/StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)

#### Composition Rules

- BaseLayout owns the `<html>` shell, `<head>`, canonical link, Open Graph and Twitter metadata, navigation, skip link, footer, analytics script, scroll behavior, and responsive layout styles.
- PostLayout computes per-post metadata, merges schema.org graphs, conditionally renders hero images, detail blocks, and section-specific extras.
- LanguageToggle remains purely declarative and relies on BaseLayout's inline preference and CSS strategy rather than owning state.
- PostCard remains presentation-only and avoids content fetching logic.

**Section sources**
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/components/PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [src/components/StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

### Bilingual Content Resolution Algorithm

For every detail route, the slug page derives a base ID by removing any existing `.sr` suffix, then searches eagerly imported Serbian modules for a matching key. This enables dual-language articles sharing one slug while keeping translation content separate.

```mermaid
flowchart TD
    Entry(["Detail route receives slug"]) --> GetCollection["Fetch collection entry by slug"]
    GetCollection --> CheckSr{"Slug ends with '.sr'?"}
    CheckSr -->|"Yes"| StripSuffix["Strip trailing .sr to form baseId"]
    CheckSr -->|"No"| UseSlug["Use slug as baseId"]
    StripSuffix --> Search["Search eagerly imported sr modules for baseId match"]
    UseSlug --> Search
    Search --> FoundModule{"Serbian module found?"}
    FoundModule -->|"Yes"| ExtractData["Extract default content, excerpt, and title"]
    FoundModule -->|"No"| SkipData["Leave Serbian props undefined"]
    ExtractData --> RenderPost["Render PostLayout with SrContent"]
    SkipData --> RenderPost
    RenderPost --> FinalHtml["Final composed page"]
```

**Diagram sources **
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)

**Section sources**
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)

### Deployment Handoff to GitHub Pages

The GitHub Actions workflow triggers on pushes to main and manual dispatch. It installs Node dependencies using npm, runs the build script, uploads `dist/` as a Pages artifact, and deploys through GitHub Pages. The build step matches the `build` script declared in `package.json`, and the deploy step uses official Actions for reliable token handling through `id-token: write`.

```mermaid
sequenceDiagram
    participant Developer as "Developer"
    participant Git as "Git push to main"
    participant Actions as "GitHub Actions Workflow"
    participant Build as "npm ci and npm run build"
    participant Dist as "dist/ static artifact"
    participant Pages as "GitHub Pages Deployer"

    Developer->>Git: Push commit or trigger workflow_dispatch
    Git->>Actions: Run deploy.yml
    Actions->>Build: Checkout repository and install Node
    Actions->>Build: Install dependencies with npm ci --legacy-peer-deps
    Actions->>Build: Run npm run build
    Build-->>Dist: Write compiled static files
    Actions->>Pages: Upload dist/ artifact
    Pages-->>Developer: Public site URL
```

**Diagram sources **
- [.github/workflows/deploy.yml:1-50](file:.github/workflows/deploy.yml#L1-L50)
- [package.json:1-21](file://package.json#L1-L21)

#### Deployment Constraints

- The workflow pins Node 22, which may differ from local tooling. Local development should align to avoid subtle platform differences.
- `cache: npm` accelerates subsequent builds by reusing installed packages.
- `dist/` must contain the full Astro build output. Renaming or moving the directory breaks deployment without changing the upload step.
- Environment secrets for GitHub Pages are not defined in this file; publishing credentials are managed by GitHub through OIDC token exchange.

**Section sources**
- [.github/workflows/deploy.yml:1-50](file:.github/workflows/deploy.yml#L1-L50)
- [package.json:1-21](file://package.json#L1-L21)

## Dependency Analysis

The following diagram shows how runtime and build-time dependencies connect across the repository.

```mermaid
graph TB
    Package["package.json"] --> Astro["Astro core"]
    Package --> Mdx["@astrojs/mdx"]
    Package --> Sitemap["@astrojs/sitemap"]
    Package --> Rss["@astrojs/rss"]
    Package --> Slugger["github-slugger"]

    Config["astro.config.mjs"] --> Mdx
    Config --> Sitemap
    Config --> Astro

    Content["src/content.config.ts"] --> Astro
    Content --> Zod["Zod schema types"]
    Content --> Collectors["Glob-based loaders"]

    Lists["Category index pages"] --> Astro
    Lists --> PostCard["PostCard.astro"]
    Lists --> BaseLayout["BaseLayout.astro"]
    Lists --> PostsUtils["utils/posts.ts"]

    Slugs["Slug pages"] --> Astro
    Slugs --> PostLayout["PostLayout.astro"]
    Slugs --> PostsUtils

    Rss["rss.xml.js"] --> Astro
    Rss --> PostsUtils
    Rss --> RssPackage["@astrojs/rss"]

    PostLayout --> BaseLayout
    BaseLayout --> Structured["StructuredData.astro"]
    PostLayout --> LangToggle["LanguageToggle.astro"]
```

**Diagram sources **
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/components/PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [src/components/StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

## Performance Considerations

### Zero-JS Hydration Model

Most of the site renders entirely at build time. BaseLayout does include a small inline style block and a minimal inline script reading a `data-lang-pref` attribute established from `localStorage`. These operate without Astro’s client-side framework and avoid a large hydration runtime. Interactive features remain small and explicit:

- Language preference persists through `localStorage`.
- Navigation highlights use class toggles.
- Scroll-driven navigation background changes use direct DOM manipulation.

This choice reduces bundle size, improves first-contentful paint predictability, simplifies security posture by limiting runtime evaluation, and makes caching easier. The trade-off is that interactions cannot reuse Astro islands unless they are deliberately wrapped in a framework component.

### Content Compilation Cost

Collection loads perform schema validation once per category. For sites with thousands of posts, this can become noticeable. Optimization strategies include:

- Keep global globs scoped to categories instead of loading the entire content tree globally.
- Avoid unnecessary eager imports beyond necessary language variants.
- Move expensive computations into utilities and cache intermediate results during build.

### RSS Serialization Cost

RSS builds iterate over all categories, filter companions, map hrefs, concatenate arrays, and sort dates. This is currently acceptable for a personal portfolio but will need redesign as post volume grows. Alternatives include paginated RSS endpoints, incremental indexing, or building feeds separately from full-page routes.

### Static Output Benefits

Because outputs are static HTML files, CDN caching becomes highly effective. Headers such as cache-control, immutable asset filenames, and preconnect hints further improve delivery. The current configuration already includes manifest registration and Google Fonts preconnect links.

[No sources needed since this section provides general guidance based on observed implementation patterns]

## Troubleshooting Guide

| Symptom | Likely Cause | Resolution Path |
| --- | --- | --- |
| Draft posts appear in RSS | Draft filtering missing in endpoint | Verify draft filter is applied in `rss.xml.js` for every collection |
| Duplicate entries appear in lists or RSS | Companion filter not applied | Confirm `filterSrCompanions` wraps each collection query |
| Translation appears twice or not at all | Slug suffix mismatch in sibling module search | Ensure base-ID removal matches module key suffix |
| Frontmatter errors at build time | Invalid or missing schema field | Inspect failing file against its collection schema |
| New collection missing from RSS | Endpoint hardcodes known categories | Add collection fetch, filter, map, and combine step |
| Deploy fails even after successful local build | CI environment differs or wrong artifact path | Match Node version and verify `dist/` contains output |
| SEO graph malformed | Invalid JSON-LD structure | Validate assembled graph before injecting into base layout |

### Common Change Impact Patterns

- Adding a content field affects `content.config.ts`, every page mapping that exposes it, and any list view that displays it.
- Changing `filterSrCompanions` impacts index pages, detail pages, and RSS simultaneously.
- Modifying BaseLayout head metadata affects every page without needing per-page edits.
- Altering `@astrojs/rss` shape can break feed consumers relying on strict title, link, and pubDate structures.
- Editing CI node version or dependency commands can produce locally inconsistent builds.

**Section sources**
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [.github/workflows/deploy.yml:1-50](file:.github/workflows/deploy.yml#L1-L50)

## Conclusion

The portfolio site uses a clean, predictable pipeline: author-authored files are validated by collection schemas, loaded by Astro, routed through dedicated list and detail pages, wrapped by compositional layouts, enriched with structured data, and emitted as static HTML. The RSS endpoint reuses the same collection layer and deduplication utility to produce a compact syndication feed. GitHub Actions then compiles and publishes the `dist/` artifact to GitHub Pages.

Key architectural decisions favor simplicity, type safety, and performance over client interactivity:

- **Content-collection-first** gives strong typing, consistent validation, and decouples content from routing.
- **Sibling-file bilingual strategy** keeps translations colocated with English originals while maintaining single slugs and a simple lookup algorithm.
- **Zero-JS hydration** minimizes runtime cost and maximizes cacheability, accepting limited client logic in exchange for predictability.
- **Centralized layout composition** keeps SEO metadata, navigation, footer, and JSON-LD generation consistent across all pages.

Future changes should preserve these guarantees: keep content schemas authoritative, apply companion filtering consistently, compose layouts rather than duplicating head metadata, and ensure CI matches local build assumptions.

[No sources needed since this section summarizes findings without analyzing specific files]