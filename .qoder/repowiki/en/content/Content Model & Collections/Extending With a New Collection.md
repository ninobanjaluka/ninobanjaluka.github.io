# Extending With a New Collection

<cite>
**Referenced Files in This Document**
- [src/content.config.ts](file://src/content.config.ts)
- [src/utils/posts.ts](file://src/utils/posts.ts)
- [src/pages/photography/[slug].astro](file://src/pages/photography/[slug].astro)
- [src/pages/code/[slug].astro](file://src/pages/code/[slug].astro)
- [package.json](file://package.json)
- [README.md](file://README.md)
- [src/layouts/PostLayout.astro](file://src/layouts/PostLayout.astro)
- [src/components/LanguageToggle.astro](file://src/components/LanguageToggle.astro)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Step-by-Step Extension Guide](#step-by-step-extension-guide)
6. [Dependency Analysis](#dependency-analysis)
7. [Performance Considerations](#performance-considerations)
8. [Troubleshooting Guide](#troubleshooting-guide)
9. [Verification Checklist](#verification-checklist)
10. [Conclusion](#conclusion)

## Introduction
This guide explains how to add a brand-new content collection to the portfolio, following the existing photography, code, life, and art patterns. A new collection includes MDX source files under `src/content/<name>/`, a schema definition in `src/content.config.ts`, a route at `src/pages/<name>/[slug].astro`, optional bilingual companions, and updates to shared utilities. It also documents how consumers call `getCollection('personal')` and render posts with `render(post)` from `astro:content`, plus the TypeScript types Astro Flow provides.

## Project Structure
The site is an Astro 7 project with four existing collections: photography, code, life, and art. Each collection consists of:
- MDX entries under `src/content/<collection>/<slug>.mdx`
- Optional Serbian companions under `src/content/<collection>/<slug>.sr.mdx`
- A page route `src/pages/<collection>/[slug].astro`
- A page index `src/pages/<collection>/index.astro`
- A typed schema loader in `src/content.config.ts`

```mermaid
graph TB
    Content["Content Entries<br/>src/content/<collection>/"] --> Config["Schema Loader<br/>src/content.config.ts"]
    Config --> Paths["getStaticPaths<br/>src/pages/<collection>/[slug].astro"]
    Paths --> Renderer["Render Page<br/>PostLayout.astro"]
    Renderer --> Toggle["LanguageToggle.astro"]
    Posts["Shared Dedup Logic<br/>src/utils/posts.ts"] --> Paths
```

**Diagram sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

## Core Components
- Content configuration and schemas define available frontmatter per collection and register loaders that scan directories for `.md` and `.mdx` files.
- Slug routes import `getCollection`, filter out drafts, deduplicate Serbian companions, eagerly load companion modules, render the post, and pass metadata to `PostLayout`.
- Shared helper filters out duplicated Serbian variants by comparing slug basenames.
- `PostLayout` receives collection-specific fields and conditionally displays metadata (camera/location, tech/repo, medium/tools), structured data, and the language toggle when a translation exists.

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

## Architecture Overview
The content pipeline flows from content files into typed collection entries and then into static paths rendered by page routes. Bilingual support uses paired `.sr.mdx` siblings; a dedup utility prevents duplicates from appearing as two separate pages, while the route locates the companion module and conditionally renders Serbian content alongside English.

```mermaid
sequenceDiagram
    participant Dev as "Developer"
    participant Glob as "glob loader"
    participant Zod as "Schema validator"
    participant Route as "Page route"
    participant Posts as "filterSrCompanions"
    participant Render as "Astro render"
    participant Layout as "PostLayout"

    Dev->>Glob: Scan src/content/*/{*.md,*.mdx}
    Glob-->>Zod: Entry frontmatter
    Zod-->>Route: Typed CollectionEntry
    Route->>Posts: Remove duplicate .sr variants
    Posts-->>Route: Unique slugs
    Route->>Render: render(post)
    Render-->>Layout: Content component and metadata
    Layout-->>Dev: Published page
```

**Diagram sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)

## Step-by-Step Extension Guide

### Step 1 — Create the collection directory and MDX files
Create a new folder such as `src/content/personal/`. Add one entry per piece of content using the naming convention:
- `<slug>.mdx` for the primary language (English)
- `<slug>.sr.mdx` for the Serbian companion (optional)

Ensure each file contains a YAML front matter block compatible with the base schema and any inherited or custom fields you decide to use. Drafts should set `draft: true`; they are filtered out during path generation.

Tip: Model your front matter on existing entries so that field names match exactly. Photography, life share camera/location; code shares tech/repo; art shares medium/tools. If the personal collection is similar to life, start with camera and location. If it is closer to code, start with tech and repo. You can always add custom fields later.

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

### Step 2 — Define the collection schema
Open `src/content.config.ts` and add a new `defineCollection` for the new section. Reuse `baseSchema.extend()` for shared fields and extend it with only the inherited fields relevant to the new collection. Optionally include or omit:
- `camera` and `location` (from photography/life)
- `tech` and `repo` (from code)
- `medium` and `tools` (from art)

Keep `coverImage` if images are used in cards. The default `baseSchema` already includes `title`, `date`, `excerpt`, `tags`, `draft`, `pinned`, and `coverImage`.

Important: The loader should point exactly at the new directory, for example:
- `loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/personal' })`

Save the new collection constant before registering it.

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

### Step 3 — Register the new collection
At the end of `src/content.config.ts`, update the final export object so the new collection is discoverable alongside photography, code, life, and art. Without this change, no route can resolve the collection by name, which results in empty lists and missing pages.

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

### Step 4 — Create the matching page route
Add `src/pages/personal/[slug].astro` modeled after `src/pages/photography/[slug].astro`:

- Import `getCollection`, `render`, `PostLayout`, and `filterSrCompanions`.
- Eagerly load Serbian companions with `import.meta.glob(".../*.sr.mdx", { eager: true })`.
- In `getStaticPaths`, fetch posts with `getCollection("personal", ({ data }) => !data.draft)`, then run them through `filterSrCompanions` and map each entry to `{ params: { slug }, props: { post } }`.
- Call `render(post)` and derive companion keys by stripping `.sr` and finding the matching eagerly loaded module.
- Extract `SrContent`, `srExcerpt`, and `srTitle`, then pass all fields required by `PostLayout`. Use the new section identifier (for example `"personal"`) consistently across props.

Note on `PostLayout` compatibility: It currently expects the union `section: "photography" | "code" | "life" | "art"`. For seamless rendering, either add your new section identifier to this type so the layout can display correct labels and links, or handle mapping locally in the route before passing `PostLayout`. Update the label map and href map accordingly if you add the new value to the type.

**Section sources**
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)

### Step 5 — Optional: Add bilingual support
If the collection needs bilingual content:
- Create paired `<slug>.sr.mdx` files next to each English file.
- Ensure both have front matter fields recognized by the schema.
- Extend the generic constraint in `src/utils/posts.ts` so the helper’s generic type covers the new collection name, for example changing the union to include the new identifier. This keeps TypeScript happy and allows you to reuse `filterSrCompanions` safely.

Bilingual detection relies on the presence of a companion module. If the `.sr.mdx` file is absent, the language toggle will not appear because the computed `hasSr` flag becomes false.

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)

### Step 6 — Verify locally and in build
Validate both development and production flows:
- Start the dev server and inspect collection pages. Confirm drafts do not appear, titles and dates render correctly, and the language toggle appears only where a Serbian companion exists.
- Run a full build to verify no runtime or type errors.

If the schema is wrong, Astro’s loader rejects invalid front matter early. Fix field names and types precisely to avoid Zod errors.

Run commands from repository root:
- Development: `npm run dev`
- Build: `npm run build`

These scripts are defined in `package.json`.

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)

## Dependency Analysis
The extension touches several tightly coupled but stable points:
- `src/content.config.ts` defines loaders and Zod validation schemas.
- Page routes depend on the exported collections and the shared dedup helper.
- `src/utils/posts.ts` depends on `CollectionEntry` generics to exclude duplicate `.sr` entries.
- `src/layouts/PostLayout.astro` consumes typed props and conditionally shows metadata per collection.
- `src/components/LanguageToggle.astro` reacts to the `hasTranslation` prop.

```mermaid
flowchart TD
    A["config.loader globs"] --> B["zod.schema validates"]
    B --> C["routes.getStaticPaths"]
    C --> D["posts.filterSrCompanions"]
    D --> E["routes.render"]
    E --> F["layouts.PostLayout"]
    F --> G["components.LanguageToggle"]
```

**Diagram sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

## Performance Considerations
- Eagerly loading companion modules enables fast companion lookup per post but increases bundle size slightly compared to lazy imports. Because there is typically one sibling companion per post, this trade-off is reasonable and matches existing patterns.
- Keep `draft: true` until ready to publish. Draft filtering happens in `getStaticPaths`, so unpublished entries never become URLs.
- Prefer exact field names in front matter to avoid schema mismatches; Zod rejections are cheap and happen at build time.
- Avoid unnecessary large assets in cover images. Optimize images for web and cache-friendly filenames.
- Tags and arrays like `tags` or `tech` are cheap but may affect card rendering performance if extremely long; keep them concise.

## Troubleshooting Guide
Symptoms and fixes:

- Build fails immediately after adding front matter
  - Cause: Zod schema mismatch for a field, missing required field, or wrong types.
  - Fix: Compare against `baseSchema` and the collection’s extended fields in `src/content.config.ts`. Ensure dates parse and tags/arrays match types.

- Page returns 404
  - Cause: Missing page route or slug does not match the post id (`<slug>.mdx` produces id `slug`).
  - Fix: Ensure `src/pages/<name>/[slug].astro` exists and that the filename slug equals the route param. Do not add extra folders or rename files without updating the loader base.

- Bilingual toggle does not appear
  - Cause: Companion `.sr.mdx` file absent or companion id excluded by the dedup logic.
  - Fix: Add the sibling `<slug>.sr.mdx` file, ensure both files share the same slug prefix, and confirm the helper constraint includes the collection name if needed.

- Collection not listed anywhere
  - Cause: Forgot to register the collection in `export const collections = {...}`.
  - Fix: Add the constant to the exports in `src/content.config.ts` and rebuild.

- Draft entry appears in search but not on live pages
  - Cause: `getStaticPaths` filters drafts via `!data.draft`.
  - Fix: Set `draft: false` or remove it when you want the entry published.

- Type error in PostLayout about section values
  - Cause: `PostLayout` expects the section union `| "personal"` for new layouts if you add the identifier to its interface.
  - Fix: Add the new section identifier to `PostLayout`’s section union and update its label/href maps, or map a localized string in your route before passing props.

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/layouts/PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)

## Verification Checklist
- [ ] Created `src/content/<name>/` with `<slug>.mdx` (and optional `<slug>.sr.mdx`) entries.
- [ ] Front matter conforms to `baseSchema` and extends with inherited fields only (camera/location, tech/repo, or medium/tools).
- [ ] Added `defineCollection` in `src/content.config.ts` pointing at the correct base path.
- [ ] Registered the new collection in `export const collections`.
- [ ] Created `src/pages/<name>/[slug].astro` that:
  - Imports `getCollection`, `render`, `PostLayout`, and `filterSrCompanions`
  - Calls `getCollection("<name>", ({ data }) => !data.draft)`
  - Passes results through `filterSrCompanions`
  - Eagerly loads `.sr.mdx` companions
  - Renders `PostLayout` with section, fields, and translation props
- [ ] Updated `src/utils/posts.ts` union if relying on the generic type for safety.
- [ ] Updated `PostLayout` type/map if you added a new section identifier, so labels and links work.
- [ ] Local verification passed: `npm run dev` and `npm run build` succeed.
- [ ] Confirmed Zod rejects invalid front matter before publishing drafts remain hidden.

## Conclusion
Extending the portfolio with a new collection requires disciplined alignment across three places: content files, the schema loader, and the page route. Follow the existing photography, code, life, and art conventions. Use the base schema plus targeted extensions, register the collection, create a slug route that filters drafts and pairs translations, and verify through dev and build. Consumers can reliably read entries via `getCollection('<name>')` and render them with `render(post)`, benefiting from strongly typed collection entries and the project’s shared deduplication logic.