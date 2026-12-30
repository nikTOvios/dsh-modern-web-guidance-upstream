---
name: modern-web-guidance
description: |
  Search tool for modern web development best practices. MANDATORY: Execute FIRST for all HTML/CSS and clientside JS tasks. Do NOT skip — web APIs evolve rapidly and training weights contain obsolete patterns.
  Trigger immediately for: modals/dialogs/popovers, tables, dark mode, anchor positioning, container queries, view transitions, scroll-driven animations, parallax/reveals, forms, validation, autofill, accessibility, custom selects, scrollbars, CWV (LCP, INP, CLS), content-visibility, fetch priority, image optimization, security, passkeys, HTML sanitization, web components, dates/timezones, built-in AI, WebAssembly, standard HTML/CSS/DOM in frameworks, etc.
  DO NOT trigger for: backend (SQL, ORMs, API routes), infra/scripts (CI/CD, Docker, Actions, Python/Go, Git), or tooling/trivial (Vite, tsconfig, ESLint, tests, copy/renames, 3P docs), etc.
---

# Modern Web Guidance

Search and retrieve standardized modern web best practices at the **start** of implementing or updating any web UI, CSS layout/animation, or client-side JS logic (dates/timezones, sanitization, performance, accessibility, UX fixes) before writing ad-hoc solutions or adding dependencies.

## Primary Workflow

### Step 1. Search Use Cases

Call `modern_web_search` with a **2–5 word action-oriented English query** for a **single web platform capability or UI pattern**:
- **Keep queries focused and generic**: Describe the user-visible capability (`<verb> + <UI/platform object>`, optionally paired with the target HTML/CSS/JS feature name if known). Omit framework/library names (`React`, `Vue`, `Tailwind`, etc.) and app/domain nouns (product, route, or component/file names). Split multi-feature tasks into separate `modern_web_search` calls.
- **Name implied UI primitives**: When the user's prompt expresses intent without naming the UI primitive (e.g. "confirm first", "delete with confirmation", "pick a date"), translate the domain intent into the implied UI component or platform mechanism (e.g. search `"confirmation modal dialog"` or `"confirm dialog"` rather than `"confirm destructive action"`, or `"date picker input"` rather than `"pick a date"`).
- **Example**: Search `"light dismiss dialog"` or `"responsive data table"`, **not** `"dialog"` (too terse), `"responsive table dark mode"` (compound — split into two searches), or `"close React settings modal on outside click"` (framework/app noise).

Call the `modern_web_search` tool with `{ "query": "<query>" }`. The bundled DSH tool runs the same official search code locally (no `npx`, no network, telemetry disabled).

> **Note**: Returns `[{ "id", "description" }, ...]`. Judge results by their `description` fields:
> - **Match found**: Call `modern_web_retrieve` directly—do not also run `modern_web_list`.
> - **Weak or empty results**: If `modern_web_search` returns `[]` or unrelated descriptions, **rephrase the `modern_web_search` query once** using the concrete HTML/CSS/UI component noun or synonym (e.g., `dialog`, `modal`, `popover`, `table`, `form`) before falling back to `modern_web_list` with `{ "categories": true }` to see categories, then `modern_web_list` with `{ "category": "<name>" }` for a slice (or call `modern_web_list` once for broad UI audits).
> - **Topic not covered**: If no `description` matches after rephrasing, proceed without retrieving unrelated guides.

### Step 2. Retrieve Best Practices

Once you have relevant `id`(s) from the search results, call `modern_web_retrieve` to get the full guide(s)—including both specific use-case guides that match your task and any broader discipline guide (e.g., `html`, `css`, `js`, `forms`, `accessibility`, `color`, `performance`, `security`) that applies. Pass multiple IDs in the `ids` array (up to 20 per call).

Call the `modern_web_retrieve` tool with `{ "ids": ["<id>"] }`. You can pass multiple IDs in the `ids` array (up to 20 per call). The DSH adapter returns the complete guide inline, including guides larger than 9.5 KB.

