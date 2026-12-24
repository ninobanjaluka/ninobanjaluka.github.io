# Appendix

<cite>
**Referenced Files in This Document**
- [package.json](file://package.json)
- [README.md](file://README.md)
- [astro.config.mjs](file://astro.config.mjs)
- [.github/workflows/deploy.yml](file://.github/workflows/deploy.yml)
- [.github/workflows/pr-check.yml](file://.github/workflows/pr-check.yml)
- [src/content.config.ts](file://src/content.config.ts)
- [src/utils/posts.ts](file://src/utils/posts.ts)
- [src/pages/index.astro](file://src/pages/index.astro)
- [src/pages/code/index.astro](file://src/pages/code/index.astro)
- [src/pages/code/[slug].astro](file://src/pages/code/[slug].astro)
- [src/pages/rss.xml.js](file://src/pages/rss.xml.js)
- [src/layouts/BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [src/components/StructuredData.astro](file://src/components/StructuredData.astro)
- [public/robots.txt](file://public/robots.txt)
- [public/manifest.json](file://public/manifest.json)
- [src/content/code/banjaluka-trees.mdx](file://src/content/code/banjaluka-trees.mdx)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Glossary](#glossary)
3. [Source File Index by Subsystem](#source-file-index-by-subsystem)
4. [Configuration Reference Tables](#configuration-reference-tables)
5. [Frontmatter Field Reference](#frontmatter-field-reference)
6. [JSON-LD Graph Reference](#json-ld-graph-reference)
7. [Route Path Reference](#route-path-reference)
8. [Version History and Notable Upgrades](#version-history-and-notable-upgrades)
9. [Migration Notes for Deprecated Approaches](#migration-notes-for-deprecated-approaches)
10. [Quick Search Map](#quick-search-map)

## Introduction
This appendix is a searchable quick-reference guide for maintainers and advanced developers working on the Astro portfolio and blog. It collects definitions, source-file groupings, configuration summaries, schema tables, route paths, version highlights, and migration guidance so that common lookup tasks can be completed without scanning the full documentation or source tree.

[No sources needed since this section provides orientation rather than analyzing specific files]

## Glossary
The following terms are used consistently across this project’s content model, routing, and internationalization approach. Each entry ties back to its primary source definition.

- **Section**: One of the four top-level collections: `photography`, `code`, `art`, and `life`. Sections are declared in the content collection configuration and drive both routing surfaces and navigation labels.
- **Post**: A single Markdown or MDX document inside one of the sections. Its unique identity is the filename without extension, which becomes its slug.
- **Draft**: A post with the `draft` frontmatter field set to `true`. Drafts are excluded from listing pages, RSS items, and generated routes.
- **Pinned**: A post with `pinned: true`. Pinned posts are sorted before other posts within their list view while still respecting date ordering among pinned and unpinned entries.
- **Bilingual pair**: Two related posts whose filenames differ only by an `.sr` suffix (for example, a base filename and its Serbian variant). The companion filter keeps exactly one representative per pair and maps data between them during rendering and aggregation.
- **Collection**: An Astro content collection. This project defines `photography`, `code`, `life`, and `art`, each with a glob loader scoped under `src/content/<section>` and an extended Zod schema.
- **Slug**: The segment used in URLs. For this site it equals the collection entry identifier, which is the filename without extension. Section slugs such as `/code/...`, `/photography/...`, `/art/...`, and `/life/...` follow directly from this rule.
- **Companion**: The alternative-language sibling associated with a base entry, identified by removing the optional `.sr` suffix and looking up the corresponding file. Companion handling lives in the utility filter and the dynamic `[slug]` page pattern.
- **Graph**: An array of JSON-LD graph nodes injected into pages. A base website and person graph is defined in the base layout; collection pages extend it with entry-specific entities through a structured-data component.
- **Island**: A client-aware Astro island rendered via inline scripts, style blocks, or interactive components. In this project, language preference persistence and scroll behavior use small inline scripts in layout and page templates rather than dedicated islands.

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/index.astro:1-80](file://src/pages/index.astro#L1-L80)
- [src/layouts/BaseLayout.astro:1-120](file://src/layouts/BaseLayout.astro#L1-L120)
- [src/components/StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

## Source File Index by Subsystem
Use this index to locate a file quickly. Purpose descriptions refer to actual responsibilities shown in the repository.

### Project Configuration and Root Files
| File | Purpose |
| --- | --- |
| [package.json](file://package.json) | Declares project name, scripts, Astro 7 core dependencies, MDX support, Sitemap integration, RSS helper, GitHub slugger, and Prettier dev tooling. |
| [README.md](file://README.md) | Project overview stating it is an Astro 7 portfolio and blog with photography, code, art, and life sections hosted on GitHub Pages. |
| [astro.config.mjs](file://astro.config.mjs) | Defines site URL, trailing-slash behavior, enabled integrations, and Shiki code-block defaults. |
| [.editorconfig](file://.editorconfig) | Editor formatting baseline shared across the project. |
| [.gitignore](file://.gitignore) | Git ignore rules excluding build output and editor state. |
| [.npmrc](file://.npmrc) | NPM behavior options. |
| [.prettierrc](file://.prettierrc) | Prettier formatting rules invoked by the format script. |

### Content Modeling
| File | Purpose |
| --- | --- |
| [src/content.config.ts](file://src/content.config.ts) | Defines the four content collections, shared base schema, per-collection extensions, loaders, and exported collection registry. |

### Utility Functions
| File | Purpose |
| --- | --- |
| [src/utils/posts.ts](file://src/utils/posts.ts) | Removes duplicate `.sr` companions and selects the canonical entry per bilingual pair. |

### Layouts
| File | Purpose |
| --- | --- |
| [src/layouts/BaseLayout.astro](file://src/layouts/BaseLayout.astro) | Base HTML shell, Open Graph, Twitter cards, canonical links, hreflang annotations, navigation footer, analytics, inline language preference logic, and the base JSON-LD graph structure. |

### Components
| File | Purpose |
| --- | --- |
| [src/components/StructuredData.astro](file://src/components/StructuredData.astro) | Renders the combined graph into `application/ld+json`. |
| [src/components/PostCard.astro](file://src/components/PostCard.astro) | Displays post preview cards used across collection and homepage listings. |
| [src/components/LanguageToggle.astro](file://src/components/LanguageToggle.astro) | Client-side toggle UI for bilingual presentation. |

### Pages and Routing
| File | Purpose |
| --- | --- |
| [src/pages/index.astro](file://src/pages/index.astro) | Homepage entry list, sorting by pinned and date, last-six-item slice, homepage ProfilePage JSON-LD, and hero language switching. |
| [src/pages/about/index.astro](file://src/pages/about/index.astro) | About page routed under `/about`. |
| [src/pages/code/index.astro](file://src/pages/code/index.astro) | Code collection index showing all non-draft posts with pinned-first ordering. |
| [src/pages/code/[slug].astro](file://src/pages/code/[slug].astro) | Dynamic code detail route using `post.id` as the slug and loading its Serbian companion when present. |
| [src/pages/art/[slug].astro](file://src/pages/art/[slug].astro) | Art detail page following the same companion-loading pattern. |
| [src/pages/life/[slug].astro](file://src/pages/life/[slug].astro) | Life detail page following the same companion-loading pattern. |
| [src/pages/photography/[slug].astro](file://src/pages/photography/[slug].astro) | Photography detail page following the same companion-loading pattern. |
| [src/pages/tags/[tag].astro](file://src/pages/tags/[tag].astro) | Tag archive route matching posts by tag. |
| [src/pages/404.astro](file://src/pages/404.astro) | Custom not-found page. |
| [src/pages/dashboard.astro](file://src/pages/dashboard.astro) | Internal dashboard-style page. |
| [src/pages/rss.xml.js](file://src/pages/rss.xml.js) | Aggregates non-draft posts, filters companions, sorts newest first, and returns an RSS feed. |

### Public Assets
| File | Purpose |
| --- | --- |
| [public/robots.txt](file://public/robots.txt) | Allows indexing and points search engines to the generated sitemap index. |
| [public/manifest.json](file://public/manifest.json) | Web app manifest declaring site name, display mode, theme color, and icon reference. |
| [public/audio/](file://public/audio) | Audio assets served at `/audio`. |
| [public/images/](file://public/images) | Static image assets referenced by markup and styles. |
| [public/breathe/index.html](file://public/breathe/index.html) | Standalone embedded page under `/breathe`. |
| [public/struja-codemap/index.html](file://public/struja-codemap/index.html) | Standalone embedded page under `/struja-codemap`. |

### Workflows
| File | Purpose |
| --- | --- |
| [.github/workflows/deploy.yml](file://.github/workflows/deploy.yml) | Builds the site and uploads artifacts for GitHub Pages deployment on `main` pushes or workflow dispatch. |
| [.github/workflows/pr-check.yml](file://.github/workflows/pr-check.yml) | Runs dependency install and build validation on pull requests targeting `main`. |

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [README.md:1-36](file://README.md#L1-L36)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/pages/code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [public/robots.txt:1-4](file://public/robots.txt#L1-L4)
- [public/manifest.json:1-16](file://public/manifest.json#L1-L16)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)

## Configuration Reference Tables

### Astro and Integration Settings
| Setting | Value or Behavior | Location |
| --- | --- | --- |
| Site base URL | `https://ninobanjaluka.github.io` | [astro.config.mjs](file://astro.config.mjs) |
| Trailing slash behavior | Never add trailing slashes | [astro.config.mjs](file://astro.config.mjs) |
| Enabled integrations | MDX and Sitemap | [astro.config.mjs](file://astro.config.mjs) |
| Markdown syntax highlighting | GitHub Dark theme, wrapping enabled | [astro.config.mjs](file://astro.config.mjs) |
| Collections export | `photography`, `code`, `life`, `art` | [src/content.config.ts](file://src/content.config.ts) |
| RSS title | Portfolio headline including all four sections | [src/pages/rss.xml.js](file://src/pages/rss.xml.js) |
| Robots sitemap hint | Points to the generated sitemap index | [public/robots.txt](file://public/robots.txt) |
| Package type and scripts | ES module with `dev`, `build`, `preview`, and `format` scripts | [package.json](file://package.json) |

### Dependency Matrix
| Dependency | Role in This Project |
| --- | --- |
| Astro 7 | Framework and runtime driving collections, layouts, and pages. |
| MDX | Enables import statements and JSX-like components inside content documents. |
| RSS integration | Generates the `/rss.xml` response from aggregated content. |
| Sitemap integration | Produces sitemap output configured through Astro config. |
| GitHub slugger | Provides slug generation utilities available to the build pipeline. |
| Prettier | Formatting command invoked by the format script. |

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [public/robots.txt:1-4](file://public/robots.txt#L1-L4)
- [package.json:1-21](file://package.json#L1-L21)

## Frontmatter Field Reference
All content fields are validated through the base and extended schemas in the content configuration. Examples below show realistic usage for one code entry.

| Field | Collection Scope | Type | Required | Default | Meaning and Behavior |
| --- | --- | --- | --- | --- | --- |
| `title` | All collections | String | Yes | None | Displayed in cards, lists, feed entries, and page metadata. |
| `date` | All collections | Date | Yes | None | Sort key for recency. Uses coercion for flexible input values. |
| `excerpt` | All collections | String | Yes | None | Summary text for previews and feed entries. |
| `tags` | All collections | Array of strings | No | Undefined | Category labels applied by the author. |
| `draft` | All collections | Boolean | No | `false` | Excludes entries from routes, lists, and feeds when `true`. |
| `pinned` | All collections | Boolean | No | `false` | Moves posts ahead of unpinned posts in listing sort order. |
| `coverImage` | All collections | String | No | Undefined | Entry-level cover asset reference. |
| `camera` | `photography`, `life` | String | No | Undefined | Camera or capture-device metadata where applicable. |
| `location` | `photography`, `life` | String | No | Undefined | Geographic or contextual location metadata. |
| `tech` | `code` | Array of strings | No | Undefined | Technologies or stack tags shown in code-list metadata. |
| `repo` | `code` | URL string | No | Undefined | External project link validated as a URL. |
| `medium` | `art` | String | No | Undefined | Art medium description. |
| `tools` | `art` | Array of strings | No | Undefined | Tools or software used for creation. |

**Concrete usage reference**
- The example code entry demonstrates `title`, `date`, `excerpt`, `tags`, and `repo`.
- The `section` value used in some examples does not participate in the collection schema; collection membership is derived from the document’s directory.

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/content/code/banjaluka-trees.mdx:1-10](file://src/content/code/banjaluka-trees.mdx#L1-L10)

## JSON-LD Graph Reference
The site composes JSON-LD graph nodes around two persistent base entities. Collection pages append entry-specific nodes.

| Graph Node Type | Typical Identifier Shape | Key Responsibilities | Where Defined |
| --- | --- | --- | --- |
| `WebSite` | `<siteHref>/#website` | Represents the published site, publisher linkage, default language, and site image. | [src/layouts/BaseLayout.astro](file://src/layouts/BaseLayout.astro) |
| `Person` | `<siteHref>/#person` | Author profile including given and family names, description, profile image, and social `sameAs` links. | [src/layouts/BaseLayout.astro](file://src/layouts/BaseLayout.astro) |
| `ProfilePage` | Example `/#webpage` | Identifies the homepage profile page and associates it with the `Person` main entity. | [src/pages/index.astro](file://src/pages/index.astro) |
| Collection and entry nodes | Page-defined `@id` references | Detail pages should append collection-specific nodes describing the represented work while linking back to `WebSite` and `Person`. | Extends base graph through layout props and the structured-data component. |

```mermaid
graph TB
    WebSite["WebSite node<br/>site root"] --> Person["Person node<br/>author profile"]
    WebSite --> ImageNode["ImageObject node<br/>site and author images"]
    ProfilePage["ProfilePage node<br/>homepage profile"] --> WebSite
    ProfilePage --> Person
    EntryNode["Entry graph node<br/>added by collection pages"] --> WebSite
    EntryNode --> Person
```

**Diagram sources**
- [src/layouts/BaseLayout.astro:1-120](file://src/layouts/BaseLayout.astro#L1-L120)
- [src/pages/index.astro:1-80](file://src/pages/index.astro#L1-L80)
- [src/components/StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

**Section sources**
- [src/layouts/BaseLayout.astro:1-120](file://src/layouts/BaseLayout.astro#L1-L120)
- [src/pages/index.astro:1-80](file://src/pages/index.astro#L1-L80)
- [src/components/StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

## Route Path Reference
Routes derive from file locations and collection identifiers. Draft entries are filtered out during route generation and content retrieval.

| Route | Source File | Data Source and Behavior |
| --- | --- | --- |
| `/` | [src/pages/index.astro](file://src/pages/index.astro) | Shows six most recent non-draft posts across all collections, sorting pinned then newest. |
| `/about` | [src/pages/about/index.astro](file://src/pages/about/index.astro) | Static about page. |
| `/dashboard` | [src/pages/dashboard.astro](file://src/pages/dashboard.astro) | Internal dashboard page. |
| `/photography` | `src/pages/photography/index.astro` | List of non-draft photography entries. |
| `/photography/:slug` | `src/pages/photography/[slug].astro` | Photography detail by `post.id`; loads Serbian companion if available. |
| `/code` | [src/pages/code/index.astro](file://src/pages/code/index.astro) | Code list with pinned-first ordering. |
| `/code/:slug` | [src/pages/code/[slug].astro](file://src/pages/code/[slug].astro) | Code detail by `post.id`; uses `getStaticPaths` over non-draft entries. |
| `/art` | `src/pages/art/index.astro` | Art list of non-draft entries. |
| `/art/:slug` | `src/pages/art/[slug].astro` | Art detail with companion resolution. |
| `/life` | `src/pages/life/index.astro` | Life list of non-draft entries. |
| `/life/:slug` | `src/pages/life/[slug].astro` | Life detail with companion resolution. |
| `/tags/:tag` | `src/pages/tags/[tag].astro` | Tag archive filtered by `tags` frontmatter. |
| `/404` | [src/pages/404.astro](file://src/pages/404.astro) | Not-found page. |
| `/rss.xml` | [src/pages/rss.xml.js](file://src/pages/rss.xml.js) | Aggregated feed ordered newest first. |
| `/sitemap-index.xml` | Generated by Sitemap integration | Referenced by [public/robots.txt](file://public/robots.txt). |

Note on slugs: the active `[slug]` pages bind `params.slug` to `post.id`, which is the collection entry identifier, not necessarily a filesystem basename segment. Bilingual pairs are resolved by stripping an optional `.sr` suffix and searching for the matching companion module.

**Section sources**
- [src/pages/code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [public/robots.txt:1-4](file://public/robots.txt#L1-L4)

## Version History and Notable Upgrades
| Area | Current State | Implication for Maintainers |
| --- | --- | --- |
| Astro core | Version `^7.0.3` | Upgrade path targets the Astro 7 ecosystem. |
| MDX integration | `^7.0.0` | Requires MDX-capable content imports and modern Astro MDX patterns. |
| Sitemap integration | `^3.7.3` | Sitemap generation is configured through the Astro config integrations array. |
| RSS integration | `^4.0.18` | Feed generation uses the current RSS integration API in a dynamic page. |
| CI Node version | `22` | Both PR checks and deployment assume a Node 22 toolchain. |
| Build cache | npm cache enabled | CI installs dependencies reproducibly; use `npm ci` semantics through the workflows. |
| Hosting | GitHub Pages | Deploy workflow builds and uploads the `dist` artifact for Pages. |

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)

## Migration Notes for Deprecated Approaches
Apply these notes when updating existing content, feeds, routing behavior, or SEO resources.

- **Sitemap configuration**
  - Keep sitemap generation enabled in the Astro configurations array.
  - Ensure `public/robots.txt` continues pointing to `https://ninobanjaluka.github.io/sitemap-index.xml`.
  - Any manual sitemap construction should be replaced with the Sitemap integration instead.

- **RSS configuration**
  - The current feed is built through a dynamic JavaScript page that aggregates all non-draft collections.
  - Companion filtering must continue to run before mapping each entry to an `href`.
  - Maintain pinned-first and date-descending sorting only at the list surface; keep the feed descending by date unless the RSS policy changes.

- **Internationalization and slugs**
  - Use `post.id` as the route parameter and apply the `.sr` suffix removal consistently.
  - Avoid adding locale prefixes to URLs because hreflang declares both English and Serbian variants against the same URL.
  - New content should rely on `.sr` companion pairs rather than separate directories or distinct slugs.

- **Content draft and pin behavior**
  - Do not bypass the schema; drafts remain excluded even when added as new files.
  - Use `pinned: true` deliberately, because it affects every aggregated list and the homepage selection.

- **Markdown and code blocks**
  - Keep Shiki theme and wrap settings aligned with the project’s readability goals.
  - Prefer `.mdx` files when importing assets or using imported components.

- **CI and hosting**
  - Preserve the Node 22 setup step so builds remain compatible across development and GitHub Actions runners.
  - When changing outputs, update the uploaded artifact path only to `dist/` as the current deployment expects.

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/layouts/BaseLayout.astro:1-120](file://src/layouts/BaseLayout.astro#L1-L120)
- [public/robots.txt:1-4](file://public/robots.txt#L1-L4)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)

## Quick Search Map
| Intent | Look here |
| --- | --- |
| Define content types and validation | [src/content.config.ts](file://src/content.config.ts) |
| Filter `.sr` companion duplicates | [src/utils/posts.ts](file://src/utils/posts.ts) |
| Change global SEO, hreflang, or base graphs | [src/layouts/BaseLayout.astro](file://src/layouts/BaseLayout.astro) |
| Add new JSON-LD nodes | [src/components/StructuredData.astro](file://src/components/StructuredData.astro) |
| Edit homepage sorting and entry limit | [src/pages/index.astro](file://src/pages/index.astro) |
| Configure code list and pinned behavior | [src/pages/code/index.astro](file://src/pages/code/index.astro) |
| Modify collection detail routing or companion loading | [src/pages/code/[slug].astro](file://src/pages/code/[slug].astro) |
| Update the RSS feed | [src/pages/rss.xml.js](file://src/pages/rss.xml.js) |
| Adjust robot directives and sitemap reference | [public/robots.txt](file://public/robots.txt) |
| Change web app manifest or theme colors | [public/manifest.json](file://public/manifest.json) |
| Verify dependencies and scripts | [package.json](file://package.json) |
| Review CI build and deploy steps | [.github/workflows/pr-check.yml](file://.github/workflows/pr-check.yml), [.github/workflows/deploy.yml](file://.github/workflows/deploy.yml) |

[No sources needed since this table is a lookup summary rather than a detailed analysis]