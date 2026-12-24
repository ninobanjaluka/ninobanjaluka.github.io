# Environment Variables, Permissions & Site Configuration

<cite>
**Referenced Files in This Document**
- [astro.config.mjs](file://astro.config.mjs)
- [package.json](file://package.json)
- [.npmrc](file://.npmrc)
- [.github/workflows/deploy.yml](file://.github/workflows/deploy.yml)
- [.github/workflows/pr-check.yml](file://.github/workflows/pr-check.yml)
- [src/pages/rss.xml.js](file://src/pages/rss.xml.js)
- [src/layouts/BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [src/components/StructuredData.astro](file://src/components/StructuredData.astro)
- [public/robots.txt](file://public/robots.txt)
- [src/utils/posts.ts](file://src/utils/posts.ts)
- [README.md](file://README.md)
</cite>

## Table of Contents
1. Introduction
2. Project Structure Overview
3. The `site` Constant and URL Resolution
4. Node.js Runtime Setup
5. `.npmrc` Effect on Deterministic Installs
6. GitHub Repository-Level Settings for Pages Deployment
7. Build-Time Constants vs. Remote-Only Integrations
8. Performance Considerations
9. Post-Deployment Verification Checklist
10. Troubleshooting Guide
11. Conclusion

## Introduction
This document explains how noni-portfolio is configured at runtime and environment levels for building and deploying a static site with Astro. It focuses on:
- The site constant in astro.config.mjs (base URL, trailing slash behavior, integrations including mdx and sitemap, and Shiki theme settings).
- How that setting determines canonical URLs, Open Graph URLs, and RSS feed origins.
- Node.js versions used by both GitHub Actions workflows.
- The effect of .npmrc on deterministic installs.
- Required GitHub repository-level settings for Pages deployment and the permissions consumed by deploy.yml.
- The distinction between build-time constants and remote-only integrations.
- Performance considerations for CI builds.
- A checklist for verifying correctness after deployment and guidance for common issues.

## Project Structure Overview
At a high level, this repository is a static site generator using Astro 7. Key pieces that govern configuration and deployment are:
- astro.config.mjs: defines base URL (site), trailing slash behavior, integrations (mdx, sitemap), and markdown syntax highlighting via Shiki.
- package.json: scripts for dev/build and dependency versions; Node version is set in workflows instead of engines here.
- .npmrc: install-time preferences applied to npm ci during CI runs.
- .github/workflows/deploy.yml and pr-check.yml: CI/CD entry points.
- src/pages/rss.xml.js: generates an RSS endpoint relying on the context.site from Astro’s config.
- src/layouts/BaseLayout.astro: emits canonical, Open Graph, Twitter, hreflang, robots hints, JSON-LD, and GoatCounter integration.
- public/robots.txt: points crawlers to the generated sitemap index.

```mermaid
graph TB
    subgraph "Astro Config"
        AC["astro.config.mjs"]
    end
    subgraph "Pages & Endpoints"
        RSS["src/pages/rss.xml.js"]
        Base["src/layouts/BaseLayout.astro"]
    end
    subgraph "CI/CD"
        WDeploy[".github/workflows/deploy.yml"]
        WPrc[".github/workflows/pr-check.yml"]
        NPMRC[".npmrc"]
    end
    subgraph "Public Assets"
        Robots["public/robots.txt"]
    end

    AC --> RSS
    AC --> Base
    AC --> Robots
    WPrc --> NPMRC
    WDeploy --> NPMRC
```

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [package.json:1-21](file://package.json#L1-L21)
- [.npmrc:1-1](file://.npmrc#L1-L1)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [public/robots.txt:1-4](file://public/robots.txt#L1-L4)

## The `site` Constant and URL Resolution
The site constant sets the absolute origin used across the generated site. When combined with Astro’s path handling and routing:
- Canonical URLs are built per page by combining the site origin with each page’s pathname.
- Open Graph URLs use the same canonical URL for og:url and twitter:url.
- The RSS feed reads context.site and uses it to resolve item links as absolute URLs when needed.
- Trailing slash behavior enforces consistent route shape across all pages.
- Integrations enable MDX content support and automatic sitemap generation.
- Markdown code blocks use a specific Shiki theme and wrapping.

```mermaid
flowchart TD
    Start(["Build Entry"]) --> ReadSite["Read site from astro.config.mjs"]
    ReadSite --> Routes["Resolve page paths"]
    Routes --> Canon["Compute canonical URL per page"]
    Canon --> OG["Emit og:url / twitter:url from canonical"]
    Canon --> RSSGen["RSS uses context.site to emit feeds"]
    ReadSite --> Trailing["Apply trailingSlash policy"]
    ReadSite --> Integ["Enable integrations: mdx + sitemap"]
    ReadSite --> Shiki["Set Shiki theme and wrap"]
    Trailing --> Out(["Static Output"])
    Integ --> Out
    Shiki --> Out
    OG --> Out
    RSSGen --> Out
```

Key outcomes of configuring the site constant:
- Deterministic canonical links and shared Open Graph metadata across locales.
- Consistent RSS entries regardless of which collection generates them.
- Predictable sitemap outputs for search engines.

**Diagram sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [public/robots.txt:1-4](file://public/robots.txt#L1-L4)

## Node.js Runtime Setup
Both workflows set up Node.js before installing dependencies and building:
- Node version is pinned identically across deploy and PR check.
- The setup step enables npm cache to speed up installs.
- Dependency installation runs with an exact lockstep approach and legacy peer deps flag.

```mermaid
sequenceDiagram
    participant GH as "GitHub Actions"
    participant Setup as "Setup Node (v22)"
    participant Cache as "npm cache"
    participant NpmCi as "npm ci --legacy-peer-deps"
    participant Build as "npm run build"

    GH->>Setup: Checkout repo
    GH->>Setup: actions/setup-node@v4 (node-version=22, cache=npm)
    Setup-->>Cache: Restore/Store node_modules cache
    GH->>NpmCi: Execute deterministic install
    NpmCi-->>GH: node_modules populated
    GH->>Build: Execute static site build
```

Practical implications:
- Same Node version in CI prevents subtle differences in tooling behavior.
- Caching reduces job duration on repeat builds.
- Using the lockfile-based installer ensures reproducibility across machines.

**Diagram sources**
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)

**Section sources**
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)

## `.npmrc` Effect on Deterministic Installs
The project’s .npmrc influences how npm resolves dependencies, especially around peer dependency compatibility. During CI, this preference is combined with the deterministic install command and explicit flags to ensure stable behavior across runs.

- In the repository, .npmrc contains a single setting related to peer dependencies resolution.
- Both workflows invoke the deterministic installer command with the matching flag to guarantee the same resolution rules as .npmrc indicates.
- There is no additional .npmrc key present for engine enforcement or custom cache directories in this repository snapshot.

Impact summary:
- Ensures predictable installs even if transitive packages declare slightly different peer ranges.
- Works alongside the committed lockfile to produce bit-for-bit equivalent dependency trees on every CI run.

**Section sources**
- [.npmrc:1-1](file://.npmrc#L1-L1)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)

## GitHub Repository-Level Settings for Pages Deployment
To successfully deploy with the provided workflow, configure these settings at the repository level:
- Enable GitHub Pages with “Source: GitHub Actions” (required for the deploy-pages action).
- Ensure the main branch is protected or default as appropriate; the workflow triggers only on pushes to main.
- Verify the workflow can upload artifacts to dist and deploy them as Pages content.
- Confirm the repository’s permissions allow:
  - pages: write for publishing to Pages
  - id-token: write for OIDC used by Pages deployment steps
  - contents: read for checkout access

The workflow explicitly requests these permissions so CI can authenticate the deployment without manual secrets:

```mermaid
flowchart LR
    Dev["Push to main"] --> WF["deploy.yml starts"]
    WF --> Checkouts["Checkout with contents:read"]
    WF --> SetupNode["Setup Node v22 + npm cache"]
    WF --> Install["npm ci --legacy-peer-deps"]
    WF --> Build["npm run build"]
    WF --> Artifact["Upload dist artifact"]
    WF --> Deploy["actions/deploy-pages@v4<br/>permissions: pages:write, id-token:write"]
    Deploy --> Live["Published to GitHub Pages"]
```

Repository notes for forks:
- After forking, re-grant pages and id-token permissions explicitly if inherited defaults differ.
- Make sure the GitHub Pages source selection aligns with “GitHub Actions” rather than a branch/folder strategy to match deploy-pages usage.
- If moving to a subpath under a user/org site, adjust the site constant accordingly and rebuild so all canonical/OG/RSS URLs remain valid.

**Diagram sources**
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)

**Section sources**
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)

## Build-Time Constants vs. Remote-Only Integrations
Two categories exist in this setup:

- Build-time constants and committed resources (no secrets needed):
  - The site constant, trailing slash behavior, integrations list, and Shiki options are defined and committed.
  - Public assets such as manifest.json and robots.txt are included from public/.
  - Fonts and analytics are referenced from external CDNs but require no server-side keys at build time.

- Remote-only integrations loaded at runtime:
  - Google Fonts stylesheet and preconnect directives are embedded in the HTML head and fetched by browsers at runtime.
  - GoatCounter script is injected inline and fetches its tracker from gc.zgo.at/count.js at runtime.

```mermaid
graph TB
    Build["Build-time (static output)"] --> Constants["site, trailing slash,<br/>integrations, Shiki"]
    Build --> CommittedAssets["public assets,<br/>layouts, routes"]
    Runtime["Runtime (browser)"] --> Fonts["Google Fonts CSS<br/>preconnect + stylesheet"]
    Runtime --> Analytics["GoatCounter script<br/>from gc.zgo.at/count.js"]
```

What this means operationally:
- CI builds never need environment variables for these integrations.
- Any change affecting canonical or OG URLs requires editing the site constant or layout templates and rebuilding.

**Diagram sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)

## Performance Considerations
Recommended practices for fast, reliable builds:
- Keep npm cache enabled in CI (already configured) to avoid reinstall overhead.
- Use the deterministic installer over the looser installer to prevent drift and unnecessary network fetches.
- Prune unnecessary dev dependencies if the build can succeed without extras; however, the current development dependency set is minimal and focused on formatting.
- Pin tooling via lockfiles; commit the lockfile consistently.
- Avoid adding large client libraries unless required by features.

Why prefer the deterministic installer in CI:
- It fails fast when the lockfile is out of sync, preventing inconsistent environments.
- It installs exactly what’s locked, minimizing download time and reducing flaky resolutions.
- Combined with caching, it significantly shortens build times on subsequent runs.

Operational tips:
- Validate local Node version matches CI (version 22) to catch early incompatibilities.
- Keep .npmrc aligned with CI command flags so local and CI behaviors converge.

**Section sources**
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [.npmrc:1-1](file://.npmrc#L1-L1)
- [package.json:1-21](file://package.json#L1-L21)

## Post-Deployment Verification Checklist
Use this checklist after deploying to ensure everything behaves correctly:
- Canonical links
  - Each page includes a <link rel="canonical"> pointing to the correct absolute URL based on the site constant.
- Open Graph images
  - og:image and twitter:image resolve to fully qualified URLs (absolute URLs).
- Hreflang tags
  - Alternate link elements include correct hreflang values for English and Serbian, plus x-default.
- Sitemap accessibility
  - A sitemap-index file exists and is reachable; robots.txt references it correctly.
- RSS feed endpoint
  - The /rss.xml endpoint returns valid XML with expected items and proper absolute links where applicable.
- Social previews
  - Validate title, description, image, and type in Open Graph and Twitter cards.
- Structured data
  - JSON-LD graph validates (person + website), image objects include proper dimensions.
- Language toggle persistence
  - Client-side language preference applies to visible content as intended.

```mermaid
sequenceDiagram
    participant User as "Visitor"
    participant Page as "Generated Page"
    participant Checks as "Verification Steps"

    User->>Page: Load page
    Page-->>Checks: Expose canonical + OG + hreflang
    Checks->>Page: Validate absolute URLs
    Page-->>Checks: Expose structured data (JSON-LD)
    Checks->>Page: Parse and validate JSON-LD
    Page-->>Checks: Expose /rss.xml link in UI
    Checks->>Page: Fetch /rss.xml and verify content
```

[No sources needed since this diagram shows conceptual verification flow]

**Section sources**
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)
- [src/components/StructuredData.astro:1-11](file://src/components/StructuredData.astro#L1-L11)
- [src/pages/rss.xml.js:1-30](file://src/pages/rss.xml.js#L1-L30)
- [public/robots.txt:1-4](file://public/robots.txt#L1-L4)

## Troubleshooting Guide
Common problems and their remedies:

- Incorrect base causing 404s on subfolder deployments
  - Symptom: Links resolve incorrectly under a nested base path; canonical/OG/RSS point to wrong origins.
  - Fix: Update the site constant to reflect the correct origin/path and rebuild; confirm internal links and generated endpoints use the new base consistently.

- Cache invalidation when upgrading Astro versions
  - Symptom: Stale or failed builds after major framework updates; inconsistent rendering.
  - Fix: Bump lockfile, clear CI npm cache, and re-run builds locally with the same Node version to replicate cleanly.

- Missing pages deploy permissions after forking
  - Symptom: deploy-pages step fails authentication despite workflow requesting the right scopes.
  - Fix: Recheck repository permissions (pages: write, id-token: write) and re-enable Pages to “GitHub Actions” source.

- Peer dependency warnings during install
  - Symptom: Installation errors due to strict peer resolution.
  - Fix: Ensure both local and CI use the deterministic installer with legacy peer deps aligned to .npmrc.

- Google Fonts failing to load
  - Symptom: Visual regressions or blocked content due to network restrictions.
  - Fix: Consider self-hosting fonts or provide fallbacks; preconnect directives should remain to optimize latency.

- GoatCounter not tracking
  - Symptom: No analytics events recorded.
  - Fix: Verify the count.js script loads and that the tracking endpoint matches your GoatCounter account; no secrets are required—just the correct script URL.

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [src/layouts/BaseLayout.astro:1-200](file://src/layouts/BaseLayout.astro#L1-L200)

## Conclusion
By keeping the site constant explicit and committing all necessary configuration, noni-portfolio remains simple to build and deploy with GitHub Actions. The workflows pin the Node.js runtime and leverage npm caching plus deterministic installs to keep builds fast and reproducible. The Pages deployment relies on standard repository permissions declared in the workflow and requires no custom secrets at build time. Following the verification checklist will help you confirm canonical URLs, social metadata, sitemap exposure, and RSS functionality after each deploy, while the troubleshooting guide addresses common pitfalls around base paths, permission gaps, and framework upgrades.