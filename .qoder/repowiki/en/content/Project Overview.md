# Project Overview

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [PRODUCT.md](file://PRODUCT.md)
- [package.json](file://package.json)
- [astro.config.mjs](file://astro.config.mjs)
- [src/content.config.ts](file://src/content.config.ts)
- [src/layouts/BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [src/layouts/PostLayout.astro](file://src/layouts/PostLayout.astro)
- [src/pages/index.astro](file://src/pages/index.astro)
- [src/pages/code/index.astro](file://src/pages/code/index.astro)
- [src/pages/code/[slug].astro](file://src/pages/code/[slug].astro)
- [src/pages/about/index.astro](file://src/pages/about/index.astro)
- [src/pages/rss.xml.js](file://src/pages/rss.xml.js)
- [src/utils/posts.ts](file://src/utils/posts.ts)
- [src/components/LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [src/components/PostCard.astro](file://src/components/PostCard.astro)
- [src/components/StructuredData.astro](file://src/components/StructuredData.astro)
- [public/manifest.json](file://public/manifest.json)
- [.github/workflows/deploy.yml](file://.github/workflows/deploy.yml)
- [.github/workflows/pr-check.yml](file://.github/workflows/pr-check.yml)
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

Nino Katić’s noni-portfolio is a personal portfolio and blog built with Astro 7 and published at https://ninobanjaluka.github.io. It is the replacement for a nearly full free-tier WordPress site: instead of hosting software that needs database updates and server maintenance, Nino moved to a static site where content lives as Markdown files and a build step turns those files into production-ready HTML.

The product has one clear purpose: provide a durable, self-hosted home for fifteen years of continuous personal publishing across four sections — Photography, Code, Art, and Life. Its success measure is not clicks or leads; it is depth of reading. A visitor should move from one post into several others rather than leaving immediately after reaching a landing page. Continuity is the central argument: this archive is older and richer than most new personal sites.

### Why This Repository Exists

The README describes the same motivation directly: after years on WordPress, the free tier was almost full, so the author migrated to a fast static site on GitHub Pages. The repository therefore documents both the running website and its complete source of truth — text, metadata, and structure. Contributors edit files here; maintainers push changes and let GitHub Pages publish them automatically.

### What This Repository Produces

| Deliverable | Produced by | Notes |
|---|---|---|
| Static pages under `/photography`, `/code`, `/art`, `/life`, `/about`, `/tags` | Content collections plus page routes | Built once per commit |
| Permalink pages such as `/code/banjaluka-trees` | File names plus `[slug]` routes | Determined by slug, not databases |
| English and Serbian text | `.mdx` and `.sr.mdx` files | Bilingual pair per post |
| Homepage list of six recent entries | `src/pages/index.astro` | Pinned first, then newest |
| Section listing pages | `src/pages/<section>/index.astro` | Filters drafts, sorts pinned posts |
| RSS feed | `src/pages/rss.xml.js` | Only published posts |
| Sitemap | `@astrojs/sitemap` integration | Generated during build |
| JSON-LD markup | `BaseLayout` and `PostLayout` | Website, Person, AboutPage, BlogPosting |
| PWA metadata | `public/manifest.json` | Standalone app manifest |

Beginners can think of this as “a folder full of articles that Astro compiles into a website.” Experienced developers will recognize the pattern: file-system routing driven by `Astro pages`, typed content defined through `defineCollection`, and zero client-side runtime JavaScript except for language-toggle behavior and an analytics script.

## Project Structure

The repository follows a small, conventional Astro layout. Content and presentation are clearly separated:

```mermaid
graph TB
    subgraph "Content"
        CC["src/content.config.ts<br/>Typed collections"]
        CPH["src/content/photography/*.mdx"]
        CCO["src/content/code/*.mdx"]
        CTA["src/content/art/*.mdx"]
        CLF["src/content/life/*.mdx"]
    end

    subgraph "Build-time Routes"
        PX["src/pages/index.astro"]
        PIX["src/pages/code/index.astro"]
        PS["src/pages/code/[slug].astro"]
        PA["src/pages/about/index.astro"]
        RSS["src/pages/rss.xml.js"]
    end

    subgraph "Reusable Layouts and Components"
        BL["src/layouts/BaseLayout.astro"]
        PL["src/layouts/PostLayout.astro"]
        PC["src/components/PostCard.astro"]
        LT["src/components/LanguageToggle.astro"]
        SD["src/components/StructuredData.astro"]
        UQ["src/utils/posts.ts"]
    end

    subgraph "Static Assets"
        MAN["public/manifest.json"]
    end

    subgraph "Deployment"
        DEP[".github/workflows/deploy.yml"]
        PR[".github/workflows/pr-check.yml"]
    end

    CC --> CPH
    CC --> CCO
    CC --> CTA
    CC --> CLF
    PX --> CC
    PX --> UQ
    PX --> PC
    PX --> LT
    PIX --> CC
    PS --> CC
    PS --> UQ
    PS --> PC
    PL --> BL
    BL --> SD
    RSS --> CC
    RSS --> UQ
    DEP --> MAN
    PR --> MAN
```

**Diagram sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/index.astro:1-60](file://src/pages/index.astro#L1-L60)
- [src/pages/code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/about/index.astro:1-148](file://src/pages/about/index.astro#L1-L148)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [src/components/PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [src/components/StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [public/manifest.json:1-16](file://public/manifest.json#L1-L16)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)

The key directories are:

| Path | Responsibility |
|---|---|
| `src/content/` | Four section folders containing MDX posts |
| `src/content/config.ts` | Schema and glob loader for each collection |
| `src/pages/` | Route definitions; each Astro page maps to a URL path |
| `src/layouts/` | Reusable document frames |
| `src/components/` | Small reusable views |
| `src/utils/` | Shared logic, currently bilingual filtering |
| `public/` | Files copied literally into the build output |
| `.github/workflows/` | Pull-request checks and production deployment |

This organization matches the documented product rules: no database, no authentication, and publishing means committing files and rebuilding.

**Section sources**
- [README.md:1-36](file://README.md#L1-L36)
- [PRODUCT.md:1-60](file://PRODUCT.md#L1-L60)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

## Core Components

### Content Collections

`src/content.config.ts` defines the entire content model. Every post shares a base schema including title, date, excerpt, tags, draft status, pinned flag, and cover image. Each section extends that base with fields appropriate to its subject matter:

| Collection | Location Pattern | Extra Fields |
|---|---|---|
| photography | `src/content/photography` | camera, location, coverImage |
| code | `src/content/code` | tech array, repo URL, coverImage |
| life | `src/content/life` | camera, location |
| art | `src/content/art` | medium string, tools array |

The glob loader reads every `*.md` and `*.mdx` file beneath each section directory. Because both `.mdx` and `.sr.mdx` match the loader pattern, the configuration alone cannot tell them apart. That distinction is resolved later, when route pages compute the base slug and pair `.mdx` with its optional Serbian counterpart.

Every field validated here becomes available to components and queries. Draft posts remain valid Markdown but are filtered out of public URLs, lists, and feeds.

### Base Layout

`src/layouts/BaseLayout.astro` supplies the shared document shell. It constructs navigation for Photography, Code, Art, Life, About, and RSS. It builds canonical URL information, Open Graph and Twitter Card metadata, hreflang alternates for English and Serbian, and a structured data graph describing the website and its creator. The layout also sets up the initial language preference using `localStorage/post-lang` and applies CSS rules that hide English elements when the preference is Serbian.

Because the layout accepts props, individual routes control title, description, image, metadata type, and additional JSON-LD blocks without duplicating head markup.

### Post Layout

`src/layouts/PostLayout.astro` renders one article. It receives all shared fields plus section-specific ones, computes the section label, and emits a detailed JSON-LD block containing WebPage, BlogPosting, and BreadcrumbList entries. It shows camera and location for photography and life posts, stack and repository link for code posts, and medium and tools for art posts. It also accepts the rendered Serbian companion and conditional Serbian title and excerpt, while hiding any language toggle when no translation exists.

### Bilingual Companion Filter

`src/utils/posts.ts` contains a small helper used by the homepage, section index pages, and RSS generator. For every post ID, it strips an optional leading or internal `.sr` suffix and keeps only the canonical entry when a duplicate Serbian companion would otherwise appear in flat lists. This prevents a post and its Serbian pair from being shown twice on listing surfaces.

### Language Toggle

`src/components/LanguageToggle.astro` is intentionally minimal. It renders nothing when there is no known translation, showing a switch only when the surrounding route knows a Serbian companion exists. The actual toggle behavior and persistent language preference live in the pages and the base layout rather than in the component itself.

### Post Card

`src/components/PostCard.astro` renders one card inside a list view. It accepts title, date, excerpt, target URL, section, optional meta line, and pinned state. Pinned cards are visually separated, given larger title typography, and preceded by a divider label. Its grid layout switches to single-column on narrow screens.

### Structured Data

`src/components/StructuredData.astro` serializes an array of JSON-LD nodes into `<script type="application/ld+json">`. Keeping this in a small component allows the base layout and post layout to share the same injection mechanism.

### Configuration

`astro.config.mjs` sets the production site URL, disables trailing slashes, enables MDX and sitemap generation, and configures Shiki code highlighting. `package.json` declares Node scripts for development, build, preview, and formatting, along with the runtime dependencies required for this content-first static site.

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [src/components/PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [src/components/StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [package.json:1-21](file://package.json#L1-L21)

## Architecture Overview

The high-level architecture is deliberately minimal. Content lives in the repository as MDX. A build runs the configured loaders, validates frontmatter, renders Markdown into HTML, applies layouts, and writes static files into `dist`. GitHub Actions installs dependencies, runs the build, uploads the result, and publishes it under GitHub Pages.

```mermaid
flowchart TD
    Dev["Developer edits MDX files"] --> Git["Commit to main"]
    Git --> PRCheck[".github/workflows/pr-check.yml<br/>npm ci + npm run build"]
    Git --> Deploy[".github/workflows/deploy.yml<br>Build dist/<br>Upload artifact"]
    PRCheck --> Result{"Build succeeds?"}
    Result -->|"No"| BlockPull["Pull request blocked"]
    Result -->|"Yes"| Approve["Merge approved"]
    Approve --> Deploy
    Deploy --> Build["Astro load collections<br/>and generate pages"]
    Build --> Publish["Publish dist/<br/>to GitHub Pages"]
    Publish --> Visitor["Visitor requests URL"]
    Visitor --> Static["GitHub serves static HTML"]
    Static --> Reader["Reader sees post"]
```

**Diagram sources**
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/index.astro:1-60](file://src/pages/index.astro#L1-L60)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

### Request-to-Render Flow

A reader requesting a code post passes through these stages:

```mermaid
sequenceDiagram
    participant Reader as "Reader"
    participant GH as "GitHub Pages"
    participant SlugRoute as "src/pages/code/[slug].astro"
    participant Config as "src/content.config.ts"
    participant Posts as "src/utils/posts.ts"
    participant PostLayout as "src/layouts/PostLayout.astro"
    participant BaseLayout as "src/layouts/BaseLayout.astro"

    Reader->>GH: GET /code/banjaluka-trees
    GH->>SlugRoute: Resolve getStaticPaths and render
    SlugRoute->>Config: getCollection("code")
    Config-->>SlugRoute: Typed code posts
    SlugRoute->>Posts: filterSrCompanions(posts)
    Posts-->>SlugRoute: Canonical posts only
    SlugRoute->>SlugRoute: Match .sr.mdx companion
    SlugRoute->>PostLayout: Pass English + Serbian props
    PostLayout->>BaseLayout: Wrap in shared document shell
    BaseLayout->>BaseLayout: Add SEO and JSON-LD metadata
    BaseLayout-->>Reader: Static HTML
```

**Diagram sources**
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)

The important architectural point is that the entire decision tree happens during the build. There is no query layer, no session store, and no dynamic content service behind the published site.

## Detailed Component Analysis

### Terminology Reference

The codebase uses a consistent vocabulary. New contributors should learn these terms first.

| Term | Meaning | Where Used |
|---|---|---|
| section | One of the four content categories: Photography, Code, Art, Life | `src/content.config.ts`, `BaseLayout` navigation, route folders |
| post | One MDX entry under a section | Glob loader, collection schema |
| draft | Frontmatter flag indicating unpublished content | Collection schema, list filters, RSS |
| pinned | Frontmatter flag raising a post to the top of lists | Sorting logic in index pages |
| bilingual pair | An English `.mdx` plus a Serbian `.sr.mdx` sharing the same slug | `filterSrCompanions` and slug route resolution |
| collection | Typed Astro content set defined by `defineCollection` | `src/content.config.ts` |
| slug | The filename-based URL identifier | `[slug]` route params and `post.id` |

The term "section" refers to a folder under `src/content/` with its own extended schema and corresponding URL namespace. A "post" is a file inside one of those folders. A "draft" becomes visible in editing and debugging scenarios but does not enter public collections unless explicitly included. A "pinned" post appears before other entries in sorted lists. A "bilingual pair" is a matching English and Serbian file; `filterSrCompanions` treats the version without `.sr` as canonical. A "collection" is the typed container produced by `defineCollection`. A "slug" is derived from the file name and forms part of the generated route.

### Section Index and Detail Routing

Each section has two kinds of page:

| Purpose | Route Definition | Behavior |
|---|---|---|
| Section listing | `src/pages/<section>/index.astro` | Loads published posts, filters Serbian companions, sorts pinned and date, renders PostCard items |
| Individual post | `src/pages/<section>/[slug].astro` | Resolves paths statically, renders English content, resolves `.sr.mdx` companion, passes props to PostLayout |

The detail route demonstrates the full bilingual resolution process. It performs eager module loading over Serbian companion files, computes the base slug from the incoming post, finds the matching `.sr.mdx` module, extracts its default component and frontmatter values, and forwards them alongside the English data. If no Serbian companion exists, the page still renders successfully because the post layout guards against missing values.

```mermaid
flowchart TD
    Start(["Incoming slug"]) --> Load["Load code collection"]
    Load --> Filter["Filter drafts and Serbian duplicates"]
    Filter --> MapPaths["Map each post to { slug, props }"]
    MapPaths --> Select["Select matching post from props"]
    Select --> Render["Render English Content"]
    Render --> ResolveSr["Resolve *.sr.mdx module"]
    ResolveSr --> FoundSr{"Serbian companion found?"}
    FoundSr -->|"Yes"| Extract["Extract SrContent, srTitle, srExcerpt"]
    FoundSr -->|"No"| SkipSr["Leave Serbian props undefined"]
    Extract --> PostLayout["Pass all props to PostLayout"]
    SkipSr --> PostLayout
    PostLayout --> End(["Static HTML rendered"])
```

**Diagram sources**
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)

The homepage builds a similar flow but combines all four collections, annotates each post with its section and href, pins selected items first, sorts by date, and caps the list at six entries.

### RSS Feed Generation

`src/pages/rss.xml.js` follows the same conventions as the index pages. It loads published posts from each collection, removes Serbian duplicates, attaches section-specific hrefs, sorts newest first, and returns an RSS item list. This keeps subscribers off unimplemented drafts.

### Metadata Flow

Metadata construction is layered rather than centralized into a single API. The base layout defines the shared Website and Person graphs, then merges route-provided JSON-LD into one graph object. The post layout supplies BlogPosting, WebPage, and BreadcrumbList entries; the About page supplies AboutPage metadata; and the homepage supplies ProfilePage metadata. This gives each page targeted identity while avoiding duplication in the common head markup.

**Section sources**
- [src/pages/index.astro:1-200](file://src/pages/index.astro#L1-L200)
- [src/pages/code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/about/index.astro:1-148](file://src/pages/about/index.astro#L1-L148)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [src/components/PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [src/components/StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

## Dependency Analysis

```mermaid
graph LR
    Package["package.json"] --> Astro["astro ^7.0.3"]
    Package --> MDX["@astrojs/mdx ^7.0.0"]
    Package --> RSS["@astrojs/rss ^4.0.18"]
    Package --> Sitemap["@astrojs/sitemap ^3.7.3"]
    Package --> Slugger["github-slugger ^2.0.0"]

    Astro --> Content["Astro content layers"]
    MDX --> Rendering["MDX → HTML"]
    RSS --> RssRoute["src/pages/rss.xml.js"]
    Sitemap --> Build["Generate sitemap"]

    Content --> Config["src/content.config.ts"]
    Content --> Index["src/pages/index.astro"]
    Content --> SectionIndex["src/pages/*/index.astro"]
    Content --> SlugRoute["src/pages/*/\\[slug\\].astro"]

    Index --> Filter["src/utils/posts.ts"]
    SlugRoute --> Filter
    SectionIndex --> Filter
    RSS --> Filter

    SlugRoute --> PostLayout["src/layouts/PostLayout.astro"]
    PostLayout --> BaseLayout["src/layouts/BaseLayout.astro"]
    BaseLayout --> StructuredData["src/components/StructuredData.astro"]
```

**Diagram sources**
- [package.json:1-21](file://package.json#L1-L21)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/index.astro:1-60](file://src/pages/index.astro#L1-L60)
- [src/pages/code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [src/components/StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

The dependency graph is shallow and acyclic. Import relationships flow downward from pages to layouts, from layouts to components, and from everything to content utilities. There are no circular imports visible among the analyzed files, which makes extending the site predictable: add a new field to a collection schema, then add it to the receiving layout prop interface.

### External System Dependencies

| System | Role | Risk |
|---|---|---|
| GitHub Pages | Static host for published site | Requires `dist/` and correct branch/environment setup |
| Google Fonts | Preconnect and stylesheet links in base layout | Network-dependent third-party resource |
| GoatCounter | Analytics pixel loaded via inline script | Optional telemetry |
| npm registry | Dependency installation during CI/CD | Build failures if registry or package-lock drift occurs |

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)

## Performance Considerations

This site derives its performance from what it deliberately omits. There is no backend framework, no client-side router, no hydration-by-default JavaScript bundle, and no database connection during rendering. Astro builds static files once, and GitHub Pages delivers them.

From an implementation standpoint:

1. **Build-time rendering reduces runtime cost.** Every post is converted to HTML during `npm run build`. The deployed artifact is already transformed content.
2. **Static path generation avoids per-request computation.** `getStaticPaths` enumerates all published entries once, producing direct route parameters rather than falling back to a generic catch-all handler at runtime.
3. **Collections restrict input early.** The globs scope scanning to section directories, and the schemas reject malformed frontmatter at build time.
4. **Language handling avoids heavy libraries.** The preferred-language choice persists in `localStorage` and is applied with simple DOM attribute toggles and `style is:inline` rules.
5. **Sitemap is integrated at the plugin layer.** No manual traversal is needed; `@astrojs/sitemap` participates in the existing Astro build pipeline.

Optimization opportunities include auditing the size of images referenced through `coverImage`, moving large background assets like `public/images/hero-bg.jpg` behind responsive techniques where suitable, and reviewing whether additional client-side JavaScript is ever introduced unnecessarily through page-local scripts.

**Section sources**
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [package.json:1-21](file://package.json#L1-L21)

## Troubleshooting Guide

| Symptom | Likely Cause | Resolution |
|---|---|---|
| Post does not appear in lists or feeds | Frontmatter sets `draft: true` | Change the value to `false`, or update the filter to include drafts temporarily |
| Section index shows both English and Serbian versions | Missing companion filtering | Verify `filterSrCompanions` is wrapping the collected posts |
| Bilingual toggle remains hidden | No `.sr.mdx` file paired with slug | Create the Serbian file, ensure naming follows the existing pattern |
| Build fails after changing frontmatter | Field type mismatch | Compare added fields with the base and extended schemas in `src/content.config.ts` |
| New section route does not compile | Missing `[slug].astro` page | Add both a listing index and a dynamic slug page |
| Deploy job fails on GitHub Actions | Missing Node install or invalid build | Confirm `setup-node`, `npm ci`, and `npm run build` succeed locally first |
| RSS feed misses posts | Same draft and companion-filter rules as listings | Confirm post is published and not duplicated |

Common failure points for beginners:

- Forgetting that `draft` suppresses content even though the Markdown parses cleanly.
- Renaming a file without updating its implied slug, since routes come from file names.
- Adding a new collection field without extending both `baseSchema` and the relevant collection schema.
- Expecting the language toggle to work automatically when only one language exists; the component hides itself unless `hasTranslation` is true.
- Changing frontmatter format without keeping date strings compatible with the coerced date schema.

For maintainers:

- Review `package.json` and `.github/workflows/*` together when upgrading Astro, since the CI matrix pins specific Node behavior and uses `--legacy-peer-deps`.
- Test the complete build before pushing to main, since deployment depends entirely on a successful `dist/` artifact.
- Respect parity: a Serbian entry should accompany an English one according to the product principle that a reader never meets a dead language toggle.

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [package.json:1-21](file://package.json#L1-L21)

## Conclusion

noni-portfolio is a small, intentionally plain static site with one strong contract: the repository is the entire system. Markdown files define content, Astro types it, pages compose it into readable web pages, and GitHub Actions publish the result. Nothing is more complex than that chain.

Its advantages follow from that simplicity. Anyone with read access can understand how a file becomes a URL. Contributors can extend sections by adding files and matching schemas. Maintainees can change fonts, metadata, or deployment steps without learning a CMS. Readers receive fast pages without a runtime dependency they did not ask for.

The trade-offs are also visible. Bilingual support relies on file pairs and client-side display toggles rather than separate URL trees. All lists recompute published collections at build time, including the shared sort order. No contact form, metrics backend, or editor lives in this repository by design. That absence is intentional, not accidental: the product promises depth and continuity, not conversion funnels.

If you are new to Astro, begin with `README.md`, locate the English and Serbian files under `src/content`, and observe how `src/pages/code/[slug].astro` connects them. If you are experienced, extend `src/content.config.ts`, add the corresponding field to `PostLayout.astro`, and verify that lists, RSS, and structured metadata all remain consistent.

## Appendices

### Practical First Steps

| Goal | Next Step |
|---|---|
| Understand the site quickly | Read `README.md` and browse the listed public URLs |
| Find a post’s location | Search under `src/content/<section>` for its `.mdx` file |
| See how a URL is generated | Read the matching `<section>/[slug].astro` route |
| Check shared content rules | Inspect `src/content.config.ts` |
| Edit the site shell | Open `src/layouts/BaseLayout.astro` |
| Change the landing page | Open `src/pages/index.astro` |
| Add an SEO profile | Extend the JSON-LD passed through `BaseLayout` props |
| Preview locally | Use the `dev` script declared in `package.json` |
| Validate before publishing | Run the `build` script used by both workflow jobs |

### Glossary Expansion

- **Section**: A content category folder and its typed collection.
- **Post**: One article under a section.
- **Draft**: A marked-but-unpublished post.
- **Pinned**: A post promoted above other items in lists.
- **Bilingual pair**: Matching English and Serbian files sharing a slug.
- **Collection**: An Astro-defined, schema-backed group of posts.
- **Slug**: Filename-based path identifier for a post.
- **Static path**: A precomputed route emitted during the build.
- **Frontmatter**: YAML-like metadata preceding post content.