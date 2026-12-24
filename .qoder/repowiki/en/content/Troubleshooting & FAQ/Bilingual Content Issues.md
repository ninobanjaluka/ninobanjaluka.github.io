# Bilingual Content Issues

<cite>
**Referenced Files in This Document**
- [src/utils/posts.ts](file://src/utils/posts.ts)
- [src/components/LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [src/layouts/BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [src/layouts/PostLayout.astro](file://src/layouts/PostLayout.astro)
- [src/pages/rss.xml.js](file://src/pages/rss.xml.js)
- [src/content.config.ts](file://src/content.config.ts)
- [src/pages/code/index.astro](file://src/pages/code/index.astro)
- [src/pages/code/[slug].astro](file://src/pages/code/[slug].astro)
- [src/pages/art/[slug].astro](file://src/pages/art/[slug].astro)
- [src/pages/index.astro](file://src/pages/index.astro)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [The Sibling-File Convention](#the-sibling-file-convention)
3. [Deduplication Mechanism](#deduplication-mechanism)
4. [Architecture Overview](#architecture-overview)
5. [Symptom Reference](#symptom-reference)
6. [Troubleshooting Checklist](#troubleshooting-checklist)
7. [Authoring Guidelines](#authoring-guidelines)
8. [Language Toggle Wiring](#language-toggle-wiring)
9. [Locale CSS Isolation Script](#locale-css-isolation-script)
10. [Conclusion](#conclusion)

## Introduction
This document explains how bilingual English and Serbian content is authored and rendered across this Astro portfolio site, and provides a symptom-to-resolution guide for common problems. The core rule is that every English post at `src/content/<section>/<slug>.mdx` must have a matching Serbian companion at `src/content/<section>/<slug>.sr.mdx`. Deviations from this convention leak duplicate entries into list views and RSS, hide language toggle buttons, or keep Serbian content hidden after toggling languages.

The site uses four collections — photography, code, art, and life — with content loaded through globs. Each collection entry produces an id equal to its filename relative to the collection base directory. That id is therefore what drives URL slugs, feed links, and companion lookups.

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/pages/code/index.astro:1-44](file://src/pages/code/index.astro#L1-L44)

## The Sibling-File Convention
For every published English post, place a Serbian file beside it with the same basename plus the `.sr.` marker before the extension:

| Purpose | English file | Serbian companion |
| --- | --- | --- |
| Collection base directory | `src/content/<section>/` | Same directory |
| Post slug stem | `some-post` | Same stem |
| English file | `some-post.mdx` | — |
| Serbian file | — | `some-post.sr.mdx` |
| Collection id produced by Astro | `some-post` | `some-post.sr` |
| Generated route slug | `/some-post` | Resolved through lookup |

The important invariant is the **slug stem**, not the raw id. Both files must share the exact characters before `.sr` (if present) and before `.mdx`. Typos such as `some_post`, `some-post-copy`, or `somepost` create two independent posts even if they appear related.

```mermaid
flowchart LR
    A["English file<br/>some-post.mdx"] --> B["Collection id = some-post"]
    C["Serbian file<br/>some-post.sr.mdx"] --> D["Collection id = some-post.sr"]
    B --> E["Filter removes ids ending in .sr"]
    D --> E
    E --> F["Canonical listing shows one item"]
```

**Diagram sources**
- [src/content.config.ts:10-49](file://src/content.config.ts#L10-L49)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Deduplication Mechanism
The module `src/utils/posts.ts` exports `filterSrCompanions()`. It receives an array of `CollectionEntry` objects and returns only the canonical English entry per slug stem. The algorithm has three steps:

1. Build a `Set` containing every entry id so membership checks are O(1).
2. For each entry, strip any trailing `.sr` suffix using `replace(/\.?sr$/, "")`.
3. Keep the entry if its computed base equals its original id, or if that base is not already present in the id set.

Because the filter runs over the full collection including both `.mdx` and `.sr.mdx` files, the result excludes any id ending with `.sr` when another id without that suffix exists for the same stem. If no English file exists for a given Serbian file, the Serbian entry remains because its base id is not found in the set; downstream pages then decide whether to show a translation button based on explicit imports instead of relying on the id alone.

Complexity: the function performs one map pass and one filter pass over the input array. Space is `O(n)` for the id set; time is `O(n)` overall.

```mermaid
flowchart TD
    Start(["filterSrCompanions(posts)"]) --> BuildSet["Collect all ids into a Set"]
    BuildSet --> Iterate["Iterate each post"]
    Iterate --> Compute["Compute base = replace(id, /\.?sr$/, '')"]
    Compute --> CheckBase{"base === id?"}
    CheckBase -->|"Yes"| Keep["Keep post"]
    CheckBase -->|"No"| CheckId{"ids.has(base)?"}
    CheckId -->|"Yes"| Drop["Drop post (.sr entry with English companion)"]
    CheckId -->|"No"| Keep
    Keep --> Collect["Collect result"]
    Drop --> Collect
    Collect --> End(["Return filtered list"])
```

**Diagram sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

Consumers:

| Consumer | Input | Output behavior |
| --- | --- | --- |
| List index pages | Draft-filtered collection | Renders one card per canonical post |
| Detail page static paths | Draft-filtered collection | Generates one route per canonical post |
| RSS generator | Draft-filtered collection | Emits one item per canonical post |

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/pages/code/index.astro:1-20](file://src/pages/code/index.astro#L1-L20)
- [src/pages/code/[slug].astro:1-25](file://src/pages/code/[slug].astro#L1-L25)
- [src/pages/art/[slug].astro:1-25](file://src/pages/art/[slug].astro#L1-L25)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

## Architecture Overview
Bilingual rendering crosses several layers: content configuration, collection loading, filtering, layout composition, runtime locale styling, and the language toggle component.

```mermaid
graph TB
    Config["Content configuration<br/>src/content.config.ts"]
    Loader["Collection loader<br/>getCollection globs"]
    Filter["filterSrCompanions<br/>src/utils/posts.ts"]
    Pages["Index and detail pages"]
    Layout["PostLayout and BaseLayout"]
    Toggle["LanguageToggle.astro"]
    Style["data-lang-pref style block<br/>BaseLayout head"]
    Feed["RSS generator"]
    Files["English and .sr.mdx files"]

    Files --> Config
    Config --> Loader
    Loader --> Filter
    Filter --> Pages
    Filter --> Feed
    Pages --> Layout
    Layout --> Toggle
    Layout --> Style
    Toggle --> Style
```

**Diagram sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/layouts/PostLayout.astro:1-40](file://src/layouts/PostLayout.astro#L1-L40)
- [src/layouts/BaseLayout.astro:1-135](file://src/layouts/BaseLayout.astro#L1-L135)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

## Symptom Reference
Each symptom maps to a likely root cause and concrete resolution.

| Symptom | Likely cause | Resolution |
| --- | --- | --- |
| Two items appear in a list view for one post | Serbian companion has a different slug stem or was renamed inconsistently | Rename files so the stem matches exactly |
| Duplicate item leaks into RSS | Id still ends with `.sr` and cannot be matched against a canonical id | Ensure an identical `*.mdx` sibling exists alongside `*.sr.mdx` |
| Language toggle button is missing | `hasTranslation` is false because no companion content was resolved | Verify the companion file exists at the expected glob path |
| SR block renders but EN stays hidden immediately after load | Browser `localStorage` holds a stale `post-lang` value | Clear storage or reload after changing language |
| All SR blocks stay hidden | Computed `[data-lang="sr"]` display differs from expectation, often due to mismatched `data-lang-pref` | Inspect the root attribute and update the stored preference |
| Switching language appears to do nothing | Toggle script did not persist `post-lang` or style rules depend on `data-lang-pref` on `<html>` | Confirm cookie/localStorage entry and inspect computed styles |
| Excerpt shown during preview differs between languages | Serbian excerpt was omitted or misaligned | Align Serbian frontmatter `excerpt` with the English excerpt length intent |

### Duplicate Items in Listings
Duplicate cards usually occur when the English file and Serbian file do not share the same basename. Since `filterSrCompanions()` deduplicates by stripping a trailing `.sr` suffix and comparing the result, a pair like `same.mdx` and `same.sr.mdx` keeps only `same`; but `different.mdx` and `different.sr.mdx` produce independent ids and both survive unless explicitly filtered elsewhere. The feed uses the same filter, so RSS reflects list behavior consistently.

Check both filenames against this pattern:

| English file name | Expected Serbian name | Valid pair? |
| --- | --- | --- |
| `project-one.mdx` | `project-one.sr.mdx` | Yes |
| `project_one.mdx` | `project-one.sr.mdx` | No — stem mismatch |
| `project-one.md` | `project-one.sr.mdx` | Possible, but inconsistent |
| `project-ONE.mdx` | `project-one.sr.mdx` | No — case difference changes the stem |

### Missing Translation Button
The component tree gates rendering of the toggle through the `hasTranslation` prop. In `PostLayout.astro`, this becomes `const hasSr = !!SrContent`. Detail pages compute `SrContent` by locating an eager-imported module whose key ends with `/` + base id + `.sr.mdx`. If the Serbian file is absent or renamed, `srData` is undefined, `SrContent` becomes undefined, and the toggle never renders.

### SR Blocks Hidden After Toggle
Locale switching relies on two cooperating parts:

1. An inline script in `BaseLayout.astro` reads `localStorage.getItem('post-lang')` and sets `document.documentElement.setAttribute('data-lang-pref', 'sr')` when the stored value equals `'sr'`.
2. An inline style block applies visibility rules tied to `[data-lang-pref="sr"]`.
3. Each visible block carries either `data-lang="en"` or `data-lang="sr"`.

If the stored value differs from the user's actual preference, or if a stale `post-lang` entry forces Serbian mode, elements will render incorrectly until storage is cleared or the session is refreshed.

**Section sources**
- [src/utils/posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [src/pages/code/[slug].astro:20-41](file://src/pages/code/[slug].astro#L20-L41)
- [src/pages/art/[slug].astro:20-41](file://src/pages/art/[slug].astro#L20-L41)
- [src/layouts/PostLayout.astro:120-170](file://src/layouts/PostLayout.astro#L120-L170)
- [src/layouts/BaseLayout.astro:100-135](file://src/layouts/BaseLayout.astro#L100-L135)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)

## Troubleshooting Checklist
Use these checks in browser devtools and in the filesystem simultaneously.

### Step 1 — Verify File Pairing
- Open the project filesystem.
- Confirm that `src/content/<section>/<slug>.mdx` exists.
- Confirm that `src/content/<section>/<slug>.sr.mdx` exists.
- Compare basenames character by character; ignore path prefixes.

### Step 2 — Confirm Collection Ids
- Inspect generated routes for `/code/<slug>`, `/art/<slug>`, and similar URLs.
- Confirm the slug does not end with `.sr`.
- Confirm no duplicate rows appear in list views or the feed.

### Step 3 — Inspect Computed Styles
- Select a Serbian text node in Elements.
- Expand Computed styles.
- Look for a rule originating from `BaseLayout.astro` with selector `[data-lang-pref="sr"] [data-lang="sr"]` controlling display.
- Confirm the active selector value on the root element is what you expect.

### Step 4 — Inspect Local Storage and Root Attribute
- Open Application → Local Storage.
- Locate the `post-lang` key.
- Its value should reflect the intended default: empty or unset means English, `'sr'` means Serbian.
- Inspect `<html>` attributes for `data-lang-pref`.

### Step 5 — Validate Deduplication
- Trigger RSS regeneration or reload `/rss.xml`.
- Count entries for the suspect slug stem.
- Expect exactly one item per canonical id.

```mermaid
stateDiagram-v2
    [*] --> DefaultEN
    DefaultEN --> ShowSR : "User clicks language toggle"
    ShowSR --> PersistSr : "Store post-lang = sr"
    PersistSr --> StyleApply : "data-lang-pref = sr applied"
    StyleApply --> ShowSR
    ShowSR --> HideSr : "User clicks back"
    HideSr --> Reset : "Clear or remove post-lang"
    Reset --> DefaultEN
```

[No sources needed since this diagram expresses conceptual state transitions rather than specific code structure]

### Common Devtools Findings
| Devtool area | Expected state for English | Expected state for Serbian |
| --- | --- | --- |
| `[data-lang="sr"]` nodes | Hidden by default | Visible when `data-lang-pref` is `sr` |
| `[data-lang="en"]` nodes | Visible | Hidden when `data-lang-pref` is `sr` |
| `[data-lang-pref]` on `<html>` | Absent or not `sr` | Present and equal to `sr` |
| `localStorage.post-lang` | Empty or undefined | Value equal to `sr` |
| RSS output | One entry per slug stem | Must not include `.sr` suffixed ids |

## Authoring Guidelines
Follow these conventions to keep listings, feeds, and language toggles consistent.

| Concern | Guideline |
| --- | --- |
| Slug stem | Use identical stems for English and Serbian files. Avoid underscores when English uses hyphens. |
| File placement | Place both files directly under the matching collection base directory. Do not move one file into a subfolder. |
| Extension | Use `.mdx` for English and `.sr.mdx` for Serbian. |
| Date alignment | Keep publication dates aligned unless a genuine translation delay is intentional. Misalignment causes reordering surprises in sorted lists and RSS. |
| Excerpt parity | Provide a Serbian frontmatter `excerpt` close to the English excerpt in length and meaning. |
| Title parity | Mirror title intent so search previews remain comparable. |
| Tags and metadata | Translate tags when available, but keep them stable where they act as structural keys. |
| Drafts | Mark translations as drafts together so filtered builds stay consistent. |
| Pinned status | Set pinned consistently across languages if pinned ordering should match. |
| Cover images | Prefer the same cover reference or a deliberately localized variant. |
| Filename hygiene | Avoid spaces, special characters, and diacritics in stems. |

**Section sources**
- [src/content.config.ts:6-15](file://src/content.config.ts#L6-L15)
- [src/pages/code/index.astro:9-20](file://src/pages/code/index.astro#L9-L20)
- [src/layouts/PostLayout.astro:1-40](file://src/layouts/PostLayout.astro#L1-L40)

## Language Toggle Wiring
The toggle button exists only when a translated post is detected.

```mermaid
sequenceDiagram
    participant Page as "Detail page"
    participant Glob as "Eager .sr.mdx import"
    participant Layout as "PostLayout"
    participant Toggle as "LanguageToggle"
    participant Root as "BaseLayout root"

    Page->>Glob: Find module by slug stem
    Glob-->>Page: SrContent or undefined
    Page->>Layout: Pass SrContent, srTitle, srExcerpt
    Layout->>Layout: Compute hasSr = !!SrContent
    Layout->>Toggle: Render with hasTranslation = hasSr
    Toggle-->>Root: Insert lang-toggle button
    Note over Root: data-lang-pref style rules control visibility
```

**Diagram sources**
- [src/pages/code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [src/pages/art/[slug].astro:1-41](file://src/pages/art/[slug].astro#L1-L41)
- [src/layouts/PostLayout.astro:1-40](file://src/layouts/PostLayout.astro#L1-L40)
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [src/layouts/BaseLayout.astro:100-135](file://src/layouts/BaseLayout.astro#L100-L135)

Wiring notes:
- Index and home pages may force translation awareness by passing `hasTranslation={true}`.
- Post-level detail pages derive `hasSr` purely from whether `SrContent` resolved successfully.
- When `hasTranslation` is false, no toggle element is injected at all.

**Section sources**
- [src/components/LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [src/layouts/PostLayout.astro:1-40](file://src/layouts/PostLayout.astro#L1-L40)
- [src/pages/index.astro:60-80](file://src/pages/index.astro#L60-L80)

## Locale CSS Isolation Script
`BaseLayout.astro` contains two inline constructs that isolate language-specific markup:

| Construct | Responsibility |
| --- | --- |
| Inline script in `<head>` | Reads `post-lang` from localStorage; sets `data-lang-pref="sr"` on `<html>` when the value is exactly `'sr'` |
| Inline style block | Hides `data-lang="en"` and shows `data-lang="sr"` under `[data-lang-pref="sr"]`; also normalizes toggle button children |

This design intentionally decouples persistence from presentation. JavaScript updates persistence; CSS isolates visible content; the script only initializes the initial language state from persisted choice. Runtime toggles must update local storage so subsequent loads reproduce the correct state.

The relevant scope includes general language elements and specifically the `.lang-toggle` button so its inner label spans switch correctly when Serbian is preferred.

```mermaid
flowchart LR
    LS["localStorage post-lang"] --> Script["Inline script in BaseLayout"]
    Script --> Root["Set data-lang-pref on <html>"]
    Root --> Rules["Inline CSS rules by data-lang-pref"]
    Rules --> EN["data-lang='en' blocks"]
    Rules --> SR["data-lang='sr' blocks"]
    Rules --> Toggle[".lang-toggle labels"]
```

**Diagram sources**
- [src/layouts/BaseLayout.astro:100-135](file://src/layouts/BaseLayout.astro#L100-L135)

**Section sources**
- [src/layouts/BaseLayout.astro:100-135](file://src/layouts/BaseLayout.astro#L100-L135)

## Conclusion
Bilingual correctness depends on one naming rule and one deduplication step. When English and Serbian files share the same slug stem, `filterSrCompanions()` suppresses the `.sr` entry while list pages, static paths, and RSS retain only canonical items. When names drift, duplicates surface. When companion files are missing, the translation gate suppresses the toggle. When `localStorage` or the `data-lang-pref` attribute disagrees with reality, Serbian content can remain hidden. Follow the pairing and date/excerpt guidelines above, verify files side-by-side, inspect computed style and storage values, and regenerate listings or RSS after renaming.