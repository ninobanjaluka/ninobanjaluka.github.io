# Bilingual Language Toggle CSS

<cite>
**Referenced Files in This Document**
- [LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [index.astro](file://src/pages/index.astro)
- [global.css](file://src/content/photography/styles/global.css)
- [flow-fields.mdx](file://src/content/art/flow-fields.mdx)
- [flow-fields.sr.mdx](file://src/content/art/flow-fields.sr.mdx)
- [package.json](file://package.json)
- [README.md](file://README.md)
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
10. [Appendices](#appendices)

## Introduction

This documentation explains the bilingual English–Serbian language toggle used throughout this Astro site. The implementation intentionally avoids JavaScript-driven rendering of post content. Instead, it relies on:

- A tiny inline script that sets a `data-lang-pref` attribute on `<html>` during page load.
- A scoped style block that hides or shows elements based on their `data-lang` attributes using pure CSS attribute selectors.
- A small `LanguageToggle` component that renders a `<button class="lang-toggle">` whose inner spans also carry matching `data-lang` labels.

The pattern is consistent across posts, page-level hero sections, and metadata such as titles and excerpts. Authors add an English `.mdx` file alongside a Serbian counterpart ending in `.sr.mdx`, place both translations inside corresponding `data-lang` blocks, and let CSS do the switching.

[No sources needed since this section describes intent at a high level]

## Project Structure

The bilingual toggle is implemented in three places:

| Area | File | Responsibility |
|---|---|---|
| Page shell | `src/layouts/BaseLayout.astro` | Applies the inline `is:inline` script, loads the toggle styles, and provides the root `data-lang-pref` mechanism |
| Toggle button | `src/components/LanguageToggle.astro` | Renders the actual clickable button only when a translation exists |
| Post layout | `src/layouts/PostLayout.astro` | Passes `hasTranslation` and wraps titles/excerpts in matching `data-lang` blocks |
| Page content | `src/pages/index.astro` | Reuses the same `data-lang` pattern for its hero heading and paragraph |
| Visual styling | `src/content/photography/styles/global.css` | Styles the toggle button and other visual elements |

```mermaid
graph TB
    Base["BaseLayout.astro"]
    Toggle["LanguageToggle.astro"]
    Post["PostLayout.astro"]
    Index["pages/index.astro"]
    Global["global.css"]

    Base --> Post
    Base --> Index
    Post --> Toggle
    Global --> Base
    Global --> Post
```

**Diagram sources**
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [index.astro](file://src/pages/index.astro)
- [global.css](file://src/content/photography/styles/global.css)

**Section sources**
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [index.astro](file://src/pages/index.astro)
- [global.css](file://src/content/photography/styles/global.css)

## Core Components

### Language Toggle Contract

The `LanguageToggle.astro` component exposes one prop:

| Prop | Type | Behavior |
|---|---|---|
| `hasTranslation` | `boolean` | When truthy, renders the visible toggle button |

When rendered, the component outputs:

- A `<button>` with `class="lang-toggle"` and `data-toggle-lang`.
- An English `<span data-lang="en">`.
- A Serbian `<span data-lang="sr">` with an inline `display:none` override used before the user clicks.

Because the component returns nothing when `hasTranslation` is falsy, the toggle disappears automatically from posts without a Serbian translation.

**Section sources**
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

### Post Layout Mirror Pattern

`PostLayout.astro`:

- Imports `BaseLayout` and `LanguageToggle`.
- Declares `SrContent`, `srExcerpt`, and `srTitle` props.
- Computes `hasSr = !!SrContent` and passes `hasTranslation={hasSr}` to the toggle.
- Wraps the title, excerpt, and optional Serbian equivalents in matching `data-lang` elements, adding `style="display:none"` to non-default language blocks.
- Keeps metadata such as JSON-LD marked `"inLanguage": "en"`.

```mermaid
flowchart TD
    Start(["Astro Post Front Matter"]) --> Compute["Compute hasSr from SrContent"]
    Compute --> RenderToggle{"hasSr truthy?"}
    RenderToggle -->|Yes| ShowButton["Render lang-toggle button"]
    RenderToggle -->|No| HideButton["Do not render button"]
    ShowButton --> WrapEn["Wrap English title<br/>and excerpt in data-lang en"]
    HideButton --> WrapEn
    WrapEn --> WrapSr{"Has srTitle or srExcerpt?"}
    WrapSr -->|Yes| WrapBoth["Wrap Serbian title<br/>and excerpt in data-lang sr<br/>with display none"]
    WrapSr -->|No| Return["Render post"]
    WrapBoth --> Return
```

**Diagram sources**
- [PostLayout.astro:1-120](file://src/layouts/PostLayout.astro#L1-L120)

**Section sources**
- [PostLayout.astro:1-120](file://src/layouts/PostLayout.astro#L1-L120)

### Inline Initialization Style Strategy

`BaseLayout.astro` runs two critical pieces during HTML parsing:

1. **Inline script**: Reads `localStorage.getItem('post-lang')`. If the saved value equals `'sr'`, it sets `data-lang-pref="sr"` on `document.documentElement`.
2. **Inline style block**: Hides or reveals content by combining `data-lang-pref` with `data-lang` attribute selectors:
   - `[data-lang-pref="sr"] [data-lang="en"] { display: none !important; }`
   - `[data-lang-pref="sr"] [data-lang="sr"] { display: block !important; }`
   - Overrides for the toggle button's own spans ensure the correct label matches these rules.

This guarantees the correct language appears before user interaction and survives immediately after hydration.

**Section sources**
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)

## Architecture Overview

The runtime flow combines server-side markup generation with minimal client-side preference application.

```mermaid
sequenceDiagram
    participant Browser as "Browser"
    participant Base as "BaseLayout.astro"
    participant Store as "localStorage"
    participant Doc as "Document Element"
    participant Content as "data-lang Elements"
    participant Toggle as "LanguageToggle.astro"

    Browser->>Base: Load HTML with inline script and style
    Base->>Store: Read post-lang value
    alt Saved value equals sr
        Store-->>Base: "sr"
        Base->>Doc: Set data-lang-pref="sr"
        Doc->>Content: Apply display:none for English and display:block for Serbian
    else No match or missing key
        Store-->>Base: undefined or other value
        Doc->>Content: Keep default rendering
    end
    Content-->>Browser: Correctly shown language
    Browser->>Toggle: Click button
    Toggle->>Store: Update post-lang
    Toggle->>Doc: Add or remove data-lang-pref
    Doc->>Content: Switch visibility through CSS selectors
```

**Diagram sources**
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [index.astro](file://src/pages/index.astro)

## Detailed Component Analysis

### Language Toggle Component

The component is intentionally simple. Its responsibility is purely presentational gating: if no translation is available, the user sees no toggle.

```mermaid
classDiagram
    class LanguageToggleProps {
        +boolean hasTranslation
    }

    class LanguageToggleComponent {
        +render() JSX
    }

    class OutputNode {
        +string class
        +string type
        +span[data-lang="en"]
        +span[data-lang="sr"]
    }

    LanguageToggleProps --> LanguageToggleComponent : "prop contract"
    LanguageToggleComponent --> OutputNode : "conditionally creates"
```

**Diagram sources**
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

Key implementation notes:

- The component accepts exactly one boolean prop.
- It conditionally returns a single `<button class="lang-toggle" data-toggle-lang type="button">`.
- Each span carries a matching `data-lang` selector so the global CSS can control visibility.

**Section sources**
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

### BaseLayout Toggle Mechanics

`BaseLayout.astro` provides the foundation for the entire toggle behavior:

- The HTML starts with `<html lang="en">`.
- The inline script executes synchronously before document parsing completes, minimizing flicker.
- The stored key is `post-lang`.
- The computed root state is expressed as `data-lang-pref`.
- Attribute-based CSS rules perform the final rendering decision.

```mermaid
flowchart TD
    Load["Page Load"] --> Read["Read localStorage.post-lang"]
    Read --> Compare{"Value equals sr?"}
    Compare -->|Yes| SetAttr["Set data-lang-pref=sr on html"]
    Compare -->|No| Default["Leave html without data-lang-pref"]
    SetAttr --> RuleMatch["Attribute selectors match Serbian blocks"]
    Default --> DefaultBlock["Default English blocks stay visible"]
    RuleMatch --> Visible["Show Serbian, hide English"]
    DefaultBlock --> Visible
```

**Diagram sources**
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)

**Section sources**
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)

### PostLayout Title and Excerpt Handling

`PostLayout.astro` mirrors the base toggle concept for structured post metadata:

- The English title uses `data-lang="en"`.
- The Serbian title is wrapped separately with `data-lang="sr"` and an initial `display:none`.
- The same approach applies to `excerpt` and `srExcerpt`.
- Both blocks are guarded by `hasSr` so untranslated posts do not emit empty tags.
- The toggle receives `hasTranslation={hasSr}` so the button only appears when Serbian content exists.

```mermaid
flowchart TD
    Props["Astro Props"] --> HasSr["hasSr = Boolean(SrContent)"]
    HasSr --> EnTitle["Render h1 with data-lang en"]
    HasSr --> SrTitle{"srTitle exists?"}
    SrTitle -->|Yes| SrBlock["Render h1 with data-lang sr<br/>and initial display none"]
    SrTitle -->|No| ExcerptCheck["Continue to excerpt check"]
    SrBlock --> EnExcerpt["Render p with data-lang en"]
    EnExcerpt --> SrExcerpt{"srExcerpt exists?"}
    SrExcerpt -->|Yes| SrExcerptBlock["Render p with data-lang sr<br/>and initial display none"]
    SrExcerpt -->|No| Done["Post header complete"]
    SrExcerptBlock --> Done
```

**Diagram sources**
- [PostLayout.astro:1-120](file://src/layouts/PostLayout.astro#L1-L120)

**Section sources**
- [PostLayout.astro:1-120](file://src/layouts/PostLayout.astro#L1-L120)

### Hero and Page-Level Bilingual Content

The index page demonstrates the same content-block convention outside the blog post pipeline:

- The hero heading includes both `data-lang="en"` and `data-lang="sr"` nodes.
- The hero paragraph follows the same pairing.
- The page's internal script manages visibility and toggling for page-level content, while still respecting the shared `data-lang-pref` mechanism applied by `BaseLayout`.

**Section sources**
- [index.astro](file://src/pages/index.astro)

### Markdown Translation Pairing

Bilingual posts are authored as paired files sharing the same slug:

| English file | Serbian file |
|---|---|
| `flow-fields.mdx` | `flow-fields.sr.mdx` |

The front matter fields are translated independently, while code blocks such as JavaScript remain language-neutral. The `.sr.mdx` extension signals a Serbian variant, but content visibility is ultimately controlled by `data-lang` wrappers rendered by `PostLayout.astro`, not by file naming alone.

**Section sources**
- [flow-fields.mdx](file://src/content/art/flow-fields.mdx)
- [flow-fields.sr.mdx](file://src/content/art/flow-fields.sr.mdx)

## Dependency Analysis

```mermaid
graph LR
    MDX["Content .mdx and .sr.mdx"] --> Post["PostLayout.astro"]
    Post --> Base["BaseLayout.astro"]
    Post --> Toggle["LanguageToggle.astro"]
    Index["pages/index.astro"] --> Base
    Base --> GlobalCSS["global.css"]
    Toggle --> GlobalCSS
    Base --> LocalStorage["localStorage post-lang"]
    Toggle --> LocalStorage
```

**Diagram sources**
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [index.astro](file://src/pages/index.astro)
- [global.css](file://src/content/photography/styles/global.css)

### Import Relationships

| Module | Imports | Purpose |
|---|---|---|
| `PostLayout.astro` | `BaseLayout.astro`, `LanguageToggle.astro` | Wraps post content and provides the toggle |
| `index.astro` | `BaseLayout.astro` and related components | Provides page-level bilingual hero content |
| `BaseLayout.astro` | Global photography styles and structured data | Establishes the toggle-ready document head |
| `LanguageToggle.astro` | None | Pure presentational component driven by props |

**Section sources**
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [index.astro](file://src/pages/index.astro)

### External Build Context

| Item | Value | Relevance |
|---|---|---|
| Framework | Astro 7 | Produces static pages containing the inline scripts and styles |
| MDX support | `@astrojs/mdx` ^7.0.0 | Allows Markdown content with front matter |
| Dev commands | `dev`, `build`, `preview`, `format` | Used during development and preview of bilingual output |
| Repository purpose | Portfolio and blog | Confirms bilingual publishing intent |

**Section sources**
- [package.json](file://package.json)
- [README.md](file://README.md)

## Performance Considerations

The implementation minimizes JavaScript work:

- Preference detection runs once, immediately after HTML parsing.
- Visibility decisions occur in CSS via attribute selectors.
- No per-element JavaScript loop is required for post content; only the root element needs `data-lang-pref`.
- Using `!important` prevents unrelated stylesheet layers from overriding visibility, reducing reflow risk caused by style conflicts.

Potential improvements include avoiding duplicated `display:none` inline styles by centralizing them in CSS, and ensuring `data-lang-pref` changes do not trigger layout thrashing on large articles.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Toggle Button Does Not Appear

Likely causes and checks:

1. `hasTranslation` is falsy because `SrContent` is missing. Confirm the Serbian post or `SrContent` prop is provided.
2. The component returned nothing because the conditional expression evaluates to false.
3. A parent rule unexpectedly hides the button; inspect computed styles on `.lang-toggle`.

**Section sources**
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [PostLayout.astro:1-120](file://src/layouts/PostLayout.astro#L1-L120)

### Preference Does Not Persist After Reload

Follow this order:

1. Verify `localStorage.getItem("post-lang")` returns a string.
2. Check that the comparison explicitly looks for the exact value `"sr"`.
3. Ensure `document.documentElement.setAttribute('data-lang-pref', 'sr')` actually runs.
4. Confirm no other script removes or overwrites the attribute later.
5. Validate that the browser's storage quota and privacy settings allow `post-lang`.

**Section sources**
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [index.astro](file://src/pages/index.astro)

### `display: block !important` Fails on Inline Elements

This occurs when:

- The targeted element behaves as an inline element, so `block` may not achieve the intended shape.
- Another rule with equal specificity overrides or resets the display property after application.
- The element lacks a box model context because its computed display remains inline.

Recommended fixes:

- Use `inline-block` or `flex` when the element should remain part of normal text flow but accept block-like layout properties.
- Scope the selector more precisely to avoid affecting unintended children.
- Remove conflicting inline styles and manage visibility consistently through either CSS classes or a single `data-lang` visibility strategy.

**Section sources**
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)

### Selected Language Appears Incorrect

Checks:

1. Every bilingual pair must have matching `data-lang` values.
2. The English block must use `data-lang="en"`.
3. The Serbian block must use `data-lang="sr"`.
4. The parent must have `data-lang-pref="sr"` when Serbian is selected.
5. The global style block must load before content paints to prevent flash of the wrong language.

**Section sources**
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [PostLayout.astro:1-120](file://src/layouts/PostLayout.astro#L1-L120)
- [index.astro](file://src/pages/index.astro)

## Conclusion

The bilingual language toggle is designed for simplicity, predictability, and fast rendering. It separates concerns cleanly:

- `BaseLayout.astro` owns document-level preference persistence.
- `LanguageToggle.astro` gates a minimal, accessible toggle button behind a clear `hasTranslation` prop.
- `PostLayout.astro` mirrors the pattern for titles and excerpts.
- CSS handles all post-content visibility using attribute selectors tied to `data-lang` and `data-lang-pref`.
- Authors publish content by pairing `.mdx` and `.sr.mdx` files and wrapping translated blocks with the appropriate `data-lang` attributes.

Keeping the mechanism lean avoids heavy JavaScript logic while remaining easy to debug and extend.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Step-by-Step Recipe for Making a Post Translatable

1. Publish the English post as `[slug].mdx`.
2. Create a duplicate named `[slug].sr.mdx`.
3. Translate front matter fields such as `title` and `excerpt`.
4. Keep code blocks unchanged unless they require localized explanation.
5. In `PostLayout.astro`, provide `SrContent` and translate `srTitle` and `srExcerpt`.
6. Confirm `hasTranslation` becomes truthy so the toggle renders.
7. Verify the title, excerpt, and body exist inside matching `data-lang` blocks.
8. Confirm `localStorage.post-lang` persists the selected value.
9. Test reload behavior after selecting Serbian.
10. Inspect `data-lang-pref` on `<html>` during inspection.
11. Check computed styles for `display` violations on inline elements.
12. Validate the toggle button appears only when a translation exists.

**Section sources**
- [flow-fields.mdx](file://src/content/art/flow-fields.mdx)
- [flow-fields.sr.mdx](file://src/content/art/flow-fields.sr.mdx)
- [PostLayout.astro:1-120](file://src/layouts/PostLayout.astro#L1-L120)
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)