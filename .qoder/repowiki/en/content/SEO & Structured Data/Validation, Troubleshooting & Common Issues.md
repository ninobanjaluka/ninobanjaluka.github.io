# Validation, Troubleshooting & Common Issues

<cite>
**Referenced Files in This Document **
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [StructuredData.astro](file://src/components/StructuredData.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [index.astro](file://src/pages/index.astro)
- [content.config.ts](file://src/content.config.ts)
- [posts.ts](file://src/utils/posts.ts)
- [astro.config.mjs](file://astro.config.mjs)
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

This document is a practical troubleshooting guide for SEO and structured data in the **noni-portfolio** Astro site. It is organized by *symptom* so that developers can jump straight to the issue they are seeing. Each symptom includes:

- The **root cause** (which files and patterns are responsible).
- A **fix** pointing at the exact source lines to change.
- Concrete before/after JSON-LD snippets where applicable.
- A check-list you can follow after applying the fix.

The site renders two layers of markup relevant to this guide: a shared HTML `<head>` produced by `BaseLayout` (canonical links, hreflang tags, Open Graph / Twitter meta, and the injected JSON-LD `<script>`), and per-page or per-post graph fragments passed via the `jsonLd` prop. Understanding these two layers is the key to diagnosing every symptom in this guide.

## Project Structure

The SEO-critical parts of the project live in three areas: layouts (the base head), components (structured data injection), and content configuration (draft filtering). The diagram below maps these relationships to their actual source files.

```mermaid
graph TB
    subgraph "Layouts"
        BL["BaseLayout.astro"]
        PL["PostLayout.astro"]
    end
    subgraph "Components"
        SD["StructuredData.astro"]
        LT["LanguageToggle.astro"]
    end
    subgraph "Pages"
        IDX["pages/index.astro"]
        SLUG["pages/[slug].astro"]
    end
    subgraph "Content"
        CC["content.config.ts"]
        PT["utils/posts.ts"]
    end
    AC["astro.config.mjs"]

    AC --> BL
    PT --> IDX
    PL --> BL
    SLUG --> PL
    IDX --> BL
    BL --> SD
    LT --> PL
    CC --> IDX
```

**Diagram sources**
- [BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [index.astro:1-200](file://src/pages/index.astro#L1-L200)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

## Core Components

The SEO story is driven by three components working together:

| Component | Responsibility | Key Props / Outputs |
|---|---|---|
| `BaseLayout.astro` | Renders `<html lang="en">`, the canonical `<link>`, hreflang siblings, Open Graph / Twitter meta, and injects JSON-LD | `title`, `description`, `image`, `type`, `jsonLd` |
| `StructuredData.astro` | Serializes the graph into a `<script type="application/ld+json">` block | `graph` (array of schema objects) |
| `PostLayout.astro` | Builds per-post graph fragments (`WebPage`, `BlogPosting`, `BreadcrumbList`) and passes them down | `title`, `excerpt`, `coverImage`, `section`, `tags`, `date` |

Two important implementation details affect every diagnosis below:

1. `BaseLayout` computes absolute URLs with `new URL(image, Astro.site).href` and `new URL(Astro.url.pathname, Astro.site).href`.
2. `StructuredData` renders its payload with `set:html={JSON.stringify(...)}` — meaning the whole `@graph` array is written as raw HTML text, not escaped.

**Section sources**
- [BaseLayout.astro:1-120](file://src/layouts/BaseLayout.astro#L1-L120)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)

## Architecture Overview

The rendering flow for SEO markup is a single top-down pass: `BaseLayout` receives props from a page/layout, computes canonical and full-image URLs, builds `baseGraph`, concatenates it with the incoming `jsonLd`, hands the combined array to `StructuredData`, which emits the `<script type="application/ld+json">` element. Every social image and every `sameAs` link ultimately goes through one of those `new URL(..., Astro.site).href` calls.

```mermaid
flowchart TD
    Start(["Route renders"]) --> Layout["BaseLayout receives props"]
    Layout --> ComputeURLs["Compute canonicalURL<br/>and fullImageURL"]
    ComputeURLs --> BaseGraph["Build baseGraph (WebSite + Person)"]
    BaseGraph --> Concat["Concatenate baseGraph + jsonLd"]
    Concat --> Inject["StructuredData renders script tag"]
    Inject --> Head["Output in <head>"]
    Head --> End(["Page served with complete SEO markup"])
```

**Diagram sources**
- [BaseLayout.astro:1-120](file://src/layouts/BaseLayout.astro#L1-L120)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

## Detailed Component Analysis

### Canonical Link and Social Image Pipeline

`BaseLayout` calculates `canonicalURL` from `Astro.url.pathname` relative to `Astro.site`, and `fullImageURL` from the `image` prop (defaulting to `/nino.jpg`). Both use the `new URL(..., Astro.site)` pattern, which resolves relative paths against the configured site origin. The same value is then emitted into `<link rel="canonical">`, `og:url`, `twitter:url`, and `og:image` / `twitter:image`. Because the canonical URL is derived purely from the pathname, two routes sharing a pathname will emit the same canonical — this is central to the hreflang discussion below.

The `sameAs` links on the `Person` node (GitHub profiles) are hard-coded strings, so they bypass URL resolution entirely and must remain valid HTTP(S) URLs.

**Section sources**
- [BaseLayout.astro:15-45](file://src/layouts/BaseLayout.astro#L15-L45)
- [BaseLayout.astro:80-140](file://src/layouts/BaseLayout.astro#L80-L140)

### StructuredData Injection

`StructuredData.astro` is intentionally tiny. It takes `graph`, wraps it in an object with `@context` and `@graph`, and serializes it via `JSON.stringify` inside `set:html`. The `set:html` attribute is mandatory here: if removed, the entire JSON string would be HTML-escaped and rendered as literal text instead of parseable script content.

**Section sources**
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

### Language Toggle Mechanics

The language toggle is a `<button>` with child spans marked `data-lang="en"` and `data-lang="sr"`. Visibility is controlled by inline CSS rules on `[data-lang-pref]` applied to `<html>`. The server-side script reads `localStorage.getItem('post-lang')` and sets the attribute; client-side code persists the choice in `localStorage`. Hreflang tags exist but point to the **same URL** for both languages, so they do not switch visible content.

**Section sources**
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [BaseLayout.astro:100-160](file://src/layouts/BaseLayout.astro#L100-L160)

## Dependency Analysis

```mermaid
graph LR
    BL["BaseLayout.astro"] --> SD["StructuredData.astro"]
    PL["PostLayout.astro"] --> BL
    IDX["pages/index.astro"] --> BL
    IDX --> PT["utils/posts.ts"]
    CC["content.config.ts"] --> IDX
    PT --> IDX
    BL -->|"renders"<| HTML["HTML head output"]
    SD -->|"renders"<| JSONLD["application/ld+json"]
```

**Diagram sources**
- [BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [index.astro:1-200](file://src/pages/index.astro#L1-L200)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

**Section sources**
- [BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [index.astro:1-200](file://src/pages/index.astro#L1-L200)

## Performance Considerations

The structured data payload is small and rendered once per page, so there is no meaningful runtime cost. The only performance-relevant concern is that `structured-data.json` is generated during build, so any change requires a rebuild. The sitemap integration defined in `astro.config.mjs` also participates in the build pipeline, meaning posts omitted due to `draft: true` are skipped at build time rather than filtered at runtime.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Symptom 1 — Duplicated or Missing `<link rel="canonical">`

**What you see:**
- Multiple `<link rel="canonical">` tags on one page, or none at all.
- Canonical pointing to a relative path instead of an absolute one.
- Two sibling pages (e.g. EN/SR versions) reporting identical canonical values.

**Root causes and fixes:**

1. **Multiple `BaseLayout` renders.** If a page imports `BaseLayout` more than once, or wraps itself in another layout that also renders `<BaseLayout>`, the `<head>` block runs multiple times and duplicates the canonical. Ensure each route renders `BaseLayout` exactly once. Check `PostLayout.astro` — it already wraps content in `<BaseLayout title=... description=... image=... type=... jsonLd=... />`. Do not nest additional `<BaseLayout>` blocks inside the post body.

2. **Route-level overrides that set relative images.** Canonical URLs are derived from `Astro.url.pathname`, so a route that manually writes a second `<link rel="canonical">` into the page head will produce a duplicate. Remove any inline canonical declarations outside `BaseLayout`.

3. **Missing `Astro.site` in URL resolution.** If a custom head fragment uses a relative image without the `new URL(image, Astro.site).href` pattern, `og:image` / `twitter:image` may resolve incorrectly while canonical remains correct. Follow the existing pattern: compute `fullImageURL = new URL(image, Astro.site).href` and reuse it everywhere.

**Before/after reference:**
- Canonical emission lives in `BaseLayout.astro`; the computed values live in the same file.
- Social image resolution uses `new URL(image, Astro.site).href` in `BaseLayout.astro`.

**Checklist**
- [ ] Confirm exactly one `<BaseLayout ... />` wrapper per route.
- [ ] Search for any other `<link rel="canonical"` declaration outside `BaseLayout`.
- [ ] Verify `fullImageURL` is derived via `new URL(image, Astro.site).href`.
- [ ] Inspect the built `<head>` to confirm a single canonical tag and absolute `og:image` / `twitter:image`.

**Section sources**
- [BaseLayout.astro:1-120](file://src/layouts/BaseLayout.astro#L1-L120)
- [PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)

### Symptom 2 — Missing or Broken Social Images

**What you see:**
- Facebook/Twitter card preview shows the default favicon or nothing at all.
- `og:image` and `twitter:image` are missing from the page source.

**Root cause:** Relative image paths must be resolved against `Astro.site`. Any ad-hoc `<meta property="og:image" content="...">` that embeds a bare relative path will fail when scraped from a different origin.

**Fix:** Always construct the absolute URL with `new URL(image, Astro.site).href` and pass it through the `image` prop of `BaseLayout`, which computes `fullImageURL` and reuses it for `og:image` and `twitter:image`. In `PostLayout.astro`, `coverImage || "/nino.jpg"` is combined with `new URL(postImage, Astro.site).href` exactly this way.

**Before/after reference:**
- Correct resolution pattern: `new URL(image, Astro.site).href` (see `BaseLayout.astro`).
- Per-post usage: `const fullImageURL = new URL(postImage, Astro.site).href;` (see `PostLayout.astro`).

**Checklist**
- [ ] Every image prop is a string relative to the site root.
- [ ] No `<meta property="og:image">` tag is handwritten with a relative path.
- [ ] Built page contains absolute `og:image` and `twitter:image` URLs.
- [ ] Social card debugger (Facebook Sharing Debugger / Twitter Card Validator) reports the expected cover.

**Section sources**
- [BaseLayout.astro:20-45](file://src/layouts/BaseLayout.astro#L20-L45)
- [BaseLayout.astro:80-140](file://src/layouts/BaseLayout.astro#L80-L140)
- [PostLayout.astro:50-70](file://src/layouts/PostLayout.astro#L50-L70)

### Symptom 3 — Structured Data Not Rendering

**What you see:**
- No `<script type="application/ld+json">` in the page source.
- An empty `<script type="application/ld+json"></script>`.
- A browser error about invalid JSON in the script block.

**Root causes:**

1. **Mismatched `jsonLd` prop shape.** `BaseLayout` declares `jsonLd?: Record<string, unknown>[]` and defaults to `[]`. The value is concatenated onto `baseGraph` with `[...baseGraph, ...jsonLd]`. If a caller passes an object instead of an array, or an array whose elements are not plain records, the spread will still run but individual schema entries will be malformed. `StructuredData.astro` expects `graph` to be an array of plain objects.

2. **Empty arrays.** Passing `jsonLd={[]}` produces `@graph: []`, which the Schema.org validator will reject because a graph without nodes has no meaningful identity. Omitting the prop entirely is safe — `baseGraph` always contributes `WebSite` and `Person`.

3. **`set:html` requirements.** If `set:html` is removed from `StructuredData.astro`, the serialized JSON becomes HTML-escaped text and never parses as real script content. Never remove it.

**Before/after reference:**
- Prop shape is declared in `BaseLayout.astro`; the array spread is `const fullGraph = [...baseGraph, ...jsonLd];`.
- Rendering is in `StructuredData.astro` using `set:html={JSON.stringify(...)}`.

**Checklist**
- [ ] `jsonLd` is always an array of plain JavaScript objects.
- [ ] Every entry has a unique `@id`.
- [ ] Entries include at least one `@type` value recognised by Schema.org.
- [ ] `set:html` remains present on the `<script type="application/ld+json">` element.
- [ ] `@graph` contains at least `WebSite` and `Person` from `baseGraph`.

**Section sources**
- [BaseLayout.astro:1-60](file://src/layouts/BaseLayout.astro#L1-L60)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [PostLayout.astro:60-130](file://src/layouts/PostLayout.astro#L60-L130)

### Symptom 4 — Invalid Schema.org Graphs

**What you see:**
- Google Rich Results Test reports "Invalid".
- https://validator.schema.org rejects the graph.

**Common errors and how to fix them:**

| Error | Cause | Fix |
|---|---|---|
| Missing `@id` | An entry references another node by `@id` that does not exist elsewhere in the graph. | Add a matching `@id` entry, following the `${siteHref}/#person` style used in `baseGraph`. |
| Wrong `@type` | A typo such as `Personss` or a non-existent type. | Use the exact case-sensitive value from Schema.org (e.g. `BlogPosting`, `BreadcrumbList`, `WebSite`). |
| Broken `sameAs` links | Hard-coded links in `Person.sameAs` point to dead URLs. | Update to live profile URLs; they are resolved literally (no `new URL` call), so trailing slashes and protocol matter. |
| Mismatched cross-references | `mainEntityOfPage` or `isPartOf` point to IDs not present in the same graph. | Ensure the referenced `@id` exists in the same `@graph` array. |

In this project, `baseGraph` defines the authoritative `#website` and `#person` nodes with consistent `@id` shapes, and `PostLayout.astro` composes `blogPostingLd` referencing `${siteBase}/#website` and `${siteBase}/#person`. Keep that convention when adding new nodes.

**Before/after reference:**
- Authoritative node definitions: `BaseLayout.astro` `baseGraph`.
- Per-post composition: `PostLayout.astro` `blogPostingLd` referencing `${siteBase}/#person` and `${siteBase}/#website`.

**Checklist**
- [ ] Run the page through Google Rich Results Test.
- [ ] Run the graph through https://validator.schema.org.
- [ ] Confirm every `@id` referenced elsewhere exists as an entry in the same `@graph`.
- [ ] Confirm every `@type` matches the Schema.org vocabulary spelling.
- [ ] Confirm every `sameAs` entry is a resolvable HTTPS URL.

**Section sources**
- [BaseLayout.astro:30-80](file://src/layouts/BaseLayout.astro#L30-L80)
- [PostLayout.astro:60-130](file://src/layouts/PostLayout.astro#L60-L130)

### Symptom 5 — hreflang Not Taking Effect

**What you see:**
- `<link rel="alternate" hreflang="en">` and `<link rel="alternate" hreflang="sr">` are both present.
- Switching language in the UI does **not** change the URL or reload the page.

**Explanation:** The site deliberately gives EN and SR siblings the **same URL**. In `BaseLayout.astro`, both hreflang tags target `canonicalURL` verbatim. Because the href values are identical, browsers and crawlers cannot distinguish the two variants by address. Language switching works purely through **inline CSS**: the server sets `data-lang-pref="sr"` on `<html>` and rules hide/show `[data-lang]` children. The toggle button updates `localStorage.setItem("post-lang", ...)` and toggles the `data-lang-pref` attribute.

So `hreflang` alone does not switch visible language — it only signals to crawlers that both language versions share that URL. To actually show Serbian, the user must click the toggle, which manipulates DOM attributes and inline styles.

**Checklist**
- [ ] Accept that `hreflang="en"` and `hreflang="sr"` point to the same URL by design.
- [ ] Verify both tags render in `<head>`.
- [ ] Verify clicking the toggle sets `data-lang-pref="sr"` on `<html>`.
- [ ] Verify `[data-lang="sr"]` nodes become visible via the inline stylesheet in `BaseLayout.astro`.
- [ ] Confirm `localStorage.post-lang` persists across reloads.

**Section sources**
- [BaseLayout.astro:100-160](file://src/layouts/BaseLayout.astro#L100-L160)
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [index.astro:100-200](file://src/pages/index.astro#L100-L200)

### Symptom 6 — Sitemap Not Showing New Posts

**What you see:**
- A newly published post does not appear in `/sitemap.xml`.
- The post exists in `src/content/*` but is absent from lists.

**Root causes and fixes:**

1. **`draft: true` still set.** All collection queries filter with `({ data }) => !data.draft`. If the frontmatter still contains `draft: true`, the post is excluded from `allPosts` and from the sitemap index. Either remove the field (defaults to `false` in `content.config.ts`) or set `draft: false` explicitly.

2. **The build did not complete.** The sitemap integration is declared in `astro.config.mjs` and generated during build. A failed build or a truncated CI job means the sitemap is stale. Confirm the full Astro build finishes without errors.

3. **Collection loader excludes the file.** The `glob` loaders match `**/*.{md,mdx}` under each collection base. Renaming a file to something outside that pattern will silently drop it. Also note that `filterSrCompanions` removes `.sr` variants from lists, so ensure the English twin exists beside the `.sr.mdx` file.

**Before/after reference:**
- Draft filtering: `await getCollection("photography", ({ data }) => !data.draft)` in `index.astro`.
- Default `draft` value: `z.boolean().optional().default(false)` in `content.config.ts`.
- Sitemap integration: `integrations: [mdx(), sitemap()]` in `astro.config.mjs`.

**Checklist**
- [ ] Frontmatter does not contain `draft: true`.
- [ ] `draft` is either absent (defaults to `false`) or explicitly `false`.
- [ ] The file matches `**/*.{md,mdx}` under the correct collection directory.
- [ ] The full Astro build completed successfully.
- [ ] Re-fetch `/sitemap.xml` and confirm the post slug is present.

**Section sources**
- [index.astro:1-60](file://src/pages/index.astro#L1-L60)
- [content.config.ts:1-20](file://src/content.config.ts#L1-L20)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

## Conclusion

Almost every SEO symptom in this project traces back to three architectural facts:

1. `BaseLayout` is the single owner of canonical, hreflang, Open Graph, and Twitter meta — duplicate wrappers or inline overrides break it.
2. Every image must go through `new URL(image, Astro.site).href`; relative paths are only safe when passed as props.
3. The structured data graph is assembled by spreading `baseGraph` and `jsonLd` and serialized with `set:html` — any mismatch in shape or missing `set:html` breaks rendering.

For the language toggle specifically, remember that EN and SR siblings intentionally share the same URL; visibility is switched via inline CSS and `localStorage`, not via `hreflang`. Finally, draft filtering is evaluated at build time, so a post that is not visible is almost always still marked `draft: true` or was added after the last successful build.

Use the per-symptom checklists above to validate each fix, and rely on `BaseLayout.astro`, `StructuredData.astro`, and `PostLayout.astro` as the authoritative locations for any corrective changes.