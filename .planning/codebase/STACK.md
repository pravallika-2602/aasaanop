# Technology Stack

**Analysis Date:** 2026-03-03

## Languages

**Primary:**
- TypeScript 5.8.3 - Full codebase, including components, pages, and integrations.
- JSX/TSX - React component definitions.

**Secondary:**
- HTML5 - Entry point `index.html`.
- CSS3 - Global styles and utility classes.

## Runtime

**Environment:**
- Node.js (Vite 5 development server)
- Supabase Edge Functions (Deno 1.x)

**Package Manager:**
- npm - Managed via `package.json` and `package-lock.json`.
- Bun - `bun.lockb` exists, suggesting Bun is also used or supported.
- Lockfile: present (`package-lock.json`, `bun.lockb`)

## Frameworks

**Core:**
- React 18.3.1 - Frontend UI framework.
- Vite 5.4.19 - Build tool and development server.
- Tailwind CSS 3.4.17 - Utility-first CSS framework.

**Testing:**
- Vitest 3.2.4 - Testing runner and assertion library.
- @testing-library/react 16.0.0 - Component testing.

**Build/Dev:**
- ESLint 9.32.0 - Linting engine.
- PostCSS 8.5.6 - Style transformation.
- TypeScript 5.8.3 - Static type checking.

## Key Dependencies

**Critical:**
- @supabase/supabase-js 2.98.0 - Supabase client for data, auth, and functions.
- react-router-dom 6.30.1 - Frontend routing.
- @tanstack/react-query 5.83.0 - Server-state management and data fetching.
- framer-motion 12.34.3 - Animations.
- Radix UI - Primitive UI components (Accordion, Dialog, Select, etc.).

**Infrastructure:**
- Lucide React 0.462.0 - Icon set.
- Shadcn UI (Radix based) - UI component library.
- Zod 3.25.76 - Schema validation.

## Configuration

**Environment:**
- `.env` file used for environment variables (Supabase URL/Key).
- Runtime configuration in `src/integrations/supabase/client.ts`.

**Build:**
- `vite.config.ts`: Vite build configuration.
- `tailwind.config.ts`: Tailwind CSS theme/content configuration.
- `tsconfig.json`: TypeScript compiler options.

## Platform Requirements

**Development:**
- Node.js (latest LTS recommended).
- Supabase CLI for edge functions.

**Production:**
- Vercel or Netlify (frontend).
- Supabase Cloud (backend/database/functions).

---

*Stack analysis: 2026-03-03*
