# Architecture

**Analysis Date:** 2026-03-03

## Pattern Overview

**Overall:** Client-Server Single Page Application (SPA).

**Key Characteristics:**
- Component-Based UI (React) with functional components and hooks.
- Server-less Backend Interface (Supabase client directly in the frontend).
- Domain-Driven Edge Functions (Backend logic encapsulated in Supabase Edge Functions).
- Role-Based Access Control (RBAC) enforced via Supabase RLS policies.

## Layers

**UI Layer:**
- Purpose: Presentation and user interaction.
- Location: `src/pages`, `src/components`.
- Contains: React components, hooks, Styles.
- Depends on: Hooks layer, Contexts layer.
- Used by: User.

**Logic Layer:**
- Purpose: Business rules and state orchestration.
- Location: `src/hooks`, `src/contexts`.
- Contains: Custom React hooks (React Query), Context providers for session and city selection.
- Depends on: Integration Layer.
- Used by: UI Layer.

**Integration Layer:**
- Purpose: Communication with external services (Supabase).
- Location: `src/integrations/supabase`.
- Contains: Supabase client, generated Database types.
- Depends on: `@supabase/supabase-js`.
- Used by: Logic Layer and UI Layer (where direct calls are made).

## Data Flow

**Retrieval Flow:**

1. Page component triggers `useQuery` from `@tanstack/react-query`.
2. Hook calls `supabase` client from `src/integrations/supabase/client.ts`.
3. Supabase client makes an authenticated request to the Postgres DB.
4. RLS policies on the database level filter results based on the JWT session.
5. Result is cached by React Query and returned to the component.

**Mutation Flow:**

1. User interaction triggers an event in a Page component.
2. Component calls an Edge Function via `supabase.functions.invoke()`.
3. Edge Function (in `supabase/functions/`) executes business logic (e.g., OTP validation).
4. Results are returned to the frontend; success/failure is displayed via `sonner` toast.

**State Management:**
- Global Application state: React Context (`src/contexts/CityContext.tsx`, `src/contexts/AuthContext.tsx`).
- Server State: `@tanstack/react-query`.
- Local UI state: `useState` within components.

## Key Abstractions

**Page Components:**
- Purpose: Full-page layout and data orchestration for specific routes.
- Examples: `src/pages/Booking.tsx`, `src/pages/Register.tsx`.

**UI Components:**
- Purpose: Reusable UI primitives (Shadcn/Radix).
- Examples: `src/components/ui/button.tsx`, `src/components/ui/dialog.tsx`.

**Supabase Client:**
- Purpose: Unified entry point for all backend interactions.
- Examples: `src/integrations/supabase/client.ts`.

## Entry Points

**Main Entry Point:**
- Location: `src/main.tsx`
- Triggers: Browser page load.
- Responsibilities: Render `App` component into the DOM with wrappers (QueryClientProvider).

**Routing Entry Point:**
- Location: `src/App.tsx`
- Triggers: Called by `main.tsx`.
- Responsibilities: Define all application routes and high-level layouts/providers.

## Error Handling

**Strategy:** Pragmatic try-catch blocks in async functions, presenting errors through toasts.

**Patterns:**
- `try { ... } catch (error) { toast.error(...) }` in form submissions.
- `error` and `isLoading` states provided by `@tanstack/react-query` for data fetching.

## Cross-Cutting Concerns

**Logging:** Console logs for debugging (found in many pages).
**Validation:** Schema-based validation using `zod` and `react-hook-form`.
**Authentication:** JWT-based sessions via Supabase Auth.

---

*Architecture analysis: 2026-03-03*
