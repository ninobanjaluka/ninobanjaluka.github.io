# Public Microsites

<cite>
**Referenced Files in This Document**
- [index.html](file://public/breathe/index.html)
- [index.html](file://public/struja-codemap/index.html)
- [manifest.json](file://public/manifest.json)
- [robots.txt](file://public/robots.txt)
- [astro.config.mjs](file://astro.config.mjs)
- [package.json](file://package.json)
- [deploy.yml](file://.github/workflows/deploy.yml)
- [pr-check.yml](file://.github/workflows/pr-check.yml)
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [LanguageToggle.astro](file://src/components/LanguageToggle.astro)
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

The `noni-portfolio` repository is primarily an Astro-powered portfolio and blog that publishes photography, code, art, and life content under `https://ninobanjaluka.github.io`. In addition to the main Astro site, the repository ships **standalone microsites** inside the `public/` directory. These microsites — `public/breathe/index.html` (served at `/breathe`) and `public/struja-codemap/index.html` (served at `/struja-codemap`) — are **entirely independent web pages**. They are not processed by Astro: no templating, no layout application, no routing resolution, no language-toggle system, and no collection awareness. They are copied verbatim into the `dist/` build output and served exactly as written.

Alongside these microsites, `public/manifest.json` defines the PWA metadata used by the main site, and `public/robots.txt` declares crawler directives plus a sitemap pointer for SEO.

This document explains how these public assets relate to the main portfolio, how they should be authored and updated, and how to diagnose the most common pitfalls such as broken asset links, incorrect base paths inside microsites, and confusion about why edits to microsites bypass the normal content build pipeline.

## Project Structure

The `public/` directory sits alongside the `src/` source tree and is treated by Astro as a static file drop-off zone. During the build step, every file and folder under `public/` is copied directly into the root of the `dist/` output directory. This means:

- A file at `public/breathe/index.html` becomes available at the URL path `/breathe/`.
- A file at `public/struja-codemap/index.html` becomes available at the URL path `/struja-codemap/`.
- A file at `public/manifest.json` becomes available at `/manifest.json`.
- A file at `public/robots.txt` becomes available at `/robots.txt`.

Because the microsite HTML files live inside folders within `public/`, their top-level route name matches the folder name exactly. No Astro page files exist under `src/pages` that claim these routes, so there is no routing conflict between the two worlds. The main portfolio owns all routes under `src/pages/*`, while the microsites own the flat paths declared by their folder names.

```mermaid
flowchart TD
    subgraph "Repository Root"
        SRC["src/ - Astro source<br/>pages, layouts, components, content"]
        PUB["public/ - Static drop-off"]
    end

    subgraph "Build Output (dist/)"
        DIST_ROOT["dist/ (root)"]
        DIST_BREATHE["breathe/index.html"]
        DIST_STRUJA["struja-codemap/index.html"]
        DIST_MANIFEST["manifest.json"]
        DIST_ROBOTS["robots.txt"]
        ASTRO_PAGES["* Astro-generated pages and assets"]
    end

    SRC -->|Astro processes| ASTRO_PAGES
    PUB -->|Copied verbatim| DIST_ROOT
    DIST_ROOT --> DIST_BREATHE
    DIST_ROOT --> DIST_STRUJA
    DIST_ROOT --> DIST_MANIFEST
    DIST_ROOT --> DIST_ROBOTS
```

**Diagram sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [package.json:1-21](file://package.json#L1-L21)

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [package.json:1-21](file://package.json#L1-L21)

## Core Components

This section documents each public asset and its role in the hosted microsites.

### breathe/index.html — Independent Breathing Microsite

The file `public/breathe/index.html` is a self-contained single-page application. It includes a full `<html>` document with embedded CSS and inline JavaScript. Key characteristics:

- Sets the document language to `en`.
- Uses the `JetBrains Mono` font loaded from Google Fonts via `preconnect` and stylesheet link tags.
- Declares a dark, terminal-inspired color palette using CSS custom properties on `:root`.
- Renders a rain canvas animation (`#rain`), a CRT-style scanline overlay, a top bar brand with glitch animation, category tabs, a card grid, and a slide-up sheet overlay for session detail views.
- Includes interactive behavior through embedded script blocks: tab switching, level badges (`Easy`, `Intermediate`, `Complex`, `Custom`), click-to-open sheets, and hover/active states.

Because this file is static, none of the Astro theme colors, the shared navigation bar, or the site-wide fonts from `BaseLayout` apply here. The microsite must carry all resources it needs.

### struja-codemap/index.html — Independent Code Map Microsite

The file `public/struja-codemap/index.html` is a second self-contained microsite. It renders a dark-themed dashboard with radial gradient backgrounds, a search input, filter chips, a workspace grid containing a graph panel and details pane, and a legend swatch area. Notable details:

- Begins with a comment referencing the local development origin URL, which is useful context but does not affect runtime behavior.
- Uses a modern dark color scheme based on `--bg`, `--panel`, `--border`, and multiple accent variables (`--accent`, `--accent-2`, `--accent-3`, `--accent-4`).
- Implements a responsive grid shell with `max-width: 1680px` and a two-column workspace layout.
- Contains embedded styles for cards, stat blocks, toolbars, and panels.

Like `breathe`, this page has no connection to the Astro site’s layout system.

### manifest.json — PWA Installation Metadata

`public/manifest.json` describes the Progressive Web App identity for the main site:

| Field | Value | Purpose |
| --- | --- | --- |
| `name` | Full personal brand name | App name shown in install prompts and OS app listings |
| `short_name` | `nino.dev` | Short label used where space is limited |
| `description` | Portfolio description | Describes the site to installers |
| `start_url` | `/` | Entry page when the app is launched |
| `display` | `standalone` | Hides browser UI chrome |
| `background_color` | `#080808` | Splash screen background |
| `theme_color` | `#fbbf24` | Toolbar and status bar branding |
| `icons` | Array pointing at `/favicon.svg` | Icon used by the platform during install and home-screen placement |

Note that the icon references `/favicon.svg` with an absolute root-relative path; because the manifest lives at `/manifest.json`, this resolves relative to the site root rather than relative to the manifest location.

### robots.txt — Crawler Directives and Sitemap Pointer

`public/robots.txt` issues two directives:

- `User-agent: *` followed by `Allow: /` — permits crawling of the entire site.
- `Sitemap: https://ninobanjaluka.github.io/sitemap-index.xml` — points crawlers at the generated sitemap index.

The sitemap URL is an absolute HTTPS reference to the GitHub Pages domain declared in `astro.config.mjs`, ensuring crawlers resolve the correct host even if the site is served from another origin.

## Architecture Overview

At deploy time, GitHub Actions runs the build defined in `package.json` and uploads the resulting `dist/` artifact to GitHub Pages. Both the Astro-generated pages and the untouched `public/` contents land side by side in `dist/`. Consequently, the final site surface comprises three overlapping concerns:

1. **Astro-processed pages** — built from `src/pages`, wrapped in `src/layouts/BaseLayout.astro`, participating in collections and the language-toggle system.
2. **Static public assets** — copied verbatim from `public/`, including both microsites and the manifest/robots files.
3. **External resources referenced internally** — Google Fonts for `breathe`, the main site’s own images and scripts.

```mermaid
graph TB
    CLIENT["Browser"]
    GHPAGES["GitHub Pages<br/>ninobanjaluka.github.io"]

    subgraph "Dist Output"
        ASTRO["Astro Pages<br/>from src/pages"]
        MICRO_BREATHE["/breathe/index.html"]
        MICRO_STRUJA["/struja-codemap/index.html"]
        MANIFEST["/manifest.json"]
        ROBOTS["/robots.txt"]
    end

    subgraph "External Resources"
        FONTS["fonts.googleapis.com"]
        ICON["favicon.svg"]
    end

    CLIENT --> GHPAGES
    GHPAGES --> ASTRO
    GHPAGES --> MICRO_BREATHE
    GHPAGES --> MICRO_STRUJA
    GHPAGES --> MANIFEST
    GHPAGES --> ROBOTS

    MICRO_BREATHE --> FONTS
    ASTRO --> ICON
    MANIFEST --> ICON
```

**Diagram sources**
- [deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [manifest.json:1-16](file://public/manifest.json#L1-L16)

**Section sources**
- [deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [package.json:1-21](file://package.json#L1-L21)

## Detailed Component Analysis

### Static Asset Delivery Model

The critical rule for authoring microsites is understanding what Astro does with `public/`: nothing except copy. The following table contrasts the two delivery models.

| Concern | Astro Pages (`src/pages/*`) | Microsites (`public/*/index.html`) |
| --- | --- | --- |
| Processed by Astro | Yes | No |
| Wrapped in `BaseLayout.astro` | Yes | No |
| Uses Astro collections | Yes | No |
| Language toggle active | Yes (via `data-lang-pref` storage) | No |
| Relative path resolution | Resolved against Astro site root | Standard browser relative to the microsite URL |
| Build dependency | Rebuilt on content change | Only rebuilt on file content change |
| Deploy path mapping | Compiled to `dist/` | Copied to `dist/<folder>/` |

Because the microsites skip the Astro pipeline entirely, any edit to `public/breathe/index.html` or `public/struja-codemap/index.html` will not trigger a rebuild of the rest of the site — only the affected artifact changes. If you observe that edits do not appear after committing, verify that the workflow ran successfully rather than assuming the content build failed.

```mermaid
flowchart LR
    EDIT["Edit public/breathe/index.html"]
    COMMIT["git commit + push to main"]
    CI_RUNNER["GitHub Actions runner"]
    INSTALL["npm ci --legacy-peer-deps"]
    BUILD["npm run build"]
    ARTIFACT["Upload dist/ artifact"]
    GH_PAGES["Deploy to GitHub Pages"]
    LIVE["Site live at /breathe"]

    EDIT --> COMMIT --> CI_RUNNER --> INSTALL --> BUILD --> ARTIFACT --> GH_PAGES --> LIVE
```

**Diagram sources**
- [deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [package.json:1-21](file://package.json#L1-L21)

### Relationship to the Main Portfolio

Although both the microsites and the main portfolio share the same domain, they are architecturally decoupled:

- **Routing:** The main site is driven by file-based routing under `src/pages`. There are no matching `.astro` files for `/breathe` or `/struja-codemap`, so Astro never claims those routes.
- **Layouts:** `BaseLayout.astro` provides the header, navigation, footer, canonical/meta handling, and inline language-preference script. Neither microsite imports or uses it.
- **Collections:** Posts under `src/content/photography`, `code`, `art`, and `life` are surfaced through `rss.xml.js` and page templates. Microsites cannot access these collections at all.
- **Language toggle:** `BaseLayout.astro` reads `localStorage['post-lang']` and injects a `data-lang-pref="sr"` attribute along with inline CSS that hides `data-lang="en"` nodes when Serbian is preferred. The `LanguageToggle.astro` component emits a toggle button. Because the microsites have no knowledge of `post-lang`, their buttons or text do not respond to that preference.

In short, microsites are sibling destinations of the main site, not extensions of it.

```mermaid
stateDiagram-v2
    [*] --> Request
    Request --> CheckAstroRoutes{"Is path under src/pages?"}
    CheckAstroRoutes -->|Yes| AstroProcess["Process via Astro:<br/>layout, collections, lang toggle"]
    CheckAstroRoutes -->|No| CheckPublicFiles{"Is path under public/?"}
    CheckPublicFiles -->|Yes| VerbatimCopy["Copy file verbatim to dist/<path>"]
    CheckPublicFiles -->|No| Return404["Return 404"]
    AstroProcess --> Serve["Serve compiled HTML"]
    VerbatimCopy --> Serve
    Return404 --> End(["Done"])
    Serve --> End
```

[No sources needed since this diagram shows conceptual request routing behavior]

### Microsite Path Resolution Details

When `public/breathe/index.html` is served at `/breathe/`, every relative URL inside it resolves against `/breathe/`. For example, an image path written as `images/foo.png` inside the page resolves to `/breathe/images/foo.png`, while an absolute path like `/images/foo.png` resolves to the site root at `/images/foo.png`. Similarly, a reference to `/manifest.json` from anywhere resolves to the site-root manifest regardless of the microsite’s folder.

For `public/struja-codemap/index.html` served at `/struja-codemap/`, the same rules apply with that folder as the base.

This distinction explains the most frequent class of bug reported by authors who assume relative links from a microsite always point to site roots. When in doubt, prefer absolute root-relative URLs for cross-microsite or cross-section resources, and use folder-relative URLs only for assets that genuinely live next to the microsite.

### Supporting Assets Reference Map

| File | Delivered Path | Consumed By | Notes |
| --- | --- | --- | --- |
| `public/breathe/index.html` | `/breathe/` | Browser requesting the breathing microsite | Fully self-contained |
| `public/struja-codemap/index.html` | `/struja-codemap/` | Browser requesting the code map microsite | Fully self-contained |
| `public/manifest.json` | `/manifest.json` | Main site `BaseLayout.astro` and installers | Points at `/favicon.svg` |
| `public/robots.txt` | `/robots.txt` | Search engine crawlers | Points at the generated sitemap index |

**Section sources**
- [index.html:1-200](file://public/breathe/index.html#L1-L200)
- [index.html:1-200](file://public/struja-codemap/index.html#L1-L200)
- [manifest.json:1-16](file://public/manifest.json#L1-L16)
- [robots.txt:1-4](file://public/robots.txt#L1-L4)
- [BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

## Dependency Analysis

The dependencies relevant to microsites fall into three tiers: repository build logic, Astro configuration, and external resources.

```mermaid
graph TB
    PACKAGE["package.json<br/>scripts and dependencies"]
    ASTRO_CFG["astro.config.mjs<br/>site, integrations"]
    DEPLOY["deploy.yml<br/>GitHub Actions workflow"]
    PR_CHECK["pr-check.yml<br/>PR build verification"]
    LAYOUT["BaseLayout.astro<br/>PWA link, manifest link"]
    MANIFEST["manifest.json"]
    BREATHE["breathe/index.html"]
    STRUJA["struja-codemap/index.html"]
    ROBOTS["robots.txt"]

    PACKAGE --> DEPLOY
    PACKAGE --> ASTRO_CFG
    DEPLOY --> LAYOUT
    ASTRO_CFG --> LAYOUT
    LAYOUT --> MANIFEST
    MANIFEST --> BREATHE
    MANIFEST --> STRUJA
    ROBOTS --> BREATHE
    ROBOTS --> STRUJA
```

**Diagram sources**
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [manifest.json:1-16](file://public/manifest.json#L1-L16)

Key observations from the dependency graph:

- The **build command** comes from `package.json`, invoked as `npm run build` inside both workflows.
- The **deployment target** is GitHub Pages, configured through the Pages environment in `deploy.yml`, which uses the `actions/deploy-pages@v4` action against the uploaded `dist/` artifact.
- The **site origin** is hard-coded in `astro.config.mjs` and referenced by the sitemap entry in `robots.txt`, anchoring the sitemap URL to `https://ninobanjaluka.github.io`.
- The **manifest and robots file** have no upstream dependencies other than their own content; they are consumed by browsers and crawlers directly.
- `breathe/index.html` depends on the externally hosted `fonts.googleapis.com` stylesheet and the site-root `favicon.svg` if it chooses to reference it.
- `struja-codemap/index.html` contains no external network dependencies beyond whatever scripts it embeds.

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)

## Performance Considerations

Microsites add zero overhead to Astro's processing pipeline, since they are never parsed or rendered by the framework. Their performance profile depends entirely on the size of the individual HTML files and the number of external requests they initiate. Relevant considerations:

- **Avoid unnecessary external requests.** `breathe/index.html` loads the JetBrains Mono font stack from Google Fonts. Keeping `preconnect` hints minimizes DNS/TLS negotiation cost.
- **Keep inline payloads small.** Both microsites embed their stylesheets and scripts directly in the HTML. Large bundles increase first paint time because nothing can be deferred without an explicit async strategy.
- **Prefer absolute root-relative paths for shared resources.** Resolving against the wrong base folder causes 404s, which forces retry behavior and degrades perceived load speed.
- **Cache headers are governed by the hosting layer**, not the repository. On GitHub Pages, cached responses are subject to default TTLs, so avoid appending timestamps to resource URLs unless you intend busting caches explicitly.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### My edits to a microsite did not appear on the site

Verify that the deployment workflow actually ran and succeeded. The `main` branch triggers `deploy.yml`; a successful run uploads the latest `dist/`. If the workflow was skipped or failed, the old artifact remains published. Confirm the commit reached `main` and that the GitHub Actions check turned green.

**Section sources**
- [deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)

### Why do microsites bypass the normal content build?

They live outside `src/`, so Astro never discovers them as pages or partials. Editing them does not reprocess `src/pages`, does not re-read `src/content`, and does not recompute the sitemap. Only the affected file in `dist/` is replaced. Expect this behavior deliberately; it keeps microsites fast and isolated.

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

### Links inside the microsite are broken

Check whether the path is absolute or relative. A path such as `assets/photo.jpg` inside `/breathe/index.html` resolves to `/breathe/assets/photo.jpg`. If the file is expected at the site root, write `/photo.jpg` instead. For cross-microsite links, always use the absolute root form so both microsites resolve consistently.

### Base path confusion between microsites and the main site

The PWA manifest at `/manifest.json` links to `/favicon.svg` as an absolute root path. If you move `favicon.svg`, update both the manifest and any microsite references simultaneously. The main site also declares the manifest link inside `BaseLayout.astro`; microsites must declare their own manifest link tag if they need installation support.

**Section sources**
- [manifest.json:1-16](file://public/manifest.json#L1-L16)
- [BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)

### Crawlers cannot find the sitemap

The sitemap pointer in `robots.txt` uses an absolute HTTPS URL pointing at `https://ninobanjaluka.github.io/sitemap-index.xml`. If you ever change the deployed domain, update both `site` in `astro.config.mjs` and this line together, keeping them consistent. An out-of-sync value produces a 404 for crawlers even though the site itself works.

**Section sources**
- [robots.txt:1-4](file://public/robots.txt#L1-L4)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

### I thought the language toggle would change my microsite text

It will not. The language toggle relies on `BaseLayout.astro` reading `post-lang` from localStorage and applying a `data-lang-pref` attribute, with inline CSS hiding or showing `data-lang` children. Microsites do not import that layout, do not read that storage key, and therefore remain in whatever language is hardcoded in the HTML.

**Section sources**
- [BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

### The PR build passes but the microsite looks stale locally

Run the local preview server to inspect the exact build output rather than opening files from your editor. Use the preview script provided in `package.json` so the output matches what GitHub Actions produces. Differences between your local preview and the CI build usually indicate a missing cache or an outdated `node_modules` state.

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)

## Conclusion

The standalone microsites under `public/breathe` and `public/struja-codemap` extend the portfolio surface without extending the Astro pipeline. They share the domain, the build process, and the deployment target, but they do not participate in routing, layouts, collections, or the language-toggle system. Treat them as ordinary website projects nested inside a larger one: author complete standalone pages, prefer absolute root-relative paths for anything that crosses microsite boundaries, and remember that GitHub Actions is the single authoritative publisher of changes — if a local edit is not visible, the workflow almost certainly did not produce a new artifact for the affected path. The manifest and robots files round out the picture by declaring PWA installation metadata and crawler directives respectively, completing the public-facing asset layer alongside the main site.

[No sources needed since this section summarizes without analyzing specific files]