# Coding Conventions

**Analysis Date:** 2026-03-03

## Naming Patterns

**Files:**
- Component files: `PascalCase.tsx` (e.g., `CitySelector.tsx`).
- Pages: `PascalCase.tsx` (e.g., `Index.tsx`).
- Hooks: `camelCase.tsx` or `kebab-case.tsx` with `use-` prefix (e.g., `use-mobile.tsx`).
- Utilities/Clients: `camelCase.ts` (e.g., `client.ts`).

**Functions:**
- Components: `export const ComponentName = ...`.
- Helper functions: `camelCase`.

**Variables:**
- Local state/constants: `camelCase`.
- Global constants: `UPPER_CASE`.

**Types:**
- Interfaces/Types: `PascalCase`.

## Code Style

**Formatting:**
- Vite + React default formatting (likely Prettier compatible).
- 2-space indentation.

**Linting:**
- Tool: ESLint 9.32.0.
- Pattern: standard React configuration with `@typescript-eslint/recommended`.
- Custom rules: `react-refresh/only-export-components`, `@typescript-eslint/no-unused-vars` (off).

## Import Organization

**Order:**
1. React and React-related libraries (`react`, `react-router-dom`).
2. Third-party UI/Icons (`lucide-react`, `@radix-ui/*`).
3. Local components (`@/components/*`).
4. Contexts/Hooks (`@/contexts/*`, `@/hooks/*`).
5. Styles (`@/index.css`).

**Path Aliases:**
- `@/` maps to `src/`.

## Error Handling

**Patterns:**
- Try/catch blocks around Supabase operations.
- User feedback via `toast.error()` or `toast.success()` from `sonner`.
- Graceful fallbacks for missing data in components.

## Logging

**Framework:** Standard console logging.

**Patterns:**
- Console error logs in catch blocks: `console.error("error message", error)`.

## Comments

**When to Comment:**
- Complexity descriptions.
- "TODO" and "FIXME" comments for technical debt or pending work.

**JSDoc/TSDoc:**
- Basic descriptions for complex hooks or utility functions.

## Function Design

**Size:** Small, focused functional components.

**Parameters:** Prefer object destructuring for props in React components.

**Return Values:** JSX components or expected data/objects for hooks.

## Module Design

**Exports:** Prefer named exports for components and utilities.

**Barrel Files:** Not frequently used; direct imports from file paths are preferred.

---

*Convention analysis: 2026-03-03*
