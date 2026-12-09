# PromptWars First-Iteration Playbook (`checklist.md`)

Use this checklist from **Iteration 1** on every future PromptWars build so Code Quality, Testing, Security, Accessibility, Efficiency, and Problem Alignment start at 95–100/100 without needing late-stage rewrites.

---

## 1. Product & Problem Statement Alignment
- [ ] **Solve the exact user workflow end-to-end:** Map every requirement in the prompt to a concrete interactive UI control and backend route before writing code.
- [ ] **Resilient AI + Live Data Fallbacks:** Never let missing API keys or upstream timeouts crash the app. Implement:
  - A model cascade (e.g., `gemini-2.5-flash` -> `gemini-2.0-flash` -> `gemini-1.5-flash`) with strict `responseSchema` JSON constraints.
  - Deterministic, domain-grounded heuristic fallbacks (e.g., diurnal curves, EPA AQI calculators, route exposure scoring) whenever live APIs or keys are unavailable.
- [ ] **High-signal interactive features:** Include live interactive charts, spatial/map visualization when location/routing applies, user profile customization with explicit re-evaluate actions, and grounded Q&A.

---

## 2. Architecture & Code Quality (Build Clean on Day 1)
- [ ] **Keep `page.tsx` thin (~100 lines):** Compose declarative JSX from focused components (`src/components/*`) and extract state/fetching orchestration into a custom hook (`src/hooks/*`).
- [ ] **Pure, testable domain modules (`src/lib/*`):** Keep business logic, prompt builders, parsers, and scoring outside React components and Next.js route handlers so everything is unit-testable.
- [ ] **Single source of truth for constants:** Centralize thresholds, color bands, legends, and defaults (e.g., `AQI_BANDS`, `DEFAULT_FAMILY_PROFILE`) so UI legends, classifiers, and `tailwind.config.ts` never drift.
- [ ] **Zero `any` types:** Enable `"strict": true` in `tsconfig.json`. Type all API payloads and use `unknown` in `catch` blocks with a shared `getErrorMessage(err)` helper.
- [ ] **Shared HTTP & formatting utilities:** Centralize `fetchJsonWithTimeout` (`AbortController` + `clearTimeout` in `finally`) and date/time formatting helpers instead of repeating `fetch` timeout boilerplate across routes.
- [ ] **Clean CSS over inline styles:** Put layout and component styles into semantic classes in `globals.css`. Reserve inline `style={{ ... }}` strictly for dynamic runtime values (e.g., AQI colors, bar heights).
- [ ] **Zero dead code or leftover prototypes:** Delete unused components, unused config constants, and static prototype `.html` files before committing; keep `README.md` clean UTF-8.
- [ ] **Tooling scripts from Commit 1:** Add `.eslintrc.json` (`next/core-web-vitals`) plus `"lint"`, `"typecheck"`, `"test"`, and `"test:coverage"` scripts in `package.json`. Maintain **0 ESLint warnings/errors**.

---

## 3. Security Hardening
- [ ] **HTTP Security Headers in `next.config.mjs`:** Configure `headers()` with:
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
  - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
- [ ] **HTML / XSS Sanitization:** Escape dynamic strings (`escapeHtml`) before interpolating into any HTML string (such as Leaflet `.bindPopup()`, `.bindTooltip()`, or `L.divIcon()`).
- [ ] **Strict API Input Validation:** Validate and bound query/body inputs (`parseCoordinates`, `normalizeFamilyProfile`, `typeof === "string"`, `.slice(...)` length limits) so malformed JSON or non-string fields return `400` or safe defaults rather than `500 TypeError`.
- [ ] **Secrets Hygiene:** Keep API keys strictly server-side (`process.env.*`), gitignore `.env*.local`, and commit `.env.local.example` with placeholders only.

---

## 4. Accessibility (WCAG AA)
- [ ] **Semantic Landmarks & Headings:** Use `<header>`, `<main>`, `<aside>`, `<footer>`, and a valid `<h1>` -> `<h2>` -> `<h3>` hierarchy.
- [ ] **Explicit Labels & Units:** Add `aria-label` to search/chat inputs, map regions (`role="region"`), button groups (`role="group"`), and data-viz bars (announcing units like `µg/m³` and AQI rather than bare numbers).
- [ ] **Interactive State & Live Regions:**
  - `aria-pressed` on toggle chips/bars
  - `aria-expanded` on collapsible/switchable panels
  - `role="alert"` on error banners
  - `role="log"` + `aria-live="polite"` on live chat feeds
- [ ] **Theme Contrast & Focus Rings:** Verify text/error banner contrast in both light and dark modes (`prefers-color-scheme: dark` + `[data-theme="dark"]`) and keep a high-contrast `:focus-visible` outline.

---

## 5. Efficiency & Performance
- [ ] **Edge Runtime + Caching:** Use `export const runtime = "edge"` on lightweight proxy/AI API routes and set `Cache-Control: public, s-maxage=300, stale-while-revalidate=600` on read endpoints.
- [ ] **Code Splitting for Browser Libraries:** Load heavy client-only libraries (like Leaflet) via `next/dynamic(..., { ssr: false })` with a loading placeholder.
- [ ] **Parallel Async & Bounded Timeouts:** Run independent geocoding/API fetches with `Promise.all` and guard every upstream `fetch` with an explicit `AbortController` timeout.

---

## 6. Testing & CI Automation (Target 95%+ Coverage from Day 1)
- [ ] **Test Stack Setup:** Install `vitest`, `@vitest/coverage-v8`, `@vitejs/plugin-react`, `jsdom`, `@testing-library/react`, and `@testing-library/jest-dom` on day 1.
- [ ] **Enforce Coverage Thresholds in `vitest.config.ts`:**
  - Include `src/lib/**`, `src/hooks/**`, `src/app/api/**`, `src/components/**`, `src/app/page.tsx`, and `src/app/layout.tsx`.
  - Set `thresholds: { lines: 95, statements: 94, functions: 95, branches: 85 }`.
- [ ] **Cover All 4 Test Layers (Timezone-Independent):**
  1. **Unit Tests (`src/lib/*.test.ts`):** Exact threshold boundaries, timeouts, HTML XSS escaping, AI fallback cascades, and local-date formatting (never depend on machine timezone).
  2. **API Route Tests (`src/app/api/*.test.ts`):** Happy `200` paths, `400`/`404` validation, non-string/malformed payloads, upstream failure fallbacks, and mocked AI responses.
  3. **Component & Layout Tests (`src/components/*.test.tsx`, `src/app/layout.test.tsx`):** User interactions, loading/disabled states, ARIA attributes, and mocked browser libraries (e.g., Leaflet).
  4. **Full-Page Integration Tests (`src/app/page.test.tsx`):** Complete user flows plus offline/network-error recovery states.
- [ ] **GitHub Actions CI (`.github/workflows/ci.yml`):** Run `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test:coverage`, and `pnpm build` on every push/PR to `main`.

---

## 7. Pre-Submission Release Gate
- [ ] Run the full local verification pipeline after the final edit:
  ```bash
  pnpm lint && pnpm typecheck && pnpm test:coverage && pnpm build
  ```
- [ ] Confirm `git status` has no stray temp files, build artifacts, or `.env` secrets.
- [ ] Push to `main` and deploy/verify the live production URL returns `HTTP 200` with expected security headers before clicking **Re-evaluate / Submit**.
