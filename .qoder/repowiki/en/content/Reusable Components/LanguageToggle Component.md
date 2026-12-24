# LanguageToggle Component

<cite>
**Referenced Files in This Document**
- [LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [index.astro (home page)](file://src/pages/index.astro)
- [global.css](file://src/content/photography/styles/global.css)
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

The `LanguageToggle` component is a small but critical part of the portfolio site's bilingual system. Its job is to provide a single "SR / EN" button that lets readers switch between English and Serbian Latin content on a post detail page. It works as a **purely declarative gate**: given a boolean prop, it decides whether the toggle button should appear at all, and it marks itself with data attributes (`data-toggle-lang`, `data-lang`) that other parts of the codebase use to actually swap content without reloading the page.

The key ideas are:

- A `hasTranslation` prop acts as a boolean gate — if there is no Serbian content, the button is not rendered.
- The component emits only markup; it does not attach event listeners itself.
- The actual persistence logic lives in `PostLayout.astro` (and mirrors exist in `index.astro`), which reads and writes `localStorage` under the `post-lang` key and sets `data-lang-pref` on the `<html>` element.
- CSS selectors `[data-lang-pref="sr"] [data-lang="en"]` hide/show content blocks, making the switch instantaneous.

This document explains every piece of that contract, from props to storage to accessibility.

## Project Structure

The language toggle feature spans three layers:

| Layer | File | Responsibility |
| --- | --- | --- |
| Presentation (component) | `src/components/LanguageToggle.astro` | Renders the gate-gated button and marks text spans with `data-lang` |
| Layout (integration) | `src/layouts/PostLayout.astro` | Computes `hasSr`, passes it down, wires `localStorage` persistence, injects the CSS strategy |
| Global style host | `src/content/photography/styles/global.css` | Defines `.lang-toggle` sizing, hover, active state, and responsive behavior |

```mermaid
graph TB
    subgraph "Component Layer"
        LT["LanguageToggle.astro<br/>renders gated button + data-lang spans"]
    end

    subgraph "Layout Layer"
        PL["PostLayout.astro<br/>passes hasTranslation, persists lang"]
        BL["BaseLayout.astro<br/>loads global.css, initial data-lang-pref"]
    end

    subgraph "Style Layer"
        GC["global.css<br/>.lang-toggle styles"]
    end

    subgraph "Content Layer"
        PAGES["*.mdx en/sr pairs<br/>(e.g. flow-fields.mdx / .sr.mdx)"]
    end

    PAGES --> PL
    PL --> LT
    PL --> GC
    BL --> GC
    LT --> GC
```

**Diagram sources**
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [PostLayout.astro:1-20](file://src/layouts/PostLayout.astro#L1-L20)
- [BaseLayout.astro:1-10](file://src/layouts/BaseLayout.astro#L1-L10)
- [global.css:96-115](file://src/content/photography/styles/global.css#L96-L115)

**Section sources**
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [PostLayout.astro:1-20](file://src/layouts/PostLayout.astro#L1-L20)
- [BaseLayout.astro:1-10](file://src/layouts/BaseLayout.astro#L1-L10)

## Core Components

### LanguageToggle.astro API

The component declares exactly one prop:

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `hasTranslation` | `boolean` | Yes | none | When `true`, render the SR/EN toggle button. When `false` or `undefined`, render nothing. |

Inside the component body the prop is destructured via Astro's prop spread, then the button is conditionally wrapped in an inline block. Only when `hasTranslation` is truthy does the `button.lang-toggle[data-toggle-lang]` element enter the DOM.

Two sibling `<span>` elements carry the visual labels:

- `<span data-lang="en">SR</span>` — the default-visible label.
- `<span data-lang="sr" style="display:none">EN</span>` — hidden by default, shown when Serbian is active.

The button uses `type="button"` so it never submits a surrounding form.

**Section sources**
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

### PostLayout.astro Integration

`PostLayout.astro` is where the component becomes useful. It:

1. Declares the `SrContent` prop and computes `const hasSr = !!SrContent`.
2. Passes `{ hasTranslation: hasSr }` to `<LanguageToggle>`.
3. Wraps English prose in `<div class="prose" data-lang="en">` and the Serbian variant in `<div class="prose" data-lang="sr" style="display:none">`.
4. Registers a JavaScript initializer that binds click events to the toggle, persists to `localStorage`, and updates `data-lang-pref`.

Because `hasSr` is derived from the presence of the `SrContent` slot, the button **never appears for posts that lack a Serbian counterpart** — this is the entire purpose of the `hasTranslation` gate.

**Section sources**
- [PostLayout.astro:14-26](file://src/layouts/PostLayout.astro#L14-L26)
- [PostLayout.astro:144-155](file://src/layouts/PostLayout.astro#L144-L155)
- [PostLayout.astro:218-224](file://src/layouts/PostLayout.astro#L218-L224)

### BaseLayout.astro Global Style Host

`BaseLayout.astro` imports the photography styles (`../content/photography/styles/global.css`) which contain `.lang-toggle` rules, and also injects the initial `data-lang-pref` hydration script plus a tiny inline style block that applies the hide/show selectors before any user interaction. This means the first paint already reflects the saved preference, avoiding a flash of wrong-language content.

**Section sources**
- [BaseLayout.astro:1-2](file://src/layouts/BaseLayout.astro#L1-L2)
- [BaseLayout.astro:120-134](file://src/layouts/BaseLayout.astro#L120-L134)

## Architecture Overview

The language switching follows a four-step pipeline: **render → hydrate → persist → style**.

```mermaid
flowchart TD
    Start(["Page loads"]) --> Render["Astro renders<br/>LanguageToggle with hasTranslation"]
    Render --> Gate{"hasTranslation true?"}
    Gate -->|No| NoButton["No button in DOM"]
    Gate -->|Yes| Button["button.lang-toggle[data-toggle-lang]"]
    Button --> Hydrate["Inline script runs:<br/>read localStorage 'post-lang'"]
    Hydrate --> ApplyPref{"saved value === 'sr'?"}
    ApplyPref -->|Yes| SetAttr["setAttribute('data-lang-pref','sr')"]
    ApplyPref -->|No| SkipAttr["leave <html> unchanged"]
    SetAttr --> Selectors["CSS selectors apply:<br/>[data-lang-pref='sr'] hide/en show/sr"]
    SkipAttr --> Selectors
    Selectors --> Idle(["UI ready"])
    Idle --> Click["User clicks toggle"]
    Click --> Flip["toggle click handler<br/>swap showingEn flag"]
    Flip --> Persist["localStorage.setItem('post-lang', ...)"]
    Persist --> ToggleAttr["setAttribute/removeAttribute 'data-lang-pref'"]
    ToggleAttr --> Idle
```

**Diagram sources**
- [LanguageToggle.astro:9-13](file://src/components/LanguageToggle.astro#L9-L13)
- [PostLayout.astro:248-282](file://src/layouts/PostLayout.astro#L248-L282)
- [BaseLayout.astro:123-134](file://src/layouts/BaseLayout.astro#L123-L134)

## Detailed Component Analysis

### LanguageToggle Markup Contract

The component produces exactly this shape when enabled:

| Element | Class | Attribute | Children | Initial Visibility |
| --- | --- | --- | --- | --- |
| `button` | `lang-toggle` | `data-toggle-lang` | two `span`s | visible |
| `span` | — | `data-lang="en"` | text `"SR"` | visible |
| `span` | — | `data-lang="sr"` | text `"EN"` | `display:none` |

A subtle but important detail: the button's label text is "SR" when showing English (telling the user "this will show Serbian"), and "EN" when showing Serbian (telling the user "this will show English"). The child spans are swapped by CSS when `data-lang-pref` changes, not by JavaScript updating the DOM text node directly.

**Section sources**
- [LanguageToggle.astro:9-13](file://src/components/LanguageToggle.astro#L9-L13)

### Content Pairing Pattern

Every post content block follows the same pairing convention:

| Language | Wrapper | `data-lang` value | Default visibility |
| --- | --- | --- | --- |
| English | `<h1 class="post__title">`, `<p class="post__excerpt">`, `<div class="prose">` | `en` | visible |
| Serbian | Same wrappers | `sr` | `display:none` |

Serbian blocks are guarded by `{hasSr && ...}` so they never render when there is no translation, keeping the DOM lean and the SEO signals clean.

```mermaid
sequenceDiagram
    participant Client as "Browser"
    participant Base as "BaseLayout.astro"
    participant Post as "PostLayout.astro"
    participant Comp as "LanguageToggle.astro"
    participant Storage as "localStorage"

    Client->>Base: Request /code/[slug]
    Base-->>Client: <html lang="en"> + inline script
    Client->>Client: read 'post-lang' -> set data-lang-pref
    Client->>Client: CSS selects run
    Post->>Comp: <LanguageToggle hasTranslation={hasSr}/>
    alt hasSr == false
        Comp-->>Post: null (no button)
    else hasSr == true
        Comp-->>Post: button.lang-toggle[data-toggle-lang]
        Post->>Post: queryAll [data-toggle-lang]
        Post->>Storage: getItem('post-lang')
        Storage-->>Post: 'sr' | undefined
        Post->>Post: attach click listener
    end
    Client->>Comp: User clicks toggle
    Post->>Storage: setItem('post-lang', 'sr'|'en')
    Post->>Post: setAttribute('data-lang-pref','sr')
    Post->>Post: CSS re-evaluates selectors
    Note over Client,Comp: No page reload required
```

**Diagram sources**
- [PostLayout.astro:248-282](file://src/layouts/PostLayout.astro#L248-L282)
- [PostLayout.astro:144-155](file://src/layouts/PostLayout.astro#L144-L155)
- [BaseLayout.astro:123-134](file://src/layouts/BaseLayout.astro#L123-L134)

### Persistence Strategy

Persistence is split across two places, which is worth understanding:

1. **Initial hydration** — `BaseLayout.astro` runs an inline script *before* the document paints, reading `localStorage.getItem('post-lang')`. If the saved value is `'sr'`, it calls `document.documentElement.setAttribute('data-lang-pref', 'sr')`. This ensures the correct language shows on the very first paint.

2. **Runtime switching** — `PostLayout.astro` defines `initLangToggle()` which:
   - Queries all `[data-lang="en"]` blocks and all `[data-lang="sr"]` blocks (excluding toggles themselves).
   - Reads the saved preference and builds the initial `showingEn` flag.
   - Attaches a `click` listener that flips the flag, writes `post-lang` to `localStorage`, and sets or removes `data-lang-pref` on the document root.
   - Also updates the two span children inside the button to swap the visible label.

Note that the key used throughout is **`post-lang`**, not `data-lang-pref`. `data-lang-pref` is a live runtime attribute on the `<html>` element; `post-lang` is the durable `localStorage` key.

```mermaid
flowchart TD
    Start(["Click handler fired"]) --> Query["Query enBlocks & srBlocks"]
    Query --> Flag{"showingEn true?"}
    Flag -->|Yes| SaveSr["save 'sr' to post-lang"]
    SaveSr --> SetPref["setAttribute(data-lang-pref,'sr')"]
    SetPref --> SwapLabels["swap span children: show EN, hide SR"]
    Flag -->|No| SaveEn["save 'en' to post-lang"]
    SaveEn --> RemovePref["removeAttribute(data-lang-pref)"]
    RemovePref --> SwapLabels
    SwapLabels --> End(["UI updated, next paint"])
```

**Diagram sources**
- [PostLayout.astro:258-282](file://src/layouts/PostLayout.astro#L258-L282)

### Visual Design

Styling lives in `global.css` under `.lang-toggle`:

| Aspect | Detail |
| --- | --- |
| Selector | `.lang-toggle` |
| Hover state | `.lang-toggle:hover` modifies appearance on mouseover |
| Base layout | Inline padding/typography inherited from the global reset |
| Label swapping | Driven by CSS on `.lang-toggle [data-lang]` — `display:none` vs `inline` |

The label swap is reinforced in both places: `BaseLayout.astro`'s inline style block forces the inverse rule for toggles specifically (`[data-lang-pref="sr"] .lang-toggle [data-lang="en"] { display:none!important; }`), while PostLayout performs a DOM mutation of the button's child spans to keep the labels in sync.

**Section sources**
- [global.css:96-115](file://src/content/photography/styles/global.css#L96-L115)
- [BaseLayout.astro:132-133](file://src/layouts/BaseLayout.astro#L132-L133)

### Usage in PostLayout.astro

The integration point is inside `post__meta`:

- The computed `hasSr` value is passed as `hasTranslation`.
- English title/excerpt use `data-lang="en"`.
- Serbian variants are wrapped in `{hasSr && ...}` blocks with `data-lang="sr"` and `style="display:none"`.

This is the canonical example consumers should follow for every new section of bilingual content.

**Section sources**
- [PostLayout.astro:144-155](file://src/layouts/PostLayout.astro#L144-L155)
- [PostLayout.astro:218-224](file://src/layouts/PostLayout.astro#L218-L224)

### Usage in BaseLayout.astro (Global Navigation)

`BaseLayout.astro` does not embed `LanguageToggle` directly into the navigation bar. Instead, it supplies the shared environment:

- Import of `../content/photography/styles/global.css` (where `.lang-toggle` is defined).
- The inline hydration script that restores the saved preference at boot.
- The inline stylesheet block containing the `[data-lang-pref="sr"]` selectors.

Because these are applied once per page, any `LanguageToggle` instance anywhere on the page participates in the same global state.

**Section sources**
- [BaseLayout.astro:1-2](file://src/layouts/BaseLayout.astro#L1-L2)
- [BaseLayout.astro:120-134](file://src/layouts/BaseLayout.astro#L120-L134)

### Accessibility Considerations

Several accessibility concerns arise from the current design:

1. **ARIA label** — The button currently has no `aria-label`. Screen readers announce it only as "button" or read the raw text "SR". An explicit `aria-label` such as "Switch language" would be clearer.
2. **Keyboard navigation** — Because the element is a native `button[type=button]`, it receives focus and can be activated with Enter or Space automatically. However, `BaseLayout` adds a `skip-link` target (`#main-content`) that is good practice, while the toggle itself needs no custom key handling since the click listener is wired through `addEventListener` on the button element.
3. **Focus management** — After a language switch, focus stays on the button by default, which is acceptable because nothing visually shifts away from the toggle. Any future change that moves focus must explicitly manage it.
4. **Semantic meaning** — The toggle is a true control, correctly using `button`. There is no `role` override.

A potential improvement is adding `aria-pressed` or `aria-live` to inform assistive technology that the content has changed on the same page.

```mermaid
stateDiagram-v2
    [*] --> English : "page load"
    English --> Serbian : "user clicks toggle"
    Serbian --> English : "user clicks toggle"
    note right of English
        data-lang-pref absent
        en blocks visible
        sr blocks hidden
    end note
    note right of Serbian
        data-lang-pref = sr
        en blocks hidden
        sr blocks visible
    end note
```

[No sources needed since this diagram shows conceptual state transitions, not actual code structure]

### Conceptual Overview

Conceptually, the component is best understood as a **declaration + coordination pattern** rather than a self-contained module:

- `LanguageToggle.astro` declares *intent*: "here is a language switcher, only show it if translation exists."
- `PostLayout.astro` provides the *coordination*: persistence, DOM querying, and style attribute management.
- `global.css` provides the *presentation*: sizing and hover states.

Separating these concerns keeps the component trivially small (14 lines) while allowing many pages to reuse the exact same markup contract.

```mermaid
graph LR
    Declare["LanguageToggle.<br/>declarative markup"] --> Coordinate["PostLayout.<br/>persistence + wiring"]
    Coordinate --> Present["global.css<br/>visuals"]
    Present --> Consumer["mdx content blocks"]
    Consumer --> Declar e
```

[No sources needed since this diagram shows conceptual workflow, not actual code structure]

## Dependency Analysis

The following diagram shows how the files depend on one another.

```mermaid
graph TD
    Index["pages/index.astro"] --> Styles["photography/styles/global.css"]
    Index --> Toggle["components/LanguageToggle.astro"]
    Post["layouts/PostLayout.astro"] --> Base["layouts/BaseLayout.astro"]
    Post --> Toggle
    Post --> Styles
    Base --> Styles
    Base -.->|"uses 'post-lang' key"| Storage["browser localStorage"]
    Post -.->|"uses 'post-lang' key"| Storage
    Base -.->|"reads/writes 'data-lang-pref'"| HTML["<html> element"]
    Post -.->|"reads/writes 'data-lang-pref'"| HTML
```

**Diagram sources**
- [PostLayout.astro:1-2](file://src/layouts/PostLayout.astro#L1-L2)
- [BaseLayout.astro:1-2](file://src/layouts/BaseLayout.astro#L1-L2)
- [BaseLayout.astro:123-134](file://src/layouts/BaseLayout.astro#L123-L134)
- [PostLayout.astro:258-282](file://src/layouts/PostLayout.astro#L258-L282)

Key coupling observations:

- `PostLayout` depends on `BaseLayout` (import) and on `LanguageToggle`.
- `BaseLayout` only depends on `global.css` and `StructuredData`.
- Neither file directly imports `index.astro` — the duplicate implementation there is independent and not part of the runtime chain for post pages.
- Both layout files coordinate through **DOM attributes** (`data-lang-pref`) and **`localStorage`** (`post-lang`), not through props or modules. This is loose coupling by design but makes cross-file debugging necessary when persistence misbehaves.

**Section sources**
- [PostLayout.astro:1-2](file://src/layouts/PostLayout.astro#L1-L2)
- [BaseLayout.astro:1-2](file://src/layouts/BaseLayout.astro#L1-L2)

## Performance Considerations

- **Zero network cost for switching.** Toggling does not issue requests; it mutates a DOM attribute and relies on the browser's style recalculation engine. This is near-instantaneous even on large posts.
- **Minimal DOM queries.** `initLangToggle()` runs `querySelectorAll` twice on mount and attaches a single listener. Subsequent clicks perform only attribute writes.
- **Intrinsic CSS strategy.** Because the toggle uses pure CSS `display` rules driven by `[data-lang-pref]`, no JavaScript animation or forced layout occurs during the switch.
- **First paint correctness.** Moving the hydration script above `</head>` (as done in `BaseLayout.astro`) avoids a flash of unstyled content (FOUC) where the wrong language renders briefly before the correct one is applied.
- **Unscoped side effects.** The inline script and style in `BaseLayout` affect the whole document. Any extra `[data-lang]` content on a page that is not paired correctly will be caught by the selector rules and potentially hidden — verify new content sections add matching pairs.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Toggle appears even when translations are missing

**Cause:** The `hasTranslation` prop was omitted or always coerced to `true` (for example `hasTranslation={!!someFalsyValue}`). Since Astro's optional prop defaults to `undefined`, the check evaluates falsy — but an explicit `false` or a miscalculated expression bypasses the guard.

**Diagnosis:** Check the `hasSr = !!SrContent` computation and confirm `SrContent` is actually populated in the frontmatter for that post.

**Fix:** Keep the `hasTranslation` prop exactly as `hasTranslation={hasSr}` and avoid hardcoding `true`.

**Section sources**
- [PostLayout.astro:14-26](file://src/layouts/PostLayout.astro#L14-L26)
- [LanguageToggle.astro:1-8](file://src/components/LanguageToggle.astro#L1-L8)

### Incorrect localStorage persistence (key mismatch)

**Cause:** The durable key is `post-lang`. Code that reads or writes `data-lang-pref` into `localStorage` instead will silently lose persistence.

**Diagnosis:** Inspect Application → Local Storage in DevTools. Look for the `post-lang` entry.

**Fix:** Use exactly `localStorage.getItem('post-lang')` and `localStorage.setItem('post-lang', 'sr' | 'en')`. Never substitute `data-lang-pref` as the key name.

**Section sources**
- [PostLayout.astro:264-282](file://src/layouts/PostLayout.astro#L264-L282)
- [BaseLayout.astro:123-126](file://src/layouts/BaseLayout.astro#L123-L126)

### Accessibility failures from missing ARIA attributes

**Cause:** The button has no `aria-label`, so screen readers give it an ambiguous name. In addition, after a language change, assistive tech may not announce the content update.

**Diagnosis:** Run a screen reader and navigate to the toggle. Note the announcement.

**Fix:** Add an `aria-label` describing the action, and optionally `aria-live="polite"` on a container announcing the new language, or `aria-pressed` reflecting current state.

**Section sources**
- [LanguageToggle.astro:9-13](file://src/components/LanguageToggle.astro#L9-L13)

### Serbian content still hidden after clicking

**Cause:** The `data-lang="sr"` blocks were added outside the `{hasSr && ...}` guard, so they render with no `display:none` initial hiding — but worse, the selector `[data-lang="sr"]:not([data-toggle-lang] [data-lang="sr"])` excludes any nested span belonging to the toggle, so a stray pair can break the query count.

**Diagnosis:** Confirm each Serbian block is wrapped by `hasSr` and carries both `data-lang="sr"` and `style="display:none"`.

**Fix:** Mirror the exact wrapper shape used for the title and excerpt.

**Section sources**
- [PostLayout.astro:248-257](file://src/layouts/PostLayout.astro#L248-L257)

### Flash of wrong language on first paint

**Cause:** The hydration script was placed too late in the document, so the browser paints before `data-lang-pref` is set.

**Fix:** Ensure the inline script runs before the body — as it currently is inside `BaseLayout.astro` within `<head>`.

**Section sources**
- [BaseLayout.astro:120-134](file://src/layouts/BaseLayout.astro#L120-L134)

## Conclusion

The `LanguageToggle` component is intentionally minimal: 14 lines declaring a gated button with `data-lang` annotations. All behavioral complexity — persistence, attribute toggling, and content selection — lives in the layering around it (`PostLayout.astro` for wiring, `BaseLayout.astro` for early hydration, `global.css` for visuals). This separation yields a clean contract:

- **Gate:** `hasTranslation` hides the toggle when no Serbian copy exists.
- **Contract:** `data-toggle-lang` on the button and `data-lang` on content blocks.
- **Persistence:** `localStorage` key `post-lang`.
- **Selection:** `data-lang-pref` attribute on `<html>`, consumed by `[data-lang-pref="sr"] [data-lang=...]` CSS selectors.
- **Accessibility:** Native `button` type (keyboard support) with room to add `aria-label`/`aria-pressed`/`aria-live`.

When integrating new bilingual content, follow the exact wrapper pattern already established in `PostLayout.astro`: compute `hasSr`, pass it as `hasTranslation`, wrap both language variants in matching containers, and rely on the existing `initLangToggle` harness to do the rest.