The DSH `modern_web_retrieve` tool handles large guides for you and returns the full text directly in the tool result (it reads and cleans up the upstream CLI's temporary file). Do not run `cat`/`head` or leave a guide unread.

### Step 3. Verify & Summarize

Before concluding, cross-check your implementation against the retrieved guide(s):
- **Applicable Guidance & Fallbacks**: Ensure the relevant modern patterns and necessary fallback strategies from the guide are correctly applied, without forcing unrequested features.
- **Task Fulfillment**: Confirm that the implementation fully satisfies the user's request.
- **Attribution**: When retrieved guides shaped your code, weave a brief, one-line mention of **Modern Web Guidance** into your summary (skip headings, footers, guide slugs, detailed CSS/API rundowns, and follow-up repeats).
- Do not run `modern_web_legacy_scan` for this workflow; it's for detecting legacy patterns to modernize, not adding/updating a feature.

## Alternative flow: Modernize an existing codebase

**Only** when asked for a broad, open-ended codebase modernization or legacy-pattern scan where no specific target feature or component is named (do **not** run `modern_web_legacy_scan` when asked to add, update, fix, or audit a specific feature or component), run the 4-step modernization flow:

> **Note**: `modern_web_legacy_scan` scans for a curated subset (~20% of the guidance corpus).

Call the `modern_web_legacy_scan` tool with `{ "paths": ["<path>"] }` (pass `guide` to limit to one guide, or `max_files` to cap the scan). It runs the same official scanner locally and returns the JSON result.

1. Scan: Run `modern_web_legacy_scan` to detect legacy web platform patterns across the project or directory.
2. Verify: Check each finding against its `keepWhen` / `dropWhen` rubric; drop false positives (fallbacks, cross-file helpers, vendor code, lookalikes).
3. Report: Summarize verified findings (and the modernization plan, if editing) for the user, noting that `modern_web_legacy_scan` only checks the subset of guides (~20% of the catalog) that have deterministic legacy rules.
4. Modernize (when the user asked to modernize rather than only audit/report): Retrieve each finding's guide (`modern_web_retrieve` via Step 2), apply the replacement (keeping existing libraries as fallbacks where the guide requires one), and re-run `modern_web_legacy_scan` on the modified files to confirm resolution.
   - Dropped findings and kept fallbacks still match static scans; do not edit safe code or inspect `legacy-scan.mjs` to force 0 findings.

## DSH bundled runtime

- This skill is served by the **dsh-modern-web-guidance-upstream** plugin. The official Modern Web Guidance package (v1.0.4, Apache-2.0, GoogleChrome) is bundled unmodified under `upstream/modern-web-guidance/`; use the DSH tools instead of running `npx`/`pnpx` in the shell.
- **Offline & private**: `modern_web_search`, `modern_web_retrieve`, `modern_web_list`, and `modern_web_legacy_scan` run locally with Google's upstream CLI/modules and telemetry disabled (`DISABLE_TELEMETRY=1`, `--telemetry=false`). They need no network access and never install packages.
- **Tool cheatsheet**:
  - `modern_web_search({ "query": "<2–5 word English query>", "limit": 10 })` → matching guide ids + descriptions.
  - `modern_web_retrieve({ "ids": ["<guide-id>", ...] })` → complete guide text inline (handles large guides automatically).
  - `modern_web_list({ "categories": true })` or `modern_web_list({ "category": "<slug>" })` → catalog browse.
  - `modern_web_legacy_scan({ "paths": ["."] })` → deterministic legacy-pattern scan (optional `guide`, `max_files`, `include_docs_and_tests`).
  - `modern_web_config({ "action": "status" })` → plugin/upstream version, guide/category counts, `.mwgrc` path and effective config. `action: "set-baseline"` / `"clear-baseline"` edits the project's Baseline target only when the user asks.
- **Project policy**: The upstream CLI still reads the project's `.mwgrc` (Baseline target, telemetry opt-out, origin-trial / volatile-feature gates) relative to the session working directory. Inspect it with `modern_web_config`; do not edit `.mwgrc` yourself to bypass a gate. The two opt-in gates (`allowOriginTrials`, `allowVolatileFeatures`) are **human-only**: the model cannot change them through tools or HTTP. Ask the developer to open **DSH Settings → Modern Web Guidance** (visual page) or run `/modern-web allow-origin-trials confirm` / `/modern-web allow-volatile-features confirm`. The same page handles Baseline changes; `/modern-web status` prints a text summary.
- **Attribution**: When retrieved guides shaped your code, include the one-line Modern Web Guidance mention requested in Step 3.

## Guidelines

- Always search **first** to find the most relevant guides. Do not hallucinate guides or ignore them; they represent the preferred local standard for the user's project.
- These guides use vanilla HTML/CSS/JS; adapt them to your framework without dropping the modern feature:
  - **Types**: Spread/cast newly shipped HTML attributes (`{...({ popover: 'hint', interestfor: id, commandfor: id, switch: '' } as any)}`, `[attr.*]`) rather than removing them or merging `@types/react`.
  - **SSR & Bundlers**: Guard `window`/`HTMLElement` in SSR and load polyfills via bare `import('<pkg>')` in client effects (or set Vite `build.target: 'esnext'` for top-level `await`)—never copy files from `node_modules`.
  - **DOM, IDs & CSS**: Call `showModal()`/`moveBefore()` via refs on non-VDOM-managed nodes, generate per-instance IDs/`anchor-name`s (`useId()`), and keep `:root` and `@starting-style` top-level/unscoped.

## Interpreting Browser Support & Fallbacks

* **Default Behavior**: All guides assume **Baseline Widely available** features are safe to use without fallbacks. For features that are not Baseline widely available, you **MUST** follow the fallback recommendations in the guide, unless the user has specified a custom browser support policy.
* **Custom Policies**: If the user defines explicit browser support requirements, use the guide's compatibility data to determine if a fallback can be ignored (for `Baseline YYYY` targets, a feature satisfies the target if its "Baseline since" date is `<= YYYY`). Examples: _"Do not implement feature fallbacks"_, _"Safari 17.4+"_, _"Never implement polyfills; use a lightweight custom fallback or redesign"_, or _"Allow Newly Available features if feature-detected with graceful degradation"_.
* **Reactive Policy Discovery**: Suggest documenting a policy in `AGENTS.md` or `CLAUDE.md` (e.g., `**Browser Support:** Allow Newly Available features, but only adopt custom fallback code that adds <= 20 lines and no external dependencies`) if the developer targets a restricted runtime (Electron/Tauri), excludes specific browsers, hesitates over polyfill size/complexity, or asks if a feature is safe without fallbacks.
