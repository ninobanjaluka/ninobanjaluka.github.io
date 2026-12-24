# Dynamic [slug] Detail Routes

<cite>
**Referenced Files in This Document**
- [content.config.ts](file://src/content.config.ts)
- [posts.ts](file://src/utils/posts.ts)
- [photography/[slug].astro](file://src/pages/photography/[slug].astro)
- [life/[slug].astro](file://src/pages/life/[slug].astro)
- [code/[slug].astro](file://src/pages/code/[slug].astro)
- [art/[slug].astro](file://src/pages/art/[slug].astro)
- [PostLayout.astro](file://src/layouts/PostLayout.astro)
- [LanguageToggle.astro](file://src/components/LanguageToggle.astro)
- [photography/index.astro](file://src/pages/photography/index.astro)
- [life/index.astro](file://src/pages/life/index.astro)
- [code/index.astro](file://src/pages/code/index.astro)
- [art/index.astro](file://src/pages/art/index.astro)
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

This document explains the dynamic `[slug]` detail route pattern used across all four content sections (photography, code, life, art) in this Astro portfolio site. The system creates static pages for each blog post while supporting bilingual content through eager-loaded Serbian translations and shared layout components.

The pattern centers around three key mechanisms:
- **getStaticPaths() export contract**: Generates route objects from collection data
- **Eager translation loading**: Pre-loads `.sr.mdx` files using `import.meta.glob`
- **Shared PostLayout composition**: Renders consistent layouts with section-specific metadata

## Project Structure

```mermaid
graph TB
    subgraph "Content Collections"
        P[Photography Content]
        C[Code Content]
        L[Life Content]
        A[Art Content]
    end
    
    subgraph "Route Handlers"
        PS[photography/[slug].astro]
        CS[code/[slug].astro]
        LS[life/[slug].astro]
        AS[art/[slug].astro]
    end
    
    subgraph "Utilities & Layouts"
        U[filterSrCompanions]
        PL[PostLayout.astro]
        LT[LanguageToggle.astro]
    end
    
    P --> PS
    C --> CS
    L --> LS
    A --> AS
    
    PS --> U
    CS --> U
    LS --> U
    AS --> U
    
    PS --> PL
    CS --> PL
    LS --> PL
    AS --> PL
    
    PL --> LT
```

**Diagram sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

**Section sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)

## Core Components

### getStaticPaths Export Contract

Every `[slug].astro` file exports a `getStaticPaths()` function that Astro calls during build time. This function must return an array of objects, each containing:

- **params**: An object with `{ slug }` property derived from `post.id`
- **props**: An object containing the complete `post` entry for rendering

The implementation follows a consistent pattern across all four sections:

1. **Collection retrieval**: Call `getCollection(sectionName, ({data}) => !data.draft)` to fetch published posts only
2. **Duplicate filtering**: Pass results through `filterSrCompanions()` to remove `.sr` entries that would create duplicate routes
3. **Route mapping**: Transform each post into a route record with URL parameters and props

### Slug Mapping Strategy

The system uses `post.id` directly as the URL slug parameter. For example:
- Post file: `summer-2026.mdx` → Post ID: `summer-2026` → URL: `/photography/summer-2026`
- Post file: `breathwork-app.mdx` → Post ID: `breathwork-app` → URL: `/code/breathwork-app`

**Important distinction**: 
- **URL slugs** (`post.id`): Used for routing and page addresses
- **Display titles** (`post.data.title`): Used in headings and card displays

### Eager Translation Loading

Each route handler pre-loads corresponding Serbian translations using `import.meta.glob` with eager option:

```typescript
const srModules = import.meta.glob("../../content/section/*.sr.mdx", { eager: true });
```

This approach ensures translations are available at build time without runtime filesystem access, which is essential for static site generation.

**Section sources**
- [photography/[slug].astro:7-13](file://src/pages/photography/[slug].astro#L7-L13)
- [posts.ts:1-11](file://src/utils/posts.ts#L1-L11)

## Architecture Overview

```mermaid
sequenceDiagram
    participant Build as Astro Build
    participant Handler as [slug].astro
    participant Utils as filterSrCompanions
    participant Layout as PostLayout
    
    Build->>Handler: getStaticPaths()
    Handler->>Build: getCollection()
    Build-->>Handler: Collection entries
    Handler->>Utils: filterSrCompanions(posts)
    Utils-->>Handler: Filtered posts
    Handler->>Handler: Map to route objects
    Handler-->>Build: Route definitions
    
    Note over Build: Static generation phase
    
    Build->>Handler: Render with params
    Handler->>Handler: Load eager translations
    Handler->>Layout: Render PostLayout
    Layout-->>Build: Final HTML
```

**Diagram sources**
- [photography/[slug].astro:9-26](file://src/pages/photography/[slug].astro#L9-L26)
- [PostLayout.astro:1-50](file://src/layouts/PostLayout.astro#L1-L50)

## Detailed Component Analysis

### Photography Route Implementation

The photography route demonstrates the complete pattern including Props interface typing and collection entry handling:

#### Route Generation Logic
- Fetches published photography posts using draft filter
- Filters out `.sr` duplicates to prevent double routes
- Maps posts to route objects with proper URL parameters
- Eagerly loads all `.sr.mdx` translations from the photography content directory

#### Props Interface Definition
The `Props` interface in PostLayout enforces strict typing for:
- **Required fields**: title, date, excerpt, section
- **Section-specific optional fields**: camera/location for photography and life, tech/repo for code, medium/tools for art
- **Bilingual support**: SrContent component, srExcerpt, srTitle for translation variants

#### Metadata Block Composition
PostLayout conditionally renders section-specific metadata:
- **Photography/Life**: Camera equipment and location details
- **Code**: Technology stack and repository links  
- **Art**: Medium type and tools used

#### Translation Handling
The layout detects translations through `hasSr` boolean (derived from `SrContent` existence) and conditionally renders the language toggle button. When translations exist, both English and Serbian content blocks are included in the HTML with appropriate `data-lang` attributes for client-side switching.

**Section sources**
- [photography/[slug].astro:1-41](file://src/pages/photography/[slug].astro#L1-L41)
- [PostLayout.astro:5-20](file://src/layouts/PostLayout.astro#L5-L20)
- [PostLayout.astro:130-165](file://src/layouts/PostLayout.astro#L130-L165)

### Language Toggle Integration

The LanguageToggle component provides conditional UI controls:

```typescript
interface Props {
  hasTranslation: boolean;
}
```

The component renders a button only when `hasTranslation` is true, toggling between English and Serbian labels. Client-side JavaScript manages the actual content switching by manipulating display styles and persisting preferences in localStorage.

**Section sources**
- [LanguageToggle.astro:1-14](file://src/components/LanguageToggle.astro#L1-L14)
- [PostLayout.astro:165-175](file://src/layouts/PostLayout.astro#L165-L175)

### Consistent Filtering Across Views

All four section list views (`index.astro`) apply the same `filterSrCompanions()` function to ensure consistency between list and detail pages:

- **List pages**: Filter before sorting and rendering PostCards
- **Detail pages**: Filter before generating route definitions
- **Sort logic**: Pinned posts first, then by date descending

This prevents users from seeing duplicate entries or broken links to non-existent `.sr` routes.

**Section sources**
- [photography/index.astro:7-10](file://src/pages/photography/index.astro#L7-L10)
- [life/index.astro:7-10](file://src/pages/life/index.astro#L7-L10)
- [code/index.astro:7-10](file://src/pages/code/index.astro#L7-L10)
- [art/index.astro:7-10](file://src/pages/art/index.astro#L7-L10)

## Dependency Analysis

```mermaid
graph LR
    subgraph "Astro Framework"
        AF[Astro Core]
        AC[astro:content]
        AG[import.meta.glob]
    end
    
    subgraph "Content Layer"
        CC[content.config.ts]
        CF[Content Files]
        SR[SR Translations]
    end
    
    subgraph "Route Layer"
        RH[Route Handlers]
        PF[Filter Utility]
    end
    
    subgraph "Layout Layer"
        PL[PostLayout]
        BL[BaseLayout]
        LT[LanguageToggle]
    end
    
    AC --> RH
    AG --> RH
    CC --> AC
    CF --> RH
    SR --> AG
    PF --> RH
    RH --> PL
    PL --> BL
    PL --> LT
```

**Diagram sources**
- [content.config.ts:1-10](file://src/content.config.ts#L1-L10)
- [photography/[slug].astro:2-5](file://src/pages/photography/[slug].astro#L2-L5)
- [PostLayout.astro:2-3](file://src/layouts/PostLayout.astro#L2-L3)

## Performance Considerations

### Build-Time Optimizations

1. **Eager Loading Strategy**: Using `import.meta.glob` with `eager: true` ensures all translations are bundled at build time, eliminating runtime filesystem operations that would break static generation.

2. **Selective Translation Rendering**: Only includes Serbian content blocks when translations actually exist, reducing DOM size and initial load weight for single-language posts.

3. **Consistent Data Flow**: The same `filterSrCompanions()` utility prevents redundant route generation and maintains consistent data shapes across list and detail views.

### Runtime Performance

1. **Client-Side Switching**: Language toggle operates entirely client-side, avoiding page reloads and providing instant feedback.

2. **CSS-Based Visibility**: Uses inline style manipulation rather than class-based CSS for optimal performance in language switching scenarios.

3. **Event Delegation**: Single event listener per page handles all toggle interactions efficiently.

## Troubleshooting Guide

### Common Issues and Solutions

#### Blank Detail Pages
**Symptoms**: Generated pages exist but show no content or fail to render.

**Root Causes**:
1. **Slug casing mismatch**: File names must exactly match expected slug format (lowercase, hyphenated)
2. **Missing eager-loaded translations**: `.sr.mdx` files not in expected glob pattern locations
3. **Collection configuration issues**: Missing schema definitions or loader misconfigurations

**Solutions**:
- Verify file naming conventions match `post.id` expectations
- Ensure `.sr.mdx` files exist alongside their English counterparts
- Validate `content.config.ts` collection definitions

#### Stale Builds After Collection Changes
**Symptoms**: Updated content doesn't appear in generated site.

**Root Causes**:
1. **Cache persistence**: Local development cache holding old build artifacts
2. **Git ignore patterns**: Content directories accidentally excluded from version control
3. **Build script issues**: Incomplete rebuild process after content modifications

**Solutions**:
- Clear local cache directories (`.astro`, `dist`)
- Verify all content files are tracked in git
- Use fresh build commands instead of incremental builds

#### Duplicate Route Errors
**Symptoms**: Build fails with duplicate path warnings.

**Root Causes**:
1. **Missing filterSrCompanions() call**: Both `.mdx` and `.sr.mdx` generating identical routes
2. **Inconsistent filtering**: Different filter logic between list and detail views

**Solutions**:
- Ensure all route handlers use `filterSrCompanions()` consistently
- Apply same filtering logic in both index and `[slug]` files

**Section sources**
- [posts.ts:3-10](file://src/utils/posts.ts#L3-L10)
- [content.config.ts:12-49](file://src/content.config.ts#L12-L49)

## Conclusion

The dynamic `[slug]` detail route pattern provides a robust, scalable foundation for managing multilingual content across multiple collections. By combining Astro's static generation capabilities with strategic eager loading and consistent filtering utilities, the system delivers fast, accessible pages while maintaining clean separation between routing logic, content management, and presentation layers.

Key architectural decisions—such as deriving slugs from file IDs, eager-loading translations, and enforcing consistent data flow through shared utilities—ensure maintainability and predictable behavior as content grows. The pattern demonstrates effective integration of static site generation principles with modern web framework features like import-time module resolution and TypeScript-enforced contracts.

For developers extending this system, the established patterns provide clear guidance: follow the existing implementation templates, maintain consistent filtering across views, and leverage the established Props interfaces to ensure type safety throughout the application.