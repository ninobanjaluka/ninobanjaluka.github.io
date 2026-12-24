# Technology Stack & Dependencies

<cite>
**Referenced Files in This Document**   
- [package.json](file://package.json)
- [astro.config.mjs](file://astro.config.mjs)
- [README.md](file://README.md)
- [public/robots.txt](file://public/robots.txt)
- [src/content.config.ts](file://src/content.config.ts)
- [src/utils/posts.ts](file://src/utils/posts.ts)
- [src/layouts/BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [src/pages/rss.xml.js](file://src/pages/rss.xml.js)
</cite>

## Table of Contents

1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Technology Stack Summary](#technology-stack-summary)
4. [Build-Time Versus Runtime Toolchain](#build-time-versus-runtime-toolchain)
5. [Dependency Role Mapping](#dependency-role-mapping)
6. [Remote Integrations](#remote-integrations)
7. [Integration Registration](#integration-registration)
8. [Source Consumption Graph](#source-consumption-graph)
9. [Updating Dependencies Safely](#updating-dependencies-safely)
10. [Conclusion](#conclusion)

## Introduction

This document explains noni-portfolio's technology stack and dependency graph, including each declared dependency, whether it participates in the build process or the running browser site, and which source files consume it. The repository is an Astro 7 static portfolio and blog: `npm run build` emits static HTML, CSS, JavaScript, images, RSS, and a sitemap without producing a long-running server. Client-side scripts executed by the browser include GoatCounter analytics and Google Fonts loading; no backend runtime exists.

The site declares five runtime dependencies for content rendering, aggregation, URL-safe slugs, and SEO asset generation, plus one development-only formatting tool. These packages are wired together through `astro.config.mjs`, MDX collection declarations, a page-level RSS generator, a language-aware layout with structured data, and utilities that filter draft content.

[No sources needed since this section introduces scope rather than analyzing specific code]

## Project Structure

```mermaid
graph TB
    Root["Repository root"] --> Config["astro.config.mjs"]
    Root --> Package["package.json"]
    Root --> Public["public/"]
    Root --> Src["src/"]

    Src --> Layouts["layouts/BaseLayout.astro"]
    Src --> Pages["pages/*.astro + rss.xml.js"]
    Src --> ContentConfig["content.config.ts"]
    Src --> Utils["utils/posts.ts"]

    Config --> Site["Site configuration"]
    Config --> Integ["Astro integrations"]
    Config --> MdCfg["Markdown and Shiki options"]

    Pages --> Rss["rss.xml.js"]
    Pages --> Slugs["Route pages consuming posts"]
    Utils --> Filter["Filter Serbian companions"]

    Layouts --> Fonts["Google Fonts resources"]
    Layouts --> Analytics["GoatCounter analytics"]
    Layouts --> Struct["Structured data component"]

    Rss --> Astromd["@astrojs/rss"]
    Rss --> Cfg["collections from content.config.ts"]
    Rss --> Filter
    Slugs --> Posts["@astrojs/mdx via Astro content collections"]
    Rss --> Util["filterSrCompanions"]

    Public --> Robots["robots.txt"]
    Robots --> Sitemap["sitemap-index.xml reference"]
```

**Diagram sources**
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [public/robots.txt](file://public/robots.txt)

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [README.md:1-36](file://README.md#L1-L36)

## Technology Stack Summary

| Dependency | Version range | Declared role | Phase | Primary consumers |
|---|---:|---|---|---|
| `astro` | ^7.0.3 | Static-site framework, compiler, dev server, build pipeline | Build-time and runtime loader behavior | `astro.config.mjs` scripts |
| `@astrojs/mdx` | ^7.0.0 | MDX content compilation and integration | Build-time integration | MDX collection entries and routed content |
| `@astrojs/rss` | ^4.0.18 | RSS feed generator used by the RSS page | Build-time API call | `src/pages/rss.xml.js` |
| `@astrojs/sitemap` | ^3.7.3 | Generates `sitemap*.xml` during build | Build-time integration | `astro.config.mjs` |
| `github-slugger` | ^2.0.0 | URL-safe slug generator | Build-time utility usage | Post routing and ID-based helpers |
| `prettier` | ^3.9.6 | Code and Markdown formatter | Dev-only | `package.json` script |

Astro itself runs the build commands (`dev`, `build`, `preview`) and configures the project’s site URL, trailing slash behavior, Markdown defaults, and enabled integrations. MDX enables `.mdx` files inside the four content collections. The RSS helper builds a sorted feed from published entries. The sitemap integration scans the built site to emit index and per-category sitemaps. GitHub slugger supports stable, safe URL construction for post routes. Prettier formats source files but does not affect generated output.

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [README.md:1-36](file://README.md#L1-L36)

## Build-Time Versus Runtime Toolchain

The site follows Astro’s default split:

| Aspect | Behavior |
|---|---|
| Development | `astro dev` starts a local dev server while compiling collections, MDX, layouts, and pages at build time for each page render. |
| Production build | `astro build` outputs static assets only. There is no Node.js server that serves the site after deployment. |
| Runtime process | No server runtime is required for the deployed output. Browser requests receive prebuilt HTML, CSS, JavaScript, images, RSS, and sitemap files. |
| Browser runtime work | GoatCounter analytics loads asynchronously and counts page views. A small inline script restores saved language preferences. Another inline script applies display rules for Serbian and English text segments. |
| Fonts | Google Fonts stylesheet is linked at build time; the browser fetches fonts from Google services. Preconnect hints reduce connection latency. |
| RSS | `src/pages/rss.xml.js` runs during Astro’s build step using `getCollection` and returns an RSS document. |
| Sitemap | `@astrojs/sitemap` generates `sitemap*.xml` files based on the built route set. |
| Metadata | Open Graph, Twitter card, canonical links, hreflang tags, and JSON-LD structured data are produced during page rendering into static markup. |

This distinction matters because upgrading or adding a package can behave differently depending on whether its code executes during the Astro build phase or inside the end user’s browser. A dependency listed under ordinary dependencies will be available to both phases when imported in build scripts such as the RSS page; only Prettier remains a true development-only dependency.

**Section sources**
- [package.json:4-19](file://package.json#L4-L19)
- [src/layouts/BaseLayout.astro:70-185](file://src/layouts/BaseLayout.astro#L70-L185)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [public/robots.txt](file://public/robots.txt)

## Dependency Role Mapping

### astro — site framework and compiler

Astro provides the project entry point through npm scripts and the Astro builder. It processes `.astro`, MDX, and global styles; renders content collections defined in `src/content.config.ts`; and exposes configuration options such as site URL and markdown handling.

Key behaviors:
- Builds every page to static HTML.
- Loads content collections and validates them against Zod schemas.
- Exposes `Astro.site`, `Astro.url`, and `context.site` so pages and layouts can construct canonical URLs and metadata safely.
- Runs the configured integrations before emitting output.

**Section sources**
- [package.json:4-19](file://package.json#L4-L19)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

### @astrojs/mdx — MDX content rendering

MDX allows components and JSX alongside Markdown in content files. The repository contains `.mdx` documents in photography, code, art, and life collections, many duplicated with Serbian variants using the `.sr` suffix. MDX becomes part of the Astro content pipeline through configuration and collections.

Consumers:
- Collection loaders scan `.md` and `.mdx` files.
- Routes request posts by computed IDs.
- The RSS generator maps post titles, dates, excerpts, and links into feed items.

**Section sources**
- [package.json:12-18](file://package.json#L12-L18)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

### @astrojs/rss — aggregated feed generation

The RSS page imports `@astrojs/rss` and calls its export function with title, description, site context, and mapped item objects. Each category query excludes draft entries, filters Serbian companions, appends a stable relative link, and finally sorts all posts by date.

Data flow:

```mermaid
flowchart TD
    Entry["GET function in rss.xml.js"] --> CollectPhoto["Query photography collection"]
    CollectPhoto --> FilterDrafts["Exclude draft entries"]
    FilterDrafts --> MapLink["Append category-specific href"]
    MapLink --> FeedAccumulate["Accumulate into allPosts"]

    Entry --> CollectCode["Query code collection"]
    CollectCode --> FilterDrafts
    Entry --> CollectArt["Query art collection"]
    CollectArt --> FilterDrafts
    Entry --> CollectLife["Query life collection"]
    CollectLife --> FilterDrafts

    FeedAccumulate --> Sort["Sort newest first"]
    Sort --> BuildRss["@astrojs/rss response"]
    BuildRss --> Output["Static RSS page"]
```

**Diagram sources**
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

**Section sources**
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

### @astrojs/sitemap — sitemap emission

Sitemap generation is registered in the Astro configuration under integrations. During build, Astro scans emitted routes and writes sitemap artifacts. The static `robots.txt` points search engines to the generated sitemap index.

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [public/robots.txt](file://public/robots.txt)

### github-slugger — URL-safe slug generation

GitHub slugger is intended for generating safe, predictable identifiers suitable for URLs. In this project, post routes and content IDs form the basis of final URLs. Stable ID handling helps preserve existing links when publishing, filtering Serbian companion documents, and mapping collection entries into RSS items.

A useful mental model:

```mermaid
flowchart LR
    RawPost["Collection post"] --> ComputeId["Compute stable post ID"]
    ComputeId --> Slug["URL-safe slug"]
    Slug --> Route["Route path"]
    Slug --> Link["RSS item link"]
```

[No diagram sources needed because the exact implementation of the slugger is not shown in the analyzed files, but the concept corresponds to post ID and route construction patterns.]

**Section sources**
- [package.json:15-18](file://package.json#L15-L18)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

### prettier — formatting-only dev dependency

Prettier is the only package under `devDependencies`. It formats source content under `src/` through the `format` script and does not participate in the rendered output. Its presence isolates editor-style formatting from the production dependency tree.

**Section sources**
- [package.json:4-19](file://package.json#L4-L19)

## Remote Integrations

### Google Fonts

BaseLayout adds three font families through Google Fonts: Cormorant Garamond, Crimson Pro, and IBM Plex Mono. Two `<link rel="preconnect">` hints target `fonts.googleapis.com` and `fonts.gstatic.com`, followed by a combined stylesheet link requesting multiple weights and italics. Fonts are therefore loaded by the client, not bundled into the site.

Behavioral considerations:
- Preconnect reduces DNS and TLS setup cost for the first font request.
- The complete font list appears only in the BaseLayout head; adding or removing a family changes the shared resource URL.
- Because these links are static at render time, switching fonts requires updating BaseLayout rather than injecting a value per page.

**Section sources**
- [src/layouts/BaseLayout.astro:70-110](file://src/layouts/BaseLayout.astro#L70-L110)

### GoatCounter analytics

The footer region of BaseLayout includes an asynchronous GoatCounter script pointed at `//gc.zgo.at/count.js` with a configured counter URL for `ninobanjaluka.goatcounter.com`. This script loads only in the browser and reports page views after the static HTML has been served.

Operational notes:
- The script is injected into static HTML during build but executes later in the browser.
- Changing the analytics provider should update both the script tag and the configured endpoint in BaseLayout.
- Existing posts and collections do not depend on the analytics integration.

**Section sources**
- [src/layouts/BaseLayout.astro:160-200](file://src/layouts/BaseLayout.astro#L160-L200)

## Integration Registration

The Astro configuration registers MDX and sitemap integrations and sets up Shiki syntax highlighting for fenced code blocks.

| Configuration area | Value | Effect |
|---|---|---|
| Site | `https://ninobanjaluka.github.io` | Canonicalizes base URLs used throughout the build and generated metadata. |
| Trailing slash | `never` | Prevents trailing `/` on generated URLs. |
| Integrations | MDX and sitemap plugins | Compiles MDX content and emits sitemap files. |
| Markdown Shiki theme | `github-dark` with line wrapping | Styles code fences during build-time rendering. |
| Plugins import | `@astrojs/mdx` and `@astrojs/sitemap` | Binds third-party features into the Astro pipeline. |

Shiki is a transitive capability provided through Astro’s Markdown configuration. It highlights code blocks when content is processed and should not be confused with runtime syntax-highlighting libraries.

```mermaid
graph LR
    Config["astro.config.mjs"] --> DefineConfig["defineConfig"]
    DefineConfig --> Site["site URL"]
    DefineConfig --> Slash["trailingSlash"]
    DefineConfig --> Integ["integrations"]
    DefineConfig --> Md["markdown options"]

    Integ --> Mdx["@astrojs/mdx"]
    Integ --> SiteMap["@astrojs/sitemap"]
    Md --> Shiki["shikiConfig<br/>github-dark + wrap"]
```

**Diagram sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

## Source Consumption Graph

```mermaid
graph TB
    subgraph "Configuration"
        Package["package.json"]
        AstroConfig["astro.config.mjs"]
        ContentConfig["src/content.config.ts"]
    end

    subgraph "Build API"
        RssPage["src/pages/rss.xml.js"]
    end

    subgraph "Content Layer"
        Collection["ASTRO content collections"]
        Slugs["ID and slug logic"]
        Filter["src/utils/posts.ts"]
    end

    subgraph "Presentation Layer"
        Base["src/layouts/BaseLayout.astro"]
    end

    Package --> AstroConfig
    AstroConfig --> ContentConfig
    AstroConfig --> RssPage
    ContentConfig --> Collection
    Collection --> RssPage
    Collection --> Slugs
    Filter --> RssPage
    Filter --> Slugs
    Base --> RssPage
    Base --> Slugs
```

**Diagram sources**
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

The main consumption relationships are:

1. `package.json` declares Astro, MDX, RSS, sitemap, GitHub slugger, and Prettier.
2. `astro.config.mjs` imports and registers MDX and sitemap, sets the site origin, and configures Shiki.
3. `src/content.config.ts` defines four collections validated by Zod, enabling Astro content queries.
4. `src/utils/posts.ts` filters out Serbian duplicate paths during presentation and aggregation.
5. `src/pages/rss.xml.js` uses `@astrojs/rss`, collection queries, and the filter helper to emit the feed.
6. `src/layouts/BaseLayout.astro` consumes remote fonts, injects analytics, and produces shared page structure.

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)

## Updating Dependencies Safely

Because Astro upgrades frequently introduce breaking changes, follow a conservative upgrade strategy:

1. Read the Astro major-version release notes before changing the caret range.
2. Update one meaningful dependency at a time instead of replacing the entire dependency block.
3. Prefer patch and minor updates first; treat major version changes as separate review tasks.
4. Run the developer experience locally after each change:
   - Install fresh dependencies.
   - Start the development server.
   - Perform a full production build.
   - Preview the generated output.
5. Validate content-related integrations explicitly:
   - Check MDX parsing across all four collections.
   - Confirm that Serbian companion entries remain properly filtered.
   - Ensure draft content stays excluded from the RSS feed.
   - Verify generated sitemap references still match `public/robots.txt`.
6. Inspect Markdown rendering after upgrading Astro or `@astrojs/mdx`, especially code blocks under Shiki.
7. Verify BaseLayout-generated resources:
   - Google Fonts stylesheet still resolves.
   - GoatCounter script retains its configured endpoint.
   - Canonical URLs, Open Graph, Twitter metadata, and hreflang links remain correct.
8. Commit lockfiles along with dependency changes to keep CI consistent.
9. Run the format script after structural edits to avoid noisy diff noise.

A practical order for safe updates is:

| Step | Action | Reason |
|---|---|---|
| 1 | `npm install --save-dev prettier` only if the dev workspace needs refresh | Keeps formatting isolated |
| 2 | Upgrade patches within current caret ranges | Lowest risk for compatibility |
| 3 | Rebuild and rerun `preview` | Confirms static output stability |
| 4 | Review `package-lock.json` diff for indirect changes | Detects unintended transitive upgrades |
| 5 | Upgrade Astro major only after reviewing breaking changes | Major upgrades alter integrations, schema, and APIs |
| 6 | Update MDX and sitemap ranges separately | Isolates feature-specific breaking changes |
| 7 | Add test or manual checklist for RSS and sitemap | These integrations affect SEO directly |
| 8 | Confirm Google Fonts and GoatCounter tags unchanged | These are visual and analytics concerns |

Avoid bulk replacement of all caret ranges at once. Instead, compare the new version against the current major, confirm Astro configuration compatibility, and then update individual dependency lines. If `@astrojs/mdx`, `@astrojs/rss`, or `@astrojs/sitemap` change their exported APIs, adjust only the corresponding importer file rather than rewriting unrelated pages.

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [public/robots.txt](file://public/robots.txt)

## Conclusion

noni-portfolio is a minimal, build-focused static site. The technology stack centers on Astro 7 as the compiler and framework, with MDX powering rich content, RSS providing an aggregated feed, the sitemap integration supporting discoverability, and GitHub slugger helping produce stable identifiers. Prettier remains the only development-only tool. All serious transformation happens at build time; deployed assets contain no backend process. Client-side responsibilities are limited to font loading, language-preference restoration, and GoatCounter tracking. Safe updates require careful review of Astro major releases, verification of MDX and collection behavior, and validation of RSS, sitemap, and BaseLayout resources after each dependency change.

[No sources needed since this section summarizes findings without analyzing additional files]