# Deployment & CI/CD Pipeline

<cite>
**Referenced Files in This Document**
- [deploy.yml](file://.github/workflows/deploy.yml)
- [pr-check.yml](file://.github/workflows/pr-check.yml)
- [astro.config.mjs](file://astro.config.mjs)
- [package.json](file://package.json)
- [.npmrc](file://.npmrc)
- [content.config.ts](file://src/content.config.ts)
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

This repository uses GitHub Actions to build and publish a static portfolio site to GitHub Pages. The production deployment runs when changes reach the `main` branch or are manually requested, while pull requests against `main` receive an automatic pre-merge validation build.

The pipeline is intentionally minimal:

- A checkout step obtains the repository.
- A Node 22 environment installs dependencies with a frozen lockfile.
- Astro produces a static site under `dist/`.
- The production workflow uploads `dist/`, creates a Pages artifact, and publishes through the official GitHub Pages deploy action.

Configuration that aligns the deployed origin is provided by the Astro site constant and the content collection schemas that determine which MDX files succeed during build.

**Section sources**
- [deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [package.json:1-21](file://package.json#L1-L21)
- [README.md:1-36](file://README.md#L1-L36)

## Project Structure

The deployment-related structure consists of three configuration layers:

| Layer | File | Responsibility |
|---|---|---|
| Workflows | `.github/workflows/deploy.yml` | Production triggers, permissions, build, upload, and Pages deployment |
| Workflows | `.github/workflows/pr-check.yml` | Pull-request trigger and dependency validation |
| Build configuration | `astro.config.mjs`, `package.json`, `.npmrc` | Site origin, scripts, and npm resolution behavior |
| Content model | `src/content.config.ts` | Frontmatter schema used by Astro's build validation |

```mermaid
graph TB
  subgraph "Source Control"
    MainBranch["main"]
    PRs["Pull Requests"]
  end

  subgraph "GitHub Actions"
    DeployWorkflow["Deploy Workflow"]
    PRWorkflow["PR Check Workflow"]
  end

  subgraph "Astro Build"
    NodeEnv["Node 22"]
    NpmCI["npm ci"]
    AstroBuild["astro build"]
    DistDir["dist/"]
  end

  subgraph "GitHub Pages"
    Artifact["Pages Artifact"]
    PublishedSite["Published Site Origin"]
  end

  MainBranch --> DeployWorkflow
  PRs --> PRWorkflow
  DeployWorkflow --> NodeEnv
  PRWorkflow --> NodeEnv
  NodeEnv --> NpmCI
  NpmCI --> AstroBuild
  AstroBuild --> DistDir
  DistDir --> Artifact
  Artifact --> PublishedSite
```

**Diagram sources**
- [deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [package.json:1-21](file://package.json#L1-L21)

**Section sources**
- [deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [package.json:1-21](file://package.json#L1-L21)

## Core Components

### Production Deployment Workflow

The production workflow defines the complete release surface:

- **Trigger**: `push` on `main` and manual `workflow_dispatch`.
- **Permissions**: repository contents read, Pages write, and OIDC token write for deployments.
- **Concurrency**: grouped by `pages` with progress cancellation disabled, so concurrent pushes do not cancel an ongoing Pages publish.
- **Build job**: checks out code, installs Node 22 with npm cache, runs `npm ci`, builds the site, and uploads `dist/`.
- **Deploy job**: depends on the build job and uses the official Pages deploy action with an explicit GitHub Pages environment reference.

The workflow explicitly pins Node 22, which keeps CI reproducible across time.

**Section sources**
- [deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)

### Pull Request Validation Workflow

The pull request workflow provides a faster safety check before merge:

- **Trigger**: any pull request targeting `main`.
- **Job**: identical Node and npm setup as the production workflow.
- **Validation**: install dependencies and run the same build command.

Because the PR workflow does not use the Pages deployment steps, it validates only compilation, asset discovery, routing, and frontmatter parsing. It intentionally avoids publishing state, leaving production deployment strictly to the protected `main` branch workflow.

**Section sources**
- [pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)

### Node Version Management and Caching

Both workflows use the same Action configuration:

| Setting | Value | Effect |
|---|---|---|
| Action | `actions/setup-node@v4` | Establishes a deterministic Node version |
| Node version | `22` | Uses the current stable Long Term Support path for this project |
| Cache key | `npm` | Caches the npm registry index and package download artifacts |
| Resolution | `npm ci --legacy-peer-deps` | Honors `package-lock.json` while accepting permissive peer resolution |
| Runtime flag | `.npmrc legacy-peer-deps=true` | Enforces peer-resolution behavior consistently across environments |

The npm cache improves repeat builds, but it does not replace lockfile-driven deterministic installation. For full reproducibility, changes to `package.json` should be committed together with `package-lock.json`.

**Section sources**
- [deploy.yml:19-29](file://.github/workflows/deploy.yml#L19-L29)
- [pr-check.yml:13-22](file://.github/workflows/pr-check.yml#L13-L22)
- [package.json:1-21](file://package.json#L1-L21)
- [.npmrc:1-1](file://.npmrc#L1-L1)

### Environment Permissions

The production workflow declares these permissions:

| Permission | Purpose |
|---|---|
| `contents: read` | Reads repository source, workflows, and locks during checkout |
| `pages: write` | Allows creation and management of Pages resources |
| `id-token: write` | Grants an OIDC token used by the official Pages deploy action |

These declarations are evaluated alongside GitHub’s Pages environment. The deploy job references the `github-pages` environment; if that environment is required or misconfigured, the deployment step will fail even when all other steps succeed.

**Section sources**
- [deploy.yml:5-17](file://.github/workflows/deploy.yml#L5-L17)
- [deploy.yml:36-50](file://.github/workflows/deploy.yml#L36-L50)

### Site Constant and GitHub Pages Origin

The Astro configuration defines the published origin:

- **Site URL**: configured in the configuration file rather than through runtime flags.
- **Trailing slash behavior**: disabled.
- **Integrations**: MDX and sitemap.
- **Markdown rendering**: Shiki highlighting with a dark theme and wrapping enabled.

The live site referenced in documentation resolves at a GitHub Pages origin. If the base path changes to a subpath instead of `/`, the static URLs produced by the build must still resolve from the actual deployment root. Otherwise generated links, RSS entries, and sitemaps can point to incorrect locations.

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [README.md:19-24](file://README.md#L19-L24)

### Content Schema Validation During Build

Astro loads four collections—photography, code, life, and art—using glob loaders and Zod schemas. Every MDX or Markdown file matched by those patterns is validated when Astro builds. Common validation failures include:

| Rule category | Example rule | Typical failure |
|---|---|---|
| Required fields | Title, date, excerpt | Missing or invalid field causes build failure |
| Date coercion | Date string conversion | Malformed date values fail coercion |
| Boolean defaults | Draft and pinned fields | Non-boolean values are rejected |
| URL validation | Repository link in code items | Non-URL strings fail URL validation |
| Array constraints | Tags and technology arrays | Non-string elements cause validation errors |
| Optional overrides | Per-collection extensions | Missing expected optional fields do not fail; mismatched types do |

A change that compiles locally may still fail in CI if local caching masks a content file addition or if the locked dependency tree is stricter there. Running the exact production command locally removes much of this ambiguity.

**Section sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [pr-check.yml:14-24](file://.github/workflows/pr-check.yml#L14-L24)

## Architecture Overview

The following diagram shows how branches, workflows, build outputs, and GitHub Pages relate.

```mermaid
flowchart TD
  PushMain["Push to main"]
  ManualDispatch["Manual workflow_dispatch"]
  PullRequest["Pull request to main"]

  DeployStep["Production workflow job"]
  PRStep["PR validation job"]

  Checkout["Checkout repository"]
  SetupNode["Setup Node 22 with npm cache"]
  Install["npm ci with legacy peer deps"]
  Astro["astro build"]
  Dist["dist/ output"]
  Artifact["Upload Pages artifact"]
  DeployPages["Publish through Pages deploy action"]
  PagesUrl["Published GitHub Pages URL"]

  PushMain --> DeployStep
  ManualDispatch --> DeployStep
  PullRequest --> PRStep

  DeployStep --> Checkout
  DeployStep --> SetupNode
  SetupNode --> Install
  Install --> Astro
  Astro --> Dist
  Dist --> Artifact
  Artifact --> DeployPages
  DeployPages --> PagesUrl

  PRStep --> Checkout
  PRStep --> SetupNode
  SetupNode --> Install
  Install --> Astro
```

**Diagram sources**
- [deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)

## Detailed Component Analysis

### Deploy Workflow Lifecycle

The production lifecycle begins with branch push or manual trigger and ends with an immutable Pages deployment tied to the repository’s Pages environment.

```mermaid
sequenceDiagram
  participant Git as "GitHub"
  participant Workflow as "Deploy Workflow"
  participant Runner as "Ubuntu Runner"
  participant NPM as "npm Registry"
  participant Pages as "GitHub Pages"

  Git->>Workflow: Trigger push to main or workflow_dispatch
  Workflow->>Runner: Start ubuntu-latest
  Runner->>Runner: actions/checkout@v4
  Runner->>Runner: actions/setup-node@v4 with Node 22
  Runner->>NPM: Resolve cached npm index
  Runner->>Runner: npm ci --legacy-peer-deps
  Runner->>Runner: npm run build via astro build
  Runner-->>Workflow: dist/ artifact created
  Runner->>Pages: Upload pages artifact
  Workflow->>Pages: Deploy with actions/deploy-pages@v4
  Pages-->>Workflow: Deployment status
  Workflow-->>Git: Publish success or failure notification
```

**Diagram sources**
- [deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [package.json:1-21](file://package.json#L1-L21)

### PR Check Lifecycle

The PR check lifecycle exists to prevent broken merges. It repeats the Node setup and build command but stops before publishing.

```mermaid
sequenceDiagram
  participant Git as "GitHub"
  participant Workflow as "PR Check Workflow"
  participant Runner as "Ubuntu Runner"
  participant NPM as "npm Registry"

  Git->>Workflow: Trigger pull_request to main
  Workflow->>Runner: Start ubuntu-latest
  Runner->>Runner: actions/checkout@v4
  Runner->>Runner: actions/setup-node@v4 with Node 22
  Runner->>NPM: Resolve cached npm index
  Runner->>Runner: npm ci --legacy-peer-deps
  Runner->>Runner: npm run build via astro build
  alt Build succeeds
    Runner-->>Workflow: Validation passes
    Workflow-->>Git: PR status green
  else Build fails
    Runner-->>Workflow: Build error reported
    Workflow-->>Git: PR status red
  end
```

**Diagram sources**
- [pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)

### Content Collection Validation Flow

Astro iterates every content file discovered by its glob loaders. Each item is parsed and validated against the matching collection schema.

```mermaid
flowchart TD
  Start(["Astro content load"])
  PhotoGlob["Load photography globs"]
  CodeGlob["Load code globs"]
  LifeGlob["Load life globs"]
  ArtGlob["Load art globs"]

  BaseSchema["Base frontmatter schema"]
  PhotoSchema["Photography schema"]
  CodeSchema["Code schema"]
  LifeSchema["Life schema"]
  ArtSchema["Art schema"]

  ValidateItem{"Validate current item"}
  Collect["Collect validated item"]
  Error(["Build fails with schema error"])

  Start --> PhotoGlob
  Start --> CodeGlob
  Start --> LifeGlob
  Start --> ArtGlob

  PhotoGlob --> BaseSchema --> PhotoSchema --> ValidateItem
  CodeGlob --> BaseSchema --> CodeSchema --> ValidateItem
  LifeGlob --> BaseSchema --> LifeSchema --> ValidateItem
  ArtGlob --> BaseSchema --> ArtSchema --> ValidateItem

  ValidateItem -->|Valid| Collect
  ValidateItem -->|Invalid| Error
```

**Diagram sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Dependency Analysis

The deployment pipeline depends on both runtime packages and CI services. Understanding this mapping helps distinguish application-level issues from environment-level issues.

```mermaid
graph LR
  SourceFiles["Repository Source"]
  Lockfile["package-lock.json"]
  NpmRC[".npmrc"]
  PackageJSON["package.json"]
  AstroConfig["astro.config.mjs"]
  ContentConfig["src/content.config.ts"]

  NPM["npm Registry"]
  NodeRuntime["Node 22"]
  AstroRuntime["Astro CLI"]
  MDXIntegration["@astrojs/mdx"]
  SitemapIntegration["@astrojs/sitemap"]

  GitHubActions["GitHub Actions"]
  PagesAPI["GitHub Pages API"]

  SourceFiles --> Lockfile
  SourceFiles --> PackageJSON
  SourceFiles --> NpmRC
  SourceFiles --> AstroConfig
  SourceFiles --> ContentConfig

  Lockfile --> NPM
  PackageJSON --> NPM
  NpmRC --> NPM
  NPM --> NodeRuntime
  NodeRuntime --> AstroRuntime
  AstroRuntime --> MDXIntegration
  AstroRuntime --> SitemapIntegration
  AstroRuntime --> GitHubActions
  GitHubActions --> PagesAPI
```

**Diagram sources**
- [package.json:1-21](file://package.json#L1-L21)
- [.npmrc:1-1](file://.npmrc#L1-L1)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)

### Coupling Assessment

| Dependency | Impact on deployment | Mitigation |
|---|---|---|
| `package-lock.json` | Directly determines installed versions | Commit updated lockfiles with dependency changes |
| Node 22 | Deterministic toolchain across runs | Keep workflow `node-version` aligned with local development |
| `npm ci` | Fails on unexpected dependency graph changes | Prefer lockfile commits over ad hoc installs |
| `legacy-peer-deps` | Broadens peer resolution in CI and local machines | Review peer conflicts before enabling or changing behavior |
| `@astrojs/mdx` | Loads every matched content file | Validate frontmatter with the repository schema |
| `@astrojs/sitemap` | Depends on final site origin | Keep Astro site constant synchronized with deployment location |
| `actions/upload-pages-artifact` and `actions/deploy-pages@v4` | Control artifact upload and deployment | Use pinned action versions already present in workflows |

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [.npmrc:1-1](file://.npmrc#L1-L1)
- [deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)

## Performance Considerations

The existing pipeline is fast because it skips unnecessary work:

- `npm ci` skips interactive prompts and performs deterministic installation.
- npm cache reuse reduces registry fetch overhead.
- GitHub Actions runners use optimized OS images.
- The artifact stage isolates production assets from the working directory.

Recommended performance practices without changing workflow semantics:

- Keep `package-lock.json` accurate to avoid retry-heavy dependency resolutions.
- Add or preserve `node_modules/.cache` usage where supported tools honor it.
- Pin Astro major versions to reduce rebuild drift.
- Avoid adding network-dependent steps such as external credential providers unless required.
- Monitor artifact size if asset volume grows beyond lightweight imagery.
- Keep content loaders specific; broad glob patterns increase parsing cost for large repositories.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Rollback Procedures

GitHub Pages maintains previous deployments within its history. A rollback strategy for this repository should follow these levels:

1. **Fastest rollback**: Open GitHub Pages settings and select a previous deployment tag or commit.
2. **Verified rollback**: Re-trigger the `Deploy to GitHub Pages` workflow using `workflow_dispatch` targeting the known-good commit.
3. **Permanent fix**: Merge a corrective commit after identifying the failing change, then allow normal `main` push deployment to proceed.
4. **Drill-down**: Compare failed build logs with the last successful Pages deployment to identify changed content, dependencies, or configuration.

Before rolling back, confirm whether the failure occurred during dependency installation, content validation, static asset processing, artifact upload, or the Pages publish step.

**Section sources**
- [deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)

### Debugging Failed Deployments

Follow this decision order:

1. Open the failing Actions run for either `deploy.yml` or `pr-check.yml`.
2. Inspect the earliest failing step first.
3. Distinguish between:
   - **Node setup failure**: missing or unsupported platform or network issue.
   - **Install failure**: corrupted or inconsistent lockfile, unavailable registry, or conflicting peer dependencies.
   - **Build failure**: Astro configuration error, missing asset, route conflict, or frontmatter validation.
   - **Artifact upload failure**: invalid artifact path or permission limitation.
   - **Deploy failure**: Pages environment problem, token expiration, or insufficient `pages` and `id-token` permissions.
4. Search log output for `npm`, `astro`, `zod`, `artifact`, and `deployment` keywords.
5. Reproduce locally using the same commands and Node version.

Common interpretation patterns:

| Log symptom | Likely cause | First action |
|---|---|---|
| `npm ci` fails unexpectedly | Stale lockfile or incompatible package state | Update `package-lock.json` and resync |
| Frontmatter error appears only in CI | Added content file not validated locally, or different dependency resolution | Run the production build command locally |
| Build passes locally but CI fails | Hidden content file, caching difference, or strict lockfile | Clear caches and rerun both locally and remotely |
| `dist/` not found | Build did not run, build script differs, or working directory changed | Verify `npm run build` and artifact path |
| Pages deploy rejects token | Missing environment permissions | Confirm `pages: write` and `id-token: write` are declared |
| Job blocked by Pages environment | Required environment misconfiguration | Review Pages environment requirements and secrets |

**Section sources**
- [deploy.yml:5-50](file://.github/workflows/deploy.yml#L5-L50)
- [pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

### Local Verification of the Production Build

Use the repository’s build script to approximate CI behavior:

- Ensure Node 22 or a compatible LTS version.
- Trust `package-lock.json` instead of running ad hoc installs.
- Run the same `build` script used by both workflows.
- Verify that `dist/` contains the expected static assets.
- Preview the result using the preview script where applicable.
- Test routes that correspond to each content collection.
- Confirm no frontmatter validation errors remain.

This local reproduction narrows problems to developer-machine state versus remote environment behavior.

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)

### Common Issue: Permission Errors for Pages Workflows

Symptoms typically include denied artifact upload or page publish, even though checkout and build succeed.

Resolution checklist:

- Confirm `contents: read`, `pages: write`, and `id-token: write` exist under workflow-level permissions.
- Confirm the repository has GitHub Pages enabled.
- Confirm the `github-pages` environment exists and matches the deploy job’s environment declaration.
- If the repository uses branch protection or required reviewers, ensure the deployment target branch remains protected according to organizational policy.
- If OIDC is restricted, verify that the repository or organization allows untrusted workflows to obtain tokens.

**Section sources**
- [deploy.yml:5-17](file://.github/workflows/deploy.yml#L5-L17)
- [deploy.yml:36-50](file://.github/workflows/deploy.yml#L36-L50)

### Common Issue: Asset Path Mismatches When Base Path Differs From Root

If the site ever moves from `/` to a subpath, generated links, RSS feeds, and sitemaps depend entirely on the configured site origin. Changes should therefore update the Astro configuration value and verified outputs together.

Recommended approach:

1. Change the site constant only once per change set.
2. Regenerate the production build.
3. Inspect generated HTML, sitemap, and RSS for correct absolute paths.
4. Confirm relative paths are intentional rather than accidental absolute links.
5. Test the deployed subpath URL end-to-end.
6. Leave trailing slash behavior deliberately configured, since Astro follows that setting when generating paths.

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

### Common Issue: Build Failures Caused by Frontmatter Schema Violations Only in CI

Frontmatter validation can fail in CI even when the local editor does not surface an error. Common causes include:

- A new MDX file was added without required fields.
- An optional field holds an unexpected type.
- A URL-valued field contains a malformed value.
- A date string cannot be coerced into a valid datetime.
- A draft-pinned combination violates downstream assumptions rather than the schema itself.

Resolution order:

1. Locate the file name inside the CI error message.
2. Identify which collection owns the file.
3. Map its fields to the corresponding schema extension.
4. Correct the frontmatter or adjust the schema only with deliberate intent.
5. Run the production build command locally.
6. Let `pr-check.yml` validate the change before merging to `main`.

**Section sources**
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [pr-check.yml:14-24](file://.github/workflows/pr-check.yml#L14-L24)

## Conclusion

The noni-portfolio pipeline separates safe pre-merge validation from immutable production publishing. The pull request workflow catches build and content-schema failures early. The production workflow publishes through the official Pages integration using pinned versions, a locked dependency tree, and an explicit GitHub Pages environment.

Successful deployments rely on three alignment points:

- Node version consistency between local and CI.
- Accurate `package-lock.json` resolution.
- Correct Astro site configuration and content frontmatter.

When failures occur, narrow them first by workflow phase, then reproduce with the exact production commands. For rollbacks, prefer GitHub Pages history or manual re-deployment of a known-good commit until the offending change is identified and corrected.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Workflow Comparison Reference

| Aspect | Deploy Workflow | PR Check Workflow |
|---|---|---|
| Trigger | `push` on `main`, `workflow_dispatch` | `pull_request` to `main` |
| Node version | 22 | 22 |
| Dependency install | `npm ci --legacy-peer-deps` | `npm ci --legacy-peer-deps` |
| Build command | `npm run build` | `npm run build` |
| Artifact upload | Yes | No |
| Pages deployment | Yes | No |
| Pages environment | Required | Not used |

**Section sources**
- [deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)

### Deployment Decision Matrix

| Goal | Recommended action |
|---|---|
| Validate a pull request | Wait for `pr-check.yml` build result |
| Fix content validation | Update MDX frontmatter and rerun local production build |
| Publish immediately | Manually dispatch the deployment workflow |
| Recover from bad deployment | Select previous Pages deployment or redeploy a known commit |
| Investigate permission failure | Review workflow permissions and Pages environment configuration |
| Investigate path mismatch | Align Astro site configuration with actual deployment root |

**Section sources**
- [deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)