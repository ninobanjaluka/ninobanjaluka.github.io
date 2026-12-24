# CI/CD Pipelines Overview (.github/workflows)

<cite>
**Referenced Files in This Document **
- [deploy.yml](file://.github/workflows/deploy.yml)
- [pr-check.yml](file://.github/workflows/pr-check.yml)
- [package.json](file://package.json)
- [content.config.ts](file://src/content.config.ts)
- [.npmrc](file://.npmrc)
- [README.md](file://README.md)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Dependency and Configuration Relationships](#dependency-and-configuration-relationships)
7. [Trigger-to-Deployment Timeline](#trigger-to-deployment-timeline)
8. [Troubleshooting Guide](#troubleshooting-guide)
9. [Conclusion](#conclusion)

## Introduction

The `.github/workflows` directory contains two GitHub Actions workflows that automate the repository’s development lifecycle:

- `pr-check.yml` runs on every pull request targeting `main`. It validates that the proposed changes still produce a working build, catching configuration mistakes early.
- `deploy.yml` publishes the final static site to GitHub Pages when content or code is pushed to `main`, or when the workflow is triggered manually through the GitHub Actions UI.

Together, these pipelines mirror the local development commands described in the project README and package scripts, ensuring that what works locally also passes through CI and reaches GitHub Pages unchanged. The Astro build performs Zod-based schema validation for all Markdown and MDX content collections, so a broken `content.config.ts` or a missing companion `.sr.mdx` file fails the build rather than producing silently inconsistent output.

## Project Structure

```mermaid
graph TB
  subgraph "GitHub Actions"
    PRCheck["pr-check.yml"]
    Deploy["deploy.yml"]
  end

  subgraph "Repository Root"
    Package["package.json<br/>scripts and dependencies"]
    NpmRC[".npmrc"]
    Lock["package-lock.json"]
  end

  subgraph "Astro Build"
    Config["src/content.config.ts"]
    Content["src/content/*"]
    Pages["src/pages/*"]
  end

  subgraph "GitHub Platform"
    PagesEnvironment["github-pages Environment"]
    PagesArtifact["dist/ artifact"]
    PagesUrl["Published site URL"]
  end

  PRCheck -->|"runs before merge"| Package
  Deploy -->|"publishes after merge"| PagesEnvironment
  Package -->|"npm ci + npm run build"| Config
  Package -->|"produces static files"| PagesArtifact
  Config -->|"validates content"| Content
  PagesEnvironment -->|"actions/deploy-pages@v4"| PagesUrl
```

**Diagram sources **
- [pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [package.json:1-21](file://package.json#L1-L21)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

**Section sources**
- [pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [package.json:1-21](file://package.json#L1-L21)

## Core Components

| Workflow | Trigger | Runner | Build Steps | Publish Step |
|---|---|---|---|---|
| `pr-check.yml` | Pull requests targeting `main` | Ubuntu | Checkout → Node 22 with `npm` cache → `npm ci --legacy-peer-deps` → `npm run build` | None; stops at successful build |
| `deploy.yml` | Push to `main` or manual dispatch | Ubuntu | Checkout → Node 22 with `npm` cache → `npm ci --legacy-peer-deps` → `npm run build` → upload `dist/` | `actions/deploy-pages@v4` under the `github-pages` environment |

Both workflows pin Node.js version `22` and use `cache: npm` to reuse dependency installs between jobs. This keeps local and CI environments consistent and reduces install time.

**Section sources**
- [pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-50)
- [package.json:5-9](file://package.json#L5-L9)

## Architecture Overview

```mermaid
flowchart TD
  StartPR["Pull request created or updated"] --> CheckPR["PR Check workflow"]
  CheckPR --> InstallPR["Install exact dependencies from lockfile"]
  InstallPR --> BuildPR["Run astro build with Zod schema validation"]
  BuildPR --> PASS{"Build succeeds?"}
  PASS -->|No| FAIL["Mark pull request as failed"]
  PASS -->|Yes| OK["Allow review and merge"]

  StartDeploy["Push to main or manual dispatch"] --> SetupDeploy["Setup Node 22 and cached npm dependencies"]
  SetupDeploy --> InstallDeploy["npm ci --legacy-peer-deps"]
  InstallDeploy --> BuildDeploy["npm run build"]
  BuildDeploy --> Upload["Upload dist/ as GitHub Pages artifact"]
  Upload --> Permissions["Verify contents, pages, and id-token permissions"]
  Permissions --> Publish["actions/deploy-pages@v4 publishes github-pages environment"]
  Publish --> Published(["Site available at configured GitHub Pages URL"])
```

**Diagram sources **
- [pr-check.yml:3-24](file://.github/workflows/pr-check.yml#L3-L24)
- [deploy.yml:3-50](file://.github/workflows/deploy.yml#L3-L50)

## Detailed Component Analysis

### PR Check Workflow

The pull request check workflow ensures that any change reaching `main` has already been validated by CI. Its steps are intentionally minimal:

1. **Checkout** copies the current commit into the runner workspace.
2. **Setup Node** selects Node.js `22` and enables npm dependency caching.
3. **Install dependencies** uses `npm ci --legacy-peer-deps`, which installs an exact dependency tree derived from `package-lock.json` and relaxes peer dependency resolution where necessary.
4. **Build site** executes `npm run build`, which runs `astro build` as declared in `package.json`.

This sequence mirrors local development, but it deliberately excludes preview or formatting commands. If `src/content.config.ts` defines a collection schema that no longer matches existing files, or if expected companion files such as `.sr.mdx` are missing, `astro build` fails and blocks the pull request. This protects `main` from unvalidated content schemas.

```mermaid
sequenceDiagram
  participant User as "Contributor"
  participant GH as "GitHub"
  participant PR as "PR Check Job"
  participant Node as "Node 22 Runner"
  participant Astro as "Astro Build"

  User->>GH: Open or update pull request
  GH->>PR: Run pr-check.yml
  PR->>Node: setup-node with cache: npm
  PR->>Node: npm ci --legacy-peer-deps
  Node-->>PR: Installed dependencies from lockfile
  PR->>Node: npm run build
  Node->>Astro: Parse config and validate content
  Astro-->>Node: Build result or Zod error
  Node-->>PR: Exit status
  PR-->>GH: Set check status
  GH-->>User: Pass or fail status
```

**Diagram sources **
- [pr-check.yml:3-24](file://.github/workflows/pr-check.yml#L3-L24)
- [package.json:5-9](file://package.json#L5-L9)

**Section sources**
- [pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [package.json:5-9](file://package.json#L5-L9)

### Deploy Workflow

The deployment workflow is structured as two separate jobs so that the GitHub token is only needed during publishing. Both the build job and the deploy job run on `ubuntu-latest`.

#### Build Job

The build job produces the publishable site without exposing a publish credential:

- Checks out the repository.
- Sets up Node.js `22` with `cache: npm`.
- Runs `npm ci --legacy-peer-deps` to install the exact dependency tree.
- Runs `npm run build`.
- Uploads the generated `dist/` folder using `actions/upload-pages-artifact@v3`.

Because the deploy job declares `needs: build`, GitHub guarantees that only an artifact produced by this specific workflow run can be published.

#### Deploy Job

The deploy job references the previously built artifact and publishes it through GitHub’s managed Pages workflow:

- Runs on `ubuntu-latest`.
- Declares the `github-pages` environment, which must exist in the repository settings and should require approval in protected repositories.
- Exposes `url: ${{ steps.deployment.outputs.page_url }}` so the job step reports its published address.
- Uses `actions/deploy-pages@v4` as the publishing action.

#### Required Permissions and Secrets

The workflow declares `permissions` at the workflow level:

| Permission | Purpose |
|---|---|
| `contents: read` | Allows checkout and reading repository content |
| `pages: write` | Allows uploading and publishing Pages artifacts |
| `id-token: write` | Enables OIDC-based identity for GitHub Pages deployment |

The `github-pages` environment provides additional policy control. Protected branches may require reviewers before the environment is allowed to deploy, giving maintainers an extra safety gate even though the workflow itself does not reference `secrets.GITHUB_TOKEN` explicitly.

```mermaid
flowchart LR
  Push["Push to main"] --> BuildJob["Build job"]
  Dispatch["Manual workflow_dispatch"] --> BuildJob
  BuildJob --> Artifact["Create dist/ artifact"]
  Artifact --> Needs["Deploy waits for build"]
  Needs --> Env["Evaluate github-pages environment"]
  Env --> Publish["actions/deploy-pages@v4"]
  Publish --> Site["Published GitHub Pages site"]
```

**Diagram sources **
- [deploy.yml:3-50](file://.github/workflows/deploy.yml#L3-L50)

**Section sources**
- [deploy.yml:1-50](file://.github/workflows/deploy.yml#L1-L50)
- [package.json:5-9](file://package.json#L5-L9)

## Dependency and Configuration Relationships

The workflows depend on three central configuration surfaces:

| Surface | Location | Role in CI |
|---|---|---|
| Node version | `setup-node` step | `node-version: 22` ensures deterministic behavior across local and remote runners |
| Dependency installation | `package.json` and `package-lock.json` | `npm ci --legacy-peer-deps` installs an exact, reproducible dependency tree |
| Build command | `package.json` scripts | `npm run build` invokes `astro build` |
| Content schema | `src/content.config.ts` | Zod schemas validate every supported content file |
| Peer dependency tolerance | `.npmrc` | May influence peer handling alongside the CLI flag |

```mermaid
graph LR
  YAML["Workflow YAML"] --> Script["npm run build"]
  Script --> Astro["Astro build"]
  Astro --> Config["content.config.ts"]
  Config --> Zod["Zod collection schemas"]
  Script --> Lock["package-lock.json via npm ci"]
  Script --> NpmRC[".npmrc options"]
```

**Diagram sources **
- [pr-check.yml:11-23](file://.github/workflows/pr-check.yml#L11-L23)
- [deploy.yml:17-34](file://.github/workflows/deploy.yml#L17-L34)
- [package.json:5-9](file://package.json#L5-L9)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [pr-check.yml:11-23](file://.github/workflows/pr-check.yml#L11-L23)
- [deploy.yml:17-34](file://.github/workflows/deploy.yml#L17-L34)

## Trigger-to-Deployment Timeline

```mermaid
timeline
  title Push-to-Deployment Flow

  section Trigger Phase
    Push to main : "Commit arrives on main branch"
    Manual dispatch : "Developer triggers workflow manually"

  section Build Phase
    Checkout : "Clone the source revision"
    Setup Node : "Initialize Node.js 22 with npm cache"
    Install : "npm ci installs exact dependency tree"
    Validate : "npm run build parses Astro and content schemas"

  section Artifact Phase
    Generate : "Astro writes static site into dist/"
    Upload : "actions/upload-pages-artifact@v3 archives dist/"
    Gate : "Deploy job cannot start until build succeeds"

  section Deploy Phase
    Evaluate : "Resolve github-pages environment rules"
    Authenticate : "Use contents, pages, and id-token permissions"
    Publish : "actions/deploy-pages@v4 publishes site"
    Report : "Report page_url from deployment step"
```

[No sources needed since this diagram summarizes general CI progression]

## Troubleshooting Guide

| Symptom | Likely Cause | Resolution |
|---|---|---|
| CI fails immediately while installing dependencies | Lockfile does not match the current `package.json` or runtime peer dependencies are incompatible | Update dependencies locally and regenerate the lockfile, then commit the updated `package-lock.json` |
| Zod validation errors appear during build | `content.config.ts` schema disagrees with one or more content files, or required fields differ from their values | Align frontmatter fields with `baseSchema` and each collection’s extended schema; add missing companion files such as `.sr.mdx` where the build expects them |
| Missing companion `.sr.mdx` file | Content loader or downstream renderer expects paired language or supplemental files per collection | Add the corresponding `.sr.mdx` file alongside the base `*.mdx` file in the same content directory |
| `pages permission denied` | Repository Page settings, protection rules, or environment policies prevent the workflow token from publishing | Verify that Pages is enabled, confirm that the `github-pages` environment exists and allows the workflow’s branch, and ensure required approvers do not block deployment |
| Outdated lockfile causes different builds locally vs CI | Local installation used loose resolution while CI used `npm ci` | Keep `package-lock.json` under version control and always include it with dependency updates |
| Peer dependency conflict under strict resolutions | Some transitive packages declare peer requirements that Astro or other tools resolve differently in CI | Retain `--legacy-peer-deps`; if conflicts persist, adjust package versions or peer constraints in `package.json` |

**Section sources**
- [pr-check.yml:11-23](file://.github/workflows/pr-check.yml#L11-L23)
- [deploy.yml:7-34](file://.github/workflows/deploy.yml#L7-L34)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [package.json:1-21](file://package.json#L1-L21)

## Conclusion

The `.github/workflows` directory provides a small but complete automation surface for an Astro static portfolio:

- `pr-check.yml` acts as a preflight guard that reuses the same dependency selection and build step that developers run locally.
- `deploy.yml` separates build from publish, uploads a typed `dist/` artifact, and relies on the `github-pages` environment along with explicit `contents`, `pages`, and `id-token` permissions.
- Node version pinning and npm caching make both jobs fast and predictable.
- Zod-driven content validation turns configuration drift into actionable build failures before `main` is polluted or the published site breaks.

Maintaining alignment between `package.json`, the lockfile, `content.config.ts`, and the two workflow files keeps local development, pull request checks, and GitHub Pages deployment synchronized with minimal manual intervention.