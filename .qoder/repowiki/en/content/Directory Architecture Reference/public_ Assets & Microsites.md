# public/ Assets & Microsites

<cite>
**Referenced Files in This Document **
- [public/manifest.json](file://public/manifest.json)
- [public/robots.txt](file://public/robots.txt)
- [public/breathe/index.html](file://public/breathe/index.html)
- [public/struja-codemap/index.html](file://public/struja-codemap/index.html)
- [astro.config.mjs](file://astro.config.mjs)
- [.github/workflows/deploy.yml](file://.github/workflows/deploy.yml)
- [src/layouts/BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [package.json](file://package.json)
- [src/pages/index.astro](file://src/pages/index.astro)
- [src/content/life/pohlepa.sr.mdx](file://src/content/life/pohlepa.sr.mdx)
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
10. Appendices

## Introduction
The `public/` directory is a special Astro location whose contents are copied verbatim into the build output (`dist/`) without any transformation, bundling, or template processing. Every file you place under `public/` becomes an exact byte-for-byte asset at its same path on the deployed site. This makes `public/` the right home for two very different kinds of artifacts in this repository:

- Static assets (images and audio) that are referenced from MDX body content and layout meta tags.
- Two fully self-contained microsites — `breathe/` and `struja-codemap/` — that live alongside the Astro portfolio but share nothing with it (no shared layout, no routing, independent asset roots).

This document explains how each artifact is wired up, how they reach production through GitHub Pages, and how to add a third microsite using the same pattern.

## Project Structure
At the root level the repository separates application code (`src/`) from raw static delivery (`public/`). The relevant tree is:

```mermaid
graph TB
    Repo["Repository Root"]
    Src["src/ (Astro application)"]
    Public["public/ (copied verbatim to dist/)"]
    Workflow[".github/workflows/deploy.yml"]
    Config["astro.config.mjs"]

    Repo --> Src
    Repo --> Public
    Repo --> Workflow
    Repo --> Config

    Public --> Images["images/ (static images)"]
    Public --> Audio["audio/ (static audio)"]
    Public --> Manifest["manifest.json (PWA manifest)"]
    Public --> Robots["robots.txt (crawl directives)"]
    Public --> Breathe["breathe/index.html (microsite)"]
    Public --> Codemap["struja-codemap/index.html (microsite)"]

    Config --> Sitemap["@astrojs/sitemap integration"]
    Workflow --> Upload["actions/upload-pages-artifact (dist/)"]
```

**Diagram sources **
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)

Two structural facts matter here:
1. `public/` has no build step. Unlike `src/assets/`, which Astro optimizes and hashes, `public/` is a pass-through folder.
2. Because nothing transforms these files, any absolute path like `/images/foo.jpg` inside `public/` resolves identically both during `astro dev` and in production — there is no base-path rewriting to worry about.

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)

## Core Components
`public/` contains five distinct concerns, each documented below with its purpose and its consumers:

| Artifact | Purpose | Referenced by |
| --- | --- | --- |
| `images/` | Binary image files served verbatim (covers, hero backgrounds, etc.) | MDX frontmatter (`coverImage`) and CSS/inline styles |
| `audio/` | Binary audio files served verbatim | MDX `<audio>` elements and download links |
| `manifest.json` | PWA manifest defining app name, icons, and theme color | `<link rel="manifest">` in `BaseLayout.astro` |
| `robots.txt` | Crawl directives and sitemap pointer | Fetched directly by search engines |
| `breathe/index.html`, `struja-codemap/index.html` | Standalone microsites | Reached directly at `/breathe` and `/struja-codemap` |

**Section sources**
- [public/manifest.json:1-16](file://public/manifest.json#L1-L16)
- [public/robots.txt:1-4](file://public/robots.txt#L1-L4)
- [src/layouts/BaseLayout.astro:86-89](file://src/layouts/BaseLayout.astro#L86-L89)

## Architecture Overview
The following diagram shows how each `public/` artifact flows from source to production. Because Astro copies `public/` untouched, every arrow labeled "verbatim" is a literal copy into `dist/`, and the deploy workflow publishes that directory as-is.

```mermaid
flowchart LR
    subgraph Source["Source repository"]
        PubImages["public/images/*"]
        PubAudio["public/audio/*"]
        PubManifest["public/manifest.json"]
        PubRobots["public/robots.txt"]
        PubBreathe["public/breathe/index.html"]
        PubCodemap["public/struja-codemap/index.html"]
        BaseLayout["src/layouts/BaseLayout.astro"]
        MDX["MDX posts (coverImage / audio refs)"]
    end

    Build["astro build<br/>copies public/ verbatim"]
    Dist["dist/"]
    Upload["upload-pages-artifact (path: dist/)"]
    Pages["GitHub Pages"]

    PubImages --> Build
    PubAudio --> Build
    PubManifest --> Build
    PubRobots --> Build
    PubBreathe --> Build
    PubCodemap --> Build
    BaseLayout -.->|"references /manifest.json,<br/>/favicon.svg"| Build
    MDX -.->|"references /images/, /audio/"| Build
    Build --> Dist
    Dist --> Upload
    Upload --> Pages
```

**Diagram sources **
- [.github/workflows/deploy.yml:18-44](file://.github/workflows/deploy.yml#L18-L44)
- [src/layouts/BaseLayout.astro:86-89](file://src/layouts/BaseLayout.astro#L86-L89)

## Detailed Component Analysis

### Static Image Assets (`public/images/`)
Images placed under `public/images/` are served verbatim and are typically consumed in two ways:

- **MDX frontmatter `coverImage`**: Many posts set a relative-rooted path such as `/images/<slug>-cover.jpg`. This value is emitted into Open Graph / Twitter meta tags and card thumbnails. Examples include photography and life posts that point at `/images/summer-2026.jpg`, `/images/adria-cover.jpg`, `/images/charlie-sleep.jpg`, and others.
- **Inline styles and page markup**: The homepage sets a hero background via a CSS custom property pointing at `/images/hero-bg.jpg`.

Because these paths begin with a leading slash, they are resolved against the site root regardless of which page renders them — safe inside `src/` pages, MDX bodies, and even JSON-LD image URLs computed in `BaseLayout.astro`.

**Section sources**
- [src/pages/index.astro:197](file://src/pages/index.astro#L197)
- [src/content/life/pohlepa.sr.mdx:9](file://src/content/life/pohlepa.sr.mdx#L9)
- [src/layouts/BaseLayout.astro:27-30](file://src/layouts/BaseLayout.astro#L27-L30)

### Static Audio Assets (`public/audio/`)
Audio files under `public/audio/` are likewise served verbatim. The canonical example is a life post that embeds an `<audio controls preload="none">` element sourced from `/audio/pohlepa.mp3` and additionally exposes a direct download link to the same path. Because the file lives in `public/`, the exact URL `/audio/pohlepa.mp3` works both locally and in production without any import or bundling step.

**Section sources**
- [src/content/life/pohlepa.sr.mdx:15-18](file://src/content/life/pohlepa.sr.mdx#L15-L18)

### PWA Manifest (`public/manifest.json`)
The manifest declares how installable/standalone presentation behaves for the site. Its fields define the application identity, launch target, window presentation, colors, and the icon set:

| Field | Value | Meaning |
| --- | --- | --- |
| `name` | `Nino Katić — Photography, Code, Art & Life` | Full install name shown by the OS |
| `short_name` | `nino.dev` | Compact label used on home screens |
| `description` | Portfolio/blog summary | Shown in install prompts |
| `start_url` | `/` | Entry point when the PWA launches |
| `display` | `standalone` | Opens as a full-screen app shell |
| `background_color` | `#080808` | Splash screen background |
| `theme_color` | `#fbbf24` | Browser/app UI tint |
| `icons[0].src` | `/favicon.svg` | App icon source |
| `icons[0].sizes` | `any` | Scalable vector icon |
| `icons[0].type` | `image/svg+xml` | Icon MIME type |

The manifest is linked from the layout head via `<link rel="manifest" href="/manifest.json" />`. A matching `<meta name="theme-color" content="#fbbf24" />` mirrors the manifest's `theme_color`, keeping the browser chrome consistent with the installed app.

Important indexing note: `@astrojs/sitemap` generates its sitemap from Astro's rendered routes and content collections. Since `manifest.json` is a raw `public/` file rather than a route or collection entry, it will **not** appear in the generated sitemap automatically. It is discovered only because browsers and crawlers follow the explicit `<link rel="manifest">` reference, not through sitemap inclusion. If you want it indexed explicitly, you would need to declare it manually; otherwise, leave it referenced from the layout.

**Section sources**
- [public/manifest.json:1-16](file://public/manifest.json#L1-L16)
- [src/layouts/BaseLayout.astro:86-89](file://src/layouts/BaseLayout.astro#L86-L89)

### Crawl Directives (`public/robots.txt`)
The robots file grants all user agents access to the entire site and points crawlers at the sitemap produced by the `@astrojs/sitemap` integration:

- `User-agent: *` — applies rules to every crawler.
- `Allow: /` — permits crawling of all paths.
- `Sitemap: https://ninobanjaluka.github.io/sitemap-index.xml` — advertises the sitemap index URL.

The sitemap URL is composed from the configured `site` base (`https://ninobanjaluka.github.io`) plus the integration's default output filename `sitemap-index.xml`, so it stays correct as long as `site` and the integration remain configured. Effectively, this file tells search engines that the whole site is indexable and directs them to the authoritative sitemap listing.

```mermaid
flowchart TD
    Agent["Search engine crawler"]
    Fetch["Fetch /robots.txt"]
    Rule["User-agent: * , Allow: /"]
    Decision{"Any disallow rules?"}
    Index["Index all allowed paths"]
    Sitemap["Read Sitemap line"]
    Load["Load /sitemap-index.xml"]
    Discover["Discover rendered routes"]

    Agent --> Fetch
    Fetch --> Rule
    Rule --> Decision
    Decision -->|"No Disallow entries"| Index
    Index --> Sitemap
    Sitemap --> Load
    Load --> Discover
```

**Diagram sources **
- [public/robots.txt:1-4](file://public/robots.txt#L1-L4)
- [astro.config.mjs:6-8](file://astro.config.mjs#L6-L8)

**Section sources**
- [public/robots.txt:1-4](file://public/robots.txt#L1-L4)
- [astro.config.mjs:6-8](file://astro.config.mjs#L6-L8)

### Microsites (`public/breathe/` and `public/struja-codemap/`)
These are two completely standalone single-page HTML applications that happen to live inside the same `public/` folder as the portfolio. They are isolated from the Astro app in every meaningful dimension:

- **No shared layout**: Each file is a complete, self-documenting HTML document with its own `<!doctype html>`, inline `<style>` blocks, and inline scripts. Neither references `BaseLayout.astro`, imports any component, nor includes any Astro-generated asset.
- **No routing**: Astro does not treat these as routes. They are static files reached directly at their folder path — `/breathe/` and `/struja-codemap/` (with `trailingSlash: "never"` normalizing the URL).
- **Independent asset roots**: All styling and logic is embedded within each file (e.g., `breathe` uses Google-hosted JetBrains Mono and a full terminal-style CSS variable system; `struja-codemap` uses an Inter-based dark dashboard design). Nothing depends on the portfolio's CSS, JS, or image pipeline.

A notable provenance detail: `struja-codemap/index.html` carries a "saved from url" comment revealing it originated as a local development file outside this repository, underscoring that it was dropped in as a static artifact rather than built by the Astro toolchain.

```mermaid
graph TB
    subgraph AstroApp["Astro application"]
        Layout["BaseLayout.astro"]
        Routes["Rendered routes (/, /code, /life, ...)"]
    end

    subgraph PublicAssets["public/ (verbatim copy)"]
        MicroBreathe["breathe/index.html"]
        MicroCodemap["struja-codemap/index.html"]
    end

    DistOut["dist/"]
    Deploy["GitHub Pages"]

    Layout --> Routes
    Routes --> DistOut
    MicroBreathe -->|"copied unchanged"| DistOut
    MicroCodemap -->|"copied unchanged"| DistOut
    DistOut --> Deploy

    MicroBreathe -.-|"isolated: no shared layout/routing"| AstroApp
    MicroCodemap -.-|"isolated: no shared layout/routing"| AstroApp
```

**Diagram sources **
- [public/breathe/index.html:1-12](file://public/breathe/index.html#L1-L12)
- [public/struja-codemap/index.html:1-12](file://public/struja-codemap/index.html#L1-L12)

**Section sources**
- [public/breathe/index.html:1-12](file://public/breathe/index.html#L1-L12)
- [public/struja-codemap/index.html:1-12](file://public/struja-codemap/index.html#L1-L12)

### Adding a Third Microsite Using the Same Pattern
To publish another standalone microsite, repeat exactly what `breathe/` and `struja-codemap/` do:

1. Create a new folder under `public/` (for example `public/my-tool/`) containing a single `index.html`.
2. Make that HTML fully self-contained — inline your CSS and JavaScript, and load any external fonts or libraries from CDNs. Do not import anything from `src/`.
3. Ensure the file references its own resources with absolute-rooted paths (e.g., `/my-tool/asset.png`) if you add extra assets; those assets must live under the same folder so they ship together.
4. Leave the build configuration alone. Astro will copy the folder into `dist/my-tool/` verbatim, and it will be reachable at `/my-tool/`.

No further splitting, routing, or build customization is required. The workflow already picks up everything under `dist/`.

**Section sources**
- [.github/workflows/deploy.yml:29-44](file://.github/workflows/deploy.yml#L29-L44)
- [public/breathe/index.html:1-12](file://public/breathe/index.html#L1-L12)

### Deployment Implications
The deployment pipeline treats `public/` contents as first-class output:

```mermaid
sequenceDiagram
    participant Dev as "Developer"
    participant GH as "GitHub Actions"
    participant Build as "npm run build (astro build)"
    participant Artifact as "upload-pages-artifact"
    participant Pages as "GitHub Pages"

    Dev->>GH: push to main
    GH->>Build: checkout + npm ci
    Build->>Build: copy public/ verbatim into dist/
    Build-->>GH: dist/ ready
    GH->>Artifact: upload path: dist/
    Artifact->>Pages: deploy static artifact
    Pages-->>Dev: serve /breathe, /struja-codemap, /images, /audio, /manifest.json, /robots.txt
```

Key points from the workflow:
- The build step runs `npm run build`, which invokes `astro build` and produces `dist/`, including every byte copied from `public/`.
- `actions/upload-pages-artifact@v3` is configured with `path: dist/`, so the microsites and all static assets ship into the published artifact unchanged.
- `actions/deploy-pages@v4` publishes that artifact to GitHub Pages.

Consequently, `breathe/index.html`, `struja-codemap/index.html`, `manifest.json`, `robots.txt`, and everything under `images/` and `audio/` reach production without modification. There is no further splitting or post-processing step needed.

**Diagram sources **
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [package.json:5-9](file://package.json#L5-L9)

**Section sources**
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [package.json:5-9](file://package.json#L5-L9)

## Dependency Analysis
The dependency relationships between `public/` artifacts and the rest of the system are intentionally loose:

```mermaid
graph LR
    BaseLayout["BaseLayout.astro"] -->|"link rel=manifest"| Manifest["manifest.json"]
    BaseLayout -->|"icon + theme-color meta"| Manifest
    MDXFrontmatter["MDX coverImage"] -->|"absolute path"| Images["images/*"]
    MDXBody["MDX audio embeds"] -->|"absolute path"| Audio["audio/*"]
    Crawlers["Search engines"] -->|"fetches"| Robots["robots.txt"]
    SitemapIntegration["@astrojs/sitemap"] -.->|"generates (does NOT include manifest.json)"| Robots
    Breathe["breathe/index.html"] -.->|"independent"| BaseLayout
    Codemap["struja-codemap/index.html"] -.->|"independent"| BaseLayout
```

Observations:
- Only `manifest.json` is consumed programmatically by the app layout; `robots.txt` is consumed by crawlers; images and audio are consumed by content markup.
- The microsites depend on nothing in `src/`, making them decoupled and independently maintainable.
- The sitemap integration deliberately does not enumerate `manifest.json`, consistent with the rule that only rendered routes and content-collection pages enter the sitemap.

**Diagram sources **
- [src/layouts/BaseLayout.astro:86-89](file://src/layouts/BaseLayout.astro#L86-L89)
- [astro.config.mjs:6-8](file://astro.config.mjs#L6-L8)

**Section sources**
- [src/layouts/BaseLayout.astro:86-89](file://src/layouts/BaseLayout.astro#L86-L89)
- [astro.config.mjs:6-8](file://astro.config.mjs#L6-L8)

## Performance Considerations
- Because `public/` files are copied verbatim, they bypass Astro's asset optimization (no hashing, no minification). This keeps URLs stable and predictable, which matters for the microsites' hardcoded internal references, but it also means large binary assets are shipped as-is. Keep images reasonably sized at authoring time since no compression happens at build time.
- The microsites are single-file documents, so initial payload equals the size of the HTML itself; they avoid loading framework bundles entirely, which is favorable for performance but foregoes shared caching benefits from the main app.
- The audio embed uses `preload="none"`, deferring audio loading until interaction — a sensible default for reducing initial network cost.

## Troubleshooting Guide
Common issues when working with `public/`:

| Symptom | Likely cause | Resolution |
| --- | --- | --- |
| An image path like `/images/x.jpg` returns 404 | File is not actually in `public/images/` | Place the asset under `public/images/`; remember paths are root-relative and case-sensitive |
| `manifest.json` missing from the sitemap | Expected — `@astrojs/sitemap` ignores `public/` files | It is discoverable via the `<link rel="manifest">` tag; no action needed unless you need explicit indexing |
| Microsite loads but styles break after editing | Inline CSS edited inconsistently across devices | Edit the self-contained style block directly; these pages have no shared stylesheet to rely on |
| New microsite not appearing at `/my-tool/` | Folder placed outside `public/` or named differently | Create `public/my-tool/index.html`; Astro copies `public/` verbatim into `dist/` |
| Deployment serves stale assets | Hardcoded filenames changed locally | Update the HTML's internal references; remember `public/` ships unchanged and is not re-hashed |

**Section sources**
- [public/manifest.json:1-16](file://public/manifest.json#L1-L16)
- [public/robots.txt:1-4](file://public/robots.txt#L1-L4)
- [.github/workflows/deploy.yml:29-44](file://.github/workflows/deploy.yml#L29-L44)

## Conclusion
The `public/` directory functions as a zero-transformation delivery layer for two families of artifacts. First, static media (`images/`, `audio/`) and the PWA manifest (`manifest.json`) support the main application through simple absolute-path references in MDX and layout head tags. Second, the microsites (`breathe/`, `struja-codemap/`) demonstrate a lightweight, framework-free pattern for shipping standalone tools alongside the portfolio. Both families flow through `astro build` into `dist/` and are published unchanged by the GitHub Pages workflow. Adding a third microsite requires only creating a self-contained `index.html` under `public/` — no routing, no layout, and no additional build configuration.

## Appendices
### Quick Reference: Path Conventions Inside `public/`
- Always use absolute-rooted paths (`/images/...`, `/audio/...`, `/my-tool/...`) so the same string works in dev and production.
- Keep microsites fully self-contained; never import from `src/`.
- Remember that `manifest.json` is discovered via the layout link tag, not via the generated sitemap.
- The `robots.txt` sitemap URL must match the configured `site` plus the sitemap integration's default filename.

**Section sources**
- [astro.config.mjs:6-8](file://astro.config.mjs#L6-L8)
- [public/robots.txt:1-4](file://public/robots.txt#L1-L4)