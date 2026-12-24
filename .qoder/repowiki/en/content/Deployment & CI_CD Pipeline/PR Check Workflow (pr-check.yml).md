# PR Check Workflow (pr-check.yml)

<cite>
**Referenced Files in This Document**   
- [pr-check.yml](file://.github/workflows/pr-check.yml)
- [package.json](file://package.json)
- [.prettierrc](file://.prettierrc)
- [astro.config.mjs](file://astro.config.mjs)
- [content.config.ts](file://src/content.config.ts)
- [.npmrc](file://.npmrc)
</cite>

## Table of Contents

1. Introduction
2. Project Structure
3. Core Components
4. Architecture Overview
5. Detailed Component Analysis
6. Dependency Analysis
7. Performance Considerations
8. Troubleshooting Guide
9. Conclusion

## Introduction

The `pr-check.yml` workflow is the merge gate for this Astro portfolio. It runs when pull requests target `main` and verifies that the project builds successfully before a merge can proceed. The build step is important because it compiles every MDX post and validates frontmatter through Astro’s Zod schemas; schema violations appear here during continuous integration rather than only after the contributor attempts to serve or publish content locally.

This document explains the workflow triggers, each job step, how formatting expectations are enforced by Prettier configuration, how to interpret build failures, and how to troubleshoot network-dependent errors.

## Project Structure

The CI pipeline lives in `.github/workflows`, while the runtime and validation configuration live alongside it:

| Path | Role in the workflow |
|---|---|
| `.github/workflows/pr-check.yml` | Defines the pull-request trigger and the GitHub Actions job graph |
| `package.json` | Provides the `build` script executed by the workflow |
| `package-lock.json` | Locks dependency versions so `npm ci` installs identically across environments |
| `package-lock.json` | Ensures deterministic installations from `package-lock.json` |
| `.npmrc` | Configures dependency resolution flags used by `npm ci` |
| `astro.config.mjs` | Registers MDX, sitemap, and Markdown behavior invoked at build time |
| `src/content.config.ts` | Declares collections and Zod validation for frontmatter |
| `.prettierrc` | Declares formatter settings applied to source files |

```mermaid
flowchart TD
  PullRequest["Pull request opened<br/>or updated targeting main"] --> ActionRunner["GitHub Actions runner"]
  ActionRunner --> Checkout["actions/checkout@v4"]
  Checkout --> SetupNode["actions/setup-node@v4<br/>Node.js 22 with npm cache"]
  SetupNode --> Install["npm ci --legacy-peer-deps"]
  Install --> Build["npm run build"]
  Build --> Schemas["Astro processes content.config.ts<br/>and Zod frontmatter"]
  Schemas --> Result{"Build succeeds?"}
  Result -->|"Yes"| MergeGate["Merge allowed"]
  Result -->|"No"| Failure["Pull request check fails"]
```

**Diagram sources**   
- [pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [package.json:4-9](file://package.json#L4-L9)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Core Components

### Workflow Trigger Configuration

The workflow is named **PR Check**. It is triggered by `pull_request` events, restricted to branches under `main`. It does not define an explicit `push` branch filter in its current form, so incoming pushes should be understood as separate from this specific workflow unless another workflow is present.

Key characteristics:

| Aspect | Behavior |
|---|---|
| Trigger event | `pull_request` |
| Target branch restriction | `main` |
| Runner environment | `ubuntu-latest` |
| Cached tools | Node.js and npm packages |

Because the trigger restricts itself to `main`, changes merged directly into `main` do not automatically rerun this exact workflow solely from a push event declared here. A pull request updating `main` is what executes the check.

**Section sources**   
- [pr-check.yml:1-5](file://.github/workflows/pr-check.yml#L1-L5)

### Job Graph

The workflow contains one job, `build`. The job uses an Ubuntu runner and defines four sequential steps:

| Step name | Action or command | Responsibility |
|---|---|---|
| Checkout | `actions/checkout@v4` | Downloads repository contents |
| Setup Node | `actions/setup-node@v4` | Installs Node.js 22 and enables npm caching |
| Install dependencies | `npm ci --legacy-peer-deps` | Performs a clean, locked dependency install |
| Build site | `npm run build` | Builds the site and validates content schemas |

```mermaid
flowchart TD
  JobStart["Job: build"] --> Env["Environment:<br/>ubuntu-latest"]
  Env --> StepOne["Checkout"]
  StepOne --> StepTwo["Setup Node.js 22 with npm cache"]
  StepTwo --> StepThree["Install dependencies with npm ci"]
  StepThree --> StepFour["Run npm run build"]
  StepFour --> Validation["Validate MDX and frontmatter"]
  Validation --> Outcome{"Exit code zero?"}
  Outcome -->|"Yes"| Pass["Workflow passes"]
  Outcome -->|"No"| Fail["Workflow fails"]
```

**Diagram sources**   
- [pr-check.yml:6-24](file://.github/workflows/pr-check.yml#L6-L24)

**Section sources**   
- [pr-check.yml:6-24](file://.github/workflows/pr-check.yml#L6-L24)

### Node.js Environment and Dependency Cache

The workflow pins Node.js version 22. Using a pinned version prevents drift between local machines, contributors’ CI jobs, and future platform defaults. The npm cache key reduces install times by reusing previously downloaded packages when dependency metadata has not changed.

| Setting | Value | Reason |
|---|---:|---|
| Node.js version | 22 | Reproducible toolchain |
| Caching | npm | Faster repeated builds when `package-lock.json` is unchanged |

**Section sources**   
- [pr-check.yml:10-15](file://.github/workflows/pr-check.yml#L10-L15)

### Dependency Installation with npm ci

The workflow runs `npm ci --legacy-peer-deps`. `npm ci` is intended for continuous integration because it deletes any existing `node_modules`, enforces `package-lock.json`, and installs exactly the dependency graph recorded in the lock file. This makes PR checks deterministic.

The `--legacy-peer-deps` flag mirrors `.npmrc`'s `legacy-peer-deps=true`. Because both locations enable legacy peer dependency behavior, the dependency tree stays consistent whether installation happens locally or on GitHub Actions.

| Factor | Effect |
|---|---|
| `npm ci` | Deterministic, lock-file–enforced installation |
| `--legacy-peer-deps` | Aligns with `.npmrc` and avoids strict peer-resolution conflicts |
| `package-lock.json` | Ensures identical third-party versions between local and CI |

**Section sources**   
- [pr-check.yml:17-18](file://.github/workflows/pr-check.yml#L17-L18)
- [.npmrc:1](file://.npmrc#L1)

### Build Step as the Real Gate

The critical gate is `npm run build`, which maps to `astro build` in the project scripts. During this step:

1. Astro initializes configuration from `astro.config.mjs`.
2. Content loaders discover all MDX and Markdown files.
3. Each collection applies its Zod schema from `src/content.config.ts`.
4. Frontmatter values are validated.
5. Invalid fields produce compilation failures.
6. Markdown processing completes the build if validation passes.

Because Zod validation occurs at build time, a typo or type error in frontmatter is reliably reported by CI rather than silently appearing only during later editing, previewing, or deployment.

| Validation phase | Where it runs | Typical failure signal |
|---|---|---|
| Node.js availability | GitHub Actions setup step | Missing or incompatible Node version |
| Dependency install | `npm ci` step | Resolution error or unexpected package |
| Schema validation | `npm run build` | Frontmatter field missing, wrong type, invalid URL, or unexpected value |
| Content rendering | `npm run build` | Invalid Markdown, broken internal references, or plugin configuration failure |

```mermaid
flowchart TD
  Start(["npm run build"]) --> AstroConfig["Load astro.config.mjs"]
  AstroConfig --> Discover["Discover MDX and Markdown through glob loaders"]
  Discover --> Collections["Resolve zod content.config.ts schemas"]
  Collections --> Validate["Validate frontmatter per collection"]
  Validate --> Render["Render content pages"]
  Render --> Output{"Build artifacts created?"}
  Output -->|"Yes"| Success(["PR check passes"])
  Output -->|"No"| Error(["Build step fails"])
```

**Diagram sources**   
- [package.json:4-9](file://package.json#L4-L9)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

**Section sources**   
- [package.json:4-9](file://package.json#L4-L9)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

### Prettier Formatting Rules

The repository ships a Prettier configuration controlling semicolons, quotes, indentation width, trailing commas, and line length. CI-related consistency depends on developers keeping their working tree formatted according to these rules. Although the current workflow only explicitly runs `npm ci` and `npm run build`, the format rule documented in `package.json` targets the `src/` directory. Contributors should format locally so that formatting differences do not create confusing diffs and ensure consistent style throughout the repository.

| Option | Value | Practical effect |
|---|---|---|
| `semi` | `true` | Trailing semicolons are added where appropriate |
| `singleQuote` | `false` | Double quotes are used instead of single quotes |
| `tabWidth` | 2 | Indentation is two spaces |
| `trailingComma` | `all` | Trailing commas are added where valid |
| `printWidth` | 100 | Lines wrap around 100 columns |

To keep the repository consistent, contributors should run the Prettier writer task before committing. The available project script writes changes into `src/`, which covers most source and configuration paths in this project.

| Task | Command | Purpose |
|---|---:|---|
| Format source tree | `npx prettier --write src/` | Apply formatting rules locally |
| Run developer server | `npm run dev` | Preview changes interactively |
| Prepare build | `npm run build` | Compile and validate content |

If formatting becomes contentious or must become mandatory in CI, the safest approach is to add an explicit format step in `pr-check.yml` rather than depending on manual local invocation. Until that change exists, local formatting remains the responsibility of the contributor.

**Section sources**   
- [.prettierrc:1-7](file://.prettierrc#L1-L7)
- [package.json:4-9](file://package.json#L4-L9)

## Architecture Overview

The following diagram shows how CI interacts with the build pipeline and Zod validation.

```mermaid
graph TB
  subgraph "Continuous Integration"
    Trigger["Pull request targeting main"] --> Runner["GitHub Actions ubuntu-latest"]
    Runner --> Checkout["Repository checkout"]
    Runner --> NodeSetup["Node.js 22"]
    Runner --> NpmInstall["npm ci"]
    Runner --> BuildCommand["npm run build"]
  end

  subgraph "Project Configuration"
    PackageJson["package.json build script"] --> BuildCommand
    Npmrc[".npmrc dependency policy"] --> NpmInstall
    Prettier[".prettierrc formatting rules"] --> DeveloperLocal["Developer machine"]
  end

  subgraph "Astro Runtime"
    BuildCommand --> AstroConfig["astro.config.mjs"]
    AstroConfig --> Collections["src/content.config.ts"]
    Collections --> ZodSchemas["Zod frontmatter validation"]
    Collections --> ContentFiles["MDX and Markdown posts"]
    ZodSchemas --> BuildResult["Build success or failure"]
    ContentFiles --> BuildResult
  end

  BuildResult --> CheckStatus["Pull request check status"]
```

**Diagram sources**   
- [pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [.npmrc:1](file://.npmrc#L1)
- [.prettierrc:1-7](file://.prettierrc#L1-L7)
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Detailed Component Analysis

### Workflow File Structure

The workflow follows a simple top-level structure:

1. Workflow name
2. Event trigger
3. One job
4. Sequential actions and commands

| Section | Current role |
|---|---|
| `name` | Identifies the check in GitHub Actions |
| `on.pull_request.branches` | Limits execution to PRs touching `main` |
| `jobs.build` | Executes the full install and build sequence |

This minimal design keeps CI easy to read and fast to reproduce locally with `node`, `npm ci`, and `npm run build`.

```mermaid
flowchart LR
  A["workflow name"] --> B["event trigger"]
  B --> C["job graph"]
  C --> D["checkout action"]
  C --> E["Node.js setup action"]
  C --> F["dependency install"]
  C --> G["build command"]
```

**Diagram sources**   
- [pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)

**Section sources**   
- [pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)

### Content Validation Model

The frontmatter validation model centers on a base schema extended per collection:

| Collection | Base attributes | Additional attributes |
|---|---|---|
| Photography | Title, date, excerpt, optional tags, draft, pinned, cover image | Optional camera and location |
| Code | Title, date, excerpt, optional tags, draft, pinned, cover image | Optional tech array and URL repo field |
| Life | Title, date, excerpt, optional tags, draft, pinned, cover image | Optional camera and location |
| Art | Title, date, excerpt, optional tags, draft, pinned, cover image | Optional medium and tools array |

The `code` collection requires `repo` to be a valid URL when provided, which is a useful example of build-time validation catching incorrect link formats before publication.

```mermaid
erDiagram
  BASE_SCHEMA {
    string title
    datetime date
    string excerpt
    array tags
    boolean draft
    boolean pinned
    string coverImage
  }

  PHOTOGRAPHY_SCHEMA {
    string camera
    string location
    string coverImage
  }

  CODE_SCHEMA {
    array tech
    string repo
    string coverImage
  }

  LIFE_SCHEMA {
    string camera
    string location
  }

  ART_SCHEMA {
    string medium
    array tools
  }

  BASE_SCHEMA ||--|| PHOTOGRAPHY_SCHEMA : "extended by"
  BASE_SCHEMA ||--|| CODE_SCHEMA : "extended by"
  BASE_SCHEMA ||--|| LIFE_SCHEMA : "extended by"
  BASE_SCHEMA ||--|| ART_SCHEMA : "extended by"
```

**Diagram sources**   
- [content.config.ts:6-49](file://src/content.config.ts#L6-L49)

**Section sources**   
- [content.config.ts:6-49](file://src/content.config.ts#L6-L49)

### Sequence: From Pull Request to Build Validation

The following diagram describes the flow from a pull request into schema validation and the resulting exit code.

```mermaid
sequenceDiagram
  participant Contributor as "Contributor"
  participant GitHub as "GitHub Actions"
  participant Environment as "Ubuntu Runner"
  participant NPM as "npm and node_modules"
  participant Astro as "Astro build"
  participant Schemas as "Content schemas"

  Contributor->>GitHub: Open or update pull request against main
  GitHub->>Environment: Start ubuntu-latest job
  Environment->>Environment: Checkout repository
  Environment->>Environment: Install Node.js 22 and restore npm cache
  Environment->>NPM: Run npm ci with legacy peer deps
  NPM-->>Environment: Installed lock-file dependency tree
  Environment->>Astro: Run npm run build
  Astro->>Astro: Load astro.config.mjs
  Astro->>Schemas: Resolve collections and Zod validation rules
  Schemas-->>Astro: Validated frontmatter objects
  Astro->>Astro: Process MDX and Markdown content
  Astro-->>Environment: Exit code indicates success or failure
  Environment-->>GitHub: Publish check result
```

**Diagram sources**   
- [pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [package.json:4-9](file://package.json#L4-L9)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

### Formatting Enforcement Flow

Formatting enforcement relies on the repository’s Prettier configuration and the developer’s discipline to run the formatter before committing. The workflow currently does not execute a dedicated Prettier validation command; therefore, a failing format check may first surface as a large diff or a reviewer comment rather than a hard CI failure.

```mermaid
flowchart TD
  LocalEdit["Contribute changes"] --> Formatter["Run npx prettier --write src/"]
  Formatter --> RuleSet["Apply .prettierrc rules"]
  RuleSet --> Commit["Commit formatted files"]
  Commit --> PullRequest["Open or update pull request"]
  PullRequest --> CIBuild["CI runs npm run build"]
  CIBuild --> FormatReview["Reviewer compares committed output with .prettierrc"]
  FormatReview --> Consistent["Consistent formatting accepted"]
  FormatReview --> FixFormat["Fix formatting locally or update CI requirement"]
```

This diagram describes conceptual process guidance and does not assert that Prettier is already a standalone required step in the workflow file.

**Section sources**   
- [.prettierrc:1-7](file://.prettierrc#L1-L7)
- [package.json:4-9](file://package.json#L4-L9)
- [pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)

## Dependency Analysis

| Source | Depended by | Relationship |
|---|---|---|
| `.github/workflows/pr-check.yml` | GitHub Actions runner | Defines the complete CI procedure |
| `package.json` | `npm run build` | Exposes the `build` script consumed by CI |
| `.npmrc` | `npm ci` and local `npm install` | Applies dependency resolution policy |
| `astro.config.mjs` | `astro build` | Configures integrations and Markdown options |
| `src/content.config.ts` | `astro build` | Supplies collection loaders and Zod schemas |
| `.prettierrc` | Developer formatting tooling | Controls source-tree formatting |
| `package-lock.json` | `npm ci` | Provides the exact dependency snapshot |

```mermaid
graph LR
  Workflow["pr-check.yml"] --> PackageScripts["package.json scripts"]
  Workflow --> NpmRc[".npmrc"]
  PackageScripts --> AstroConfig["astro.config.mjs"]
  AstroConfig --> ContentConfig["src/content.config.ts"]
  Workflow --> PrettierConfig[".prettierrc"]
  Workflow --> LockFile["package-lock.json"]
  NpmRc --> LockFile
  ContentConfig --> Posts["MDX and Markdown content"]
```

**Diagram sources**   
- [pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [.npmrc:1](file://.npmrc#L1)
- [.prettierrc:1-7](file://.prettierrc#L1-L7)
- [package.json:1-21](file://package.json#L1-L21)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)

## Performance Considerations

- Pinning Node.js 22 produces predictable startup behavior across runs.
- Enabling the npm cache reduces repeated install time when `package-lock.json` is unchanged.
- Using `npm ci` instead of `npm install` avoids unpredictable dependency tree mutations and speeds up clean verification.
- Keeping the workflow small reduces CI queue duration compared to adding additional linters, tests, or bundle analysis steps until they are necessary.
- Large collections of MDX posts increase build time linearly with content volume, so schema correctness improves performance by avoiding repeated failed render attempts.

## Troubleshooting Guide

### Interpreting Build Failures

A failing `npm run build` check usually points to one of three areas:

| Failure pattern | Likely cause | Investigation approach |
|---|---|---|
| Missing required frontmatter field | A post is missing `title`, `date`, or another required base field | Find the failing MDX file from the error log and confirm each required field exists |
| Wrong field type | A field contains a string where a date, array, or URL is expected | Convert the value to match the Zod type declared in `src/content.config.ts` |
| Invalid `repo` URL | Code posts set `repo` without a resolvable URL format | Ensure the `repo` field satisfies the URL constraint |

When the log mentions an MDX file, treat that path as the primary diagnostic entry point. When it mentions a frontmatter field, examine the affected collection’s schema extension. Because Astro collects all content during build, the failure message names the specific collection and file where validation stopped.

### Comparing Local and CI Environments

If the build passes locally but fails in the PR check:

1. Confirm the same Node.js major version is used.
2. Delete `node_modules` and reinstall dependencies using `npm ci`.
3. Compare the operating system difference: macOS locally versus Ubuntu on GitHub Actions.
4. Run the exact production command locally instead of the development server.
5. Inspect the CI log for the failing file and compare it to your editor’s saved state.
6. Avoid installing extra global tools that could hide a real problem.

### Network-Dependent Build Failures

The build downloads third-party resources. The documentation objective specifically notes risks such as Google Fonts CDNs and GoatsCounter script fetches. If those external services are unavailable during a build, the build can fail even though local code is correct.

Remediation strategies include:

| Problem area | Symptom | Recommended response |
|---|---|---|
| Google Fonts CDN unavailable | Build stops while fetching fonts or related assets | Make font retrieval conditional, cache locally, or adjust build configuration to tolerate offline mode |
| GoatsCounter script fetch | Script resolution fails during asset processing | Move analytics initialization out of strict build-time loading, delay execution, or skip remote fetches in CI |
| Transient CDN error | Intermittent failure unrelated to content changes | Rerun the check after a short delay and avoid masking network errors with broader ignore logic |
| Different DNS or proxy behavior | Works locally behind corporate proxy but fails in CI | Reproduce with network isolation locally or make the fetch optional during build |

For network errors caused exclusively by remote analytics or fonts, consider separating nonessential remote calls from core page rendering so that content validation and static generation remain reliable even when external endpoints are slow or blocked.

**Section sources**   
- [pr-check.yml:1-24](file://.github/workflows/pr-check.yml#L1-L24)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [.prettierrc:1-7](file://.prettierrc#L1-L7)

## Conclusion

The `pr-check.yml` workflow is a focused merge gate for pull requests targeting `main`. It installs dependencies deterministically through `npm ci` and then performs a full build. That build step is the effective quality barrier, because Astro processes every MDX file and validates frontmatter through Zod at compile time. Contributors should format source files locally with Prettier, align their dependency behavior with `.npmrc`, and interpret build logs by matching failing files and frontmatter fields to the schemas defined in `src/content.config.ts`. For transient problems such as CDN or analytics script unavailability, make network access optional during builds and validate locally with network isolation whenever possible.