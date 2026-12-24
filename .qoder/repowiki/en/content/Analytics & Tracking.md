# Analytics & Tracking

<cite>
**Referenced Files in This Document**
- [BaseLayout.astro](file://src/layouts/BaseLayout.astro)
- [astro.config.mjs](file://astro.config.mjs)
- [package.json](file://package.json)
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

## Introduction
This document describes the analytics implementation for the noni-portfolio site. The site is a statically generated Astro portfolio that captures pageviews and traffic events through GoatCounter, a lightweight, privacy-first alternative to consent-heavy analytics providers. GoatCounter is loaded via an inline script tag pointing at `//gc.zgo.at/count.js` inside `src/layouts/BaseLayout.astro`. Because the site is pre-rendered, the tracking code has no impact on the build output; it executes only in the visitor's browser and reports aggregated metrics over the network to the hosted GoatCounter backend.

The goal of this section is to explain what is implemented, why GoatCounter fits a minimalist, privacy-conscious philosophy, how to customize or disable the tracker, and how to troubleshoot common issues such as ad blockers, noisy development traffic, and content security policy (CSP) restrictions.

## Project Structure
The analytics code lives entirely in one layout file that every page inherits. No additional configuration, build-step plugins, or third-party dependencies are involved. The relevant files are:

- `src/layouts/BaseLayout.astro` — the root HTML template that injects the GoatCounter `<script>` element into the `<body>` of every rendered page.
- `astro.config.mjs` — declares the Astro site origin (`https://ninobanjaluka.github.io`); this value is used for canonical URLs and Open Graph links but is **not** used by the analytics loader itself.
- `package.json` — contains no analytics dependency, confirming that GoatCounter is pulled in at runtime from its own CDN.
- `README.md` — describes the project purpose and live host; confirms the GitHub Pages destination.

```mermaid
graph TB
    Layout["src/layouts/BaseLayout.astro"]
    Config["astro.config.mjs"]
    Package["package.json"]
    GoatScript["//gc.zgo.at/count.js<br/>(CDN-hosted)"]
    GoatBackend["https://ninobanjaluka.goatcounter.com/count<br/>(GoatCounter backend)"]
    Visitors["Browser / Visitor"]

    Layout -->|loads at runtime| GoatScript
    Visitors -->|GETs page with injected script| Layout
    Visitors -->|XHR POST aggregated data| GoetBackend
    GoatScript --> GoetBackend
```

**Diagram sources**
- [BaseLayout.astro:186-191](file://src/layouts/BaseLayout.astro#L186-L191)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [package.json:1-21](file://package.json#L1-L21)

**Section sources**
- [BaseLayout.astro:1-120](file://src/layouts/BaseLayout.astro#L1-L120)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)
- [package.json:1-21](file://package.json#L1-L21)

## Core Components
At the heart of the analytics implementation is a single `<script>` element injected by the base layout. It uses two attributes:

- `data-goatcounter` — the full URL of the GoatCounter endpoint bound to this site. In this repository the value is `https://ninobanjaluka.goatcounter.com/count`, which encodes both the GoatCounter hosting domain and the account namespace.
- `src="//gc.zgo.at/count.js"` — the async-loaded tracker library hosted on GoatCounter's global CDN.

Because `src` omits a scheme, the browser resolves it against the current page protocol, so the same snippet works identically over HTTP during local previews and HTTPS on production. The `async` attribute ensures the tracker does not block rendering of the static HTML.

No JavaScript logic is written by hand: the external `count.js` module reads `data-goatcounter`, initializes a tracker bound to that account, registers a default pageview observer, and fires an initial request after each navigation event. All of this happens client-side, with no access to the visitor's cookies beyond what the tracker itself manages.

```mermaid
flowchart TD
    Start(["Static HTML arrives in browser"]) --> Inject["Layout renders <script> element"]
    Inject --> LoadJS["Browser loads //gc.zgo.at/count.js"]
    LoadJS --> Parse["Tracker reads data-goatcounter URL"]
    Parse --> Init["Initialize tracker for ninobanjaluka account"]
    Init --> Observe["Attach pageview observer"]
    Observe --> Send["Send aggregated pageview event to<br/>https://ninobanjaluka.goatcounter.com/count"]
    Send --> Done(["Metrics visible in GoatCounter dashboard"])
```

**Diagram sources**
- [BaseLayout.astro:186-191](file://src/layouts/BaseLayout.astro#L186-L191)

**Section sources**
- [BaseLayout.astro:180-191](file://src/layouts/BaseLayout.astro#L180-L191)

## Architecture Overview
The analytics architecture deliberately stays minimal. There is no server-side component, middleware, cookie-consent gate, or feature flag controlling whether the tracker runs. The lifecycle is entirely defined by the browser:

1. During the build, Astro pre-renders all pages. The `<script is:inline src="//gc.zgo.at/count.js">` markup is copied verbatim into the final HTML.
2. When a user loads any page, the browser parses the HTML, encounters the `<script>` tag, and fetches `count.js` asynchronously from the GoatCounter CDN.
3. Once the script is available, it identifies the GoatCounter account from the `data-goatcounter` attribute and attaches a default pageview listener.
4. On subsequent SPA-like navigations within the same page lifetime, the tracker increments a counter and batches a request to the configured endpoint.
5. GoatCounter stores the aggregated count for that account; the dashboard displays it. Nothing about this flow changes the static bundle size.

```mermaid
sequenceDiagram
    participant Browser as "Visitor Browser"
    participant Site as "Astro Static Pages"
    participant CDN as "gc.zgo.at (CDN)"
    participant GC as "GoatCounter Backend"

    Browser->>Site: GET /page
    Site-->>Browser: Rendered HTML + <script src="//gc.zgo.at/count.js">
    Browser->>CDN: Fetch count.js (async)
    CDN-->>Browser: count.js
    Browser->>Browser: Tracker reads data-goatcounter
    Browser->>GC: POST aggregated pageview
    GC-->>Browser: 204/No Content
    Note over Browser,GC: Events accumulate per GoatCounter account
```

**Diagram sources**
- [BaseLayout.astro:186-191](file://src/layouts/BaseLayout.astro#L186-L191)

## Detailed Component Analysis

### GoatCounter Script Injection in BaseLayout.astro
The base layout composes the entire HTML shell: meta tags, Open Graph data, structured data, navigation, and the analytics `<script>`. The relevant block is placed near the closing `</body>` tag so that it does not block the critical rendering path.

Key behavioral points derived from the source:

- The tracker URL is fully qualified and includes the account name (`ninobanjaluka`), making it easy to swap accounts later by editing a single string constant.
- The script is marked `is:inline` (Astro's marker for direct output) and `async`, keeping it free of bundling concerns.
- There is no conditional guard around the script; analytics run whenever the page loads, regardless of environment.

**Section sources**
- [BaseLayout.astro:180-191](file://src/layouts/BaseLayout.astro#L180-L191)

### Why GoatCounter Aligns With the Minimalist Philosophy
The site was created as a fast, self-contained static blog and portfolio hosted on GitHub Pages, with an explicit emphasis on simplicity and personal expression rather than engagement optimization. GoatCounter fits this profile because:

- It requires no consent banner or privacy-policy-level gatekeeping, keeping the UI clean and the layout free of conditional rendering complexity.
- It avoids setting persistent cross-site cookies and fingerprinting techniques that would otherwise require user consent under strict interpretations of GDPR.
- It tracks aggregate traffic instead of individual profiles, which keeps the collected data strictly necessary for the stated purpose of understanding page interest.
- It adds zero dependencies to the build, aligning with the project's reliance on the platform's built-in tooling.

**Section sources**
- [BaseLayout.astro:180-191](file://src/layouts/BaseLayout.astro#L180-L191)
- [README.md:1-36](file://README.md#L1-L36)

### Privacy Considerations and GDPR Implications
From a privacy perspective, GoatCounter operates without storing identifying cookies on the site's behalf and without fingerprinting device attributes. This means:

- There is no third-party cookie to manage via a consent dialog.
- There is no need to render a cookie banner or implement preference storage just to enable analytics.
- Data remains bounded to the GoatCounter account namespace associated with the supplied `data-goatcounter` URL.

GDPR implications are therefore reduced but not eliminated. Operators should still consider:

- Whether publishing aggregate metrics publicly (for example, a public dashboard) should remain enabled.
- Retention settings configured within the GoatCounter account to limit how long raw logs are kept.
- Transparent disclosure in a privacy notice describing that a lightweight, cookie-free analytics script is loaded.

**Section sources**
- [BaseLayout.astro:186-191](file://src/layouts/BaseLayout.astro#L186-L191)

### Tracking Lifecycle in a Statically Rendered Site
Because Astro produces static HTML, the tracking behavior is independent of the build. A useful mental model:

```mermaid
flowchart TD
    A["astro build produces .html files"] --> B["No analytics JS included beyond the <script> tag"]
    B --> C["Visitor opens page in browser"]
    C --> D["HTML parsed; <script src='//gc.zgo.at/count.js'> queued"]
    D --> E["count.js fetched from GoatCounter CDN"]
    E --> F["Tracker initialized from data-goatcounter"]
    F --> G["Initial pageview reported once per load"]
    G --> H["Navigation events batched and submitted"]
```

**Diagram sources**
- [BaseLayout.astro:186-191](file://src/layouts/BaseLayout.astro#L186-L191)
- [astro.config.mjs:1-15](file://astro.config.mjs#L1-L15)

### How Pageviews and Traffic Are Captured
The implementation relies on the tracker's default behavior rather than custom instrumentation:

- Every navigation results in one aggregated pageview recorded under the account named in `data-goatcounter`.
- Referrer information, user agent hints, and viewport dimensions contribute to standard traffic fields in the GoatCounter dashboard.
- Because the tracker is loaded from GoatCounter's global CDN, the request originates from the visitor, not the origin server, and the site receives no personal identifiers in its own logs.

No manual `track()` call is present in this repository, so there is nothing to maintain or remove if usage patterns change.

**Section sources**
- [BaseLayout.astro:186-191](file://src/layouts/BaseLayout.astro#L186-L191)

### Customizing or Disabling Analytics

#### Configuring the Account Identifier
The account is identified by the value of the `data-goatcounter` attribute. To point the same site to a different GoatCounter account:

1. Locate the `<script>` block inside `src/layouts/BaseLayout.astro`.
2. Replace the URL in `data-goatcounter` with the new endpoint, for example `https://new-account.goatcounter.com/count`.
3. Keep the `src` pointing at `//gc.zgo.at/count.js`, since that is the shared loader module.
4. Rebuild and publish the site; the existing HTML will already carry the updated account.

There is no separate configuration object in `astro.config.mjs` for analytics, so changing the identifier is intentionally a small, localized edit.

#### Disabling Analytics Entirely
To stop reporting without deleting the account:

- Remove the `<script is:inline src="//gc.zgo.at/count.js">` block from `src/layouts/BaseLayout.astro`, or
- Comment it out, or
- Move it behind a future toggle if you ever introduce a layout-level flag.

Since the script loads from an external CDN, removing it also removes the outbound network request.

#### Verifying Events
After deploying a change, verify delivery by:

- Opening the site in a private/incognito window to avoid cached state.
- Navigating through several pages and returning to the home route.
- Checking the real-time and traffic views in the corresponding GoatCounter dashboard at `https://<account>.goatcounter.com/admin`.
- Inspecting the Network tab for an XHR POST to `https://<account>.goatcounter.com/count`.

If requests are missing, consult the troubleshooting section below before assuming a configuration error.

```mermaid
flowchart TD
    Change["Edit data-goatcounter in BaseLayout.astro"] --> Build["Run astro build"]
    Build --> Deploy["Deploy static assets"]
    Deploy --> Visit["Visit the published site"]
    Visit --> Check["Inspect Network panel for POST to goatcounter.com/count"]
    Check --> Dashboard["Confirm metric appears in GoatCounter dashboard"]
```

**Diagram sources**
- [BaseLayout.astro:186-191](file://src/layouts/BaseLayout.astro#L186-L191)

### Development Environment and Noisy Test Traffic
A known practical detail: because the script has no environment guard, previewing locally (`npm run dev`) can report pageviews to your live GoatCounter account if the preview URL happens to resolve the published asset. Consequences include inflated traffic counts and potentially misleading real-time graphs. Mitigations:

- Confirm the preview URL matches the account expected in `data-goatcounter`; mismatched previews may silently route to a different account's log.
- For isolated testing, create a dedicated temporary GoatCounter account solely for development verification, then switch back afterward.
- Prefer verifying builds by viewing the emitted HTML source and asserting the presence or absence of the `<script>` block when adding toggles.

[No sources needed since this section provides general guidance]

### CSP Concerns Around External Script Loading
When a Content Security Policy restricts loading scripts from arbitrary domains, the default setup may be blocked. Two considerations apply:

- The tracker is loaded from `//gc.zgo.at`, so a directive such as `script-src 'self'` would reject it. Allow the GoatCounter domain explicitly where needed.
- If `default-src 'self'` is enforced, remember that the outbound request is a fetch/XMLHttpRequest triggered by the externally loaded module, not an inline handler. Some CSP forms also constrain worker/script creation. Add `connect-src https://*.goatcounter.com` if you want the telemetry POST through.

```mermaid
flowchart TD
    CSP["CSP applied by server or extension"] --> Eval{"Is gc.zgo.at allowed?"}
    Eval -->|Yes| LoadOK["count.js executes and reports"]
    Eval -->|No| Block["Script blocked; no tracking occurs"]
    Block --> FixAdd["Allow connect-src + script-src for *.goatcounter.com"]
```

[No sources needed since this diagram expresses a conceptual policy interaction]

## Dependency Analysis
The analytics chain introduces exactly one runtime dependency, and it is declared by the `<script>` element rather than by the package manager. This is a deliberate architectural choice aligned with the project's minimal footprint.

```mermaid
graph LR
    Pkg["package.json dependencies"]
    Astro["Astro runtime"]
    Layout["BaseLayout.astro"]
    CDN["gc.zgo.at (CDN)"]
    GC["GoatCounter Backend"]

    Pkg --> Astro
    Astro --> Layout
    Layout --> CDN
    CDN --> GC
```

**Diagram sources**
- [package.json:1-21](file://package.json#L1-L21)
- [BaseLayout.astro:186-191](file://src/layouts/BaseLayout.astro#L186-L191)

**Section sources**
- [package.json:1-21](file://package.json#L1-L21)
- [BaseLayout.astro:186-191](file://src/layouts/BaseLayout.astro#L186-L191)

## Performance Considerations
The analytics script is loaded synchronously in the HTML stream but marked `async`, meaning it is downloaded in parallel with other resources and executed out of order. Its effects on performance are negligible for this use case because:

- It does not register blocking listeners until after download.
- The tracker performs a single beacon-style POST rather than polling.
- No analytics libraries are bundled, so the site's JS payload stays minimal.

If the operator later tightens build output further, moving the script deeper into the body — as it currently is — preserves that advantage.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

| Symptom | Likely Cause | Recommended Action |
| --- | --- | --- |
| No events appear in the dashboard | Ad blocker or privacy extension blocks `gc.zgo.at` | Exclude the GoatCounter domain from blocker rules and retest |
| Events appear under the wrong account | `data-goatcounter` points at a different account | Edit the URL in `src/layouts/BaseLayout.astro` and republish |
| Dev environment inflates production counts | Local preview shares the live account ID | Use a temporary development-only account or temporarily comment out the script |
| CSP blocks tracking | `script-src` or `connect-src` disallows `*.goatcounter.com` | Add explicit allowances for the CDN and backend origins |
| Requests succeed but metrics do not update | Cached response or stale session view | Clear browser cache, open the dashboard manually, and refresh |
| Page does not load because the tracker fails | Mis-typed account endpoint | Validate the format matches `https://<account>.goatcounter.com/count` |

For targeted debugging:

1. Open DevTools, reload a page, and inspect the Network waterfall for `count.js`.
2. Confirm the returned script defines the expected initialization API by checking the console for errors.
3. Verify the POST payload target matches the account in `data-goatcounter`.
4. Cross-check with the GoatCounter admin interface using a logged-out or private-window view to rule out session state.

**Section sources**
- [BaseLayout.astro:186-191](file://src/layouts/BaseLayout.astro#L186-L191)

## Conclusion
The analytics layer in this project is intentionally tiny: one layout-level `<script>` element pointing at GoatCounter's globally hosted tracker, identified by an account-scoped `data-goatcounter` URL. It captures aggregate pageviews without cookies, fingerprinting, or build-time coupling, which keeps the static site fast, portable, and consistent with a privacy-respecting, minimalist design.

Customization is confined to a single line in `src/layouts/BaseLayout.astro`, and disabling is equally straightforward. Because the tracker is loaded and driven entirely at runtime, operators retain full control: they can rotate accounts, remove telemetry, and tune their retention settings independently of the site build. The remaining operational work centers on ad-blocker exclusions, avoiding accidental test traffic during development, and applying appropriate CSP directives if the deployment enforces stricter loading policies.