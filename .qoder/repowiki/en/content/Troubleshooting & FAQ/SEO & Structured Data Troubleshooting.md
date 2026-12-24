# SEO & Structured Data Troubleshooting

<cite>
**Referenced Files in This Document**   
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [StructuredData.astro](file://src/components/StructuredData.astro)
- [code/[slug].astro](file://src/pages/code/[slug].astro)
- [art/[slug].astro](file://src/pages/art/[slug].astro)
- [life/[slug].astro](file://src/pages/life/[slug].astro)
- [photography/[slug].astro](file://src/pages/photography/[slug].astro)
- [index.astro](file://src/pages/index.astro)
- [about/index.astro](file://src/pages/about/index.astro)
- [content.config.ts](file://src/content.config.ts)
- [posts.ts](file://src/utils/posts.ts)
- [LanguageToggle.astro](file://src/components/LanguageToggle.astro)
</cite>

## Table of Contents

1. [Introduction](#introduction)
2. [Project Structure Relevant to SEO](#project-structure-relevant-to-seo)
3. [How the JSON-LD Graph Is Built](#how-the-json-ld-graph-is-built)
4. [Component Responsibility Map](#component-responsibility-map)
5. [Common Rendering Failures and Diagnoses](#common-rendering-failures-and-diagnoses)
6. [Step-by-Step Verification Workflow](#step-by-step-verification-workflow)
7. [Safe Extension Guide for New Schema Types](#safe-extension-guide-for-new-schema-types)
8. [Performance Notes](#performance-notes)
9. [Troubleshooting Checklist](#troubleshooting-checklist)
10. [Conclusion](#conclusion)

## Introduction

This document explains how structured data, canonical metadata, Open Graph data, Twitter Card data, and language links are composed across the layout system. It also provides practical diagnostics for the most common failures: duplicate canonical tags, broken Open Graph images, missing Twitter cards, inconsistent `hreflang` pairs, incorrectly rendered breadcrumbs, and redundant script payloads.

The troubleshooting focus is on three files that own SEO rendering:

- `BaseLayout.astro`: default site-wide graph, canonical URL, `og:*`, `twitter:*`, and shared `<script type="application/ld+json">` injection.
- `PostLayout.astro`: per-post `BlogPosting`, `WebPage`, and `BreadcrumbList` graphs plus hero image handling.
- `StructuredData.astro`: the single safe injection point for the serialized `<script type="application/ld+json">` block.

Understanding this chain allows you to identify which layer produced a given bug and fix it without breaking other pages or languages.

## Project Structure Relevant to SEO

```mermaid
graph TB
    subgraph "Pages"
        CodeSlug["code/[slug].astro"]
        ArtSlug["art/[slug].astro"]
        LifeSlug["life/[slug].astro"]
        PhotographySlug["photography/[slug].astro"]
        IndexPage["pages/index.astro"]
        AboutPage["pages/about/index.astro"]
    end

    subgraph "Layouts"
        PostLayout["PostLayout.astro"]
        BaseLayout["BaseLayout.astro"]
    end

    subgraph "SEO Components"
        StructuredData["StructuredData.astro"]
    end

    CodeSlug --> PostLayout
    ArtSlug --> PostLayout
    LifeSlug --> PostLayout
    PhotographySlug --> PostLayout
    IndexPage --> BaseLayout
    AboutPage --> BaseLayout

    PostLayout --> BaseLayout
    BaseLayout --> StructuredData
```

**Diagram sources**
- [code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [art/[slug].astro:1-41](file://src/pages/art/[slug].astro#L1-L41)
- [life/[slug].astro:1-41](file://src/pages/life/[slug].astro#L1-L41)
- [photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [index.astro:1-110](file://src/pages/index.astro#L1-L110)
- [about/index.astro:1-24](file://src/pages/about/index.astro#L1-L24)
- [PostLayout.astro:1-88](file://src/layouts/PostLayout.astro#L1-L88)
- [BaseLayout.astro:1-110](file://src/layouts/BaseLayout.astro#L1-L110)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

### Content Collections and Frontmatter

Structured data depends directly on frontmatter supplied by collections:

| Field | Collection behavior | SEO relevance |
|---|---|---|
| `title` | Required in every collection | Used as page title, OG title, Twitter title, breadcrumb name, `BlogPosting.headline`. |
| `excerpt` | Required in every collection | Used as description and blog posting description. |
| `date` | Required in every collection | Used as `datePublished` and `dateModified` ISO timestamp. |
| `coverImage` | Optional but recommended | Controls `<img src>` in post heroes and becomes part of OG/Twitter image resolution. |
| `tags` | Optional | Joined into a comma-separated string for `BlogPosting.keywords`. |
| `repo` | Optional code-only field with `.url()` validation | Not used for SEO graphs. |

Frontfield definitions live in `content.config.ts`, so schema changes should be made there instead of duplicating validation inside layouts.

**Section sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [PostLayout.astro:1-42](file://src/layouts/PostLayout.astro#L1-L42)

### Language Companion Filtering

The four `[slug]` routes call `filterSrCompanions` when generating static paths. That helper keeps an English file when its `.sr.mdx` companion exists, ensuring only one render path is built per SEO-facing slug. The Serbian companion is then loaded through an explicit glob lookup rather than being exposed as a separate route.

```mermaid
sequenceDiagram
    participant Builder as "Astro Static Path Builder"
    participant Filter as "filterSrCompanions"
    participant CodeRoute as "code/[slug].astro"
    participant Post as "PostLayout.astro"
    participant Base as "BaseLayout.astro"

    Builder->>Filter: Non-draft posts from collection
    Filter-->>Builder: Only base files remain
    Builder->>CodeRoute: Route for filtered id
    CodeRoute->>Post: Render props including coverImage and section
    Post->>Base: Title, excerpt, image, article, jsonLd
    Base->>Base: Build WebSite + Person base graph
    Base->>Post: FullGraph includes per-page extensions
    Post->>Base: Breadcrumb, BlogPosting, WebPage overrides
    Base-->>Builder: Final head and LD+JSON
```

**Diagram sources**
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [code/[slug].astro:7-39](file://src/pages/code/[slug].astro#L7-L39)
- [PostLayout.astro:82-96](file://src/layouts/PostLayout.astro#L82-L96)
- [BaseLayout.astro:33-67](file://src/layouts/BaseLayout.astro#L33-L67)

**Section sources**
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [code/[slug].astro:7-39](file://src/pages/code/[slug].astro#L7-L39)

## How the JSON-LD Graph Is Built

### Base Layout Composition

`BaseLayout` builds three important pieces before emitting HTML:

1. A computed `canonicalURL` using `Astro.url.pathname` and `Astro.site`.
2. A resolved `fullImageURL` using `new URL(image, Astro.site)`.
3. A `baseGraph` array containing `WebSite` and `Person` nodes.

The final graph passed to `StructuredData` is the result of concatenating the base graph with the inherited `jsonLd` prop:

`fullGraph = [...baseGraph, ...jsonLd]`

This means:

- Every page rendered through `BaseLayout` receives `WebSite` and `Person`.
- Pages may append additional nodes.
- `PostLayout` appends `BlogPosting`, `WebPage`, and `BreadcrumbList`.
- `index.astro` and `about/index.astro` append their own page-level schemas.

### Per-Page Overrides in PostLayout

`PostLayout.astro` does not replace `BaseLayout`'s base graph. Instead, it constructs `blogPostingLd` and passes it as the `jsonLd` prop:

| Node type | Purpose | Key references |
|---|---|---|
| `WebPage` | Identifies the rendered post page | Uses post URL as `@id`, points at the global website node, defines `breadcrumb`. |
| `BlogPosting` | Represents the post to search engines | Uses post URL, ISO dates, author/publisher person node, resolved image object. |
| `BreadcrumbList` | Enables rich breadcrumb results | Uses home, section, and post URLs. |

Note that the blog posting graph uses a hard-coded site base, while the canonical link and image URLs use `Astro.site`. Any change to deployment host affects these two paths differently unless synchronized.

### Single Injection Point

`StructuredData.astro` is intentionally minimal. It accepts a `graph` array and outputs one `<script type="application/ld+json">` element containing `@context` and `@graph`. Because composition happens before this component is rendered, each page emits exactly one well-formed graph block as long as no caller injects another manual block into `<head>`.

```mermaid
flowchart TD
    Start["Component props received"] --> Base["BaseLayout builds baseGraph<br/>WebSite + Person"]
    Base --> Append["Per-page jsonLd appended"]
    Append --> Full["FullGraph created via spread"]
    Full --> Serialize["StructuredData serializes @graph"]
    Serialize --> Script["Emit single ld+json script"]
```

**Diagram sources**
- [BaseLayout.astro:24-67](file://src/layouts/BaseLayout.astro#L24-L67)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [PostLayout.astro:72-122](file://src/layouts/PostLayout.astro#L72-L122)

**Section sources**
- [BaseLayout.astro:24-67](file://src/layouts/BaseLayout.astro#L24-L67)
- [BaseLayout.astro:68-110](file://src/layouts/BaseLayout.astro#L68-L110)
- [PostLayout.astro:72-122](file://src/layouts/PostLayout.astro#L72-L122)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

## Component Responsibility Map

| Layer | Ownership | SEO responsibility |
|---|---|---|
| Route pages | Collection routing and props | Choose correct `section`, pass all needed frontmatter, avoid extra `<head>` blocks. |
| `PostLayout.astro` | Post graphs and hero image | `BlogPosting`, `WebPage`, `BreadcrumbList`, `postImage` resolution. |
| `BaseLayout.astro` | Shared defaults | Canonical, hreflang, OG, Twitter, `WebSite`, `Person`, single LD+JSON injection. |
| `StructuredData.astro` | Serialization | One valid `<script type="application/ld+json">` output. |
| `content.config.ts` | Frontmatter model | Define required fields consistently across sections. |

When diagnosing a metadata problem, first decide which layer is responsible before touching templates. Most failures come from mixing concerns between layers.

**Section sources**
- [BaseLayout.astro:1-110](file://src/layouts/BaseLayout.astro#L1-L110)
- [PostLayout.astro:1-122](file://src/layouts/PostLayout.astro#L1-L122)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Common Rendering Failures and Diagnoses

### Duplicate Canonical Tags

**Symptom.**  
Two or more `<link rel="canonical">` elements appear in rendered HTML. Search tools report ambiguity or fail to normalize page identity.

**Likely cause.**  
`BaseLayout.astro` always renders a canonical tag based on `Astro.url.pathname`. If a route page adds its own `<link rel="canonical">` into `<head>`, both survive the render.

**Diagnosis steps.**

1. View the page source on the live build.
2. Locate all `<link rel="canonical">` tags.
3. Identify whether the second occurrence was added by a route file or imported partial rather than `BaseLayout`.
4. Remove the manual override if present; let `BaseLayout` remain the single owner.

**Fix approach.**  
Keep canonical generation centralized in `BaseLayout`. Only change `BaseLayout.canonicalURL` or override `Astro.site` behavior, never duplicate the tag elsewhere.

**Section sources**
- [BaseLayout.astro:24-27](file://src/layouts/BaseLayout.astro#L24-L27)
- [BaseLayout.astro:106-107](file://src/layouts/BaseLayout.astro#L106-L107)

### Open Graph Images Failing to Load

**Symptom.**  
OG social preview appears broken, shows wrong dimensions, falls back to a default, or reports a missing image.

**Root mechanism.**

`BaseLayout` computes `fullImageURL` from the incoming `image` prop and `Astro.site`. For post pages, that value comes from `PostLayout`'s `postImage`, which falls back to `/nino.jpg`. However, `<img src>` in `PostLayout` renders the raw `coverImage` string directly rather than using the same `fullImageURL`.

| Resolution target | Value | Risk |
|---|---|---|
| OG/Twitter image | `new URL(coverImage, Astro.site).href` | Absolute base-resolved URL. |
| Post hero `<img src>` | Raw `coverImage` | Relative or missing base can produce a 404 if content lives in an unresolved directory. |

**Diagnosis steps.**

1. Check OG meta `og:image` in page source.
2. Confirm that the absolute URL resolves outside the dev server context.
3. Compare it with post hero `<img src>`.
4. If they differ because one is relative and the other absolute, test loading the raw hero path under the deployment prefix.
5. Prefer the already-resolved `fullImageURL` for client-side image sources when `coverImage` could be relative.

**Important caveat.**  
Changing `coverImage` to a base-resolved URL fixes image load issues but can make the human-readable markup contain absolute paths. Balance correctness against readability depending on your audit needs.

**Section sources**
- [BaseLayout.astro:27-30](file://src/layouts/BaseLayout.astro#L27-L30)
- [BaseLayout.astro:100-101](file://src/layouts/BaseLayout.astro#L100-L101)
- [PostLayout.astro:66-70](file://src/layouts/PostLayout.astro#L66-L70)
- [PostLayout.astro:100-110](file://src/layouts/PostLayout.astro#L100-L110)

### Missing Twitter Card Metadata

**Symptom.**  
Twitter Card validator returns no summary or missing required image.

**Likely causes.**

- `title` or `description` frontmatter is empty, producing blank Twitter title/description values.
- `coverImage` is undefined or points to an inaccessible location, making `og:image` invalid for the card image.
- A page does not pass a title or excerpt, causing fallback defaults instead of the intended post-specific values.

Because `BaseLayout` always renders Twitter card tags when invoked, the presence of `<meta name="twitter:...">` is rarely the problem. The problem is usually the propagated content.

**Diagnosis steps.**

1. Inspect `twitter:title`, `twitter:description`, and `twitter:image`.
2. Trace each value back to its frontmatter source.
3. Run the actual public URL through a live Twitter Card validator, since cached development responses may be stale.
4. Ensure posts have non-empty titles and excerpts.
5. Validate that the resolved image URL is reachable after deployment.

**Section sources**
- [BaseLayout.astro:21-30](file://src/layouts/BaseLayout.astro#L21-L30)
- [BaseLayout.astro:103-109](file://src/layouts/BaseLayout.astro#L103-L109)
- [PostLayout.astro:66-70](file://src/layouts/PostLayout.astro#L66-L70)

### Hreflang Links Absent or Mispaired

**Symptom.**  
Only one language link appears, both language attributes point to the same URL, or cross-link validation fails.

**Current behavior.**  
`BaseLayout.astro` emits `hreflang=en`, `hreflang=sr`, and `hreflang=x-default` with the same canonical URL. This is appropriate when the current response represents both language variants served at one URL.

**Failure scenario.**  
If a later template removes or replaces `<head>` contents, or a route rewrites `Astro.url.pathname`, those links can disappear or become incorrect. Another possible mismatch occurs when the Serbian companion file sets a different locale but shares the slug route; crawlers then expect identical alternate targeting unless the routing strategy changes.

**Diagnosis steps.**

1. Verify that `BaseLayout` is the topmost wrapper around every public page.
2. Confirm three `alternate` links exist: `en`, `sr`, and `x-default`.
3. Confirm each `href` equals the canonical URL returned by `BaseLayout`.
4. Check that the Serbian `.sr.mdx` companion actually exists when multilingual behavior is expected.
5. Avoid adding `<head>` replacements after `BaseLayout` has already emitted language links.

**Section sources**
- [BaseLayout.astro:106-109](file://src/layouts/BaseLayout.astro#L106-L109)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

### Incorrectly Rendered Breadcrumbs

**Symptom.**  
Breadcrumb item names or URLs contain encoded or escaped characters, the third position links to the wrong post, or Google Rich Results shows malformed crumbs.

**Root cause.**  
`PostLayout.astro` uses the literal post `title` as `BreadcrumbList.item.name` and as the third breadcrumb entry. If frontmatter title contains characters such as quotes, brackets, ampersands, or Unicode symbols, serialization must escape them correctly. Invalid JSON-LD will break parsing even if surrounding HTML looks normal.

**Additional risk.**  
The breadcrumb `item` for the post is the full post URL. If the slug differs from the canonical pathname, the breadcrumb link may not match the canonical address.

**Diagnosis steps.**

1. Open Google Rich Results Test and paste the live URL.
2. Look specifically for escaping errors in the breadcrumb `name` values.
3. Compare breadcrumb `item` URLs with the canonical URL reported by `BaseLayout`.
4. Normalize title values at ingestion rather than fixing escaping in multiple templates.
5. Ensure the breadcrumb node belongs to the post's `@id` space, not to a hard-coded external site base.

**Section sources**
- [PostLayout.astro:85-122](file://src/layouts/PostLayout.astro#L85-L122)
- [BaseLayout.astro:24-27](file://src/layouts/BaseLayout.astro#L24-L27)

## Step-by-Step Verification Workflow

### 1. Confirm Live Source Before Tool Validation

Build and deploy the latest commit, then inspect the rendered page source. Development servers, browser caches, and CDN layers can return stale responses. Use a fresh browser session or clear cache before running validators.

### 2. Check Canonical Tags

Look for exactly one `<link rel="canonical">`. Its value should match the currently requested URL and must not include unexpected fragments unless intentionally added.

### 3. Validate JSON-LD

Run the live URL through Google Rich Results Test. Acceptable outcomes include:

- No JSON syntax errors.
- Recognized schema types such as `ProfilePage`, `AboutPage`, `WebPage`, `BlogPosting`, `BreadcrumbList`, `WebSite`, and `Person`.
- Consistent `@id` relationships between post objects and the person node.

If the tool reports malformed JSON, reopen the raw `<script type="application/ld+json">` block and locate the offending character.

### 4. Audit `<head>` Duplicates

Verify there is exactly one `canonical`, one OG image reference, and one `twitter:image`. Also confirm there is only one `application/ld+json` script. Multiple instances of the same semantic metadata increase maintenance cost and risk divergence.

### 5. Confirm OG and Twitter Presence

Check these meta values for every important page:

- `og:type`
- `og:url`
- `og:title`
- `og:description`
- `og:image`
- `og:site_name`
- `twitter:card`
- `twitter:url`
- `twitter:title`
- `twitter:description`
- `twitter:image`

Missing or empty values do not necessarily mean the tags are absent; they often indicate missing frontmatter rather than a layout defect.

### 6. Inspect Language Links

Confirm `en`, `sr`, and `x-default` alternates exist and share the intended canonical target. If the project moves toward distinct URLs per language, update this convention before changing individual route files.

### 7. Record Findings by Page

For each failure, record:

- Live URL
- Detected tags
- Expected tag
- Responsible layer
- Fix applied in which file

This keeps future regressions traceable.

[No sources needed since this section describes a general verification procedure.]

## Safe Extension Guide for New Schema Types

### Extend Through Composition, Never By Duplication

Recommended pattern:

1. Build new node objects in the route or layout that owns the data.
2. Pass them through the existing `jsonLd` prop.
3. Let `BaseLayout` compose them into `fullGraph`.
4. Keep `<script type="application/ld+json">` controlled exclusively by `StructuredData.astro`.

### Example Extension Flow

```mermaid
flowchart TD
    Page["Route page renders layout with new data"] --> Prop["Pass new nodes via jsonLd prop"]
    Prop --> Base["BaseLayout spreads baseGraph and jsonLd"]
    Base --> Structured["StructuredData serializes complete graph"]
    Structured --> Result["One valid ld+json block"]
```

**Diagram sources**
- [BaseLayout.astro:64-66](file://src/layouts/BaseLayout.astro#L64-L66)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

### Validation Rules for Safe Additions

| Rule | Reason |
|---|---|
| Keep `@id` unique per node | Prevents schema conflicts. |
| Reference existing `Person` or `WebSite` IDs where applicable | Maintains cross-node consistency. |
| Escape free-text fields safely | Prevents JSON parse errors. |
| Resolve images against `Astro.site` | Avoids environment-dependent path failures. |
| Do not add manual `ld+json` scripts | Preserves the single-injection contract. |
| Keep payload small | Reduces HTTP overhead and parser work. |

### When Overriding Default Image Behavior

Only adjust `BaseLayout.image` default or the derived `fullImageURL` when the site-wide cover image strategy changes. Do not modify it conditionally in every route unless each page truly needs a different profile image.

**Section sources**
- [BaseLayout.astro:21-66](file://src/layouts/BaseLayout.astro#L21-L66)
- [PostLayout.astro:72-122](file://src/layouts/PostLayout.astro#L72-L122)
- [index.astro:40-52](file://src/pages/index.astro#L40-L52)
- [about/index.astro:1-24](file://src/pages/about/index.astro#L1-L24)

## Performance Notes

The current structure already avoids the most expensive SEO mistakes, but further optimization is straightforward.

### Avoid Redundant Script Blocks

Each `<script type="application/ld+json">` increases parsed payload size. Because `StructuredData.astro` is invoked once per layout, any extra `<script type="application/ld+json">` injected manually into a page will produce a second block. Keep graph composition entirely inside the layout props pipeline.

### Keep Metadata Payload Small

JSON-LD arrays should contain only what the page needs. Do not repeat large images, unrelated nodes, or duplicate entities across pages. Reuse shared graph nodes like `WebSite` and `Person`, which `BaseLayout` already does.

### Avoid Expensive Runtime Work in Head

`BaseLayout` performs simple URL construction at build/render time, which is cheap. Avoid heavy computations, filesystem reads, or network calls in layout setup. Route-level filtering already reduces work during static path generation.

### Serialize Once

`StructuredData.astro` runs exactly once per layout render, so `JSON.stringify` is not executed repeatedly per page. Do not introduce loops that serialize the same graph multiple times.

### Prefer Inline Styles and Scripts Only Where Needed

The inline script for language preference and inline style are scoped to functionality and are acceptable. Larger runtime logic belongs in asynchronous bundles.

[No sources needed since this section provides general performance guidance grounded in observed architecture.]

## Troubleshooting Checklist

Use this checklist before opening a new issue.

### Structural Checks

- [ ] Every public page renders through `BaseLayout`.
- [ ] `StructuredData.astro` is called exactly once per page.
- [ ] No manual `<script type="application/ld+json">` exists outside the layout.
- [ ] No manual `<link rel="canonical">` exists outside `BaseLayout`.
- [ ] All `<head>` content stays before the closing `</head>` tag.

### Frontmatter Checks

- [ ] Every post has `title`, `date`, and `excerpt`.
- [ ] `coverImage` resolves reliably under the deployment origin.
- [ ] `tags` contain plain strings rather than complex objects.
- [ ] `repo` meets the `.url()` rule defined in the collection schema.

### JSON-LD Checks

- [ ] No syntax error in `application/ld+json`.
- [ ] `@id` values are unique.
- [ ] `BlogPosting` author and publisher match the expected person node.
- [ ] Breadcrumb `name` values are safely escaped.
- [ ] Breadcrumb links resolve to the canonical page URL.

### Social Metadata Checks

- [ ] Exactly one OG image is present.
- [ ] OG image URL resolves publicly.
- [ ] Twitter image matches OG image.
- [ ] Twitter card type remains `summary_large_image`.
- [ ] Empty titles or descriptions are corrected at the source.

### Language Checks

- [ ] `en`, `sr`, and `x-default` alternates exist.
- [ ] Alternate links point to the intended canonical URL.
- [ ] Serbian companion files follow the `.sr.mdx` naming convention.
- [ ] Route filtering excludes duplicates for the same SEO slug.

**Section sources**
- [BaseLayout.astro:103-110](file://src/layouts/BaseLayout.astro#L103-L110)
- [PostLayout.astro:85-122](file://src/layouts/PostLayout.astro#L85-L122)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

## Conclusion

The project uses a clear three-layer design:

1. Route pages provide content-driven props.
2. `PostLayout.astro` contributes per-post `BlogPosting` data.
3. `BaseLayout.astro` supplies the site-wide graph and canonical/social defaults, then delegates serialization to `StructuredData.astro`.

Most SEO bugs arise from mixing responsibilities between those layers. Canonical tags should live in `BaseLayout`, image URLs should resolve against `Astro.site`, frontmatter should be validated centrally, and schema composition should flow through `jsonLd` rather than manual `<script>` blocks. Following this separation makes duplication, missing Twitter metadata, broken social images, inconsistent hreflang links, and malformed breadcrumbs easier to detect and repair without destabilizing the rest of the layout system.