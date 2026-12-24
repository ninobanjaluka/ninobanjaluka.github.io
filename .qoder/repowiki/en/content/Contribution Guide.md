# Contribution Guide

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [PRODUCT.md](file://PRODUCT.md)
- [package.json](file://package.json)
- [.prettierrc](file://.prettierrc)
- [.editorconfig](file://.editorconfig)
- [.github/workflows/pr-check.yml](file://.github/workflows/pr-check.yml)
- [.github/workflows/deploy.yml](file://.github/workflows/deploy.yml)
- [astro.config.mjs](file://astro.config.mjs)
- [src/content.config.ts](file://src/content.config.ts)
- [src/utils/posts.ts](file://src/utils/posts.ts)
- [src/pages/rss.xml.js](file://src/pages/rss.xml.js)
- [src/pages/index.astro](file://src/pages/index.astro)
- [src/pages/photography/index.astro](file://src/pages/photography/index.astro)
- [src/pages/photography/[slug].astro](file://src/pages/photography/[slug].astro)
- [src/pages/tags/[tag].astro](file://src/pages/tags/[tag].astro)
- [src/components/LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [src/layouts/BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [src/layouts/PostLayout.astro](file://src/layouts/PostLayout.astro)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Writing a New Section or Feature](#writing-a-new-section-or-feature)
7. [Bilingual Contribution Conventions](#bilingual-contribution-conventions)
8. [Branching Strategy and Pull Requests](#branching-strategy-and-pull-requests)
9. [Formatting Requirements](#formatting-requirements)
10. [Testing Expectations](#testing-expectations)
11. [Review Checklist](#review-checklist)
12. [Commit Message Conventions](#commit-message-conventions)
13. [Open TODOs You Can Pick Up](#open-todos-you-can-pick-up)
14. [Conclusion](#conclusion)

## Introduction

This guide helps collaborators extend **noni-portfolio**, a personal portfolio and blog built with Astro 7 that showcases four curated sections: **Photography**, **Code**, **Art**, and **Life**. It is written to be welcoming to first-time contributors while remaining precise about project conventions, so you can contribute confidently whether you are adding a post, a translation, a new content section, or a small UI tweak.

The site is hosted on GitHub Pages as a static build — there is no server, no database, and no authentication. Contributing means committing content files (MDX) and rebuilding the site. The live URL is referenced in [README.md](file://README.md).

For background on the product vision — who the audience is, what "depth over conversion" means, and why parity between English and Serbian matters — see [PRODUCT.md](file://PRODUCT.md). That document also notes open undecided items you may consider picking up.

**Section sources**
- [README.md:1-36](file://README.md#L1-L36)
- [PRODUCT.md:1-60](file://PRODUCT.md#L1-L60)

## Project Structure

The repository follows an Astro conventions layout:

| Directory | Responsibility |
| --- | --- |
| `src/content/` | Collection data grouped by section (`art`, `code`, `life`, `photography`), each with paired `.mdx` and `.sr.mdx` translations |
| `src/pages/` | Route definitions — section index pages and `[slug].astro` detail routes |
| `src/layouts/` | `BaseLayout.astro` (chrome, nav, footer, JSON-LD, `<head>`) and `PostLayout.astro` (per-post page shell) |
| `src/components/` | Reusable UI components (`LanguageToggle`, `PostCard`, `StructuredData`) |
| `src/utils/` | Shared helpers such as `posts.ts` for companion filtering |
| `public/` | Static assets served at `/` (images, audio, manifest) |
| `.github/workflows/` | CI jobs (`pr-check.yml`, `deploy.yml`) |
| Root configuration | `.prettierrc`, `.editorconfig`, `package.json`, `astro.config.mjs` |

```mermaid
graph TB
    subgraph "Configuration"
        PJSON["package.json"]
        ASTROCFG["astro.config.mjs"]
        CONTENTCFG["src/content.config.ts"]
    end

    subgraph "Content"
        PHOTOCF["src/content/photography/*.mdx"]
        CODECF["src/content/code/*.mdx"]
        ARTCF["src/content/art/*.mdx"]
        LIFECF["src/content/life/*.mdx"]
    end

    subgraph "Routes"
        INDEX["src/pages/index.astro"]
        PHOTOPAGE["src/pages/photography/*.astro"]
        SLUGPAGE["src/pages/*/[slug].astro"]
        TAGSPAGE["src/pages/tags/[tag].astro"]
        RSS["src/pages/rss.xml.js"]
    end

    subgraph "Layouts & Components"
        BASE["src/layouts/BaseLayout.astro"]
        POST["src/layouts/PostLayout.astro"]
        LCARD["src/components/PostCard.astro"]
        LANGTOG["src/components/LanguageToggle.astro"]
        UTILS["src/utils/posts.ts"]
    end

    PJSON --> ASTROCFG
    ASTROCFG --> CONTENTCFG
    CONTENTCFG --> PHOTOCF
    CONTENTCFG --> CODECF
    CONTENTCFG --> ARTCF
    CONTENTCFG --> LIFECF
    PHOTOCF --> PHOTOPAGE
    CODECF --> SLUGPAGE
    ARTCF --> SLUGPAGE
    LIFECF --> SLUGPAGE
    PHOTOPAGE --> LCARD
    SLUGPAGE --> POST
    POST --> BASE
    LCARD --> BASE
    INDEX --> LCARD
    TAGSPAGE --> UTILS
    RSS --> UTILS
```

**Diagram sources**
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Core Components

### Content Collections and Schema

All posts are validated against schemas defined in [src/content.config.ts](file://src/content.config.ts). A shared `baseSchema` enforces common fields, and each collection extends it with section-specific fields:

| Field | Type | Scope | Notes |
| --- | --- | --- | --- |
| `title` | string | all | Required; drives page title and listing cards |
| `date` | date | all | Required; sorting key across lists |
| `excerpt` | string | all | Required; listing card excerpt |
| `tags` | string[] | all (optional) | Used for tag-based listing pages |
| `draft` | boolean | all (default `false`) | Posts marked draft are excluded from public routes and RSS |
| `pinned` | boolean | all (default `false`) | Pinned posts sort before others within a section |
| `coverImage` | string | photography, code, art (optional) | Cover asset reference |
| `camera` | string | photography, life (optional) | Camera used |
| `location` | string | photography, life (optional) | Shoot location |
| `tech` | string[] | code (optional) | Technologies list |
| `repo` | url | code (optional) | Repository link |
| `medium` | string | art (optional) | Medium used |
| `tools` | string[] | art (optional) | Tools list |

Collections are discovered via glob loaders scoped to their `src/content/<section>` directories, which is why translating a file only requires placing a matching `.sr.mdx` next to its English counterpart.

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

### Companion Filtering

Because every post has an English original and a Serbian companion, duplicate entries would otherwise appear in lists. [src/utils/posts.ts](file://src/utils/posts.ts) provides `filterSrCompanions`, which keeps only one representative per pair by comparing IDs and stripping `.sr` suffixes. Every index route and the RSS feed use this helper so both languages never render side by side as separate cards.

```mermaid
flowchart TD
    Start([getCollection posts]) --> MapIds["Map post IDs into a Set"]
    MapIds --> Filter["Filter each post"]
    Filter --> Strip["Compute base id by removing '.?sr'"]
    Strip --> Check{"base === post.id<br/>or base not in ids?"}
    Check -->|Yes| Keep["Keep post"]
    Check -->|No| Drop["Drop companion"]
    Keep --> End([Return deduplicated list])
    Drop --> End
```

**Diagram sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

### Language Toggle

The language switcher lives in [src/components/LanguageToggle.astro](file://src/components/LanguageToggle.astro). It conditionally renders a button based on a `hasTranslation` prop. The toggle logic itself runs in the browser and reads/writes the `post-lang` key in `localStorage`. BaseLayout injects a small inline script that mirrors this preference into a `data-lang-pref` attribute so CSS can swap visible text blocks without JavaScript blocking.

**Section sources**
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)

## Architecture Overview

The site builds statically. At build time, Astro scans `src/content` according to [src/content.config.ts](file://src/content.config.ts), resolves each collection's schema, and generates pages from the matching routes under `src/pages`. Index pages collect all non-draft posts, filter companions, sort pinned-first then by date, and render them through `PostCard`. Detail pages resolve the slug, locate the Serbian companion (if any), and pass both languages into `PostLayout`, which surfaces the appropriate copy depending on user preference.

```mermaid
sequenceDiagram
    participant Dev as "Developer"
    participant Astro as "Astro Build"
    participant Loader as "Content Loader"
    participant Router as "Page Router"
    participant Layout as "Layout Layer"
    participant Output as "dist/"

    Dev->>Astro: npm run build
    Astro->>Loader: defineCollection globs scan src/content
    Loader-->>Astro: typed CollectionEntry objects
    Astro->>Router: resolve routes under src/pages
    Router->>Router: getStaticPaths / dynamic imports
    Router->>Layout: render PostLayout + BaseLayout
    Layout->>Output: emit HTML pages
    Output-->>Dev: build artifacts
```

**Diagram sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)

## Detailed Component Analysis

### BaseLayout — Chrome, Navigation, JSON-LD, Open Graph

`BaseLayout.astro` is the root shell for every page. It declares:

- A `nav` array defining the top navigation labels and hrefs. This is the single place to add a menu entry — adding a new section requires touching this array plus the corresponding index route.
- Canonical URL construction and Open Graph / Twitter Card meta.
- Hreflang annotations pointing `en`, `sr`, and `x-default` at the same URL, since language switching is client-side rather than URL-based.
- Structured data graph entries for `WebSite`, `Person`, plus additional `ProfilePage` and `AboutPage` payloads passed through `jsonLd`.
- An inline `<script>` that reads `localStorage.getItem('post-lang')` and sets `data-lang-pref` so CSS rules can hide/show `data-lang="en"` and `data-lang="sr"` blocks.

When adding a new section, update the `nav` array here, or the menu will link to a missing route.

**Section sources**
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)

### PostLayout — Per-Post Shell and Companion Handling

`PostLayout.astro` consumes props spread from each `[slug].astro` route and exposes both the primary content and optional Serbian variants (`SrContent`, `srExcerpt`, `srTitle`). Its `Props` interface documents every field accepted from the collections plus the companion extras. The layout decides visibility of translation UI based on whether `SrContent` was provided.

```mermaid
classDiagram
    class Props {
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
        +string coverImage
        +object SrContent
        +string srExcerpt
        +string srTitle
    }
    class BaseLayout {
        +string title
        +string description
        +string image
        +string type
        +Record jsonLd
    }
    class LanguageToggle {
        +boolean hasTranslation
    }
    PostLayout --> BaseLayout : "wraps"
    PostLayout --> LanguageToggle : "uses"
```

**Diagram sources**
- [src/layouts/PostLayout.astro:1-60](file://src/layouts/PostLayout.astro#L1-L60)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

**Section sources**
- [src/layouts/PostLayout.astro:1-60](file://src/layouts/PostLayout.astro#L1-L60)

### Index Routes and PostCard

Each section index route (`src/pages/photography/index.astro`, `src/pages/code/index.astro`) follows the same shape: fetch the collection, exclude drafts, filter companions, pin-sort, then map into `PostCard`. `PostCard.astro` renders the card markup including the date (formatted `en-GB`), section label, title, excerpt, and an optional meta line. It accepts a `pinned` flag that adds a distinct visual state and a `pinned-divider` above non-pinned entries.

The homepage ([src/pages/index.astro](file://src/pages/index.astro)) merges all four collections, attaches a `section` and `href` shape, sorts pinned-first then newest-first, and slices the result to six entries. It also wires the hero-level language toggle for the landing block.

**Section sources**
- [src/pages/photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)
- [src/pages/code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)
- [src/pages/index.astro:1-200](file://src/pages/index.astro#L1-L200)
- [src/components/PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)

### Slug Routes and Dynamic Paths

`[slug].astro` templates under each section are responsible for resolving individual posts. They:

1. Import `getCollection` and `render` from `astro:content`.
2. Implement `getStaticPaths()` returning `{ params: { slug }, props: { post } }` for each non-draft post.
3. Resolve the base ID, look up the matching `.sr.mdx` module via `import.meta.glob`, and extract `SrContent`, `srExcerpt`, and `srTitle`.
4. Pass everything into `PostLayout`.

The pattern is identical across `photography`, `code`, `art`, and `life`; the only differences are which frontmatter fields (camera/location vs. tech/repo vs. medium/tools) are forwarded.

**Section sources**
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)

### Tag Listing Page

[src/pages/tags/[tag].astro](file://src/pages/tags/[tag].astro) computes the set of all tags across all collections, emits a static path per unique tag, and filters posts belonging to that tag. It excludes drafts and applies the pinned-first, date-descending sort.

```mermaid
flowchart TD
    Entry(["getStaticPaths"]) --> Gather["getCollection for all four collections"]
    Gather --> Dedup["filterSrCompanions"]
    Dedup --> Extract["collect unique tags"]
    Extract --> Emit["emit one path per tag"]
    Emit --> Render["render posts filtered by tag"]
    Render --> Sort["pin sort + date desc"]
    Sort --> List["map into tag-page__item links"]
```

**Diagram sources**
- [src/pages/tags/[tag].astro:1-148](file://src/pages/tags/[tag].astro#L1-L148)

**Section sources**
- [src/pages/tags/[tag].astro:1-148](file://src/pages/tags/[tag].astro#L1-L148)

### RSS Feed

[src/pages/rss.xml.js](file://src/pages/rss.xml.js) is an Astro API endpoint that exports `GET`. It fetches all four collections excluding drafts, filters companions, attaches an `href`, flattens them into a single array, sorts newest-first, and returns the RSS payload. New collections must be added here or they will not appear in the feed.

**Section sources**
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

## Writing a New Section or Feature

Adding a new content section is the most involved contributor workflow. Follow these steps in order, and verify after each step with `npm run dev`.

### Step 1 — Create the content folder

Create `src/content/<new-section>/` and add your first entry as `<slug>.mdx` with frontmatter following `baseSchema` plus any extension fields you define later. See an example frontmatter structure in [src/content/photography/golden-hour-vrbas.mdx](file://src/content/photography/golden-hour-vrbas.mdx).

### Step 2 — Extend baseSchema or define a new collection schema

Edit [src/content.config.ts](file://src/content.config.ts). Either extend `baseSchema` with new shared fields, or register a new collection using `defineCollection` with a glob loader scoped to the new directory. Export the collection through the `collections` object so Astro registers it.

### Step 3 — Create the matching route(s)

Create `src/pages/<new-section>/index.astro` mirroring the existing pattern: fetch the collection, exclude drafts, filter companions, pin-sort, and render `PostCard`. Create `src/pages/<new-section>/[slug].astro` implementing `getStaticPaths` and resolving `SrContent` if present. If the new section uses extra frontmatter, forward those into `PostLayout` props.

### Step 4 — Wire navigation

Add the section entry to the `nav` array inside [src/layouts/BaseLayout.astro](file://src/layouts/BaseLayout.astro). Without this, the section exists but is unreachable from the menu. Optionally add a link in the homepage recent section and in the main grid links.

### Step 5 — Update sitemap and RSS

Astro's sitemap integration (registered in [astro.config.mjs](file://astro.config.mjs)) picks up published pages automatically once the route exists. The RSS generator, however, is hand-maintained in [src/pages/rss.xml.js](file://src/pages/rss.xml.js), so add the new collection explicitly there or entries will be missing from feeds.

```mermaid
flowchart TD
    Start([New section]) --> Content["Create src/content/<section> folder"]
    Content --> Schema["Extend baseSchema or add collection in content.config.ts"]
    Schema --> RouteIdx["Create pages/<section>/index.astro"]
    RouteIdx --> RouteSlug["Create pages/<section>/[slug].astro"]
    RouteSlug --> Nav["Add nav entry in BaseLayout"]
    Nav --> RSS["Register collection in rss.xml.js"]
    RSS --> Verify["Run npm run dev and npm run build"]
    Verify --> Done([Section live])
```

**Diagram sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/<section>/index.astro](file://src/pages/photography/index.astro#L1-L44)
- [src/pages/<section>/[slug].astro](file://src/pages/photography/[slug].astro#L1-L41)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

## Bilingual Contribution Conventions

English is the default and canonical language; Serbian is offered alongside where a translation exists. The rules below keep parity intact.

| Rule | Details |
| --- | --- |
| Pair files | For every `<slug>.mdx`, create `<slug>.sr.mdx` in the same `src/content/<section>/` folder |
| Align frontmatter | Keep `title`, `date`, `excerpt`, `tags`, `draft`, `pinned`, and `coverImage` aligned between both versions where meaningful |
| Do not translate absent SR files | If a post has no Serbian version, leave it as `<slug>.mdx` only; the toggle simply won't show |
| Preserve identity | Companion pairs are resolved by filename, so the two files must share exactly the same basename (minus `.sr`) |
| Respect voice | As stated in [PRODUCT.md](file://PRODUCT.md), the Serbian voice should be idiomatic and local (Banjaluka spelling), not a literal translation of the English register |
| No dead toggles | Parity is treated as a promise; avoid leaving a Serbian reader with a broken toggle or a missing translation |

The lookup chain that makes this work spans `getCollection`, `import.meta.glob` scanning `*.sr.mdx`, and `filterSrCompanions` deduplication. Any break in naming breaks pairing.

**Section sources**
- [PRODUCT.md:1-60](file://PRODUCT.md#L1-L60)
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

## Branching Strategy and Pull Requests

### Default branch

`main` is the production-tracked branch. Pull requests are evaluated against `main`.

### PR requirements

Every pull request targeting `main` triggers the automated check in [.github/workflows/pr-check.yml](file://.github/workflows/pr-check.yml). That job:

1. Checks out the branch
2. Sets up Node.js 22 with npm cache
3. Installs dependencies with `npm ci --legacy-peer-deps`
4. Runs `npm run build`

**The build must pass before merge.** Because the CI runs a full static build, any schema violation, missing route, or import error fails the pipeline immediately.

### Review flow

1. Create a descriptive feature branch (e.g., `feat/add-banjaluka-trees-code-post`).
2. Commit changes with meaningful messages.
3. Open a PR against `main` and fill in the description explaining *what* changed and *why*.
4. Wait for the `PR Check` status to turn green.
5. Request review. Address requested changes; note that re-running `npm run format` locally avoids CI-only churn.
6. Once reviews and checks pass, the maintainer merges.

The deploy job ([.github/workflows/deploy.yml](file://.github/workflows/deploy.yml)) runs separately on pushes to `main` and publishes to GitHub Pages. It also installs via `npm ci --legacy-peer-deps` and builds before uploading the `dist/` artifact.

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> NeedsReview : "push to feature branch"
    NeedsReview --> Checking : "open or update PR"
    Checking --> Green : "npm ci + build succeed"
    Checking --> Red : "build fails"
    Green --> NeedsReview : "requested changes"
    Red --> NeedsReview : "fix build"
    NeedsReview --> Merged : "approved by maintainer"
    Merged --> Published : "deploy job runs on main"
    Published --> [*]
```

**Diagram sources**
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)

**Section sources**
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)

## Formatting Requirements

Two mechanisms enforce consistent formatting: `.editorconfig` for editor behavior and `.prettierrc` for Prettier-driven formatting.

### EditorConfig defaults

Per [.editorconfig](file://.editorconfig):

| Setting | Value | Meaning |
| --- | --- | --- |
| `indent_style` | `space` | Use spaces, never tabs |
| `indent_size` | `2` | Two spaces per indent level |
| `end_of_line` | `lf` | Unix-style line endings on all files |
| `charset` | `utf-8` | UTF-8 encoding |
| `trim_trailing_whitespace` | `true` | Strip trailing spaces |
| `insert_final_newline` | `true` | Ensure a newline at EOF |

These apply to all files under the repo root and override per-file editor settings.

### Prettier options

Per [.prettierrc](file://.prettierrc):

| Option | Value | Effect |
| --- | --- | --- |
| `semi` | `true` | Always terminate statements with semicolons |
| `singleQuote` | `false` | Use double quotes for strings |
| `tabWidth` | `2` | Two-space indentation in formatted files |
| `trailingComma` | `all` | Trailing commas in arrays/objects/objects |
| `printWidth` | `100` | Wrap at 100 columns |

Together these produce deterministic output. Run `npm run format` (defined in [package.json](file://package.json)) to apply formatting to the entire `src/` tree before opening a PR. If you have auto-format-on-save enabled, point it at Prettier using the `.prettierrc` profile so your editor stays in sync with the config.

### File-type specific guidance

| File type | Indentation | Line ending | Quoting |
| --- | --- | --- | --- |
| MDX | 2 spaces (EditorConfig) | LF | Double quotes per `.prettierrc` |
| Astro (.astro) | 2 spaces (EditorConfig) | LF | Double quotes |
| JS (.js) | 2 spaces (EditorConfig) | LF | Double quotes, semicolons |
| CSS (.css) | 2 spaces (EditorConfig) | LF | Quotes only where needed |

**Section sources**
- [.editorconfig:1-9](file://.editorconfig#L1-L9)
- [.prettierrc:1-7](file://.prettierrc#L1-L7)
- [package.json:1-21](file://package.json#L1-L21)

## Testing Expectations

There is no test suite — instead, verification is manual plus CI-gated:

1. **Start the dev server**: `npm run dev`. Confirm the route, layout, and content load in the browser.
2. **Verify bilingual behavior**: With an English post only, confirm no language toggle appears. With a paired `.sr.mdx`, confirm the toggle shows and switches text blocks as expected.
3. **Run the build**: `npm run build`. This is exactly what the CI does, so anything that passes here is guaranteed to pass in PR checks.
4. **Preview the production output**: `npm run preview` to serve the built `dist/` directory locally.
5. **Check generated outputs**: Visit the section listing, tag page, and `/rss.xml` to confirm entries are present and sorted correctly.
6. **Trigger CI**: Push to your branch and wait for the `PR Check` job to turn green.

Common failure modes caught early:

- A new collection not exported from `src/content.config.ts` → build succeeds but the route lists nothing.
- A typo in frontmatter keys → Zod validation errors during build.
- Missing `nav` entry → route works but is unreachable from the menu.
- Missing companion registration in `src/pages/rss.xml.js` → RSS omits the section.

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

## Review Checklist

Use this checklist when reviewing a pull request.

- [ ] **Build green** — `npm run build` passes locally; CI status is green.
- [ ] **Format clean** — `npm run format` reports no changes; no trailing whitespace or wrong line endings introduced.
- [ ] **Frontmatter valid** — All required `baseSchema` fields present (`title`, `date`, `excerpt`); optional fields match declared types.
- [ ] **Draft gate respected** — `draft: true` posts are excluded from listings and RSS; only publishable entries should carry `draft: false`.
- [ ] **Pinned sorting correct** — Pinned posts appear first within the section, then by descending date.
- [ ] **No companion duplicates** — `filterSrCompanions` prevents an `.sr.mdx` from appearing as a separate card.
- [ ] **Navigation updated** — New routes added to `nav` in `BaseLayout.astro` if externally reachable.
- [ ] **RSS updated** — New collections wired into `src/pages/rss.xml.js`.
- [ ] **Bilingual parity reviewed** — Paired `.mdx` and `.sr.mdx` frontmatter aligned; no orphaned translations.
- [ ] **Assets referenced safely** — Images under `src/assets/blog/` or `public/` actually exist.
- [ ] **SEO metadata set** — Title and description populated in the relevant page/component.
- [ ] **No regressions in existing sections** — Photography, Code, Art, and Life still render correctly.

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

## Commit Message Conventions

Adopt clear, short commit messages that explain intent. Suggested shapes:

| Change type | Example prefix | Example message |
| --- | --- | --- |
| Adding content | `content:` | `content: add making-things-not-useful art piece` |
| Adding translation | `i18n:` | `i18n: pair sr.mdx for banjaluka-trees` |
| Fixing a bug | `fix:` | `fix: rss feed missing art collection entries` |
| Updating formatting | `fmt:` | `fmt: align quoting with .prettierrc` |
| Refactoring | `refactor:` | `refactor: extract pinned sort into posts utility` |
| Updating docs | `docs:` | `docs: add contribution guide` |

Rules of thumb:

- One purpose per commit.
- Lowercase prefixes.
- Imperative mood ("add", not "added").
- Reference the section or file scope when ambiguous.

The CI build is cheap enough to run between commits — it catches schema and import errors early, before they accumulate.

**Section sources**
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)

## Open TODOs You Can Pick Up

[PRODUCT.md](file://PRODUCT.md) documents several undecided items that represent natural entry points for contributions:

| Topic | Status | Suggested work |
| --- | --- | --- |
| Fifth content section | Undecided | Explore whether a fifth section earns its place beyond the current four |
| Serbian URL subtree | Undecided | Consider moving Serbian into its own URL subtree rather than relying on the client-side toggle |
| Analytics baseline | In place via GoatCounter | Track reading depth signals to inform future UX decisions |
| Testimonials / metrics / press | Absent by design | These absences are intentional per the product brief; do not fabricate them |

A particularly concrete starting task is evaluating the Serbian URL-subtree question — it touches routing, hreflang handling in `BaseLayout`, the language toggle, and companion resolution logic across all `[slug].astro` routes. Another low-risk task is surfacing a reading-depth signal from GoatCounter analytics into the product evidence section of `PRODUCT.md`.

**Section sources**
- [PRODUCT.md:1-60](file://PRODUCT.md#L1-L60)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)

## Conclusion

Extending noni-portfolio is straightforward because the project is deliberately small and consistent: one schema, one layout pair, one routing convention, and one deduplication rule. When contributing:

- Add content under `src/content/<section>/<slug>.mdx`.
- Register or extend schemas in [src/content.config.ts](file://src/content.config.ts).
- Mirror the index and `[slug]` routes under `src/pages`.
- Wire the new section into navigation and RSS.
- Pair every English post with a `.sr.mdx` translation.
- Format with `npm run format` and verify with `npm run build` before pushing.
- Open a PR against `main` and keep the `PR Check` job green.

Thank you for helping keep the archive alive and readable. The best contribution is one that makes older work easier to reach — which is precisely the principle the product stands on.