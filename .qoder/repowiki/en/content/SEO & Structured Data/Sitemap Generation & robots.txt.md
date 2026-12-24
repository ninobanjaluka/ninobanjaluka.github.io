# Sitemap Generation & robots.txt

<cite>
**Referenced Files in This Document**
- [astro.config.mjs](file://astro.config.mjs)
- [package.json](file://package.json)
- [public/robots.txt](file://public/robots.txt)
- [src/content.config.ts](file://src/content.config.ts)
- [src/utils/posts.ts](file://src/utils/posts.ts)
- [src/pages/rss.xml.js](file://src/pages/rss.xml.js)
- [src/pages/index.astro](file://src/pages/index.astro)
- [src/pages/code/[slug].astro](file://src/pages/code/[slug].astro)
- [.github/workflows/deploy.yml](file://.github/workflows/deploy.yml)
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

This document describes how **noni-portfolio** discovers its routes and emits an XML sitemap for crawlers, together with the companion `robots.txt` entry that tells search engines where the sitemap lives. The sitemap is produced automatically by the `@astrojs/sitemap` integration — it is not hand-authored in the repository. Because every page in this site is statically pre-rendered at build time (with one exception for the RSS feed), the generated sitemap mirrors exactly the set of HTML pages Astro built, including dynamic-looking post detail pages such as `/code/<slug>`.

The goal of this document is to explain:

- Where the sitemap integration is registered and configured.
- How the `site` URL and `trailingSlash: "never"` setting shape emitted paths.
- How `public/robots.txt` advertises the generated `sitemap-index.xml`.
- Why draft posts never leak into the sitemap even though they exist as files.
- How to verify the output locally after changing configuration.
- Common issues when hostnames change or deployments skip the build step.

## Project Structure

At the root of the project there are only three files directly involved in sitemap discovery:

- `astro.config.mjs` — declares the `@astrojs/sitemap` integration alongside `mdx()`, sets the canonical `site` URL, and disables trailing slashes.
- `public/robots.txt` — a static asset served from the repo root that declares `Allow: /` and points `Sitemap:` to the generated index.
- `src/` — contains all Astro pages. These are what the sitemap scans.

```mermaid
graph TB
    subgraph "Config"
        CFG["astro.config.mjs"]
    end
    subgraph "Static Assets"
        ROB["public/robots.txt"]
    end
    subgraph "Pages (pre-built)"
        IDX["pages/index.astro"]
        ABOUT["pages/about/index.astro"]
        CODEIDX["pages/code/index.astro"]
        CODESLUG["pages/code/[slug].astro"]
        ARTIDX["pages/art/index.astro"]
        ARTSLUG["pages/art/[slug].astro"]
        LIFEIDX["pages/life/index.astro"]
        LIFESLUG["pages/life/[slug].astro"]
        PHOTOIDX["pages/photography/index.astro"]
        PHOTOSLUG["pages/photography/[slug].astro"]
        TAGSLUG["pages/tags/[tag].astro"]
        DASH["pages/dashboard.astro"]
        ERR404["pages/404.astro"]
        RSS["pages/rss.xml.js"]
    end
    CFG --> SLIMAP["@astrojs/sitemap"]
    SLIMAP --> IDX
    SLIMAP --> ABOUT
    SLIMAP --> CODEIDX
    SLIMAP --> CODESLUG
    SLIMAP --> ARTIDX
    SLIMAP --> ARTSLUG
    SLIMAP --> LIFEIDX
    SLIMAP --> LIFESLUG
    SLIMAP --> PHOTOIDX
    SLIMAP --> PHOTOSLUG
    SLIMAP --> TAGSLUG
    SLIMAP --> DASH
    SLIMAP --> ERR404
    SLIMAP --> RSS
    ROB -->|declares| SITEMAP["dist/sitemap-index.xml"]
```

**Diagram sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [public/robots.txt:1-4](file://public/robots.txt#L1-L4)
- [src/pages/index.astro:1-200](file://src/pages/index.astro#L1-L200)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [public/robots.txt:1-4](file://public/robots.txt#L1-L4)

## Core Components

Three cooperating pieces form the sitemap pipeline:

### 1. Integration Registration (`astro.config.mjs`)

The configuration imports `@astrojs/mdx` and `@astrojs/sitemap` and registers both inside the `integrations` array. It also sets `site: "https://ninobanjaluka.github.io"` and `trailingSlash: "never"`. The `markdown.shikiConfig` block is unrelated to the sitemap but shows the same config object.

Key behaviors derived from these lines:

- Every page under `src/pages/**` is discovered and added to the sitemap.
- Paths are written without a trailing slash because `trailingSlash` is `"never"`.
- All emitted URLs are prefixed with the `site` base (`https://ninobanjaluka.github.io`).
- `rss.xml.js` is also treated as a route by Astro; `@astrojs/sitemap` picks it up as `/rss.xml` unless excluded. No explicit `excludes` option is passed to the `sitemap()` call in this project, so the RSS feed appears in the sitemap alongside the HTML pages.

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

### 2. Robots Declaration (`public/robots.txt`)

The `public/` directory is copied verbatim to the output's root. A file placed there named `robots.txt` becomes a top-level resource that crawlers fetch via HTTP GET `/robots.txt`. Its two directives matter here:

- `User-agent: *` applies to all bots.
- `Allow: /` permits crawling of everything (this is effectively a no-op default but makes intent explicit).
- `Sitemap:` points to the **generated** `sitemap-index.xml`, whose final path includes the site hostname.

Because the value is absolute, it does not depend on relative resolution and remains valid if the site is deployed under a different prefix later — provided the `site` config keeps matching.

**Section sources**
- [public/robots.txt:1-4](file://public/robots.txt#L1-L4)

### 3. Collection Filtering for Drafts

Draft detection happens in content definitions. `src/content.config.ts` defines `baseSchema` which declares `draft: z.boolean().optional().default(false)`. Collections then inherit it. Pages such as `src/pages/code/[slug].astro` and `src/pages/index.astro` gate collection reads with `({ data }) => !data.draft`, and `src/pages/rss.xml.js` applies the same predicate before mapping entries.

This means drafts are never collected for rendering, and because `getStaticPaths` only returns paths for non-draft entries, no corresponding HTML file is built for them. Since the sitemap is derived from built pages, draft posts simply do not exist as pages to be listed.

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/index.astro:1-200](file://src/pages/index.astro#L1-L200)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

## Architecture Overview

The end-to-end flow from source files to a crawler-readable sitemap is a single-pass build-time process. Astro gathers all routes, compiles them to static HTML, then `@astrojs/sitemap` inspects the compiled page manifest and writes `dist/sitemap-index.xml`.

```mermaid
flowchart TD
    START(["npm run build"]) --> LOADCFG["Load astro.config.mjs<br/>site + trailingSlash"]
    LOADCFG --> GLOBPAGES["Glob src/pages/**/*.{astro,mjs}"]
    GLOBPAGES --> COLLECT["Import src/content.config.ts<br/>and filter collections by !data.draft"]
    COLLECT --> STATICPATHS["Run getStaticPaths on slug pages"]
    STATICPATHS --> RENDER["Render each route to dist/*.html"]
    RENDER --> MAP["Map routes to URLs using site base"]
    MAP --> WRITEXML["@astrojs/sitemap writes dist/sitemap-index.xml"]
    WRITEXML --> COPYROBOTS["Copy public/robots.txt to dist/robots.txt"]
    COPYROBOTS --> DONE(["Site ready for deployment"])
```

**Diagram sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [public/robots.txt:1-4](file://public/robots.txt#L1-L4)

## Detailed Component Analysis

### Integration Options and Customization Points

The sitemap integration is invoked with zero options: `sitemap()`. That is an important signal for readers — any future customization must happen here. The documented knobs include:

| Option | Default | Effect in This Repo |
| --- | --- | --- |
| `site` | inferred from `astro.config` `site` | Set explicitly to `https://ninobanjaluka.github.io` |
| `exclude` | `[]` | Not used; all pages are included |
| `lastModified` | `true` | Causes `<lastmod>` elements |
| `changefreq` / `priority` | `null` | Not applied in this repo |

There is currently no custom `sitemapOptions` override passed through the import, so behavior follows defaults. Adding `exclude` would be the mechanism to remove the RSS feed from the sitemap if desired.

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

### Slug Route Sitemap Emission

Post detail pages use Astro's `[slug]` convention. In `src/pages/code/[slug].astro`, `getStaticPaths` calls `getCollection("code", ({ data }) => !data.draft)` and maps results to `{ params: { slug: post.id }, props: { post } }`. Astro resolves these into concrete paths like `/code/banaluka-trees`, and `@astrojs/sitemap` includes them.

Note the interaction between `filterSrCompanions` and drafting: `filterSrCompanions` removes Serbian-language companions (files ending in `.sr`), while the draft filter removes unpublished content entirely. Both gates apply independently, so a draft post disappears before either filter runs.

```mermaid
sequenceDiagram
    participant Build as "Astro Build"
    participant Loader as "getStaticPaths"
    participant Coll as "getCollection(code)"
    participant Slug as "[slug].astro"
    participant Sitemap as "@astrojs/sitemap"

    Build->>Loader: collect code collection
    Loader->>Coll: getCollection('code', !data.draft)
    Coll-->>Loader: non-draft posts
    Loader->>Slug: map to {params.slug = post.id}
    Slug-->>Build: resolved route '/code/post-id'
    Build->>Sitemap: register '/code/post-id'
    Sitemap->>Sitemap: prepend https://ninobanjaluka.github.io
    Sitemap-->>Build: write dist/sitemap-index.xml
```

**Diagram sources**
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

**Section sources**
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)

### Draft Post Leakage Path

Draft posts can only reach the sitemap if they become built pages. There is exactly one place where that could happen: the `getStaticPaths` filtering. Because every collection read uses `({ data }) => !data.draft` and pages export `getStaticPaths` based on those filtered results, there is no unguarded code path that builds a draft.

To guard against accidental leakage, a future reader should confirm that no new page file skips the draft predicate — for example, a page that reads a collection unconditionally and then renders regardless.

**Section sources**
- [src/pages/index.astro:1-200](file://src/pages/index.astro#L1-L200)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

### Worked Example: Verifying the Generated Sitemap Locally

The following sequence reproduces what GitHub Actions does and confirms correctness offline:

1. Install dependencies once with `npm ci --legacy-peer-deps` (the flag matches the CI job).
2. Run `npm run build` (which executes `astro build`).
3. Open `dist/sitemap-index.xml` and confirm the root element declares the namespace and begins with an aggregate listing.
4. Confirm every non-draft post appears under a section (`/photography`, `/code`, `/art`, `/life`) plus the static pages (`/about`, `/dashboard`, `/tags/...`).
5. Verify no URL references a `.sr` file or a post marked `draft: true`.
6. Confirm `dist/robots.txt` exists and contains `Sitemap: https://ninobanjaluka.github.io/sitemap-index.xml`.

A focused local verification checklist:

| Check | Expected Result | File to Inspect |
| --- | --- | --- |
| Index present | `dist/sitemap-index.xml` exists after build | generated |
| Host prefix | All `<url><loc>` values begin with `https://ninobanjaluka.github.io/` | generated |
| Trailing slash | No `<loc>` ends with `/` | generated |
| RSS included | A `/rss.xml` entry exists | generated |
| Robots file | `dist/robots.txt` has the correct `Sitemap:` line | `public/robots.txt` |
| Draft absence | No URL referencing a `.sr` or draft file | generated vs `src/content/*` |
| Tags pages | Each tag has a corresponding `<loc>` | `src/pages/tags/[tag].astro` |

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [public/robots.txt:1-4](file://public/robots.txt#L1-L4)
- [src/pages/tags/[tag].astro](file://src/pages/tags/[tag].astro)

### Deploy Pipeline Interaction

GitHub Actions performs checkout → Node 22 setup → `npm ci --legacy-peer-deps` → `npm run build` → upload `dist/` → deploy. The build step is the only point at which `sitemap-index.xml` is created. If the workflow were edited to skip `npm run build`, the uploaded artifact would contain no sitemap, and Google Search Console reports would show nothing. Similarly, a manual `git push` that triggers the workflow without running the build locally first will still produce the sitemap remotely — as long as the workflow completes successfully.

```mermaid
flowchart LR
    PUSH["push to main"] --> WF[".github/workflows/deploy.yml"]
    WF --> CHECKOUT["actions/checkout@v4"]
    CHECKOUT --> NODE["setup-node v4 @ 22"]
    NODE --> NPMCI["npm ci --legacy-peer-deps"]
    NPMCI --> BUILD["npm run build"]
    BUILD --> SITEMAP["generates dist/sitemap-index.xml"]
    BUILD --> DIST["produces dist/"]
    DIST --> UPLOAD["upload-pages-artifact@v3"]
    UPLOAD --> DEPLOY["deploy-pages@v4"]
```

**Diagram sources**
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

**Section sources**
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)

## Dependency Analysis

The sitemap feature depends on two packages declared in `package.json`:

| Package | Version | Role |
| --- | --- | --- |
| `@astrojs/sitemap` | `^3.7.3` | Discovers routes and emits `sitemap-index.xml` |
| `astro` | `^7.0.3` | Builds pages; feeds the manifest to the integration |
| `@astrojs/mdx` | `^7.0.0` | Renders MDX pages referenced by the sitemap indirectly |

No other dependency influences sitemap generation. Note that `@astrojs/rss` powers `rss.xml.js`, which is a route and therefore gets picked up by the sitemap unless explicitly excluded.

```mermaid
graph LR
    A["astro.config.mjs"] --> B["@astrojs/sitemap ^3.7.3"]
    A --> C["@astrojs/mdx ^7.0.0"]
    B --> D["astro ^7.0.3"]
    E["src/pages/rss.xml.js"] --> F["@astrojs/rss ^4.0.18"]
    B --> G["build-time page manifest"]
    D --> G
```

**Diagram sources**
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)

## Performance Considerations

Sitemap generation is cheap: `@astrojs/sitemap` iterates over the already-resolved page manifest, which is O(n) over the number of routes. For this portfolio the route count is small (a handful of section index pages, several `[slug]` routes, tags, dashboard, and 404), so there is no measurable overhead. Two considerations worth noting:

- **`lastModified` default**: When left at `true`, the integration adds a `<lastmod>` timestamp per entry. This requires no extra cost during generation but increases payload size marginally.
- **Excluding heavy routes**: If a future route produces large payloads (e.g., a deeply nested dashboard), add it to an `exclude` option rather than splitting the route away, so the sitemap stays accurate.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Issue 1: Sitemap Entries Point to the Wrong Host After Changing `site`

**Symptom**: Crawlers see `https://old-domain.com/page` or `http://localhost:4321/page` instead of the published domain.

**Cause**: The `<loc>` value is composed from the `site` option in `astro.config.mjs`. If that string changes and the build was cached, the old sitemap may persist.

**Resolution steps**:

1. Confirm `astro.config.mjs` has `site: "https://ninobanjaluka.github.io"` exactly.
2. Delete `dist/` and rebuild so the previous XML cannot linger.
3. Recheck `dist/sitemap-index.xml` header and entries.
4. Invalidate cached crawl state in Search Console (via the Remove URLs or re-crawl surface) so the new index is fetched.

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

### Issue 2: `sitemap-index.xml` Does Not Appear

**Symptom**: The file is missing from the deployed output, and `robots.txt` points at a 404.

**Cause**: Most commonly, a deploy ran without executing the Astro build. The `dist` directory is only populated by `npm run build`; `npm install` alone produces nothing useful.

**Resolution steps**:

1. Ensure the CI job contains `run: npm run build` before uploading artifacts — this already holds in the current workflow.
2. If running locally, do not just `open dist/` after `npm install`; run `npm run build` first.
3. If using a custom deployment script, confirm the artifact path is `dist/` as defined in the upload step.

**Section sources**
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [package.json:1-21](file://package.json#L1-L21)

### Issue 3: Crawlers Ignore `robots.txt` Placed Elsewhere

**Symptom**: Crawlers refuse to follow links beyond `/` despite having `Allow: /`.

**Cause**: Fetchers only read `/robots.txt` from the **web-root**. Putting `robots.txt` anywhere else in the tree — or relying on a redirect elsewhere — does not expose it to bots.

**Resolution steps**:

1. Keep the file at `public/robots.txt` so Astro copies it to the output root.
2. Confirm it contains `User-agent: *`, `Allow: /`, and the absolute `Sitemap:` URL.
3. Test availability via `https://<your-site>/robots.txt` before assuming crawlers will find it.
4. Remember `public/robots.txt` is served as-is; do not rename it during redirects.

**Section sources**
- [public/robots.txt:1-4](file://public/robots.txt#L1-L4)

### Issue 4: Draft Posts Leak Into the Sitemap

**Symptom**: A link with `draft: true` in its frontmatter appears in `sitemap-index.xml`.

**Cause**: A new page reads a collection without the `({ data }) => !data.draft` predicate, or a route bypasses `getStaticPaths` entirely.

**Resolution steps**:

1. Audit every `getCollection(...)` call outside the draft predicate.
2. Add `({ data }) => !data.draft` wherever a collection drives route generation.
3. Rebuild and diff `dist/sitemap-index.xml` against `src/content/*/` frontmatter to confirm removal.
4. Update any list pages (index, tags, rss) that also render that collection so they stay consistent.

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/index.astro:1-200](file://src/pages/index.astro#L1-L200)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

### Issue 5: RSS Feed Accidentally Appears in the Sitemap

**Symptom**: `/rss.xml` is listed as a regular page.

**Cause**: The integration is called with no `exclude` option, so every Astro route — including `.xml.js` handlers — is included.

**Resolution steps**:

1. Add `exclude: ["/rss.xml"]` to the `sitemap()` call in `astro.config.mjs`.
2. Alternatively move the feed out of `src/pages` into a utility that is consumed at runtime only, removing it from the route set entirely.

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

## Conclusion

The sitemap for noni-portfolio is entirely automatic: `@astrojs/sitemap` is registered in `astro.config.mjs` with no custom options, `site` pins the canonical hostname, and `trailingSlash: "never"` ensures clean, non-trailing URLs. `public/robots.txt` then advertises the generated `sitemap-index.xml` to crawlers. Because every page is statically pre-rendered and every collection read filters on `!data.draft`, draft posts are guaranteed not to appear as built pages and therefore never enter the sitemap — no separate exclusion logic is required.

The primary risks are operational rather than architectural: changing `site` without clearing `dist`, deploying without running the build (which leaves `sitemap-index.xml` absent), or placing `robots.txt` somewhere other than `public/`. Keeping the file in `public/`, guarding collection reads against drafts, and always rebuilding before inspecting `dist/sitemap-index.xml` prevents all of them.