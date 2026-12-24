# Deployment & CI/CD Issues

<cite>
**Referenced Files in This Document **
- [deploy.yml](file://.github/workflows/deploy.yml)
- [pr-check.yml](file://.github/workflows/pr-check.yml)
- [package.json](file://package.json)
- [astro.config.mjs](file://astro.config.mjs)
- [.npmrc](file://.npmrc)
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

This document explains how the noni-portfolio site is built and published by GitHub Actions, and how to diagnose deployment failures and environment mismatches. The site is an Astro 7 application whose build produces a static asset tree under `dist/`. Two workflows are involved:

- `.github/workflows/deploy.yml` builds on pushes to `main` and workflow dispatches, then publishes through `actions/upload-pages-artifact@v3` and `actions/deploy-pages@v4`.
- `.github/workflows/pr-check.yml` validates pull requests by installing dependencies with npm and running the Astro build.

The main operational risks are GitHub Pages permission problems, incorrect base paths under the repository subpath `https://ninobanjaluka.github.io/noni-portfolio/`, stale cached `node_modules` between local and CI runs, Node version drift, dependency-cache invalidation, and unexpected link or asset breakage after publish.

## Project Structure

The relevant deployment and build configuration lives outside the application source directory:

```mermaid
graph TB
    Repository["GitHub Repository"]
    DeployWorkflow[".github/workflows/deploy.yml"]
    PRCheckWorkflow[".github/workflows/pr-check.yml"]
    PackageFile["package.json"]
    AstroConfig["astro.config.mjs"]
    NpmRC[".npmrc"]
    Dist["Build Output<br/>dist/"]
    Pages["GitHub Pages<br/>noni-portfolio Site"]

    Repository --> DeployWorkflow
    Repository --> PRCheckWorkflow
    DeployWorkflow --> PackageFile
    DeployWorkflow --> AstroConfig
    DeployWorkflow --> NpmRC
    DeployWorkflow --> Dist
    PRCheckWorkflow --> PackageFile
    PRCheckWorkflow --> AstroConfig
    PRCheckWorkflow --> NpmRC
    Dist --> Pages
```

**Diagram sources **
- [deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [.npmrc:1-1](file://.npmrc#L1-L1)

### Workflow Responsibilities

| File | Trigger | Main Responsibility |
|---|---|---|
| `.github/workflows/deploy.yml` | Push to `main`, `workflow_dispatch` | Build the Astro project, upload `dist/` as an artifact, deploy through GitHub Pages |
| `.github/workflows/pr-check.yml` | Pull request targeting `main` | Install dependencies and run the Astro build to validate changes |

The deploy job declares both `contents: read` and `pages: write`, plus `id-token: write`, which are required for GitHub Pages access, OIDC-style token handling, and content checkout. Its concurrency group is named `pages` and is configured not to cancel in-progress runs. The PR-check job performs a narrower validation step set and does not publish anything.

**Section sources**
- [deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)

## Core Components

The two workflows share the same runtime assumptions but serve different purposes. Both use `ubuntu-latest`, Node 22, `actions/checkout@v4`, `actions/setup-node@v4` with npm caching, `npm ci --legacy-peer-deps`, and `npm run build`. The deploy workflow adds the Pages artifact upload and Pages deployment steps.

The project itself depends on Astro 7 and npm v10+ conventions. The package scripts expose development, build, preview, and formatting commands, while Astro configuration controls the site URL, trailing slashes, Markdown rendering, sitemap generation, and MDX support.

| Concern | Configuration Source |
|---|---|
| Node runtime | `actions/setup-node@v4` with `node-version: 22` |
| Dependency manager | npm via `npm ci` and the npm cache |
| Peer dependency resolution | `--legacy-peer-deps` enforced by workflow and `.npmrc` |
| Framework | Astro 7 |
| Published output | `dist/` |
| Site base path expectation | `site` configuration should include `/noni-portfolio` when hosted at that subpath |

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [.npmrc:1-1](file://.npmrc#L1-L1)
- [deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)

## Architecture Overview

The deployment pipeline is a two-stage process. First, the `build` job checks out code, installs dependencies using the locked lock file, and generates the static site. Second, the `deploy` job uploads the generated `dist/` output and hands it to the GitHub Pages deployment action.

```mermaid
sequenceDiagram
    participant Git as "GitHub Repository"
    participant Actions as "GitHub Actions Runner"
    participant Checkout as "actions/checkout@v4"
    participant Node as "actions/setup-node@v4"
    participant NPM as "npm ci"
    participant Astro as "npm run build"
    participant Upload as "actions/upload-pages-artifact@v3"
    participant Pages as "actions/deploy-pages@v4"

    Git->>Actions: "Push to main or workflow_dispatch"
    Actions->>Checkout: "Checkout main branch"
    Actions->>Node: "Install Node 22 with npm cache"
    Node->>NPM: "Resolve dependencies from lock file"
    NPM-->>Actions: "Installed dependencies"
    Actions->>Astro: "Run static build"
    Astro-->>Actions: "Generated dist/ contents"
    Actions->>Upload: "Upload dist/ artifact"
    Upload-->>Pages: "Pass artifact for deployment"
    Pages-->>Git: "Publish site to GitHub Pages"
```

**Diagram sources **
- [deploy.yml:15-50](file://.github/workflows/deploy.yml#L15-L50)

## Detailed Component Analysis

### Deploy Workflow

The deploy workflow defines a `build` job followed by a `deploy` job that requires the build to succeed. It uses Ubuntu runners, pins Node 22, enables npm caching, installs with `--legacy-peer-deps`, builds the site, uploads `dist/`, and finally deploys using `actions/deploy-pages@v4`.

Key characteristics:

- Permissions include `contents: read`, `pages: write`, and `id-token: write`.
- Concurrency is grouped by `pages` without cancellation, so overlapping pushes can queue rather than preempt each other.
- The build output path passed to `actions/upload-pages-artifact@v3` is `dist/`.
- The deploy job exposes the resulting `page_url` through its `deployment` step outputs.

Common failure points inside this workflow are insufficient Pages permissions, missing `gh-pages` environment configuration, incorrect node version, failed installation due to outdated cache keys, and missing or incorrectly shaped `dist/` output.

```mermaid
flowchart TD
    Start(["Deploy Job Entry"]) --> CheckPermissions["Verify GitHub Pages permissions<br/>and secrets"]
    CheckPermissions --> SetupNode["Setup Node 22 with npm cache"]
    SetupNode --> Install["Run npm ci --legacy-peer-deps"]
    Install --> Build["Run npm run build"]
    Build --> Artifact{"dist/ exists?"}
    Artifact -->|"No"| FixArtifacts["Investigate Astro configuration,<br/>missing assets, and error logs"]
    Artifact -->|"Yes"| Upload["Upload dist/ as Pages artifact"]
    Upload --> Deploy["Deploy with actions/deploy-pages@v4"]
    Deploy --> Status["Set Pages deployment status"]
    Status --> End(["Published Site"])
    FixArtifacts --> Build
```

**Diagram sources **
- [deploy.yml:7-50](file://.github/workflows/deploy.yml#L7-L50)

**Section sources**
- [deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)

### PR Check Workflow

The PR check workflow mirrors most of the install and build behavior but stops before publication. Its purpose is to detect installation failures, build errors, missing imports, and framework version incompatibilities before changes reach `main`.

It should be considered the first diagnostic layer. If the PR check fails locally, CI will also fail. If the PR check passes but deployment fails, the mismatch is likely in environment variables, secrets, permissions, Node version drift, or Pages configuration.

**Section sources**
- [pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)

### Base Path and Site Configuration Risk

The Astro configuration currently sets a site root URL without the repository name. For a GitHub Pages project site served at `https://ninobanjaluka.github.io/noni-portfolio/`, links and generated assets may resolve incorrectly if the site base path is not aligned with the actual repository host path. Assets, internal navigation, RSS links, sitemap entries, and redirects can all break if the configured base path omits `/noni-portfolio`.

Recommended verification:

1. Confirm the intended host path is exactly `https://ninobanjaluka.github.io/noni-portfolio/`.
2. Verify that the Astro `site` value includes `/noni-portfolio`.
3. Compare the deployed site’s root link against the expected base path.
4. Inspect browser developer tools for 404s on CSS, JavaScript, images, or route URLs.
5. Validate sitemap and RSS links against the real host.

If only the base path is wrong, fixing the Astro site configuration usually resolves broken internal links and generated assets without changing the deployment workflow.

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

### Dependency Resolution Behavior

Both workflows run `npm ci --legacy-peer-deps`, and `.npmrc` enforces `legacy-peer-deps=true`. This combination affects how peer dependencies are resolved during CI versus typical interactive npm invocations. Local developers who upgrade packages with `npm install` without matching `--legacy-peer-deps` may observe different results than CI.

Implications:

- CI always uses the pinned lock file.
- Peer dependency conflicts are tolerated consistently across environments.
- Local reproduction should use `npm ci` instead of `npm install`.
- Upgrading Astro or Markdown/Sitemap integrations can change installed versions even when the lock file is present, requiring a lock-file update and cache refresh.

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [.npmrc:1-1](file://.npmrc#L1-L1)
- [deploy.yml:28-35](file://.github/workflows/deploy.yml#L28-L35)
- [pr-check.yml:13-20](file://.github/workflows/pr-check.yml#L13-L20)

## Dependency Analysis

The two workflows depend on the same runtime assumptions. A change that alters either workflow’s cache key, Node major version, or dependency set must be validated against both PR checks and deployment.

```mermaid
graph LR
    PRWorkflow[".github/workflows/pr-check.yml"]
    DeployWorkflow[".github/workflows/deploy.yml"]
    NodeRuntime["Node 22 Runtime"]
    NPM["npm v10+"]
    LockFile["package-lock.json"]
    Astro["Astro 7 and Integrations"]
    Dist["Static dist/ Output"]

    PRWorkflow --> NodeRuntime
    PRWorkflow --> NPM
    PRWorkflow --> LockFile
    PRWorkflow --> Astro
    DeployWorkflow --> NodeRuntime
    DeployWorkflow --> NPM
    DeployWorkflow --> LockFile
    DeployWorkflow --> Astro
    Astro --> Dist
```

**Diagram sources **
- [pr-check.yml:8-24](file://.github/workflows/pr-check.yml#L8-L24)
- [deploy.yml:17-43](file://.github/workflows/deploy.yml#L17-L43)
- [package.json:1-21](file://package.json#L1-L21)

**Section sources**
- [pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [package.json:1-21](file://package.json#L1-L21)

## Performance Considerations

These workflows are lightweight enough that performance problems are rarely caused by compute resources. Instead, optimization focuses on deterministic behavior:

- Keep Node version pinned explicitly. The current workflows pin Node 22.
- Use `npm ci` with the lock file to avoid nondeterministic install resolution.
- Preserve the existing npm cache strategy to reduce install time.
- Avoid unnecessary workarounds such as reinstalling dependencies on every run unless debugging a cache issue.
- Prefer targeted cache invalidation, such as bumping a lock file or clearing the cache deliberately, over deleting caches broadly.
- Do not increase `concurrency.cancel-in-progress` unless overlapping pushes genuinely need to be canceled.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Diagnose GitHub Pages Permission Errors

Permission-related failures commonly appear as denied pages access or OIDC token errors. Before changing secrets, verify:

1. Repository settings allow GitHub Actions to write Pages artifacts.
2. Workflows have `pages: write` and `contents: read`.
3. An `github-pages` environment exists where `contents` permissions are sufficient.
4. The repository default branch is correctly configured as `main`.
5. No organization-level policy disables Pages deployments.
6. Secrets are scoped to the expected environment rather than only global.

If the error mentions insufficient scope, the fix usually involves updating repository Pages settings or environment protection rules rather than editing secrets.

```mermaid
flowchart TD
    Error(["GitHub Pages Error"]) --> Scope{"Is pages permission missing?"}
    Scope -->|"Yes"| EnablePages["Enable GitHub Pages<br/>and grant pages: write"]
    Scope -->|"No"| Env{"Is github-pages environment correct?"}
    Env -->|"Yes"| Token{"Does id-token:<br/>write exist?"}
    Token -->|"No"| AddToken["Add id-token: write to permissions"]
    Token -->|"Yes"| Logs["Inspect deployment log"]
    Logs --> RootCause["Identify authentication, artifact, or path failure"]
    EnablePages --> Logs
    AddToken --> Logs
```

**Diagram sources **
- [deploy.yml:10-15](file://.github/workflows/deploy.yml#L10-L15)
- [deploy.yml:38-50](file://.github/workflows/deploy.yml#L38-L50)

**Section sources**
- [deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)

### Fix Broken Links or Missing Assets Under the Repository Subpath

If internal links point to `https://ninobanjaluka.github.io/` instead of `https://ninobanjaluka.github.io/noni-portfolio/`, investigate the Astro site base path first. Also inspect:

- Generated HTML href attributes.
- Sitemap entry prefixes.
- RSS feed host and path.
- Redirect rules created by integration plugins.
- Hard-coded links relative to the repository root rather than the application base.

A common correction is aligning `astro.config.mjs` with the actual GitHub Pages host path. After changing configuration, rerun the build and verify the published output.

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

### Clear Stale Cache When Local and CI Behave Differently

Stale caches are a frequent cause of “works locally but fails in CI.” To clear them:

1. Open the failing GitHub Actions workflow run page.
2. Navigate to Settings > Actions > Cached Dependencies.
3. Delete the cache entries associated with this repository.
4. Rerun the build from the same commit.

Local reproduction should use `npm ci` and match the workflow’s npm behavior. Do not mix `npm install` without `--legacy-peer-deps` into the repro step, because `.npmrc` and `package.json` create a specific peer-resolution mode.

**Section sources**
- [deploy.yml:22-29](file://.github/workflows/deploy.yml#L22-L29)
- [pr-check.yml:13-20](file://.github/workflows/pr-check.yml#L13-L20)
- [.npmrc:1-1](file://.npmrc#L1-L1)

### Resolve Node Version Drift

The workflows pin Node 22. If a newer Node version is assumed locally but CI uses 22, or vice versa, binary-native or npm-integration issues can surface. Ensure:

- Local Node matches the workflow runtime.
- `nvm` or similar tooling is pinned to the same major version.
- Docker or CI images do not override `setup-node`.
- Any native addons are rebuilt after switching versions.
- Dependency upgrades that require newer Node semantics are reviewed carefully.

**Section sources**
- [deploy.yml:24-27](file://.github/workflows/deploy.yml#L24-L27)
- [pr-check.yml:16-19](file://.github/workflows/pr-check.yml#L16-L19)

### Invalidate Dependency Cache Safely

The workflows cache npm dependencies. Cache keys derived from lock files normally refresh when dependencies change. If a dependency is upgraded and the cached result remains stale:

1. Commit a verified `package-lock.json` update.
2. Force-clear the repository cache.
3. Run the PR check again.
4. Confirm that the failing command now matches the updated dependencies.
5. Only then proceed to merge and redeploy.

Avoid blanket cache deletion as a routine practice; it increases install time and makes diagnostics less precise.

**Section sources**
- [deploy.yml:22-35](file://.github/workflows/deploy.yml#L22-L35)
- [pr-check.yml:13-20](file://.github/workflows/pr-check.yml#L13-L20)

### Re-run the Deploy Job Manually

Use the workflow trigger option to rerun deployment without creating another push:

1. Open GitHub Actions.
2. Select the “Deploy to GitHub Pages” workflow.
3. Click “Run workflow”.
4. Choose the target branch or tag.
5. Provide no inputs unless the workflow supports them.
6. Review the new run’s logs before trusting the previous build result.

Reruns preserve auditability better than force-pushing branches repeatedly.

**Section sources**
- [deploy.yml:3-8](file://.github/workflows/deploy.yml#L3-L8)

### Confirm the Published dist/ Tree

After a successful upload and deployment, verify:

- The root path loads the intended homepage.
- Static CSS and JavaScript respond successfully.
- Images under `public/` load at their published paths.
- Internal routes resolve without leading-path confusion.
- RSS and sitemap endpoints respond at the expected base path.
- No script or stylesheet returns a 404.
- Browser console shows no CORS, MIME, or redirect-loop errors.

If only assets are missing while HTML loads, the problem is usually a base path or a pre-build asset migration, not a full workflow failure.

**Section sources**
- [deploy.yml:36-43](file://.github/workflows/deploy.yml#L36-L43)
- [package.json:5-10](file://package.json#L5-L10)

### Rollback Using Tag-Based Redeploy

There is no rollback action defined in these workflows, so recovery depends on available commits:

1. Identify a known-good commit or tag.
2. Create or reset a deploy target to that commit.
3. Optionally tag the commit as a release marker.
4. Use “Run workflow” to select the tagged commit.
5. Wait for the build and Pages deployment to finish.
6. Confirm the live site matches expectations.

For GitHub Pages specifically, redeploying from a working artifact or previous commit replaces the published output. Treat tags as stable deployment markers and keep recent commits protected until the live site is verified.

**Section sources**
- [deploy.yml:3-15](file://.github/workflows/deploy.yml#L3-L15)

### Monitor GitHub Pages Status Badge

The Pages deployment sets a `page_url` output. To monitor status reliably:

- Watch the Actions run conclusion.
- Use the `deployment` step’s `page_url` output where automation consumes it.
- Add repository status badges if team visibility is required.
- Subscribe to the repository’s Actions notifications.
- Avoid relying only on the browser’s address bar when troubleshooting.

A passing Actions run does not guarantee that end users receive healthy assets; always follow up with an endpoint health check.

**Section sources**
- [deploy.yml:38-50](file://.github/workflows/deploy.yml#L38-L50)

## Conclusion

Successful deployment of noni-portfolio depends on four aligned concerns: correct GitHub Pages permissions, accurate Astro site configuration for the repository subpath, consistent npm and Node behavior between local development and CI, and predictable dependency caching. Most failures can be narrowed quickly by comparing the PR check, the deploy build, and the published `dist/` asset tree.

When diagnosing, begin with the PR-check workflow, then re-run the deploy job manually from the exact commit being published. Clear only the cache associated with the failing commit, pin the Node version if runtime differences are suspected, and inspect the live HTML, CSS, JavaScript, and asset responses. For rollbacks, treat tags as deployment anchors and redeploy from a verified commit rather than rewriting history frequently. This approach keeps troubleshooting deterministic and minimizes exposure to inconsistent CI states.

[No sources needed since this section summarizes without analyzing specific files]