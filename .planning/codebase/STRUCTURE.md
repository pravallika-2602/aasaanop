# Codebase Structure

**Analysis Date:** 2026-03-03

## Directory Layout

```
[project-root]/
├── .gemini/            # [GSD framework and instructions]
├── .lovable/           # [Lovable staging and build artifacts]
├── public/             # [Static assets: images, fonts, icons]
├── src/                # [Source code]
│   ├── components/     # [UI components (Shadcn UI and layouts)]
│   │   ├── home/       # [Components for the home page]
│   │   ├── layout/     # [Header, Footer, Navigation]
│   │   └── ui/         # [Radix UI/Shadcn primitives]
│   ├── contexts/       # [React Context providers]
│   ├── hooks/          # [Custom React hooks]
│   ├── integrations/   # [External API clients (Supabase)]
│   ├── lib/            # [Generic utility functions (cn, etc.)]
│   ├── pages/          # [Full-page components/routes]
│   └── test/           # [Testing setup and utilities]
├── supabase/           # [Supabase backend configuration]
│   ├── functions/      # [Deno-based Edge Functions]
│   └── migrations/     # [PostgreSQL database migrations]
└── [config files]      # [Vite, Tailwind, TypeScript, ESLint]
```

## Directory Purposes

**src/pages:**
- Purpose: Components corresponding to routes.
- Contains: Full-page React components with data fetching.
- Key files: `src/pages/Index.tsx`, `src/pages/Booking.tsx`, `src/pages/Register.tsx`.

**src/components/ui:**
- Purpose: Atomic UI building blocks.
- Contains: Shadcn UI components.
- Key files: `src/components/ui/button.tsx`, `src/components/ui/dialog.tsx`, `src/components/ui/input.tsx`.

**src/integrations/supabase:**
- Purpose: Supabase client and types.
- Contains: Client initialization and database interface definitions.
- Key files: `src/integrations/supabase/client.ts`, `src/integrations/supabase/types.ts`.

**supabase/functions:**
- Purpose: Server-side logic for the Supabase backend.
- Contains: Deno sub-projects for each edge function.
- Key files: `supabase/functions/send-otp/index.ts`, `supabase/functions/verify-otp/index.ts`.

## Key File Locations

**Entry Points:**
- `src/main.tsx`: Application bootstrap.
- `src/App.tsx`: Central routing hub.

**Configuration:**
- `vite.config.ts`: Frontend build configuration.
- `tailwind.config.ts`: CSS theme and layout config.
- `supabase/config.toml`: Supabase local project config.

**Core Logic:**
- `src/contexts/CityContext.tsx`: Global city selection state.
- `src/hooks/use-mobile.tsx`: Window resizing hook.

**Testing:**
- `vitest.config.ts`: Testing environment configuration.

## Naming Conventions

**Files:**
- [React Components]: PascalCase (`CitySelector.tsx`).
- [Hooks]: camelCase with `use-` prefix (`use-mobile.tsx`).
- [Utils/Integrations]: camelCase (`client.ts`).

**Directories:**
- [All Directories]: lowercase or kebab-case (`components`, `supabase`, `edge-functions`).

## Where to Add New Code

**New Feature (Page):**
- Primary code: `src/pages/[PageName].tsx`
- Routing: Add route to `src/App.tsx`.
- Tests: `src/pages/[PageName].test.tsx`.

**New UI Component:**
- Implementation: `src/components/ui/[component-name].tsx` (use npx shadcn-ui@latest add).

**Utilities:**
- Shared helpers: `src/lib/utils.ts` or a new file in `src/lib/`.

## Special Directories

**.gemini:**
- Purpose: AI-driven development framework (Get Shit Done).
- Generated: No (manually installed).
- Committed: Yes.

**.lovable:**
- Purpose: Automated staging and preview generation for Lovable platform.
- Generated: Yes (automatically by Lovable platform).
- Committed: No.

---

*Structure analysis: 2026-03-03*
