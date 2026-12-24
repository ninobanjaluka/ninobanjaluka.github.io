# Frequently Asked Questions

<cite>
**Referenced Files in This Document**   
- [README.md](file://README.md)
- [package.json](file://package.json)
- [astro.config.mjs](file://astro.config.mjs)
- [.prettierrc](file://.prettierrc)
- [src/content.config.ts](file://src/content.config.ts)
- [src/utils/posts.ts](file://src/utils/posts.ts)
- [src/components/PostCard.astro](file://src/components/PostCard.astro)
- [src/layouts/PostLayout.astro](file://src/layouts/PostLayout.astro)
- [src/pages/code/[slug].astro](file://src/pages/code/[slug].astro)
- [src/pages/photography/index.astro](file://src/pages/photography/index.astro)
- [src/content/code/banjaluka-trees.mdx](file://src/content/code/banjaluka-trees.mdx)
- [src/content/code/banjaluka-trees.sr.mdx](file://src/content/code/banjaluka-trees.sr.mdx)
- [.github/workflows/pr-check.yml](file://.github/workflows/pr-check.yml)
- [.github/workflows/deploy.yml](file://.github/workflows/deploy.yml)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Questions for New Contributors](#questions-for-new-contributors)
4. [Questions for Maintainers](#questions-for-maintainers)
5. [Architecture Overview](#architecture-overview)
6. [Troubleshooting Guide](#troubleshooting-guide)
7. [Conclusion](#conclusion)
8. [Appendices](#appendices)

## Introduction

This document is a practical Q&A handbook for the noni-portfolio repository, an Astro 7 personal portfolio and blog published at `https://ninobanjaluka.github.io`. It answers everyday authoring and maintenance questions using concrete file paths, commands, and short code examples taken directly from this repository.

The site contains four content sections: **Photography**, **Code**, **Art**, and **Life**. Each section is backed by an Astro Content Collection whose files live under `src/content/<section>/`. Posts are written as Markdown or MDX, support bilingual Serbian translations, and are excluded automatically when marked as drafts. The build is automated on GitHub Actions and deployed to GitHub Pages.

[No sources needed since this section summarizes without analyzing specific files]

## Project Structure

At a glance:

| Area | Responsibility | Representative path |
|---|---|---|
| Site configuration | Astro entrypoint, integrations, Markdown defaults | `astro.config.mjs` |
| Content schema | Zod schemas and glob loaders for each collection | `src/content.config.ts` |
| Static pages | Section lists, single posts, dashboard, RSS, 404 | `src/pages/**` |
| Layouts | Base chrome and post shell with structured data | `src/layouts/*` |
| Components | Post card, language toggle, structured data | `src/components/*` |
| Utilities | Shared filtering helpers such as Serbian translation matching | `src/utils/posts.ts` |
| Workflows | PR check and GitHub Pages deployment | `.github/workflows/*.yml` |
| Formatting rules | Prettier conventions used across source | `.prettierrc` |

```mermaid
graph TB
    Content["Content Collections<br/>src/content/{photography,code,life,art}"] --> Config["Collection Registration<br/>src/content.config.ts"]
    Config --> Astro["Astro Build<br/>astro.config.mjs"]
    Astro --> Pages["Static Pages<br/>src/pages"]
    Pages --> Layouts["Layouts<br/>src/layouts"]
    Layouts --> Components["Components<br/>src/components"]
    Components --> Cards["Post Card<br/>src/components/PostCard.astro"]
    Pages --> SinglePosts["Single Post Route<br/>src/pages/code/[slug].astro"]
    SinglePosts --> Filter["Translation Filter<br/>src/utils/posts.ts"]
    Layouts --> Language["Language Toggle<br/>src/components/LanguageToggle.astro"]
```

**Diagram sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/components/PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)

**Section sources**
- [README.md:1-14](file://README.md#L1-L14)
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Questions for New Contributors

### How do I write a new post?

Pick the folder that matches your section:

- Photography: `src/content/photography/your-post-name.mdx`
- Code: `src/content/code/your-post-name.mdx`
- Life: `src/content/life/your-post-name.mdx`
- Art: `src/content/art/your-post-name.mdx`

Every post must contain frontmatter with these required fields:

| Field | Type | Purpose |
|---|---|---|
| `title` | string | Page title and listing headline |
| `date` | date | Sort order and publication metadata |
| `excerpt` | string | Short description shown in the list and page preview |
| `draft` | boolean, optional | When `true`, the post is filtered out of generated routes and index pages |
| `pinned` | boolean, optional | When `true`, the post appears first with a pinned label |
| `tags` | string array, optional | Metadata keywords used by listing and structured data |
| `coverImage` | string, optional | Hero image; falls back to `/nino.jpg` if absent |

Section-specific fields are defined by their collection schema:

- **Photography**: `camera` and `location` strings.
- **Code**: `tech` string array and `repo` URL string.
- **Art**: `medium` string and `tools` string array.

A minimal authoring workflow:

1. Create the MDX file.
2. Add required frontmatter.
3. Write your content using Markdown headings, paragraphs, lists, and Astro asset imports where relevant.
4. Run the dev server.
5. Publish the PR once the build succeeds.

A complete representative code example is available at the code section post referenced below.

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)
- [src/content/code/banjaluka-trees.mdx:1-41](file://src/content/code/banjaluka-trees.mdx#L1-L41)

### What is the difference between a draft and a published post?

A draft has `draft: true` in its frontmatter. Draft handling is enforced in two places:

1. Index listings use `getCollection("<section>", ({ data }) => !data.draft)` so unpublished posts never appear on listing pages.
2. Single-post routes also call `getCollection(...)` with the same filter before computing static paths.

Because `filterSrCompanions` operates only on the posts returned by `getCollection`, a Serbian companion file paired with a draft English post remains filtered out as well. To make a draft visible, remove `draft: true` or set it to `false`.

**Section sources**
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

### How do I add a new photo or code project?

Use the existing section folders rather than creating ad-hoc directories. Existing files demonstrate both photography and code projects:

- A photography post pair lives under `src/content/photography/` as a `.mdx` file plus a `<name>.sr.mdx` companion.
- A code post pair lives under `src/content/code/` and may include screenshots imported through `astro:assets`.

For a code project, include:

- `tech` describing frontend/backend or toolchain.
- `repo` pointing to a publicly reachable repository URL.
- `tags` describing topics such as GIS, Supabase, or sideprojects.

Preview the result locally with `npm run dev` before requesting review.

**Section sources**
- [src/content/code/banjaluka-trees.mdx:1-41](file://src/content/code/banjaluka-trees.mdx#L1-L41)
- [src/content/code/banjaluka-trees.sr.mdx:1-41](file://src/content/code/banjaluka-trees.sr.mdx#L1-L41)
- [src/components/PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)

### How do I make a post bilingual?

Bilingual posts follow a simple naming convention:

1. Author the primary English post as `<name>.mdx`.
2. Copy it to `<name>.sr.mdx` in the same folder.
3. Update the Serbian frontmatter fields, including `title` and `excerpt`.
4. Keep the slug identical except for the `.sr.` segment.
5. Include any additional assets and local translations inside the MDX body.

The runtime translation logic is split into two parts:

- `src/pages/code/[slug].astro` loads all SR companion modules eagerly and pairs them with the selected post by stripping the `.sr` suffix from `post.id`.
- `src/utils/posts.ts` filters results so paired base files do not render twice.

`PostLayout.astro` receives the optional Serbian components and frontmatter values and conditionally renders the alternative title, excerpt, and translated content behind the `LanguageToggle` component. Both base files are included here because they share the exact same structure.

```mermaid
sequenceDiagram
    participant Reader as "Reader"
    participant SlugRoute as "Slug Route<br/>src/pages/code/[slug].astro"
    participant Loader as "Glob Loader"
    participant Filter as "Filter Utility<br/>src/utils/posts.ts"
    participant Layout as "Post Layout<br/>src/layouts/PostLayout.astro"

    Reader->>SlugRoute: Request single post route
    SlugRoute->>SlugRoute: Query non-draft collection posts
    SlugRoute->>Filter: Remove translation duplicates
    Filter-->>SlugRoute: Paired post list
    SlugRoute->>Loader: Load sr.mdx companions
    Loader-->>SlugRoute: Translation components and frontmatter
    SlugRoute->>Layout: Render with English and optional Serbian props
    Layout-->>Reader: Localized post with language toggle
```

**Diagram sources**
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)

To preview translations locally, start the development server and navigate to a known slug. No extra command is required beyond `npm run dev`.

**Section sources**
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/content/code/banjaluka-trees.mdx:1-41](file://src/content/code/banjaluka-trees.mdx#L1-L41)
- [src/content/code/banjaluka-trees.sr.mdx:1-41](file://src/content/code/banjaluka-trees.sr.mdx#L1-L41)

### How do I preview changes locally?

Run the development server from the repository root:

```bash
npm run dev
```

This script runs Astro’s dev mode. Useful related commands:

| Command | Behavior |
|---|---|
| `npm run dev` | Start local development server |
| `npm run build` | Generate production output into `dist/` |
| `npm run preview` | Preview the produced build locally |
| `npm run format` | Run Prettier across `src/` |

The deployment workflows confirm that `npm ci --legacy-peer-deps` and `npm run build` represent the authoritative environment expectations.

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)

### How do formatting expectations work under Prettier?

Formatting behavior is controlled by `.prettierrc`. The project uses:

- Semicolons
- Double quotes
- Two-space indentation
- Trailing commas wherever allowed
- A print width of 100 characters

Run automatic formatting after editing JavaScript, TypeScript, Markdown, or other supported formats in `src/`:

```bash
npm run format
```

If a CI failure reports formatting inconsistency, run the formatter locally before pushing. Prettier is listed under `devDependencies`, while runtime build dependencies include Astro, MDX, sitemap generation, RSS generation, and GitHub slug generation.

**Section sources**
- [.prettierrc:1-7](file://.prettierrc#L1-L7)
- [package.json:1-21](file://package.json#L1-L21)

## Questions for Maintainers

### How do I add an entirely new content section?

Follow these steps in order.

#### Step 1: Create the content folder

Create `src/content/<section>/` and add at least one base MDX file:

- Directory: `src/content/music/`
- Base file: `src/content/music/sample-post.mdx`
- Optional translation: `src/content/music/sample-post.sr.mdx`

Include required frontmatter so the shared schema accepts it.

#### Step 2: Register a collection

Edit `src/content.config.ts` and add a new collection loader and schema. If the section needs special fields, extend `baseSchema`; otherwise reuse the base definition. Export it alongside the existing collections.

Key responsibilities already implemented in that file:

- Common fields are centralized as `baseSchema`.
- Each section declares a glob pattern over `src/content/<section>`.
- Section extensions define optional camera, location, tech, repo, medium, tools, and cover-image fields.

```mermaid
flowchart TD
    DefineSchema["Define or extend baseSchema"] --> Loader["Define collection loader<br/>glob pattern"]
    Loader --> Extension["Add section-specific fields"]
    Extension --> Export["Export under collections"]
    Export --> ListPage["Create index page"]
    Export --> Route["Create slug route"]
    Export --> Nav["Register navigation link"]
```

**Diagram sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

#### Step 3: Create the listing page

Create `src/pages/<section>/index.astro`. Follow `src/pages/photography/index.astro` as the working model:

1. Import `BaseLayout`.
2. Import `PostCard`.
3. Call `getCollection("<section>")`.
4. Pass filtered results through `filterSrCompanions`.
5. Exclude drafts during collection selection.
6. Sort pinned items before date-descending items.
7. Map each post into a `PostCard` using `post.id` as the href slug.

#### Step 4: Create the per-item route

Create `src/pages/<section>/[slug].astro`. The code section route demonstrates the full bilingual flow:

1. Import `getCollection` and `render`.
2. Load SR companions eagerly.
3. Compute static paths from non-draft posts.
4. Deduplicate pairs with `filterSrCompanions`.
5. Resolve the matching SR module by base ID.
6. Pass both English and Serbian values to `PostLayout`.

Update the `PostCard` prop interface and `PostLayout` prop interface only if the new section introduces new display fields.

#### Step 5: Wire it into the navigation

Navigation entries are defined numerically near the top of `src/layouts/BaseLayout.astro`. Add a new object containing `label` and `href` in that list. Also register the corresponding menu mapping inside `PostLayout.astro` if the new section should render a back-link and structured-data breadcrumb.

```mermaid
flowchart TD
    Start["New Section"] --> Folder["Create src/content/<section>/"]
    Folder --> Schema["Register in src/content.config.ts"]
    Schema --> Index["Create src/pages/<section>/index.astro"]
    Index --> Slug["Create src/pages/<section>/[slug].astro"]
    Slug --> Nav["Add entry in src/layouts/BaseLayout.astro"]
    Nav --> Breadcrumb["Wire sectionHref mapping in PostLayout"]
    Breadcrumb --> Build["Run npm run build"]
```

**Diagram sources**
- [src/pages/photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/layouts/BaseLayout.astro:1-30](file://src/layouts/BaseLayout.astro#L1-L30)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)

### How do I roll back a bad publish?

Revert the offending commit on `main` so GitHub Pages redeployments return to the previous good artifact. The deployment workflow uploads `dist/` to the Pages artifact and publishes it through `actions/deploy-pages@v4`. Because deployment triggers on pushes to `main`, reverting the change causes a fresh successful build and overwrite of the published snapshot.

Recommended rollback procedure:

1. Identify the failing commit or PR branch.
2. Revert or reset `main` to the last known-good commit.
3. Push the revert so the deploy workflow rebuilds `dist/`.
4. Confirm the new Pages URL renders the expected revision.
5. Preserve the problematic commit history on a feature branch instead of deleting it.

```mermaid
flowchart TD
    BadCommit["Bad commit pushed to main"] --> Trigger["Deploy workflow triggered"]
    Trigger --> Build["Build dist"]
    Build --> Upload["Upload Pages artifact"]
    Upload --> Publish["Publish to GitHub Pages"]
    Publish --> Issue{"Site broken?"}
    Issue -->|Yes| Revert["Revert to last good commit"]
    Revert --> Redeploy["Trigger new deploy workflow"]
    Redeploy --> Stable["Site restored"]
    Issue -->|No| Done["No action needed"]
```

**Diagram sources**
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)

**Section sources**
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)

### How do I upgrade Astro or other dependencies without breaking the build?

First install the proposed version, then verify both local and CI compatibility.

Recommended upgrade procedure:

1. Lock major versions to reduce accidental breakage.
2. Edit the dependency ranges in `package.json`.
3. Regenerate the lockfile with `npm ci` or `npm install`.
4. Run the full build.
5. Run the dev server to validate rendering.
6. Verify the same workflow that PR checks execute: Node 22, `npm ci --legacy-peer-deps`, and `npm run build`.

Dependency responsibilities worth remembering:

| Dependency | Role |
|---|---|
| `astro` | Runtime framework and build system |
| `@astrojs/mdx` | Markdown and MDX processing |
| `@astrojs/sitemap` | Generated sitemap integration |
| `@astrojs/rss` | Generated RSS feed endpoint |
| `github-slugger` | Deterministic slug generation used throughout |
| `prettier` | Developer-only formatting tool |

Node engine compatibility matters because both PR checks and deployment setup Node 22. Upgrading Node or Astro outside those versions can cause different error messages in CI versus your machine.

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

### How do I migrate frontmatter schemas across versions?

Frontmatter validation lives in `src/content.config.ts`. When adding, removing, or changing a field:

1. Locate the `baseSchema` or the section-specific `defineCollection({ schema: ... })` block.
2. Change the Zod type deliberately rather than renaming properties silently.
3. Audit existing posts for newly required fields.
4. Test against the dev server and build step, since schema errors surface at build time.
5. Update every affected template or layout prop interface if the new field is rendered.

The current schema contract includes:

| Field | Base | Sections |
|---|---:|---|
| `title` | Required | All |
| `date` | Required | All |
| `excerpt` | Required | All |
| `tags` | Optional | All |
| `draft` | Optional, default `false` | All |
| `pinned` | Optional, default `false` | All |
| `coverImage` | Optional | Photography, Code |
| `camera` | Optional | Photography, Life |
| `location` | Optional | Photography, Life |
| `tech` | Optional | Code |
| `repo` | Optional URL | Code |
| `medium` | Optional | Art |
| `tools` | Optional | Art |

After migration, verify that:

- Old posts still build.
- Listing pages still render.
- Structured data continues to accept the mapped values.
- Bilingual matching is unaffected, because `filterSrCompanions` relies on stable file IDs rather than frontmatter.

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/components/PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)

### How do I debug a failing PR check?

The PR check runs three steps: checkout, Node 22 installation, dependency install, and build. Failures usually fall into three categories:

| Symptom | Likely cause | Diagnostic action |
|---|---|---|
| `npm ci --legacy-peer-deps` fails | Dependency tree conflict | Compare `package.json` and lockfile, then rerun locally |
| Build error mentions unknown frontmatter field | Missing or mistyped `src/content.config.ts` field | Validate post frontmatter against the Zod schema |
| Build error references missing page route | New content directory but no matching page or slug route | Add listing and `[slug]` pages |
| Prettier or lint-related failure | Unformatted source | Run `npm run format` and diff before commit |
| Navigation or layout mismatch | New section registered but not added to navigation | Check `src/layouts/BaseLayout.astro` and `PostLayout.astro` mappings |

A systematic debugging sequence:

1. Open the failing GitHub Actions job.
2. Note which step failed.
3. Reproduce it locally using Node 22 when possible.
4. Run `npm run build` explicitly.
5. Run `npm run format` to eliminate formatting-only failures.
6. Narrow the problem to schema, route, layout, or formatting.
7. Submit a small fix PR that passes the same PR check.

```mermaid
flowchart TD
    Fail["PR check fails"] --> Step{"Which step failed?"}
    Step -->|Install| FixDeps["Inspect package.json<br/>and lockfile"]
    Step -->|Build Frontmatter| FixSchema["Align frontmatter with content.config.ts"]
    Step -->|Build Routing| FixPages["Add listing or slug page"]
    Step -->|Build Assets| FixAssets["Check relative paths and astro:assets imports"]
    Step -->|Formatting| FixFormat["Run npm run format"]
    FixDeps --> Retry["Retry PR check"]
    FixSchema --> Retry
    FixPages --> Retry
    FixAssets --> Retry
    FixFormat --> Retry
```

**Diagram sources**
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)

**Section sources**
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [package.json:1-21](file://package.json#L1-L21)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [.prettierrc:1-7](file://.prettierrc#L1-L7)

## Architecture Overview

The content pipeline connects user-authored MDX files through a typed collection layer into static pages and localized layouts.

```mermaid
graph LR
    Writer["Author MDX Files"] --> Collection["Astro Content Collections<br/>Zod schemas and loaders"]
    Collection --> Lists["Section index pages"]
    Collection --> Single["Per-post slug routes"]
    Lists --> Card["PostCard component"]
    Single --> Layout["PostLayout component"]
    Layout --> Toggle["LanguageToggle component"]
    Single --> Helpers["filterSrCompanions utility"]
    Helper["GitHub slugger"] --> Routing["Generated slugs"]
    Layout --> JSONLD["Structured data and breadcrumbs"]
```

**Diagram sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/components/PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)

### Component Relationships

Each content section flows through two shared UI layers. The listing page pulls filtered collection data and maps it to cards. The single post page resolves the translation companion and delegates presentation to `PostLayout`, which carries structured metadata and language toggling.

```mermaid
classDiagram
    class PostCard {
        +string title
        +Date date
        +string excerpt
        +string href
        +string section
        +string meta
        +boolean pinned
    }

    class PostLayout {
        +string title
        +Date date
        +string excerpt
        +string section
        +string[] tags
        +string[] tech
        +string repo
        +string SrContent
        +string srExcerpt
        +string srTitle
        +render(jsonLd)
    }

    class SlugRoute {
        +getStaticPaths()
        +loadSRCompanions()
        +matchTranslations()
    }

    class FilterUtility {
        +filterSrCompanions(posts)
    }

    SlugRoute --> PostLayout : "renders post shell"
    SlugRoute --> FilterUtility : "removes duplicate translations"
    SlugRoute --> PostCard : "list pages use similar props"
    PostLayout --> PostCard : "shared design tokens"
```

**Diagram sources**
- [src/components/PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

## Troubleshooting Guide

| Problem | Quick check | Resolution |
|---|---|---|
| Post does not appear in listings | Does the file have `draft: true`? | Set `draft: false` or remove the field |
| Translation pair disappears | Is the `.sr.mdx` name aligned with the base slug? | Align names; `filterSrCompanions` matches by stripped base ID |
| Bilingual switch shows nothing | Did the slug route pass `SrContent`, `srExcerpt`, and `srTitle`? | Ensure eager loading and frontmatter mapping remain intact |
| New section cannot be reached | Was it added to navigation and a page route? | Add the label/href entry in `src/layouts/BaseLayout.astro` and create listing plus slug pages |
| Build fails on unexpected field | Is the field declared in `src/content.config.ts`? | Extend the Zod schema or remove the unrecognized frontmatter value |
| CI passes locally but fails remotely | Are Node and flags identical? | Use Node 22 and run `npm ci --legacy-peer-deps && npm run build` |
| Formatting conflicts persist | Was Prettier actually run? | Run `npm run format` and review the unified diff |

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [package.json:1-21](file://package.json#L1-L21)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [.prettierrc:1-7](file://.prettierrc#L1-L7)

## Conclusion

Most contributor work belongs in `src/content/<section>/<name>.(mdx\|sr.mdx)` with proper frontmatter. Most maintainer work happens in three cooperating layers: content schema registration, static page routing, and layout navigation wiring. Bilingual support depends on predictable filenames and a narrow translation-matching helper, which makes it reliable even when the rest of the page changes. Before merging, always run the same build that GitHub Actions uses, because Astro’s build validates both Markdown frontmatter and static routes.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Minimal command checklist

| Goal | Command |
|---|---|
| Start development server | `npm run dev` |
| Format source files | `npm run format` |
| Validate the build locally | `npm run build` |
| Preview generated output | `npm run preview` |
| Install with CI-style flags | `npm ci --legacy-peer-deps` |

### File-to-responsibility map

| File | Why it matters for Q&A |
|---|---|
| `src/content.config.ts` | Only place to declare content collections and frontmatter schemas |
| `src/pages/<section>/index.astro` | Listing query, draft filtering, sorting, and post card mapping |
| `src/pages/<section>/[slug].astro` | Static path generation, draft filtering, translation pairing, and layout props |
| `src/utils/posts.ts` | Keeps one file responsible for hiding paired translation entries |
| `src/layouts/PostLayout.astro` | Holds props, metadata, structured data, and Serbian presentation |
| `src/components/PostCard.astro` | Shared card styling and label mapping |
| `src/layouts/BaseLayout.astro` | Navigation menu entries |
| `.prettierrc` | Human-readable formatting contract |
| `.github/workflows/pr-check.yml` | Exact PR build process |
| `.github/workflows/deploy.yml` | Exact Pages deploy process |

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/photography/index.astro:1-44](file://src/pages/photography/index.astro#L1-L44)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/components/PostCard.astro:1-111](file://src/components/PostCard.astro#L1-L111)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/layouts/BaseLayout.astro:1-30](file://src/layouts/BaseLayout.astro#L1-L30)
- [.prettierrc:1-7](file://.prettierrc#L1-L7)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)