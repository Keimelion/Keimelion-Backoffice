# Keimelion Backoffice

**The admin backoffice for [Keimelion](https://keimelion.com)** — collaborative wishlists.

![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=next.js&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.x-06B6D4?logo=tailwindcss&logoColor=white)
![TanStack Query](https://img.shields.io/badge/TanStack_Query-5.x-FF4154?logo=reactquery&logoColor=white)

---

## Getting started

> Prerequisites:
>
> - **Node.js v20+**
> - A running Keimelion API, reachable at `NEXT_PUBLIC_API_URL` (see its README).

```bash
npm install
cp .env.example .env.local
npm run dev
```

The backoffice is available at **http://localhost:3001** (the API uses 3000).

### Adding UI components

shadcn/ui is already initialized with a **Stone** base. To add a new component:

```bash
npx shadcn add <component-name>
# example: npx shadcn add table dialog toast
```

---

## Stack

| Layer         | Tech                                                                                                                                                                  |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework     | [Next.js 16](https://nextjs.org) — App Router, React Server Components, Turbopack, standalone output                                                                  |
| UI            | [shadcn/ui](https://ui.shadcn.com) — Radix primitives + Tailwind                                                                                                      |
| Icons         | [lucide-react](https://lucide.dev)                                                                                                                                    |
| Theme         | [next-themes](https://github.com/pacocoursey/next-themes) — light / dark / system                                                                                     |
| Styling       | [Tailwind CSS v4](https://tailwindcss.com)                                                                                                                            |
| Font          | [Inter](https://fonts.google.com/specimen/Inter) via `next/font`                                                                                                      |
| HTTP client   | [`@keimelion/sdk`](https://www.npmjs.com/package/@keimelion/sdk) — single `apiClient` with auth, `Accept-Language` and session refresh                                |
| Data fetching | [TanStack Query v5](https://tanstack.com/query)                                                                                                                       |
| Client state  | [Zustand](https://zustand-demo.pmnd.rs) — locale store                                                                                                                |
| Validation    | [Zod](https://zod.dev)                                                                                                                                                |
| Tests         | [Vitest](https://vitest.dev) + [React Testing Library](https://testing-library.com/react) — jsdom; [Playwright](https://playwright.dev) smoke specs with a mocked API |

---

## Design system

Design tokens live in **`src/styles/tokens.css`** as the single source of truth — brand palette, neutral scale (stone), semantic tokens for light (`:root`) and dark (`.dark`) modes, and notification variant colors, all as CSS custom properties. Tailwind consumes them via `@theme inline` in `src/app/globals.css`. Component CSS files (`sonner.css`, etc., plain CSS with native nesting) reference the same variables (e.g. `--variant-error` for toast colors) — one place to change a color, everything downstream stays in sync.

### Brand palette (Refreshing Summer Fun)

| Token         | Hex       | Usage                                             |
| ------------- | --------- | ------------------------------------------------- |
| `brand-navy`  | `#023047` | Deep accent — used as `--primary-foreground`      |
| `brand-amber` | `#ffb703` | **Primary** — buttons, active states, focus rings |

The full 5-color palette (adding `brand-sky #8ecae6`, `brand-teal #219ebc`, `brand-tiger #fb8500`) is available in the design system doc — re-expose as CSS vars + `@theme inline` when a use case appears.

Use semantic tokens for interactive elements — `bg-primary`, `text-primary-foreground`, `border-border`, `bg-destructive`, etc. — and the raw brand tokens (`bg-brand-amber`, `text-brand-navy`) for one-off accents.

### Dark mode

Toggle in the topbar swaps light ↔ dark via the [View Transitions API](https://developer.mozilla.org/en-US/docs/Web/API/View_Transitions_API) (cross-fade) with a CSS fallback for Firefox. Default is `system`.

### Internationalization

Locale picker in the topbar (🇫🇷 Français / 🇬🇧 English). Selection is persisted to `localStorage['keimelion.locale']` and exposed via a Zustand store consumed both by React components and by the shared SDK client, which attaches `Accept-Language: <locale>` to every outbound request. TanStack Query keys include the locale so switching languages triggers automatic refetches. Initial locale resolves from storage first, then `navigator.language`, falling back to `en`. Supported locales are defined once in `@keimelion/sdk/enums` and re-exported from `src/lib/i18n/locale.ts`.

---

## Project structure

```
src/
├── app/                    # Next.js App Router — pages and layouts only
│   ├── (auth)/             # Route group: unauthenticated pages (login, register, reset-password)
│   └── (dashboard)/        # Route group: authenticated pages with sidebar
├── components/
│   ├── ui/                 # shadcn/ui generated components (do not edit)
│   └── shared/             # sidebar, user-menu, theme-toggle, locale-picker, page-header, data-table…
├── data-access/            # All API calls — mirrors db/ in the API
│   ├── _shared/            # Shared infra (the `_` prefix marks non-resource helpers)
│   │   ├── client/         # apiClient — the single SDK client (auth, locale, session refresh)
│   │   ├── auth-storage/   # Access token, refresh token, current user, session cookie
│   │   ├── parse-response/ # Zod-validated response parser
│   │   ├── query-params/   # buildListSearchParams — pagination + filter serialization
│   │   └── user.ts         # Shared ApiUser type (mirrors API BaseUser with string dates)
│   ├── auth/               # loginApi, logoutApi, registerApi, refresh
│   ├── occasion-types/     # fetchOccasionTypes
│   └── users/              # fetchUsers, fetchUser, updateUser, deleteUser
├── features/               # Feature modules — TanStack Query hooks + feature-specific components
│   ├── auth/
│   ├── occasion-types/
│   └── users/
├── lib/
│   ├── i18n/               # Locale primitives, resolver, Zustand store (see Internationalization above)
│   ├── query-client.ts     # TanStack Query client + global mutation error toast
│   ├── notify.ts           # Shared toast helpers (success / error / info)
│   ├── format-date.ts      # Locale-aware date formatting
│   └── utils.ts            # cn() — class-merge helper for shadcn components
├── middleware.ts           # Edge middleware entry (Next.js requires this path); composes helpers from middlewares/
├── middlewares/            # Individual middleware helpers (require-session.ts, …) — each returns NextResponse | null
├── styles/                 # Design tokens (tokens.css) — CSS custom properties consumed by Tailwind
└── test/                   # Vitest setup + shared testing utilities (query-test-utils, …)
```

### data-access/ vs features/

`data-access/` holds plain async functions that call the API — no React, no TanStack Query. It is the frontend equivalent of `db/entities/` in the API.

`features/` wraps those functions with TanStack Query hooks (`useQuery`, `useMutation`) and owns feature-specific components.

---

## API contract

The Backoffice depends on the API only through HTTP and the published [`@keimelion/sdk`](https://www.npmjs.com/package/@keimelion/sdk) package. Enums, schemas, types and the HTTP client all come from the SDK.

```ts
import { ApiError } from '@keimelion/sdk/client'
import { UserRoles } from '@keimelion/sdk/enums'
import type { PaginatedResponse } from '@keimelion/sdk/schemas'
```

Contract changes ship in the SDK first, then consumers bump the pinned version. The repo works when cloned alone: `npm ci`, lint, typecheck, tests, build and `docker build .` need nothing outside this directory.

---

## Commands

```bash
npm run dev         # Development server with Turbopack (hot reload, port 3001)
npm run build       # Production build with Turbopack (output: standalone)
npm run start       # Serve the standalone build on port 3001
npm run lint        # ESLint
npm run format      # Prettier
npm test            # Vitest — single pass
npm run test:watch  # Vitest — watch mode
npm run test:e2e    # Playwright smoke specs against the built app (API mocked)
```

---

## Commit convention

Every commit — and every PR title — follows this pattern:

```
<type>: <identifier> <short description> (<TICKET-ID>)
```

- `<type>` — [Conventional Commits](https://www.conventionalcommits.org/) type: `feat` / `fix` / `refactor` / `chore` / `docs` / `perf` / `test` / `style` / `build` / `ci`. **No scope in parens.**
- `<identifier>` — the primary thing the commit touches. Pick the most specific form:
  - Route path for page work: `/login`, `/users`, `/occasion-types`
  - Component or feature name when no dedicated route: `LoginForm`, `Sidebar`, `LocalePicker`
  - Folder or module path for infra work, prefixed with `_` when it lives under a `_shared` folder: `_i18n`, `_client`, `_auth-storage`, `styles/tokens`
- `<short description>` — plain sentence, no period, no filler words
- `<TICKET-ID>` — always at the end in parens: `(KEI-N)`

Examples (from the git log):

```
feat: /login wire login form + client-side auth guard (KEI-41)
feat: /occasion-types wire non-paginated list page (KEI-57)
refactor: _client switch fetch wrapper to axios (KEI-56)
feat: _auth-storage silent refresh token rotation (KEI-42)
feat: _i18n send Accept-Language + user language picker (KEI-59)
```

Follow-up commits inside the same PR keep the parent identifier:

```
fix: _i18n hide active locale from picker dropdown (KEI-59)
```

| Type       | Usage                               |
| ---------- | ----------------------------------- |
| `feat`     | New feature                         |
| `fix`      | Bug fix                             |
| `refactor` | Code change with no behavior change |
| `chore`    | Maintenance, dependencies, config   |
| `docs`     | Documentation only                  |
| `perf`     | Performance improvement             |
| `test`     | Adding or updating tests only       |
| `style`    | Formatting / whitespace only        |
| `build`    | Build system, dependencies          |
| `ci`       | CI/CD                               |

---

## Claude Code — agent workflow

Repo-tracked Claude Code configuration lives under `.claude/`. Feature tickets flow through a **single senior Dev agent** that owns the ticket end-to-end: implementation, architecture self-review, security audit, browser smoke test, PR, and Notion status updates. There is no separate Lead Dev / DevOps / Tester agent.

| File                               | Purpose                                                                                                       |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `.claude/agents/dev.md`            | The single dev agent — merged Dev + Lead Dev + DevOps + Tester responsibilities, with a self-review checklist |
| `.claude/agents/po.md`             | Product Owner — grooms Notion tickets from specs                                                              |
| `.claude/agents/doc-writer.md`     | Updates Notion spec pages after a feature is Validated                                                        |
| `.claude/skills/build-feature/`    | `/build-feature <ticket>` — delegates to the Dev end-to-end                                                   |
| `.claude/skills/refine-ticket/`    | `/refine-ticket <ticket>` — PO + Dev collaborative refinement                                                 |
| `.claude/skills/apply-pr-review/`  | `/apply-pr-review` — Dev applies (or pushes back on) PR review comments                                       |
| `.claude/skills/document-feature/` | `/document-feature` — sync Notion specs with the implementation                                               |
| `.claude/coding-standards.md`      | Single source of truth for style rules the Dev follows and enforces                                           |

### Notion access — local REST wrapper

The Dev agent does **not** use the Notion MCP server. All Notion interactions go through `scripts/notion/notion.mjs`, a zero-dependency Node ESM wrapper around the Notion REST API — cheaper per call and lighter on tool-definition context:

```bash
node scripts/notion/notion.mjs get-page <page-id>
node scripts/notion/notion.mjs set-status <page-id> "In Progress"
node scripts/notion/notion.mjs set-property <page-id> "PR URL" "https://…"
node scripts/notion/notion.mjs add-comment <page-id> "…"
```

**Setup** (one time):

1. Create an internal Notion integration at https://www.notion.so/profile/integrations
2. Share every Notion database the agent reads or writes (backlog, features spec, MVP scope, architecture, conventions) with the integration
3. Add `NOTION_TOKEN=secret_…` to `.env.local` — the wrapper auto-loads it from the CWD, no `export` needed

The PO agent keeps its Notion MCP tools (used rarely, benefits from MCP's ergonomic search + create). Only the Dev is on the wrapper.
