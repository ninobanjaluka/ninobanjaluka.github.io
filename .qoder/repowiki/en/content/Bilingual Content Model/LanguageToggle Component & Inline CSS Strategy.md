# LanguageToggle Component & Inline CSS Strategy

<cite>
**Referenced Files in This Document**
- [LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [posts.ts](file://src/utils/posts.ts)
- [code/[slug].astro](file://src/pages/code/[slug].astro)
- [art/[slug].astro](file://src/pages/art/[slug].astro)
- [photography/[slug].astro](file://src/pages/photography/[slug].astro)
- [life/[slug].astro](file://src/pages/life/[slug].astro)
- [index.astro](file://src/pages/index.astro)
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

`LanguageToggle` is the small, self-contained entry point for runtime English–Serbian (SR) switching on this Astro portfolio site. The project ships bilingual posts by keeping two MDX files per article: `*.mdx` for English and `*.mdx.sr` for Serbian. Each slug route loads only its own English companion into the page, plus an optional SR content module when one exists. The toggle itself is intentionally minimal: it emits nothing when there is no Serbian counterpart, and otherwise renders a single `<button class="lang-toggle" data-toggle-lang>` containing two spans marked `data-lang="en"` and `data-lang="sr"`.

The actual visibility layer is a hybrid design. Two mechanisms work together:

1. **Server-controlled early availability** — `BaseLayout.astro` reads `localStorage.getItem('post-lang')` inside an inline `<script is:inline>` and applies `data-lang-pref="sr"` to `<html>` immediately. This lets any attribute-selector rule hide English or show Serbian on first paint, before hydration.
2. **Client-driven flip logic** — both `PostLayout.astro` and the homepage script contain nearly identical initialization functions that read the same preference, flip the display style of `[data-lang="en"]` and `[data-lang="sr"]` block-level elements, update `localStorage`, and keep `data-lang-pref` in sync. These scripts also register click handlers on every element matching `[data-toggle-lang]`.

This document describes the interface contract, render guard, markup, the inline-isolation strategy, persistence behavior, integration points, and troubleshooting guidance.

## Project Structure

The runtime language-switching surface lives across three layers:

- **Component layer** — the tiny `LanguageToggle.astro` component.
- **Layout layer** — `BaseLayout.astro`, which owns the server-side initial preference application and the global inline stylesheet; and `PostLayout.astro`, which owns post-scoped client scripts and the lightbox widget.
- **Page / collection layer** — the four slug routes (`code/[slug].astro`, `art/[slug].astro`, `photography/[slug].astro`, `life/[slug].astro`) plus `index.astro`, all of which decide whether to pass Serbian props forward through `filterSrCompanions`.

```mermaid
graph TB
    subgraph "Content Layer"
        CodeSlug["pages/code/[slug].astro"]
        ArtSlug["pages/art/[slug].astro"]
        PhotoSlug["pages/photography/[slug].astro"]
        LifeSlug["pages/life/[slug].astro"]
        Home["pages/index.astro"]
        PostsUtil["utils/posts.ts<br/>filterSrCompanions"]
    end

    subgraph "Layout Layer"
        PostLayout["layouts/PostLayout.astro"]
        BaseLayout["layouts/BaseLayout.astro"]
    end

    subgraph "Component Layer"
        LangToggle["components/LanguageToggle.astro"]
    end

    CodeSlug --> PostsUtil
    ArtSlug --> PostsUtil
    PhotoSlug --> PostsUtil
    LifeSlug --> PostsUtil
    CodeSlug --> PostLayout
    ArtSlug --> PostLayout
    PhotoSlug --> PostLayout
    LifeSlug --> PostLayout
    Home --> BaseLayout
    Home --> LangToggle
    PostLayout --> BaseLayout
    PostLayout --> LangToggle
```

**Diagram sources**
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [BaseLayout.astro:1-30](file://src/layouts/BaseLayout.astro#L1-L30)
- [PostLayout.astro:1-40](file://src/layouts/PostLayout.astro#L1-L40)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [art/[slug].astro:1-41](file://src/pages/art/[slug].astro#L1-L41)
- [photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [life/[slug].astro:1-41](file://src/pages/life/[slug].astro#L1-L41)
- [index.astro:1-25](file://src/pages/index.astro#L1-L25)

**Section sources**
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [BaseLayout.astro:1-30](file://src/layouts/BaseLayout.astro#L1-L30)
- [PostLayout.astro:1-40](file://src/layouts/PostLayout.astro#L1-L40)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

## Core Components

### LanguageToggle Props Interface

`LanguageToggle` exposes exactly one required prop:

| Prop | Type | Purpose |
| --- | --- | --- |
| `hasTranslation` | `boolean` | When `true`, render the toggle button with language labels; when `false`, emit zero output so the toggle never appears on pages without a Serbian counterpart. |

Because it destructures `Astro.props` directly inside the frontmatter-to-output boundary, `hasTranslation` is validated as a boolean at build time. Callers must always pass a value rather than rely on defaults — this makes missing translations impossible to accidentally render as `undefined`.

The conditional guard is expressed as `{hasTranslation && (...)}`, which means the entire `<button>` subtree is omitted from the build artifact unless the flag is truthy. There is no DOM node left behind when there is no translation, and therefore no `[data-toggle-lang]` selector can match on such pages.

### Markup Contract

When rendered, the component produces a focusable `type="button"` element with:

- `class="lang-toggle"`
- `data-toggle-lang`

Inside it sit two span elements:

- `<span data-lang="en">SR</span>` — label offering to switch to Serbian
- `<span data-lang="sr" style="display:none">EN</span>` — label currently hidden under the English-visible-default assumption

The `style="display:none"` on the inner `data-lang="sr"` span establishes the *default English-first* state visually before anything else runs, which complements the absence of the `data-lang-pref` attribute on the `<html>` element by default. That default is exactly what lets the inline preference script detect `lang === 'sr'` and override the first paint only for users who have previously selected Serbian.

Note that these spans are scoped to the button by the component’s structure; sibling selectors or attribute selectors in stylesheets still need care not to leak beyond the intended scope (see the troubleshooting section).

### Integration Points

#### Post layouts

`PostLayout.astro` imports `LanguageToggle` and computes `const hasSr = !!SrContent` from the passed `SrContent` prop. It then renders the toggle with `hasTranslation={hasSr}` next to the post metadata, and additionally renders paired title/excerpt elements guarded by `hasSr` using the `data-lang="en"` and `data-lang="sr"` convention. Later, the prose content is wrapped in two containers:

- `<div class="prose" data-lang="en">` wrapping `<slot />`
- `{hasSr && (<div class="prose" data-lang="sr" style="display:none">)` wrapping `<SrContent />`

The post-level client script then selects all `[data-lang="en"]` blocks versus `[data-lang="sr"]:not([data-toggle-lang] [data-lang="sr"])` blocks. The `:not(...)` exclusion prevents the toggle's own inner labels from being treated as visible content blocks.

#### Homepage

`index.astro` passes the literal `hasTranslation={true}` because the hero headline and subtext deliberately ship both languages regardless of whether there is an SR-only content page. It also defines an independent `initHeroLangToggle()` function mirroring the post logic, and renders `<LanguageToggle hasTranslation={true} />` inside the hero action row.

#### Slug routes and the `hasTranslation` decision

Each slug route uses the same pattern:

1. Glob eagerly load all `*.sr.mdx` files in the corresponding collection directory.
2. Compute the base ID by removing any `.sr` suffix from the current post ID.
3. Find the matching SR key by string-ending comparison.
4. Assign `SrContent = srData?.default`, `srExcerpt = srData?.frontmatter?.excerpt`, and `srTitle = srData?.frontmatter?.title`.

`PostLayout.astro` then derives `hasSr = !!SrContent`, which becomes `hasTranslation`. Routes that encounter no companion simply set those values to `undefined`, and the resulting `hasSr` is `false`, so both the SR content container and the toggle button are omitted entirely.

The `getStaticPaths` helpers additionally call `filterSrCompanions(posts)`, which deduplicates the collection so that both the English and the SR version of a pair would otherwise emit the same physical URL. The filter keeps entries whose normalized base equals their own ID, and drops entries whose base already exists elsewhere. This guarantees one navigable post URL per logical article.

```mermaid
flowchart TD
    Route["Slug route<br/>code\\/life\\/art\\/photography"] --> ReadDefault["Render default (English) MDX"]
    Route --> GlobSR["Glob *.sr.mdx in collection directory"]
    GlobSR --> Normalize["Normalize ID via baseId"]
    Normalize --> Match{"Matching .sr.mdx found?"}
    Match -->|Yes| ExtractSR["Extract SrContent<br/>srTitle<br/>srExcerpt"]
    Match -->|No| NoSRObj["SrContent stays undefined"]
    ExtractSR --> PassProps["Pass SrContent and variants to PostLayout"]
    NoSRObj --> PassProps
    PassProps --> HasSr["PostLayout: hasSr = !!SrContent"]
    HasSr --> ToggleGuard{"hasTranslation true?"}
    ToggleGuard -->|Yes| RenderButton["Render <button lang-toggle>"]
    ToggleGuard -->|No| EmitNothing["Render nothing"]
    RenderButton --> PairContent["Render paired data-lang blocks"]
    EmitNothing --> End(["Page built without toggle"])
    PairContent --> End
```

**Diagram sources**
- [code/[slug].astro:20-41](file://src/pages/code/[slug].astro#L20-L41)
- [art/[slug].astro:20-41](file://src/pages/art/[slug].astro#L20-L41)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [PostLayout.astro:12-38](file://src/layouts/PostLayout.astro#L12-L38)

**Section sources**
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [PostLayout.astro:1-40](file://src/layouts/PostLayout.astro#L1-L40)
- [PostLayout.astro:224-251](file://src/layouts/PostLayout.astro#L224-L251)
- [PostLayout.astro:253-308](file://src/layouts/PostLayout.astro#L253-L308)
- [index.astro:1-25](file://src/pages/index.astro#L1-L25)
- [index.astro:36-63](file://src/pages/index.astro#L36-L63)
- [code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [life/[slug].astro:1-41](file://src/pages/life/[slug].astro#L1-L41)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

## Architecture Overview

The runtime language system mixes three responsibilities that are easy to confuse if you treat them as one mechanism:

| Responsibility | Owner | Phase | Mechanism |
| --- | --- | --- | --- |
| Decide whether the control should exist | Route + `PostLayout.astro` | Build | `!!SrContent` and the `{hasTranslation && ...}` guard |
| Restore the user’s last choice on first paint | `BaseLayout.astro` | Before hydration | `<script is:inline>` applying `data-lang-pref` |
| Persist and flip preference after load | `PostLayout.astro` script and `index.astro` script | Runtime | `localStorage`, `display` style manipulation, `document.documentElement.setAttribute("data-lang-pref", "sr")` |

```mermaid
sequenceDiagram
    participant Browser as "Browser"
    participant Html as "BaseLayout HTML stream"
    participant Inline as "Inline <script is:inline>"
    participant PostScript as "PostLayout client script"
    participant LocalStore as "localStorage"
    participant Dom as "DOM tree"

    Browser->>Html: Request post page
    Html-->>Browser: <html> head emitted
    Browser->>Inline: Execute inline preference script
    Inline->>LocalStore: getItem("post-lang")
    alt Preference is "sr"
        Inline->>Dom: documentElement.setAttribute("data-lang-pref", "sr")
    else No preference or other value
        Inline->>Dom: Leave attribute absent
    end
    Browser->>Dom: Paint with default English content
    Browser->>PostScript: Execute hydrated initLangToggle()
    PostScript->>LocalStore: getItem("post-lang")
    PostScript->>Dom: Apply display styles to [data-lang="en"] and [data-lang="sr"] blocks
    User->>Dom: Click [data-toggle-lang]
    PostScript->>LocalStore: setItem("post-lang", "en" or "sr")
    PostScript->>Dom: Set or remove "data-lang-pref" on documentElement
    PostScript->>Dom: Swap visible en/sr label spans inside the button
    Browser->>PostScript: astro:page-load fires again
    PostScript->>Dom: Re-initialize language toggle safely for SPA-like navigation
```

**Diagram sources**
- [BaseLayout.astro:120-150](file://src/layouts/BaseLayout.astro#L120-L150)
- [PostLayout.astro:253-308](file://src/layouts/PostLayout.astro#L253-L308)
- [index.astro:65-127](file://src/pages/index.astro#L65-L127)

## Detailed Component Analysis

### LanguageToggle Rendering Model

```mermaid
stateDiagram-v2
    [*] --> Building
    Building --> CheckFlag : "hasTranslation arrives"
    CheckFlag --> Hidden : "hasTranslation is false"
    CheckFlag --> Visible : "hasTranslation is true"
    Visible --> ButtonEmit : "{hasTranslation && (...)} evaluates"
    ButtonEmit --> SpansRendered : "<span data-lang=en><br/><span data-lang=sr style=none>"
    Hidden --> OutputEmpty : "no DOM produced"
    OutputEmpty --> [*]
    SpansRendered --> [*]
```

**Diagram sources**
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

### Server-Side Visibility via BaseLayout

`BaseLayout.astro` contributes the first visible hint of the active language. Its inline script runs synchronously in the document head and sets `document.documentElement.setAttribute('data-lang-pref', 'sr')` only when `localStorage.getItem('post-lang')` equals `'sr'`. This placement matters:

- Because the script is inline and early, the browser paints the page with the correct language before any larger script block executes.
- Because it touches only the `<html>` element, no content element needs to change during hydration.
- Because it leaves the attribute absent otherwise, the implicit default becomes English: `en` blocks stay visible and `sr` blocks stay hidden.

The companion inline `<style is:inline>` contains four attribute-selector rules. Two establish the global cross-document-language policy: hiding `data-lang="en"` nodes and showing `data-lang="sr"` nodes whenever the root carries `data-lang-pref="sr"`. The other two specifically target `.lang-toggle [data-lang="en"]` and `.lang-toggle [data-lang="sr"]` so the button’s own label spans follow the same policy instead of being controlled by the post-level display-style logic.

A useful subtlety: the inline CSS rules use `display` overrides rather than relying solely on `:not(.lang-toggle)` exclusions. Both strategies appear in practice — the documentation objective references a `[data-lang-pref="sr"] span[data-lang="en"]:not(.lang-toggle)` variant, and the implementation relies on explicit descendant selectors under `.lang-toggle` alongside the general rule. Either way, the selection is purely CSS-based for the first paint, which removes the need for per-page JavaScript merely to guess the right initial language.

### Client Flip Logic

Both `PostLayout.astro` and `index.astro` define equivalent initialization routines. The shared sequence is:

1. Query all `[data-lang="en"]` nodes and all `[data-lang="sr"]:not([data-toggle-lang] [data-lang="sr"])` nodes.
2. If no SR blocks exist anywhere, remove `data-lang-pref` and clear inline `display` overrides on EN blocks, then return early — this explicitly refuses to honor an SR preference on a page that has no content for it.
3. Locate the nearest `[data-toggle-lang]` button and its `data-lang="en"` and `data-lang="sr"` children.
4. On startup, if `localStorage['post-lang']` is `'sr'`, hide EN blocks, show SR blocks, and swap the two label spans accordingly.
5. Attach a click listener that infers the current state from `enBlocks[0]?.style.display !== 'none'`, flips every matching block, swaps the button labels, writes `post-lang`, and updates `data-lang-pref` on `document.documentElement`.
6. Re-register the same routine on the `astro:page-load` event so client-side navigation or rehydration does not leave stale listeners or state.

```mermaid
flowchart TD
    Init(["initLangToggle"]) --> SelectEn["Select all [data-lang=\"en\"]"]
    SelectEn --> SelectSr["Select [data-lang=\"sr\"] excluding toggle labels"]
    SelectSr --> HasSrContent{"Any [data-lang=\"sr\"] blocks?"}
    HasSrContent -->|No| CleanState["Remove data-lang-pref<br/>and clear EN display overrides"]
    CleanState --> ReturnEarly(["Return"])
    HasSrContent -->|Yes| FindButton["Find [data-toggle-lang]"]
    FindButton --> FoundButton{"Button present?"}
    FoundButton -->|No| ReturnEarly
    FoundButton -->|Yes| ReadSaved["Read localStorage post-lang"]
    ReadSaved --> IsSr{"Saved value is sr?"}
    IsSr -->|Yes| ApplySr["Hide EN blocks, show SR blocks,<br/>swap toggle labels"]
    IsSr -->|No| UseDefault["Leave EN visible"]
    ApplySr --> AttachClick["Attach click handler"]
    UseDefault --> AttachClick
    AttachClick --> HandleClick{"User clicks"}
    HandleClick --> Invert["Invert display styles on both sets"]
    Invert --> UpdateLabels["Swap label spans"]
    UpdateLabels --> SavePref["Set localStorage post-lang"]
    SavePref --> SyncPref["Set or remove data-lang-pref"]
    SyncPref --> Ready(["Next click will invert again"])
```

**Diagram sources**
- [PostLayout.astro:253-308](file://src/layouts/PostLayout.astro#L253-L308)
- [index.astro:65-127](file://src/pages/index.astro#L65-L127)

### Content Pairing Semantics

The presentation strategy is consistent everywhere:

- Every English title, excerpt, and prose wrapper receives `data-lang="en"`.
- Every Serbian counterpart receives `data-lang="sr"` and an initial `style="display:none"`.
- The prose block in `PostLayout.astro` wraps `<slot />` in `data-lang="en"`, and conditionally wraps `<SrContent />` in `data-lang="sr"`.
- SR-only sections, such as those guarded by `hasSr`, disappear from markup when the companion does not exist, avoiding empty containers.

Because the toggle logic mutates `style.display`, SSR-generated inline `display:none` may be overwritten at runtime. This is intentional but important for debugging: inspecting the source shows inline styles applied by the script even when they match the default state.

**Section sources**
- [BaseLayout.astro:120-150](file://src/layouts/BaseLayout.astro#L120-L150)
- [PostLayout.astro:12-38](file://src/layouts/PostLayout.astro#L12-L38)
- [PostLayout.astro:224-251](file://src/layouts/PostLayout.astro#L224-L251)
- [PostLayout.astro:253-308](file://src/layouts/PostLayout.astro#L253-L308)
- [index.astro:36-63](file://src/pages/index.astro#L36-L63)
- [index.astro:65-127](file://src/pages/index.astro#L65-L127)

## Dependency Analysis

`LanguageToggle.astro` depends on nothing but `Astro.props`. Its dependency graph is therefore flat, and its only meaningful relationship is the consumer contract enforced by `data-toggle-lang` and `data-lang`:

```mermaid
graph LR
    LangToggle["LanguageToggle.astro<br/>emits {hasTranslation && button}"]
    PostLayout["PostLayout.astro<br/>hasSr = !!SrContent"]
    IndexRoute["index.astro<br/>hasTranslation = true"]
    Routes["Slug routes<br/>findSrCompanions"]
    PostsUtil["posts.ts<br/>filterSrCompanions"]
    BaseLayout["BaseLayout.astro<br/>inline pref + inline css"]

    Routes --> PostsUtil
    Routes --> PostLayout
    IndexRoute --> PostLayout
    PostLayout --> LangToggle
    IndexRoute --> LangToggle
    PostLayout --> BaseLayout
```

**Diagram sources**
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [PostLayout.astro:1-40](file://src/layouts/PostLayout.astro#L1-L40)
- [index.astro:1-25](file://src/pages/index.astro#L1-L25)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

There is no reverse dependency from `BaseLayout.astro` back to `LanguageToggle.astro`; the layout only knows about the `data-lang-*` attributes and the `lang-toggle` class. This separation is valuable because it allows a future redesign of the button markup without touching the layout, provided the two attribute contracts remain stable.

The only mutable external state is `localStorage['post-lang']`, read by both `BaseLayout.astro` and the runtime scripts. Sharing one canonical key name across the server stream and every client initializer is what makes cross-tab and cross-session persistence reliable.

**Section sources**
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [BaseLayout.astro:120-150](file://src/layouts/BaseLayout.astro#L120-L150)
- [PostLayout.astro:253-308](file://src/layouts/PostLayout.astro#L253-L308)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

## Performance Considerations

- **No per-page JS for initial visibility.** The inline preference script and inline stylesheet establish the first paint state without waiting for fonts, network responses, or hydration. Only the post- and home-specific scripts run afterward to restore saved state and attach listeners.
- **Attribute selectors are cheap at query time**, because the selectors used in initialization are anchored by known attributes. However, `querySelectorAll('[data-lang="en"]')` walks the whole subtree on every page load, so extremely long posts may observe measurable DOM traversal cost on very large documents. Caching the result locally inside the init function already avoids repeated queries within a single initialization call.
- **Runtime mutation is limited.** Only `style.display` on matched nodes changes; no classes, no attribute churn, no reflow-heavy properties. This keeps transitions smooth and avoids layout thrashing.
- **Build-time elimination reduces payload.** Pages without a Serbian companion do not receive either the `<button>` or the SR content container, so there is no hidden-but-present duplicate content to size or position.
- **`astro:page-load` re-registration is safe but slightly redundant on the initial load.** Registering twice ensures SPA routing behaves correctly, but the second registration observes identical selectors. The routines themselves are idempotent because they overwrite existing listeners rather than appending new ones; however, adding more call sites to the same event could multiply listeners. Add guards if further modules begin invoking `initLangToggle()` directly.
- **Inline CSS specificity uses `!important` only where needed.** Rules targeting `.lang-toggle` descendants need explicitness to win over inherited or later-scoped declarations; the generic `data-lang-pref` rules rely on natural cascade order. Avoid expanding `!important` usage beyond the necessary cases when extending the stylesheet.

[No sources needed since this section provides general guidance grounded in the observed implementation patterns.]

## Troubleshooting Guide

### Toggle button is completely missing

Most often this is the expected outcome: `hasTranslation` was `false`, so the guard returned nothing. Investigate in this order:

1. Confirm the slug route resolved an SR key. The fallback assignment `srData ? ... : undefined` leaves `SrContent` undefined when the file path does not terminate in the normalized base plus `.sr.mdx`.
2. Confirm the file naming matches: a post stored as `example.mdx` requires `example.sr.mdx`, not `example-en.sr.mdx` or another variant.
3. Verify `filterSrCompanions` did not drop the route unexpectedly. It keeps the first encountered normalized form, so a misordered glob could suppress one half of the pair at static-path generation time.
4. Finally, confirm `PostLayout.astro` received `SrContent` as a non-empty value, since `hasSr = !!SrContent` converts `null`, `undefined`, empty arrays, and strings equal to `"false"` accordingly.

If the button *should* appear but does not, check that the template branch wrapping `<LanguageToggle hasTranslation={hasSr} />` still receives `hasSr` rather than some local `hasTranslation` variable shadowing it.

### Incorrect preference persists after changing browsers or tabs

The preference key is `post-lang`, stored under the standard `localStorage`. If a previous tab set it to `sr`, the new tab inherits it through `BaseLayout.astro`’s inline head script and both the post script and the home script will apply it. Clear browser storage for the origin to reset, or modify the initialization routines to ignore the saved value under specific domains or user agents. Do not introduce two separate keys such as `post-lang` and a different name in the CSS branch; mismatched keys silently produce inconsistent states between the first paint and the hydration phase.

### CSS specificity collisions make the wrong language visible

Because the layout applies inline style rules that depend on `[data-lang-pref="sr"]`, any later stylesheet rule that unconditionally targets `[data-lang="en"]` or `[data-lang="sr"]` can interfere. Symptoms include an English article still displaying Serbian text after reload, or SR text remaining visible even though no SR companion exists. Diagnosis steps:

- Inspect whether `documentElement.getAttribute('data-lang-pref')` is `null` when it should be `'sr'`.
- Inspect the effective `display` value on the conflicting element.
- Search for selectors that override `.lang-toggle [data-lang="sr"]` or the generic `data-lang-pref` rules.
- If overriding global `data-lang` rules is necessary, scope them more narrowly and avoid blanket `!important` additions.

Remember that `.lang-toggle [data-lang="sr"]` in the layout already scopes the button labels separately from prose content, so accidental global matches usually originate outside that rule.

### CSP blocks the inline script

`BaseLayout.astro` injects an inline `<script is:inline>` that reads `localStorage` and sets an attribute. Sites hosting strict Content Security Policy headers frequently reject arbitrary inline scripts unless the response includes a matching `script-src` token, including the `nonce-...` or hash form used by the framework. If the page still renders but shows incorrect initial language, that inline block is likely blocked. Mitigations:

- Whitelist the nonce generated by your renderer, or
- Hash the exact emitted script body, or
- Move the preference application into a deferred script block that does not block first paint, accepting a brief flash-of-default-state as the trade-off.

Because the client initialization scripts in `PostLayout.astro` and `index.astro` are regular `<script>` blocks rather than `is:inline`, they are subject to the same policy context. Prefer moving all language-preference logic out of inline head blocks into a dedicated deferred script file when CSP becomes non-negotiable.

### Initial language flashes and then changes

This indicates the inline head script applied `data-lang-pref` faster than the browser painted, but the client initialization overwrote the display style afterward. Verify that both branches agree on `post-lang`, that neither clears `data-lang-pref` after setting it, and that the SR-block guard skips preference application when no SR content exists. A common mistake is allowing the post init routine to run even when there is no `data-lang="sr"` content; the explicit early-return path handling `srBlocks.length === 0` prevents this, so adding new selectors should preserve that guard.

### Page reload restores the wrong language

Reload should mirror the latest click. If it does not, check the order of operations inside the click handler: the persisted `post-lang` write must happen, and `document.documentElement.setAttribute('data-lang-pref', 'sr')` or `removeAttribute('data-lang-pref')` must execute in the same flow. The current implementation performs both atomically per click, so divergence usually comes from a caller calling `localStorage.setItem('post-lang', ...)` without updating the root attribute, or vice versa.

**Section sources**
- [BaseLayout.astro:120-150](file://src/layouts/BaseLayout.astro#L120-L150)
- [PostLayout.astro:253-308](file://src/layouts/PostLayout.astro#L253-L308)
- [index.astro:65-127](file://src/pages/index.astro#L65-L127)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [code/[slug].astro:20-41](file://src/pages/code/[slug].astro#L20-L41)

## Conclusion

The runtime language layer is deliberately split between three cooperating concerns. `LanguageToggle.astro` owns only the prop contract and the conditional render guard, guaranteeing that no toggle exists without a Serbian counterpart. `BaseLayout.astro` provides the fastest possible first-paint signal by reading `post-lang` before hydration and applying `data-lang-pref` on `<html>`, while an adjacent inline stylesheet uses attribute selectors to make that attribute the sole determinant of initial visibility. Finally, the identical client initialization in `PostLayout.astro` and `index.astro` preserves the user’s choice, swaps the button’s own labels, updates both `localStorage` and `data-lang-pref`, and re-registers itself on `astro:page-load` for robust navigation.

Together these pieces create a system in which callers only decide one thing: whether the page has a translation. Everything else — markup omission, first-paint correctness, persistence, label swapping, and CSP-compatible initial rendering — follows from well-bounded, testable contracts around `hasTranslation`, `data-toggle-lang`, and the shared `post-lang` preference key.

[No sources needed since this section summarizes without analyzing specific files.]