# Build Failures & Schema Mismatches

<cite>
**Referenced Files in This Document**
- [src/content.config.ts](file://src/content.config.ts)
- [package.json](file://package.json)
- [.prettierrc](file://.prettierrc)
- [.npmrc](file://.npmrc)
- [astro.config.mjs](file://astro.config.mjs)
- [README.md](file://README.md)
- [breathwork-app.mdx](file://src/content/code/breathwork-app.mdx)
- [golden-hour-vrbas.mdx](file://src/content/photography/golden-hour-vrbas.mdx)
- [deploy.yml](file://.github/workflows/deploy.yml)
- [pr-check.yml](file://.github/workflows/pr-check.yml)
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

This document explains why the noni-portfolio build fails when MDX frontmatter does not match the schemas in `src/content.config.ts`, and how to diagnose and repair those failures. Astro loads every `.mdx` file matched by a collection loader and validates it against that collection’s schema. If validation fails, Astro aborts the build early; it does not produce an incomplete output with partially working pages.

The central contract is defined in `src/content.config.ts`. Every content file must supply the required fields on `baseSchema`, must use the correct types, must satisfy enum-style or constraint checks on optional fields, and must belong to a section whose schema accepts its field set. A collection also only matches files whose directory corresponds to a registered loader in the exported `collections` object.

When building locally or in CI:
- Run `npm run build`.
- Read the Zod error messages produced by Astro.
- Locate the offending `.mdx` path in the stack trace.
- Fix the frontmatter, fix the type, place the file under the correct section, or extend the appropriate collection schema.

[No sources needed since this section describes general behavior]

## Project Structure

At build time, Astro reads the four collections defined in `src/content.config.ts`. The loaders use relative globs under each content subdirectory, so the physical placement of a file determines which schema is applied.

```mermaid
graph TB
    Config["Content Config<br/>Collections"] --> PhotoLoader["Photography Loader"]
    Config --> CodeLoader["Code Loader"]
    Config --> LifeLoader["Life Loader"]
    Config --> ArtLoader["Art Loader"]
    PhotoLoader --> PhotoFiles["Photography .mdx"]
    CodeLoader --> CodeFiles["Code .mdx"]
    LifeLoader --> LifeFiles["Life .mdx"]
    ArtLoader --> ArtFiles["Art .mdx"]
    Config --> CollectionsExport["Collections Export"]
    CollectionsExport --> BuildStep["Astro Build Step"]
```

**Diagram sources**
- [src/content.config.ts:12-49](file://src/content.config.ts#L12-L49)

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [package.json:1-21](file://package.json#L1-L21)

## Core Components

### Content schema layer

`src/content.config.ts` defines the validation layer:

| Element | Responsibility |
|---|---|
| `baseSchema` | Declares required shared fields and defaults for optional boolean control fields |
| `title` | Required string title used across post listings and page metadata |
| `date` | Coerced ISO date value |
| `excerpt` | Required string summary preview |
| `tags` | Optional array of strings |
| `draft` | Optional boolean defaulting to `false` |
| `pinned` | Optional boolean defaulting to `false` |
| `coverImage` | Optional string URL or path |
| `photography` | Extends base schema with optional camera and location fields |
| `code` | Extends base schema with optional tech list and repository URL |
| `life` | Extends base schema with optional camera and location fields |
| `art` | Extends base schema with optional medium description and tools list |
| `collections` | Exports all collections for Astro's content loading pipeline |

The important architectural point is that per-collection schemas are created from `baseSchema.extend(...)`. The extension is the safe extension pattern: add optional section-specific fields without mutating shared `baseSchema`, and keep validation consistent between local development and CI.

### Validated frontmatter fields

Every MDX file in the project must at minimum provide `title`, `date`, and `excerpt`. Collection-specific extensions add optional fields. For example, code posts typically include `tech`, while photography posts may include `camera` and `location`. Files already present demonstrate valid patterns, such as the code post and the photography post shown below.

Valid examples:
- [breathwork-app.mdx:1-8](file://src/content/code/breathwork-app.mdx#L1-L8) supplies required string and date frontmatter plus optional arrays.
- [golden-hour-vrbas.mdx:1-8](file://src/content/photography/golden-hour-vrbas.mdx#L1-L8) supplies required string and date fields plus photography-specific optional fields.

Note that this documentation uses reference paths rather than reproducing frontmatter contents here. A build failure is almost always a mismatch between what these files write and what `baseSchema` or the target collection expects.

**Section sources**
- [src/content.config.ts:5-49](file://src/content.config.ts#L5-L49)
- [breathwork-app.mdx:1-8](file://src/content/code/breathwork-app.mdx#L1-L8)
- [golden-hour-vrbas.mdx:1-8](file://src/content/photography/golden-hour-vrbas.mdx#L1-L8)

## Architecture Overview

The build-time diagnostic chain begins with the Astro build script, which invokes Astro's content pipeline. Astro then scans loader globs, parses MDX frontmatter, and validates each document against its collection schema. When Zod rejects a document, Astro throws during the build phase.

```mermaid
sequenceDiagram
    participant Developer as "Developer"
    participant Npm as "NPM Build Script"
    participant Astro as "Astro CLI"
    participant Loader as "Glob Loader"
    participant Schema as "Zod Schema"
    participant Output as "Build Output"

    Developer->>Npm: Run npm run build
    Npm->>Astro: Start astro build
    Astro->>Loader: Discover MDX files
    Loader-->>Astro: Resolve file paths
    Astro->>Schema: Validate frontmatter
    alt Validation passes
        Schema-->>Astro: Accept document
        Astro->>Output: Generate site
    else Validation fails
        Schema-->>Astro: Zod validation error
        Astro->>Output: Abort build with diagnostics
    end
```

**Diagram sources**
- [package.json:6-10](file://package.json#L6-L10)
- [src/content.config.ts:12-49](file://src/content.config.ts#L12-L49)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

The following diagram summarizes the dependency direction from build entry through validation to failing outputs.

```mermaid
flowchart TD
    BuildScript["npm run build"] --> AstroBuild["astro build"]
    AstroBuild --> ContentConfig["Content Config Loader"]
    ContentConfig --> SchemaValidation["Zod Schema Validation"]
    SchemaValidation --> Result{"Valid?"}
    Result -->|"Yes"| SiteOutput["dist Site Output"]
    Result -->|"No"| BuildFailure["Aborted Build Output"]
```

**Diagram sources**
- [package.json:6-10](file://package.json#L6-L10)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

## Detailed Component Analysis

### Base schema requirements

`baseSchema` establishes the minimum required contract. Three fields are required: `title`, `date`, and `excerpt`. The `date` value is coerced, but the coercion still produces a Zod failure when the input is invalid rather than silently accepting raw values.

Common base-schema mistakes:

- Missing `title`.
- Missing `date`.
- Missing `excerpt`.
- Passing numbers or objects instead of strings where strings are expected.
- Supplying a date string that cannot be parsed into a valid date.
- Supplying `draft` or `pinned` as anything other than a boolean or undefined value.
- Leaving `coverImage` as an invalid string when a path is present but malformed.

Because `draft` and `pinned` have `optional().default(false)`, omitting them is allowed. Setting them to non-boolean values triggers type rejection.

**Section sources**
- [src/content.config.ts:5-11](file://src/content.config.ts#L5-L11)

### Per-collection extensions

Each collection extends `baseSchema` using `.extend({...})`. Adding fields there keeps the base contract stable while allowing section-specific data.

Collection schema responsibilities:

| Collection | Additional optional fields |
|---|---|
| Photography | Camera, location |
| Code | Tech list, repository URL |
| Life | Camera, location |
| Art | Medium, tools |

Extension failures occur when:
- A field expected by a template is missing but not marked optional.
- A string is passed where an array is expected, or vice versa.
- A `repo` URL string is syntactically invalid according to URL validation.
- A new collection is declared but not included in the `collections` export.

```mermaid
classDiagram
    class BaseSchema {
        +string title
        +Date date
        +string excerpt
        +string[] tags
        +boolean draft
        +boolean pinned
        +string coverImage
    }

    class PhotographySchema {
        +string camera
        +string location
    }

    class CodeSchema {
        +string[] tech
        +string repo
    }

    class LifeSchema {
        +string camera
        +string location
    }

    class ArtSchema {
        +string medium
        +string[] tools
    }

    BaseSchema <|-- PhotographySchema : "extends"
    BaseSchema <|-- CodeSchema : "extends"
    BaseSchema <|-- LifeSchema : "extends"
    BaseSchema <|-- ArtSchema : "extends"
```

**Diagram sources**
- [src/content.config.ts:5-49](file://src/content.config.ts#L5-L49)

**Section sources**
- [src/content.config.ts:12-49](file://src/content.config.ts#L12-L49)

### Unreferenced collection failure pattern

If a loader is defined but the corresponding constant is not exported via `collections`, Astro does not register it. Files scanned by that loader may either be ignored or fail depending on how the rest of the project references collections. The single authoritative registration point is the final export.

To avoid unreferenced collections:
- Keep one `defineCollection` constant per section.
- Extend only the schema you need.
- Add the constant to `collections`.
- Do not create orphaned loaders left behind by renames or reorganizations.

**Section sources**
- [src/content.config.ts:12-49](file://src/content.config.ts#L12-L49)

### Frontmatter mutation vs safe extension

A common but unsafe change is to mutate `baseSchema` directly after first use, or to redefine it later. That pattern can change validation for unrelated sections and make errors appear unexpectedly far from their source. The recommended pattern is:

1. Define shared required fields once in `baseSchema`.
2. Add optional section-specific fields via `.extend({...})`.
3. Export updated collections.
4. Update templates to accept the optional field.

This preserves least surprise and narrows validation changes to the section that needs them.

**Section sources**
- [src/content.config.ts:5-49](file://src/content.config.ts#L5-L49)

## Dependency Analysis

The build depends on package scripts, dependency versions, and Prettier configuration.

| Dependency | Role in diagnostics |
|---|---|
| `astro` | Provides content loaders and Zod-based schema validation |
| `@astrojs/mdx` | Enables MDX frontmatter parsing and rendering |
| `@astrojs/sitemap` | Adds sitemap generation but does not affect schema validation |
| `prettier` | Runs formatting but should not alter frontmatter semantics |
| `npm ci` / `install` | Determines whether dependencies are deterministic |

CI jobs pin Node version 22 and use `npm ci --legacy-peer-deps`. Local development may use any active Node version unless constrained by `.nvmrc` or another tool manager. Because the dependency resolution behavior differs between `ci` and `install`, CI mismatches can surface subtle version issues even when local builds succeed.

The `.npmrc` file sets `legacy-peer-deps=true`, matching CI behavior. This prevents peer-dependency warnings from changing install outcomes between environments.

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [.npmrc:1-1](file://.npmrc#L1-L1)
- [deploy.yml:20-45](file://.github/workflows/deploy.yml#L20-L45)
- [pr-check.yml:12-22](file://.github/workflows/pr-check.yml#L12-L22)

## Performance Considerations

Schema validation happens during content scanning and build initialization. Large collections increase the number of documents validated, so:

- Keep frontmatter minimal and stable.
- Prefer optional fields over conditional presence checks.
- Avoid deeply nested or expensive transformations inside frontmatter.
- Keep loader globs scoped to the intended directory so unnecessary files are not validated.
- Cache dependency installations in CI, as the existing workflows already do.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Quick reproduction steps

1. Install dependencies deterministically if you are reproducing CI behavior:
   - Use `npm ci --legacy-peer-deps` for exact lockfile-driven installs.
   - Use `npm install` only for local iteration where minor peer resolution differences are acceptable.
2. Run the build:
   - `npm run build`
3. Inspect the terminal output.
4. Find the failed file path in the stack trace.
5. Open that `.mdx` file and compare frontmatter against `baseSchema` and the relevant collection schema.
6. Apply the correction from the decision table below.
7. Re-run `npm run build` until the build completes.
8. Confirm CI by pushing or running the PR workflow.

**Section sources**
- [package.json:6-10](file://package.json#L6-L10)

### Error-to-fix decision table

| Observed error message pattern | Likely cause | Recommended fix |
|---|---|---|
| `Required must be a string` for `title` | Title field is missing, empty, or supplied as a non-string value | Add a string `title` frontmatter property |
| `Invalid enum` for boolean fields | `draft`, `pinned`, or another enumerated field received a string or number instead of a boolean | Set `draft` and `pinned` to proper booleans or remove them |
| Invalid date error | `date` is missing, empty, or not a parseable date value | Provide a valid ISO-compatible date string |
| `Required must be a string` for `excerpt` | Summary field is missing or wrong type | Add a string `excerpt` |
| Array type mismatch | Section expects a string array but receives a string, object, or scalar | Format `tags` or `tech` as an array of strings |
| Invalid URL | `repo` value is not a valid URL string | Provide a well-formed URL or remove the `repo` field |
| Unknown field rejected by section schema | Field exists on another section but is not allowed here | Move the file to the correct section folder, or mark the field optional in the target collection |
| File ignored or validation appears unrelated | Loader or collection was never exported | Add the collection constant to the `collections` export |

### Prettier masking frontmatter corruption

Prettier reformats JavaScript, TypeScript, and Markdown content based on `.prettierrc`. It should not rewrite YAML-style frontmatter, but formatting interactions can still mask problems:

- Long or complex frontmatter lines may be wrapped differently by editor integrations.
- A misconfigured formatter plugin or IDE setting could alter quoting around frontmatter values.
- Running `npm run format` before investigating a schema failure may hide the original character-level problem.

Safe approach:

1. Reproduce the error without running formatters first.
2. Compare the failing file against a known-good example.
3. Validate syntax before running `npm run format`.
4. After fixing, run `npm run format` so the committed state stays consistent.
5. If CI reports formatting changes alongside a build failure, fix the schema first and run formatting separately.

**Section sources**
- [.prettierrc:1-7](file://.prettierrc#L1-L7)
- [package.json:6-10](file://package.json#L6-L10)

### CI versus local install behavior

| Aspect | `npm ci` | `npm install` |
|---|---|---|
| Source of versions | Exactly `package-lock.json` | May resolve newer compatible versions |
| Determinism | High; suitable for reproducible CI builds | Lower; suitable for interactive development |
| Speed | Faster after lockfile is established | Slower because of additional resolution work |
| Peer behavior | Honors installed flags; current job uses `--legacy-peer-deps` | May warn about unmet peers |
| Risk of diverging environment | Low when lockfile matches branch | Higher if lockfile is stale |

Use `npm ci --legacy-peer-deps` to match the configured GitHub Actions workflows. If a local bug does not appear in CI, check for stale lockfiles, different Node versions, and formatter differences.

**Section sources**
- [.npmrc:1-1](file://.npmrc#L1-L1)
- [deploy.yml:26-41](file://.github/workflows/deploy.yml#L26-L41)
- [pr-check.yml:18-22](file://.github/workflows/pr-check.yml#L18-L22)

### Diagnostic playbook

1. **Validate locally before pushing.**
   - Run `npm run build`.
   - Fix every Zod error before committing.
   - Remember that a missing required field usually points directly at a specific file in the stack trace.

2. **Isolate the failing collection.**
   - Locate the file path from the error.
   - Confirm which collection loader owns the directory.
   - Compare frontmatter with `baseSchema` and the per-collection `.extend` definitions.

3. **Check optional fields carefully.**
   - `draft` and `pinned` default to `false`, so they may be omitted safely.
   - `coverImage` is optional, but malformed values can still break validation.
   - Arrays such as `tags` and `tech` must remain arrays of strings.

4. **Use type-aware checks where applicable.**
   - Run TypeScript-related checks available in your editor or project.
   - Use `astro check` when type checking helps confirm loader, collection, and data access types.
   - Treat a successful type check as complementary evidence, not a substitute for a full build.

5. **Pin runtime assumptions.**
   - Pin Node versions explicitly for predictable builds.
   - Add `.nvmrc` to describe the preferred Node version.
   - Align `.nvmrc` with CI Node version so local and CI behavior match.
   - Keep `node-version` in workflow files explicit, as in the current projects.

6. **Commit consistently formatted and validated content.**
   - Run the formatter after corrections.
   - Verify `npm ci --legacy-peer-deps` locally when diagnosing CI-only failures.
   - Push only after `npm run build` succeeds.

**Section sources**
- [src/content.config.ts:1-49](file://src/content.config.ts#L1-L49)
- [.prettierrc:1-7](file://.prettierrc#L1-L7)
- [deploy.yml:20-45](file://.github/workflows/deploy.yml#L20-L45)
- [pr-check.yml:12-22](file://.github/workflows/pr-check.yml#L12-L22)

## Conclusion

Most noni-portfolio build failures originate from MDX frontmatter not matching the Zod schemas in `src/content.config.ts`. The reliable diagnosis path is simple: run `npm run build`, read the Zod error, find the file path, and compare the document against `baseSchema` and the owning collection's `.extend` definition.

Follow these principles:
- Keep required frontmatter complete and correctly typed.
- Extend per-collection schemas rather than mutating shared base types.
- Place files under sections whose schemas accept their fields.
- Register every loader through the `collections` export.
- Reproduce locally with deterministic installs.
- Match CI Node versions, dependency flags, and formatter settings.

When validation is treated as a guardrail rather than a vague blocker, frontmatter errors become fast, localized fixes instead of mysterious CI failures.