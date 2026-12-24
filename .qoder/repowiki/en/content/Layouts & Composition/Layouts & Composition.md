# Layouts & Composition

<cite>
**Referenced Files in This Document **
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [StructuredData.astro](file://src/components/StructuredData.astro)
- [LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [code/[slug].astro](file://src/pages/code/[slug].astro)
- [photography/[slug].astro](file://src/pages/photography/[slug].astro)
- [about/index.astro](file://src/pages/about/index.astro)
- [index.astro](file://src/pages/index.astro)
- [posts.ts](file://src/utils/posts.ts)
- [content.config.ts](file://src/content.config.ts)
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
10. [Appendices](#appendices)

## Introduction
This document describes the noni-portfolio layout system in depth. It explains how the master HTML shell is composed, how post-specific rendering layers on top of it, and how metadata, analytics, accessibility, bilingual content, and SEO are wired together. The goal is to make the architecture understandable to both engineers building pages and maintainers customizing global chrome (headers, footers, metadata) without breaking the system.

Key outcomes covered here:
- BaseLayout as a presentational HTML shell handling <head>, navigation, footer, structured data, locale CSS isolation, scroll-based nav styling, and GoatCounter analytics.
- PostLayout as a composition that renders a post header (hero, tags, section metadata), embeds the language toggle, and nests BaseLayout.
- Layout composition rules: PostLayout wraps BaseLayout; components stay presentational; slots and props pass content through.
- Usage patterns for pages importing and nesting layouts.
- Customization points for headers, footers, and global metadata.
- Common issues such as nested-layout prop conflicts or SEO tag duplication across routes.

## Project Structure
At a high level, the site is an Astro app with two reusable layout shells under src/layouts, a small set of presentational components under src/components, page routes under src/pages, and content collections under src/content. The site is configured via astro.config.mjs, which defines the public base URL used for canonical and Open Graph URLs.

```mermaid
graph TB
  subgraph "Pages"
    P1["pages/code/[slug].astro"]
    P2["pages/photography/[slug].astro"]
    P3["pages/about/index.astro"]
    P4["pages/index.astro"]
  end

  subgraph "Layouts"
    L1["layouts/PostLayout.astro"]
    L2["layouts/BaseLayout.astro"]
  end

  subgraph "Components"
    C1["components/StructuredData.astro"]
    C2["components/LanguageToggle.astro"]
  end

  subgraph "Config & Content"
    A1["astro.config.mjs"]
    A2["utils/posts.ts"]
    A3["content.config.ts"]
  end

  P1 --> L1
  P2 --> L1
  P3 --> L2
  P4 --> L2
  L1 --> L2
  L2 --> C1
  L1 --> C2
  P1 --> A2
  P2 --> A2
  L2 --> A1
```

**Diagram sources **
- [BaseLayout.astro:1-120](file://src/layouts/BaseLayout.astro#L1-L120)
- [PostLayout.astro:1-120](file://src/layouts/PostLayout.astro#L1-L120)
- [code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [index.astro:1-80](file://src/pages/index.astro#L1-L80)
- [about/index.astro:1-40](file://src/pages/about/index.astro#L1-L40)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

**Section sources**
- [BaseLayout.astro:1-120](file://src/layouts/BaseLayout.astro#L1-L120)
- [PostLayout.astro:1-120](file://src/layouts/PostLayout.astro#L1-L120)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

## Core Components
The layout system has two primary layers plus two small supporting components:

- BaseLayout.astro: Master HTML shell. Owns the document skeleton (<html>, <head>, <body>), global head meta, canonical/hreflang, Open Graph/Twitter Cards, StructuredData JSON-LD graph injection, locale isolation script/style, navigation bar, main slot container, footer, GoatCounter analytics, and scroll-driven nav state.
- PostLayout.astro: Post-specific renderer. Composes BaseLayout, computes per-post SEO graph (WebPage, BlogPosting, BreadcrumbList), builds a hero image block, displays section/tag/date metadata, toggles language display, and renders section-specific metadata blocks (camera/location for photography & life, tech/repo for code, medium/tools for art). Also hosts lightbox logic and localized body blocks.
- StructuredData.astro: Small presentational component that serializes the passed graph into a single application/ld+json script using schema.org @context and @graph.
- LanguageToggle.astro: Conditional button that shows a SR/EN toggle when translations exist. Visibility is controlled by BaseLayout’s inline style and JS listeners added later.

How they relate at a glance:

```mermaid
classDiagram
  class BaseLayout {
    +title string
    +description string
    +image string
    +type string
    +jsonLd array
    -nav list
    -currentPath string
    -canonicalURL string
    -fullImageURL string
    -baseGraph object[]
    -fullGraph object[]
  }
  class PostLayout {
    +title string
    +date Date
    +excerpt string
    +section enum
    +tags array
    +camera string
    +location string
    +tech array
    +repo string
    +medium string
    +tools array
    +coverImage string
    +SrContent any
    +srExcerpt string
    +srTitle string
    -hasSr boolean
    -sectionLabel map
    -sectionHref map
    -isoDate string
    -blogPostingLd object[]
  }
  class StructuredData {
    +graph object[]
  }
  class LanguageToggle {
    +hasTranslation boolean
  }

  PostLayout --> BaseLayout : "wraps content in"
  BaseLayout --> StructuredData : "injects @graph"
  PostLayout --> LanguageToggle : "renders in header"
```

**Diagram sources **
- [BaseLayout.astro:1-120](file://src/layouts/BaseLayout.astro#L1-L120)
- [PostLayout.astro:1-120](file://src/layouts/PostLayout.astro#L1-L120)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

**Section sources**
- [BaseLayout.astro:1-120](file://src/layouts/BaseLayout.astro#L1-L120)
- [PostLayout.astro:1-120](file://src/layouts/PostLayout.astro#L1-L120)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)

## Architecture Overview
The composition follows a strict nesting pattern: each page imports either BaseLayout directly or PostLayout, which internally composes BaseLayout. PostLayout never re-declares <html>/<head>; it only provides article-level structure and passes SEO fields up to BaseLayout. This keeps a single source of truth for global head metadata while allowing per-page augmentation.

```mermaid
sequenceDiagram
  participant Page as "Route (e.g., /code/:slug)"
  participant PostLayout as "PostLayout.astro"
  participant BaseLayout as "BaseLayout.astro"
  participant SD as "StructuredData.astro"
  participant DOM as "Rendered HTML"

  Page->>PostLayout: Provide title, excerpt, section, tags, metadata...
  PostLayout->>PostLayout: Build blogPostingLd (WebPage, BlogPosting, BreadcrumbList)
  PostLayout->>BaseLayout: Render wrapper with title/description/image/type/jsonLd
  BaseLayout->>BaseLayout: Compute canonicalURL, hreflang, OG/Twitter, baseGraph (WebSite, Person)
  BaseLayout->>SD: Pass merged graph (baseGraph + jsonLd)
  SD-->>DOM: Emit <script type="application/ld+json"> with @context/@graph
  BaseLayout->>DOM: Render head meta, skip link, nav, main slot, footer, analytics
  PostLayout->>DOM: Render hero, header (section/tag/date/toggle), metadata blocks, prose body, tags, lightbox
```

**Diagram sources **
- [PostLayout.astro:1-160](file://src/layouts/PostLayout.astro#L1-L160)
- [BaseLayout.astro:1-160](file://src/layouts/BaseLayout.astro#L1-L160)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

## Detailed Component Analysis

### BaseLayout.astro — Master HTML Shell
Responsibilities:
- Head management: meta description, favicon, web manifest, theme color, Google Fonts preconnect and stylesheet, canonical URL derived from Astro.url.pathname and Astro.site, hreflang alternates for en/sr/x-default pointing to the same canonical URL, Open Graph properties (og:type/url/title/description/image/site_name), Twitter Card properties (card, url, title, description, image), document <title>.
- Structured data: Defines a stable base graph of WebSite and Person entities referencing absolute URLs built from Astro.site. Concatenates any page-provided jsonLd entries into a single @graph emitted via StructuredData.astro.
- Navigation bar: Static list of routes; active link highlighting based on current pathname prefix; includes RSS entry.
- Main content area: Provides a default <slot /> so child layout/page content is injected where appropriate. Additionally exposes a named <slot name="head" /> to inject extra head elements without touching core head logic.
- Footer: Branding, links, location/year.
- Locale CSS isolation: Inline script reads localStorage key 'post-lang' and sets html[data-lang-pref] to "sr" when applicable; accompanying inline style hides [data-lang="en"] and reveals [data-lang="sr"] elements when preference is sr. Toggle button labels are also handled via scoped selectors.
- Scroll handling: Adds/removes a .nav--scrolled class based on scroll direction and threshold, enabling a translucent background after scrolling down past 60px or while scrolling up.
- Accessibility: Skip-to-content link targeting #main-content, semantic landmark structure (nav/main/footer).
- Analytics: Asynchronous GoatCounter count.js injection with a fixed data-goatcounter endpoint.

Head and meta pipeline flow:

```mermaid
flowchart TD
  Start(["Build head"]) --> BaseMeta["Set meta description, favicon,<br/>manifest, theme-color, fonts"]
  BaseMeta --> Canonical["Compute canonicalURL<br/>from pathname + site"]
  Canonical --> Hreflang["Emit hreflang: en, sr, x-default"]
  Hreflang --> OG["Emit Open Graph tags<br/>type/url/title/desc/image/site_name"]
  OG --> TW["Emit Twitter Card tags"]
  TW --> Title["Set <title> from prop"]
  Title --> GraphBase["Create baseGraph:<br/>WebSite + Person"]
  GraphBase --> MergeJsonLd["Merge jsonLd props"]
  MergeJsonLd --> SDScript["Render StructuredData @graph"]
  SDScript --> End(["Head complete"])
```

**Diagram sources **
- [BaseLayout.astro:1-160](file://src/layouts/BaseLayout.astro#L1-L160)

**Section sources**
- [BaseLayout.astro:1-160](file://src/layouts/BaseLayout.astro#L1-L160)
- [BaseLayout.astro:160-351](file://src/layouts/BaseLayout.astro#L160-L351)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

#### JSON-LD Graph Composition (Global vs Per-Page)
- Global entities (defined in BaseLayout):
  - WebSite: Root entity for the whole site with publisher reference to Person, image metadata, and language hint.
  - Person: Primary identity entity (givenName/familyName), external profile links, and shared image reference.
- Per-page entities (passed as jsonLd prop):
  - On posts: PostLayout adds WebPage, BlogPosting, and BreadcrumbList nodes.
  - On home page: index.astro passes a ProfilePage node.
  - On About page: about/index.astro passes an AboutPage node.
- Merging occurs inside BaseLayout by spreading the baseGraph and then appending page-provided nodes. Each page node should use absolute IDs like `${siteBase}/#website` and `${siteBase}/#person` to refer to the global graph nodes consistently.

```mermaid
graph TB
  WS["WebSite (#website)"]
  PERS["Person (#person)"]
  WPAGE["WebPage (per post)"]
  BP["BlogPosting (per post)"]
  BC["BreadcrumbList (per post)"]
  PF["ProfilePage (home)"]
  ABT["AboutPage (/about)"]

  WS --> PERS
  WPAGE --> WS
  BP --> WPAGE
  BP --> PERS
  WPAGE --> BC
  PF --> WS
  PF --> PERS
  ABT --> WS
```

**Diagram sources **
- [BaseLayout.astro:1-120](file://src/layouts/BaseLayout.astro#L1-L120)
- [PostLayout.astro:1-160](file://src/layouts/PostLayout.astro#L1-L160)
- [index.astro:1-60](file://src/pages/index.astro#L1-L60)
- [about/index.astro:1-20](file://src/pages/about/index.astro#L1-L20)

### PostLayout.astro — Post-Specific Renderer
Responsibilities:
- Consumes post metadata (title, date, excerpt, tags) and section identifier among photography/code/life/art.
- Computes canonical postUrl and sectionUrl, and formats ISO dates.
- Emits a per-post JSON-LD graph fragment (WebPage, BlogPosting, BreadcrumbList) passed to BaseLayout’s jsonLd prop.
- Renders optional hero image (if coverImage exists) with a lightbox-ready attribute.
- Builds header meta row with section badge, formatted date, and LanguageToggle. The toggle appears only when Serbian content exists (hasSr true).
- Displays dual-language titles/excerpts by pairing English and Serbian variants and toggling their visibility based on saved preference.
- Conditionally renders section-specific detail blocks:
  - Photography and Life: camera and/or location details.
  - Code: tech stack and repository link (strips GitHub prefix for display text while preserving the target href).
  - Art: medium and tools.
- Wraps Markdown/MDX body in a .prose container tagged with data-lang="en", and optionally renders Serbian content wrapped similarly for dual-language experience.
- Lists tags in a footer that deep-link to the tag route.
- Injects client-side behaviors for language toggle and lightbox; initializes handlers on first load and on Astro view-transition events.

Header and metadata decision flow:

```mermaid
flowchart TD
  Start(["Render header"]) --> HeroCheck{"coverImage?"}
  HeroCheck -->|Yes| Hero["Render .post__hero img"]
  HeroCheck -->|No| MetaRow
  Hero --> MetaRow["Render .post__meta:<br/>section tag, date, LanguageToggle"]
  MetaRow --> Titles["Render EN + optional SR title/excerpt"]
  Titles --> SectionType{"Which section?"}
  SectionType -->|photography or life| CameraLoc["Render Camera/Location if provided"]
  SectionType -->|code| TechRepo["Render Stack/Repo if provided"]
  SectionType -->|art| MediumTools["Render Medium/Tools if provided"]
  CameraLoc --> BodySlot["Render slot in .prose"]
  TechRepo --> BodySlot
  MediumTools --> BodySlot
  BodySlot --> TagsCheck{"Any tags?"}
  TagsCheck -->|Yes| TagsFooter["Render footer tags linking to /tags/:tag"]
  TagsCheck -->|No| End(["End"])
  TagsFooter --> End
```

**Diagram sources **
- [PostLayout.astro:120-300](file://src/layouts/PostLayout.astro#L120-L300)

Usage examples of nested composition:
- Code post page imports PostLayout and passes tech and repo fields alongside generic fields; the page passes rendered <Content /> into PostLayout’s default slot.
- Photography post page follows the same pattern but supplies camera and location fields.
- Non-post pages import BaseLayout directly and provide only head metadata overrides (e.g., title/description) and additional jsonLd nodes (e.g., AboutPage).

**Section sources**
- [PostLayout.astro:1-200](file://src/layouts/PostLayout.astro#L1-L200)
- [PostLayout.astro:201-400](file://src/layouts/PostLayout.astro#L201-L400)
- [code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- [photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [about/index.astro:1-40](file://src/pages/about/index.astro#L1-L40)

### Presentational Components
- LanguageToggle.astro: Purely presentational. Given a boolean hasTranslation prop, it conditionally renders a button carrying data-toggle-lang and two spans labeled SR and EN. Styling and behavior are delegated upward: BaseLayout styles the span states by selector, and PostLayout attaches click handlers and persists preference to localStorage.
- StructuredData.astro: Accepts a graph array and writes a single application/ld+json element containing {"@context":"https://schema.org","@graph": graph}. It deliberately does not include markup beyond the script tag; merging is the caller’s responsibility.

**Section sources**
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

### Conceptual Overview
At a conceptual level, the layout system adheres to separation of concerns:
- Presentation-only components handle UI primitives and leave behavioral wiring to a parent (toggle button, lightbox targets).
- Layouts coordinate cross-cutting responsibilities (SEO, analytics, scroll, i18n display, structural semantics).
- Pages remain thin: they gather data, derive slugs and optional translations, and delegate rendering to the correct layout.

```mermaid
graph LR
  Page["Page Route"]
  PL["PostLayout"]
  BL["BaseLayout"]
  CompA["Presentational Components"]
  Out["Final HTML"]

  Page --> PL
  Page --> BL
  PL --> BL
  PL --> CompA
  BL --> CompA
  BL --> Out
  PL --> Out
```

[No sources needed since this diagram shows conceptual workflow, not actual code structure]

## Dependency Analysis
External dependencies surface through configuration:
- Astro config sets site URL used across canonical links and JSON-LD IDs; sitemap integration ensures generated sitemaps are available; MDX support enables markdown content with syntax highlighting themes.

Internal coupling highlights:
- PostLayout depends on BaseLayout for the outer shell and on LanguageToggle for its header interaction. BaseLayout depends on StructuredData for emitting JSON-LD. Pages depend on utils.posts.filterSrCompanions to avoid duplicating translated companions when generating static paths. Content schemas in content.config.ts define per-section field availability that PostLayout conditionally renders.

```mermaid
graph TB
  CFG["astro.config.mjs<br/>site, integrations"]
  POSTS["utils/posts.ts<br/>filterSrCompanions()"]
  CC["content.config.ts<br/>collection schemas"]
  PL["PostLayout.astro"]
  BL["BaseLayout.astro"]
  SD["StructuredData.astro"]

  PL --> BL
  BL --> SD
  PL --> CFG
  BL --> CFG
  POSTS --> PL
  POSTS --> BL
  CC --> PL
```

**Diagram sources **
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [PostLayout.astro:1-120](file://src/layouts/PostLayout.astro#L1-L120)
- [BaseLayout.astro:1-120](file://src/layouts/BaseLayout.astro#L1-L120)
- [StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Performance Considerations
- External font loading uses preconnect hints for Google domains, reducing connection setup latency; the CSS request itself is deferred behind these hints.
- Script tags use async for third-party GoatCounter loader, preventing render blocking.
- Images in hero/post use object-fit and explicit sizes, and lightbox overlays are hidden until user interaction to minimize initial paint costs.
- Locale switching is purely CSS-driven (via data attributes), avoiding server round trips and minimizing layout thrash during toggles.
- Sitemap generation runs as an Astro integration, keeping build-time overhead minimal.

## Troubleshooting Guide
- Nested-layout prop conflicts: When composing PostLayout over BaseLayout, ensure you do not redefine conflicting props at both levels. Only PostLayout should supply title/description/image/type/jsonLd relevant to the article; BaseLayout expects those props and merges them with defaults. Avoid passing both wrappers’ props inconsistently.
- SEO tags duplicating across routes: BaseLayout always emits canonical and hreflang based on Astro.url.pathname and Astro.site. If a custom canonical is needed, rely on the page’s props rather than injecting duplicate <link rel="canonical">. Similarly, keep jsonLd arrays unique per page by composing from baseGraph in BaseLayout and per-page entities in the caller.
- Language toggle not switching: Confirm that both English and Serbian blocks carry data-lang attributes and that Serbian content is actually provided (hasSr). Without Serbian variants, the toggle intentionally hides itself and clears the stored preference.
- Lightbox not opening: Verify that images have data-lightbox="true" (for hero) or are inside the .prose container (for body). Also confirm the overlay, close button, and image placeholders exist in the DOM, and that client scripts initialize on both initial load and astro:page-load events.
- Missing section metadata: Fields like camera/location (photography/life), tech/repo (code), medium/tools (art) only render when the corresponding section matches and data is present. Ensure the page passes the correct props according to the collection schema definitions.

**Section sources**
- [BaseLayout.astro:60-160](file://src/layouts/BaseLayout.astro#L60-L160)
- [PostLayout.astro:120-240](file://src/layouts/PostLayout.astro#L120-L240)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Conclusion
The layout system maintains a clear, predictable contract: BaseLayout owns the entire HTML envelope and global concerns (SEO, i18n display, navigation, footer, analytics, JSON-LD emission); PostLayout owns article-level presentation and passes computed SEO fragments back to BaseLayout. Components remain presentational and defer behavior to parents. This yields consistent metadata across routes, straightforward customization points for headers/footers and global graph nodes, and minimal duplication by design. Adhering to the composition rules keeps future changes localized and safe.

## Appendices

### Usage Patterns (Reference Paths)
- Post page wrapping PostLayout (code): [code/[slug].astro:1-41](file://src/pages/code/[slug].astro#L1-L41)
- Post page wrapping PostLayout (photography): [photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- Non-post page wrapping BaseLayout directly: [about/index.astro:1-40](file://src/pages/about/index.astro#L1-L40)
- Home page composition and homepage JSON-LD: [index.astro:1-100](file://src/pages/index.astro#L1-L100)
- Shared path filtering helper: [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)
- Collection schemas defining allowed metadata fields: [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- Site configuration affecting canonical/OG URLs and sitemap: [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)