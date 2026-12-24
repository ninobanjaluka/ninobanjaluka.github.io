# Open Graph & Twitter Cards

<cite>
**Referenced Files in This Document**
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [index.astro](file://src/pages/index.astro)
- [about/index.astro](file://src/pages/about/index.astro)
- [code/[slug].astro](file://src/pages/code/[slug].astro)
- [StructuredData.astro](file://src/components/StructuredData.astro)
- [manifest.json](file://public/manifest.json)
- [astro.config.mjs](file://astro.config.mjs)
- [golden-hour-vrbas.mdx](file://src/content/photography/golden-hour-vrbas.mdx)
- [shooting-full-frame-2026.mdx](file://src/content/photography/shooting-full-frame-2026.mdx)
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
This document explains how social preview metadata (Open Graph and Twitter Cards) is implemented for the noni-portfolio project. The centralized meta tag block lives in `BaseLayout.astro`, which declares default prop values and renders the full set of `<meta property="og:...">` and `<meta name="twitter:...">` tags on every page. Per-post pages consume `PostLayout.astro`, which overrides the layout defaults with post-specific content such as the cover image and a formatted title. The site configuration supplies the canonical base URL that turns relative image paths into absolute URLs, ensuring reliable rendering inside Facebook, X (Twitter), and other scrapers.

## Project Structure
The social preview pipeline is composed of three cooperating layers:

- **Page layer** — Astro pages import either `BaseLayout` directly (home and about pages) or go through `PostLayout` (every blog post). Pages pass `title`, `excerpt` (used as `description`), and optional `coverImage`.
- **Layout layer** — `BaseLayout.astro` defines defaults and the complete Open Graph / Twitter Card block; `PostLayout.astro` computes per-post title and image strings before delegating to `BaseLayout`.
- **Configuration layer** — `astro.config.mjs` defines the root `site` URL, which both layouts use to build absolute canonical URLs and fully-resolved image URLs via `new URL(..., Astro.site).href`.

```mermaid
graph TB
    Page["Astro Pages<br/>index.astro, about/, code/[slug].astro"] --> PostLayout["PostLayout.astro"]
    PostLayout --> BaseLayout["BaseLayout.astro"]
    Page -.->|direct for home / about| BaseLayout
    BaseLayout --> StructuredData["StructuredData.astro<br/>(JSON-LD)"]
    BaseLayout --> Config["astro.config.mjs<br/>site = https://ninobanjaluka.github.io"]
    BaseLayout --> Manifest["manifest.json<br/>(PWA manifest + icons)"]
```

**Diagram sources**
- [BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [PostLayout.astro:1-130](file://src/layouts/PostLayout.astro#L1-L130)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [manifest.json:1-16](file://public/manifest.json#L1-L16)

**Section sources**
- [BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [PostLayout.astro:1-130](file://src/layouts/PostLayout.astro#L1-L130)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

## Core Components
The social preview behavior is driven by two props interfaces:

- `BaseLayout` accepts `title`, `description`, `image`, `type`, and `jsonLd`. Its destructured defaults are `"nino: photography, code, art & life"`, `"Photography, coding adventures, art and life in Banja Luka."`, `"/nino.jpg"`, and `"website"`.
- `PostLayout` accepts `title`, `date`, `excerpt`, `section`, `tags`, `camera`, `location`, `tech`, `repo`, `medium`, `tools`, `coverImage`, plus Serbian-language variants. It derives `postImage = coverImage || "/nino.jpg"` and formats the title as `` `${title} — ninobanjaluka` ``.

Key computed values in `BaseLayout`:

- `canonicalURL = new URL(Astro.url.pathname, Astro.site).href` — absolute canonical link.
- `fullImageURL = new URL(image, Astro.site).href` — absolute resolved image URL used by OG and Twitter image tags.
- `siteHref = Astro.site.href.replace(/\$$/, "")` — strip trailing slash for JSON-LD IDs.

The concrete meta blocks rendered by `BaseLayout`:

| Meta Tag | Content Source | Default Value |
| --- | --- | --- |
| `og:type` | `props.type` | `"website"` |
| `og:url` | `canonicalURL` | absolute page URL |
| `og:title` | `props.title` | `"nino: photography, code, art & life"` |
| `og:description` | `props.description` | site tagline |
| `og:image` | `fullImageURL` | `/nino.jpg` |
| `og:site_name` | literal `"Nino Katić"` | constant |
| `twitter:card` | literal `"summary_large_image"` | constant |
| `twitter:url` | `canonicalURL` | absolute page URL |
| `twitter:title` | `props.title` | same as `og:title` |
| `twitter:description` | `props.description` | same as `og:description` |
| `twitter:image` | `fullImageURL` | same as `og:image` |

**Section sources**
- [BaseLayout.astro:1-25](file://src/layouts/BaseLayout.astro#L1-L25)
- [BaseLayout.astro:75-130](file://src/layouts/BaseLayout.astro#L75-L130)

## Architecture Overview
The following diagram maps the runtime data flow from an MDX frontmatter field all the way to the browser's `<head>` block.

```mermaid
sequenceDiagram
    participant Client as "Browser / Scraper"
    participant Page as "[slug].astro (Code)"
    participant PostLayout as "PostLayout.astro"
    participant BaseLayout as "BaseLayout.astro"
    participant Config as "astro.config.mjs"

    Client->>Page: Request /code/post-id
    Page->>Page: getCollection("code") + render(post)
    Page->>PostLayout: props { title, excerpt, coverImage, ... }
    PostLayout->>PostLayout: postImage = coverImage || "/nino.jpg"
    PostLayout->>PostLayout: titleFmt = `${title} — ninobanjaluka`
    PostLayout->>BaseLayout: props { title: titleFmt, description: excerpt, image: postImage, type: "article", jsonLd }
    BaseLayout->>Config: Astro.site ("https://ninobanjaluka.github.io")
    BaseLayout->>BaseLayout: canonicalURL = new URL(pathname, Astro.site).href
    BaseLayout->>BaseLayout: fullImageURL = new URL(image, Astro.site).href
    BaseLayout-->>Client: <meta> og:* + twitter:* tags in <head>
```

**Diagram sources**
- [PostLayout.astro:60-130](file://src/layouts/PostLayout.astro#L60-L130)
- [BaseLayout.astro:28-130](file://src/layouts/BaseLayout.astro#L28-L130)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)

## Detailed Component Analysis

### BaseLayout.astro — Centralized Social Meta Block
`BaseLayout.astro` is the single source of truth for all social preview metadata. It:

1. Declares optional props with sensible defaults so any page can omit them without breaking.
2. Builds `canonicalURL` and `fullImageURL` using `new URL(..., Astro.site).href`, which guarantees absolute URLs even when the caller passes a bare relative path like `"/nino.jpg"`.
3. Renders the full `og:` block (`og:type`, `og:url`, `og:title`, `og:description`, `og:image`, `og:site_name`) and the parallel `twitter:` block (`twitter:card`, `twitter:url`, `twitter:title`, `twitter:description`, `twitter:image`).
4. Injects a favicon link pointing at `/favicon.svg`, links the PWA manifest at `/manifest.json`, and sets `theme-color` to `#fbbf24`.
5. Passes its `jsonLd` array to the `StructuredData` component for structured output.

**Section sources**
- [BaseLayout.astro:1-30](file://src/layouts/BaseLayout.astro#L1-L30)
- [BaseLayout.astro:31-74](file://src/layouts/BaseLayout.astro#L31-L74)
- [BaseLayout.astro:75-140](file://src/layouts/BaseLayout.astro#L75-L140)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

### PostLayout.astro — Per-Post Overrides
`PostLayout.astro` sits between page routes and `BaseLayout`. Its responsibilities:

- Extracts `title`, `excerpt`, `coverImage`, and section info from `Astro.props`.
- Computes `postImage = coverImage || "/nino.jpg"`.
- Formats the OG/Twitter title as `` `${title} — ninobanjaluka` `` so posts stand out in share previews.
- Sets `type="article"` instead of the default `"website"`, which is important because Facebook enforces stricter fields for `og:type=article`.
- Forwards the formatted title, `excerpt` as description, `postImage`, `type`, and a `blogPostingLd` JSON-LD graph to `BaseLayout`.

```mermaid
flowchart TD
    Start(["PostLayout entry"]) --> Destructure["Destructure Astro.props<br/>(title, excerpt, coverImage, ...)"]
    Destructure --> ComputeImage["postImage = coverImage || '/nino.jpg'"]
    ComputeImage --> FormatTitle["titleFmt = `${title} — ninobanjaluka`"]
    FormatTitle --> BuildLd["Build blogPostingLd JSON-LD graph"]
    BuildLd --> RenderBase["Render <BaseLayout><br/>title, description, image, type='article', jsonLd"]
    RenderBase --> End(["Head meta populated"))
```

**Diagram sources**
- [PostLayout.astro:1-130](file://src/layouts/PostLayout.astro#L1-L130)

**Section sources**
- [PostLayout.astro:1-25](file://src/layouts/PostLayout.astro#L1-L25)
- [PostLayout.astro:26-80](file://src/layouts/PostLayout.astro#L26-L80)
- [PostLayout.astro:81-130](file://src/layouts/PostLayout.astro#L81-L130)

### Page Routes — Feeding Props Into the Layout
Pages never touch `<meta>` tags directly. They only supply `title`, `excerpt` (which becomes `description`), and optionally `coverImage`.

- **Homepage** (`src/pages/index.astro`) imports `BaseLayout` directly and passes `jsonLd={homepageLd}` while leaving `title` and `description` at their defaults (`"nino: photography, code, art & life"`, the site tagline). This means the homepage renders with `og:type="website"`.
- **About page** (`src/pages/about/index.astro`) also imports `BaseLayout` directly, supplying custom `title="About nino"` and `description="Photographer, developer, artist from Banja Luka."` together with its own `jsonLd` (`AboutPage`). It retains the default `"website"` type.
- **Post routes** (e.g., `src/pages/code/[slug].astro`) read `getStaticPaths()`, render the post, look up a possible `.sr.mdx` companion file, then pass everything down to `PostLayout`. The `coverImage` comes from the MDX frontmatter's `coverImage` field.

A representative MDX frontmatter for a photo post contains `title`, `date`, `excerpt`, `camera`, `location`, and `tags`; the `coverImage` field is optional and drives the social image selection.

**Section sources**
- [index.astro:1-40](file://src/pages/index.astro#L1-L40)
- [index.astro:41-120](file://src/pages/index.astro#L41-L120)
- [about/index.astro:1-40](file://src/pages/about/index.astro#L1-L40)
- [code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [golden-hour-vrbas.mdx:1-10](file://src/content/photography/golden-hour-vrbas.mdx#L1-L10)
- [shooting-full-frame-2026.mdx:1-10](file://src/content/photography/shooting-full-frame-2026.mdx#L1-L10)

### PWA Manifest and Favicon
The manifest at `public/manifest.json` registers the app with `name`, `short_name`, `start_url`, `display: "standalone"`, `background_color`, `theme_color: "#fbbf24"`, and an icon entry pointing at `/favicon.svg`. The layout includes `<link rel="manifest" href="/manifest.json">` and `<meta name="theme-color" content="#fbbf24">`, and a favicon link pointing at `/favicon.svg`. Because the manifest uses `theme_color`, the value must match the `<meta name="theme-color">` value in `BaseLayout` for consistent color across browsers.

**Section sources**
- [BaseLayout.astro:84-92](file://src/layouts/BaseLayout.astro#L84-L92)
- [manifest.json:1-16](file://public/manifest.json#L1-L16)

## Dependency Analysis
Social meta tags depend on several layers. Any change propagates upward.

```mermaid
graph LR
    Config["astro.config.mjs<br/>site"] --> BaseLayout["BaseLayout.astro"]
    Config --> PostLayout["PostLayout.astro"]
    Pages["*.astro pages"] --> BaseLayout
    Pages --> PostLayout
    PostLayout --> BaseLayout
    BaseLayout --> StructuredData["StructuredData.astro"]
    BaseLayout --> Manifest["manifest.json"]
```

**Diagram sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [PostLayout.astro:1-130](file://src/layouts/PostLayout.astro#L1-L130)

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [PostLayout.astro:1-130](file://src/layouts/PostLayout.astro#L1-L130)

## Performance Considerations
- All social meta tags are static server-rendered HTML fragments; there is no client-side work required for OG/Twitter previews, so they add negligible runtime cost.
- Image resolution happens once at build time via `new URL(image, Astro.site).href`, which is a pure string operation against a configured string — effectively zero overhead.
- The only dynamic script in the `<head>` reads `localStorage` once to restore the user's language preference, which has no impact on social sharing.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Missing or broken `og:image`
**Symptom:** Facebook/X preview shows a generic fallback or "no image" placeholder, even though the post has a cover.

**Root causes and fixes:**
- Relative images are not being resolved through the base site. Always ensure the `image` prop resolves via `new URL(image, Astro.site).href` in the consuming layout. `BaseLayout` does this automatically for `og:image` and `twitter:image`.
- If you pass a relative path (for example `"/nino.jpg"`) from a post, it must resolve against `Astro.site`; check `astro.config.mjs` to confirm the `site` value matches where you publish (`https://ninobanjaluka.github.io`). A mismatch will produce an absolute URL pointing at the wrong host.
- Verify that the referenced file actually exists at that path (`/nino.jpg` is the declared default, and `postImage = coverImage || "/nino.jpg"` ensures a fallback).

**Section sources**
- [BaseLayout.astro:31-36](file://src/layouts/BaseLayout.astro#L31-L36)
- [BaseLayout.astro:95-106](file://src/layouts/BaseLayout.astro#L95-L106)
- [PostLayout.astro:60-66](file://src/layouts/PostLayout.astro#L60-L66)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

### Empty descriptions producing empty social previews
**Symptom:** OG/Twitter shows a blank description snippet.

**Root cause:** The `description` prop reaches `og:description` and `twitter:description` verbatim. If both `baseLayout`'s default and the caller's override are absent or falsy, the attribute becomes empty.

**Fix:** Always supply `description` at the route level. For post pages this comes from `excerpt`; verify the MDX frontmatter has a non-empty `excerpt` for every post. For home and about pages, `BaseLayout`'s default tagline is used unless overridden.

**Section sources**
- [BaseLayout.astro:11-16](file://src/layouts/BaseLayout.astro#L11-L16)
- [BaseLayout.astro:97-106](file://src/layouts/BaseLayout.astro#L97-L106)
- [PostLayout.astro:100-108](file://src/layouts/PostLayout.astro#L100-L108)
- [golden-hour-vrbas.mdx:1-10](file://src/content/photography/golden-hour-vrbas.mdx#L1-L10)

### Incorrect `og:type` causing Facebook errors
**Symptom:** Facebook linter reports missing fields or warnings when scraping a blog post.

**Root cause:** The default `og:type` is `"website"`. When scraping content meant to be an article, Facebook expects `article` and validates stricter rules (such as a presence of `og:image`).

**Fix:** Make sure post pages pass `type="article"` via `PostLayout`. `PostLayout` explicitly renders `<BaseLayout ... type="article">`, whereas home and about pages keep the default `"website"`. Do not mix types — changing `type` to `article` on a simple page may surface additional validation requirements.

**Section sources**
- [BaseLayout.astro:11-16](file://src/layouts/BaseLayout.astro#L11-L16)
- [BaseLayout.astro:95-106](file://src/layouts/BaseLayout.astro#L95-L106)
- [PostLayout.astro:100-108](file://src/layouts/PostLayout.astro#L100-L108)

### Adding a favicon
Favicons are handled declaratively in `BaseLayout` and registered in the manifest:

- The layout emits `<link rel="icon" type="image/svg+xml" href="/favicon.svg">`.
- The manifest declares an icon at `src: "/favicon.svg"` with `type: "image/svg+xml"`.
- Update the SVG file in `public/favicon.svg` to replace the existing one. No build changes are required.

**Section sources**
- [BaseLayout.astro:85-92](file://src/layouts/BaseLayout.astro#L85-L92)
- [manifest.json:1-16](file://public/manifest.json#L1-L16)

### Aligning theme color across the app
If the toolbar color differs between a normal browser tab and a PWA install, make sure the value in `<meta name="theme-color">` matches `theme_color` in the manifest. Both currently use `#fbbf24`.

**Section sources**
- [BaseLayout.astro:88](file://src/layouts/BaseLayout.astro#L88)
- [manifest.json:1-16](file://public/manifest.json#L1-L16)

## Conclusion
All social preview metadata for the project funnels through a small, well-typed layer: `BaseLayout.astro` declares defaults and renders the complete `og:` and `twitter:` blocks using `Astro.site` to guarantee absolute URLs, while `PostLayout.astro` adjusts `type` to `"article"`, formats titles as `` `${title} — ninobanjaluka` ``, and falls back to `/nino.jpg` when no cover is provided. Pages simply supply `title`, `excerpt` (as `description`), and an optional `coverImage`, making the system predictable, uniform, and easy to extend. For best results, always provide a non-empty `excerpt` in frontmatter and verify that `coverImage` resolves against the configured `site` host.

[No sources needed since this section summarizes without analyzing specific files]