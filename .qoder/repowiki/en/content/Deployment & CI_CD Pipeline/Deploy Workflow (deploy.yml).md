# Deploy Workflow (deploy.yml)

<cite>
**Referenced Files in This Document**
- [.github/workflows/deploy.yml](file://.github/workflows/deploy.yml)
- [.github/workflows/pr-check.yml](file://.github/workflows/pr-check.yml)
- [astro.config.mjs](file://astro.config.mjs)
- [package.json](file://package.json)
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
This document explains the production deployment workflow defined by `.github/workflows/deploy.yml`. It is responsible for turning an Astro source tree into a static site under `dist/` and publishing it to GitHub Pages on every push to `main`, or whenever the workflow is triggered manually. The same repository also ships a pull-request-only pipeline (`pr-check.yml`) that verifies builds without deploying anything.

## Project Structure
The deployment configuration lives entirely inside `.github/workflows`:

```mermaid
graph TB
    A[".github/workflows/deploy.yml"] --> B["Push / workflow_dispatch trigger"]
    B --> C["build job: node setup, npm ci, build, upload artifact"]
    C --> D["deploy job: deploy-pages action"]
    E[".github/workflows/pr-check.yml"] --> F["PR build-only check"]
```

**Diagram sources**
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)

**Section sources**
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)

## Core Components
The workflow is composed of four top-level sections: `name`, `on`, `permissions` (plus `concurrency`), and `jobs`.

- **Triggers**: Runs automatically on pushes to `main`, and can be invoked at any time through `workflow_dispatch`.
- **Permissions**: Grants read access to repository contents plus write access for Pages and OIDC tokens, which are required when publishing via the OIDC-based Pages deployment token.
- **Concurrency**: Groups builds into a `pages` group so that concurrent pushes do not interrupt each other; progress is never cancelled, avoiding lost work.
- **Jobs**: Two jobs — `build` (produces the artifact) and `deploy` (publishes it). `deploy` depends on `build` via `needs`.

These pieces combine to guarantee deterministic installs, deterministic builds, auditable permissions, and safe redeployment from GitHub-hosted runners.

**Section sources**
- [.github/workflows/deploy.yml:1-14](file://.github/workflows/deploy.yml#L1-L14)
- [.github/workflows/deploy.yml:16-50](file://.github/workflows/deploy.yml#L16-L50)

## Architecture Overview
At runtime, the workflow runs two sequential jobs against an Ubuntu runner. The first checks out the repository, sets up Node.js with caching, restores dependencies deterministically from `package-lock.json`, compiles the Astro site, and uploads the resulting `dist/` directory as a workflow artifact. The second job consumes that artifact and publishes it to GitHub Pages using the built-in `actions/deploy-pages` action.

```mermaid
flowchart TD
    Start(["Push to main or manual dispatch"]) --> Trigger["GitHub Actions triggers workflow"]
    Trigger --> BuildJob["Job 'build' starts"]
    BuildJob --> Checkout["Checkout repository"]
    Checkout --> SetupNode["Setup Node 22 with npm cache"]
    SetupNode --> Install["npm ci --legacy-peer-deps"]
    Install --> Compile["npm run build -> Astro builds site"]
    Compile --> Upload["Upload dist/ as pages artifact"]
    Upload --> DeployJob["Job 'deploy' starts"]
    DeployJob --> EnvCheck{"Environment github-pages ready?"}
    EnvCheck -->|Yes| Publish["actions/deploy-pages@v4 publishes artifact"]
    EnvCheck -->|No| Wait["Wait until environment is authorized"]
    Publish --> Done([Site live on GitHub Pages])
```

**Diagram sources**
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [package.json:6-11](file://package.json#L6-L11)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

## Detailed Component Analysis

### Triggers and Concurrency
The `on:` block declares two ways to start the workflow:

- `push: branches: [main]` — fires on every commit pushed to `main`.
- `workflow_dispatch` — exposes a "Run workflow" button in the Actions tab, enabling manual releases or retries.

The `concurrency` block groups all runs under `pages` while disabling cancellation, so multiple rapid pushes queue rather than overwrite running builds.

**Section sources**
- [.github/workflows/deploy.yml:3-11](file://.github/workflows/deploy.yml#L3-L11)

### Permissions Block
The permissions block controls what the GitHub token issued to the job can do:

- `contents: read` — allows `actions/checkout@v4` to clone the repository.
- `pages: write` — permits creating, updating, and managing the deployed Pages artifact.
- `id-token: write` — enables OIDC token issuance used by `actions/deploy-pages@v4` to authenticate directly with GitHub Pages without storing credentials.

Without `id-token: write`, the Pages deployment step may fail authorization even if the `pages: write` permission is present. Note that these values are scoped to this file; they do not change repository-wide settings.

**Section sources**
- [.github/workflows/deploy.yml:5-9](file://.github/workflows/deploy.yml#L5-L9)

### Environment Configuration
The `deploy` job declares `environment: name: github-pages`. For this to succeed, the repository must have a Pages environment named exactly `github-pages` configured in Settings → Environments. The environment supplies the URL of the live site and acts as a gatekeeper where branch protection, required reviewers, or wait rules can be enforced before artifacts reach the public surface.

The `url` output field maps `${{ steps.deployment.outputs.page_url }}` back into the job log, so the resulting website address is logged once the deployment finishes.

**Section sources**
- [.github/workflows/deploy.yml:36-48](file://.github/workflows/deploy.yml#L36-L48)

### Build Job Steps
The `build` job executes the following ordered steps:

1. **Checkout** — `actions/checkout@v4` clones the current commit.
2. **Setup Node** — `actions/setup-node@v4` with `node-version: 22` and `cache: npm` pins the runtime and caches `node_modules` keyed by lockfile hashes.
3. **Install dependencies** — `npm ci --legacy-peer-deps` performs a clean install strictly from `package-lock.json`; the flag relaxes peer dependency resolution compatibility for older package graphs.
4. **Build site** — `npm run build` invokes `astro build`, producing a fully optimized static output.
5. **Upload artifact** — `actions/upload-pages-artifact@v3` uploads `dist/` as the Pages artifact consumed by the deploy step.

Because the Node version, dependency manifest, and build script are all pinned in configuration files, the result is reproducible across runs.

**Section sources**
- [.github/workflows/deploy.yml:16-34](file://.github/workflows/deploy.yml#L16-L34)
- [package.json:1-21](file://package.json#L1-L21)

### Deploy Job Step
The `deploy` job only has one meaningful step:

- **Deploy to GitHub Pages** — `actions/deploy-pages@v4` takes the most recent artifact associated with the `github-pages` environment and promotes it to the active deployment. Its unique step ID (`deployment`) exposes `page_url` for logging.

Unlike earlier versions of the workflow, there is no separate manual artifact upload here because the dedicated Pages upload action handles that contract internally.

**Section sources**
- [.github/workflows/deploy.yml:36-50](file://.github/workflows/deploy.yml#L36-L50)

### Site Origin Configuration (`site` constant)
Astro uses the `site` key in `astro.config.mjs` to construct absolute URLs for sitemaps, RSS, social metadata, and generated links. In this project it is set to `https://ninobanjaluka.github.io`, which matches the GitHub Pages origin that serves the domain `ninobanjaluka.github.io`. If this value diverges from the deployed Pages origin, generated assets such as the sitemap and canonical links will point to the wrong host, causing broken links and SEO mismatches. Keep them in sync whenever you change either the project name or repository owner.

Note that Astro also emits `trailingSlash: "never"`, so generated links never append a trailing slash — important for consistent base-path matching under Pages.

**Section sources**
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

### PR Validation Pipeline
A parallel pipeline, `.github/workflows/pr-check.yml`, shares the same Node setup and build scripts but omits the Pages upload and deployment steps. It exists purely to fail fast on pull requests targeting `main`, giving authors feedback before a merge ever reaches production. This keeps deployment issues discoverable during review rather than after merge.

**Section sources**
- [.github/workflows/pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)

## Dependency Analysis
The deployment chain depends on several cooperating artifacts:

```mermaid
graph LR
    Pkg["package.json"] --> Npmci["npm ci"]
    Lock["package-lock.json"] --> Npmci
    Config["astro.config.mjs"] --> Build["astro build"]
    Build --> Dist["dist/"]
    Dist --> Artifact["actions/upload-pages-artifact"]
    Artifact --> Deploy["actions/deploy-pages"]
```

**Diagram sources**
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [.github/workflows/deploy.yml:16-50](file://.github/workflows/deploy.yml#L16-L50)

Key relationships:

- `package.json` defines the `build` script used by the workflow.
- `package-lock.json` is the deterministic input to `npm ci`.
- `astro.config.mjs` drives output paths and absolute URL generation.
- The workflow orchestrates both through shell invocations and reusable Actions.

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [.github/workflows/deploy.yml:16-50](file://.github/workflows/deploy.yml#L16-L50)

## Performance Considerations
- **Deterministic installs** — `npm ci` skips interactive prompts and honors exact versions from the lockfile, minimizing flaky transitive installs.
- **NPM cache** — `actions/setup-node@v4` with `cache: npm` restores pre-bundled dependencies, reducing cold-start download time.
- **Non-cancelling concurrency** — Keeping `cancel-in-progress: false` prevents duplicate merges from silently cancelling a potentially successful build already in flight, at the cost of some queued runs.
- **Single-purpose jobs** — Splitting `build` and `deploy` isolates compile failures from deployment authoring failures.

## Troubleshooting Guide

### Permission errors such as "Repository is not allowed to be deployed from this action"
Verify three conditions together:

1. The `permissions` block contains `pages: write` and `id-token: write` (as declared in this workflow).
2. The repository has a Pages environment named `github-pages` configured in Settings → Environments, and its branch/branch-protection rules allow the workflow's originating branch.
3. The environment does not require approvals for untrusted forks unless intended; forks cannot inherit environment rules without explicit enablement.

If the error mentions OIDC specifically, confirm that `id-token: write` remains present.

### Stale artifacts when changing `path`
Changing the upload path breaks the contract between `upload-pages-artifact` and `deploy-pages`. Only update the `path` in both the upload step and anywhere else it is referenced, then force a rebuild. Do not mix directories such as `public/` and `dist/` without verifying which one Astro actually produces; this project writes to `dist/` by default through `npm run build`.

### Asset path mismatches when the base path differs from root
When hosting under a non-root path, ensure `site` in `astro.config.mjs` reflects the true origin. For `ninobanjaluka.github.io`, the config value must remain `https://ninobanjaluka.github.io`. Any mismatch produces links like `/css/main.css` instead of the correct hosted path, resulting in broken stylesheets and images. Also keep `trailingSlash` semantics consistent with any CDN rewrite rules in place.

### Builds pass locally but fail in Actions
Compare your local `package-lock.json` hash to the one committed. If it differs, re-run `npm install` to refresh the lockfile and commit the updated lockfile so `npm ci` can reproduce the same dependency tree.

### Manual retry of the last deployment
Open the repository Actions tab, select the most recent workflow run for `Deploy to GitHub Pages`, and click "Re-run all jobs". There is no dedicated rollback UI beyond redeploying.

### Common pitfalls checklist
- Confirm the target branch is `main`.
- Confirm `node-version` matches the installed version locally to avoid subtle toolchain differences.
- Confirm `package-lock.json` is committed alongside code changes.
- Confirm the `github-pages` environment exists and is reachable by the workflow.
- Confirm `dist/` is populated; an empty artifact produces a silent or partially broken page.

**Section sources**
- [.github/workflows/deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [package.json:1-21](file://package.json#L1-L21)

## Conclusion
The deploy workflow is intentionally minimal and precise: pin the runtime, install deterministically, build reproducibly, upload exactly one artifact, and hand control of promotion to GitHub's built-in Pages deployer. Coupled with a PR-only validation pipeline, this gives developers confidence that merges produce verified, immutable, and quickly restorable deployments.

## Appendices

### Deployment Procedure Walkthrough
Follow these steps to deploy a new release:

1. Ensure your working copy is on `main` (or open a PR against `main` for pre-review).
2. Make your changes and commit them.
3. Push to `main`.
4. Open the repository in a browser and navigate to the **Actions** tab.
5. Select the run titled `Deploy to GitHub Pages` created for your push.
6. Watch the `build` stage complete the checkout, setup, install, build, and upload phases.
7. Watch the `deploy` stage appear once the `build` job succeeds; verify that the `page_url` link printed resolves to your live site.
8. Confirm the site renders correctly at `https://ninobanjaluka.github.io`.

For an immediate manual deployment without pushing, go to **Actions**, select `Deploy to GitHub Pages`, and click **Run workflow**. Choose the branch to deploy from in the dialog.

### Rollback Procedures
GitHub Pages serves only the latest successfully promoted artifact, so there is no historical version index exposed to users. To roll back:

- **Revert and redeploy** — Revert the offending commit (or create a revert commit) and push to `main`. GitHub Pages will replace the current artifact with the previously stable state.
- **Tag pinning strategy** — If the team adopts tagging for releases, introduce a branch policy or environment rule that only deploys commits attached to tags, and adjust `on.push.branches` accordingly. This makes rollbacks a matter of pointing the tag back at a known-good commit and triggering the manual dispatch.
- **Emergency stop** — While waiting for a fix, you can disable automatic pushes temporarily by narrowing the branch filter or pausing workflows, then resume once the artifact is restored.

[No sources needed since this section provides general operational guidance]