# Testing Patterns

**Analysis Date:** 2026-03-03

## Test Framework

**Runner:**
- Vitest 3.2.4.
- Config: `vitest.config.ts`.

**Assertion Library:**
- Vitest standard assertions (`expect`).

**Run Commands:**
```bash
npm run test           # Run all tests once
npm run test:watch     # Run tests in watch mode
```

## Test File Organization

**Location:**
- Separate test directory: `src/test/`.
- Expected: Co-located `.test.tsx` or `.spec.tsx` for components.

**Naming:**
- `*.test.ts` or `*.test.tsx`.

**Structure:**
```
src/
├── test/
│   ├── example.test.ts
│   └── setup.ts
└── pages/
    └── Index.test.tsx (expected pattern)
```

## Test Structure

**Suite Organization:**
- Unit and integration tests grouped by `describe` blocks.
- Individual tests using `it` or `test` blocks.

```typescript
import { describe, it, expect } from "vitest";

describe("ComponentName", () => {
  it("should perform action", () => {
    // ...
    expect(true).toBe(true);
  });
});
```

**Patterns:**
- `setup.ts` used to initialize globally per-test-file (likely for mocks).

## Mocking

**Framework:** Vitest built-in mocking (`vi.mock`).

**Patterns:**
- Mocking Supabase client calls.
- Mocking navigation (React Router hooks like `useNavigate`).

## Fixtures and Factories

**Test Data:**
- Manual declaration inside test files or a shared `test/fixtures` directory (not explicitly detected).

**Location:** `src/test/` for shared utilities.

## Coverage

**Requirements:** None explicitly enforced in the config.

**View Coverage:**
- Not configured in `package.json` scripts, but supported by Vitest.

## Test Types

**Unit Tests:**
- Logic testing in custom hooks and utility functions.
- `src/test/example.test.ts` shows a basic unit test.

**Integration Tests:**
- Component testing with `@testing-library/react`.
- `jsdom` configured in `package.json` and `vitest.config.ts`.

**E2E Tests:**
- Not currently used (no Playwright or Cypress detected).

## Common Patterns

**Async Testing:**
- Standard Vitest/RTL async patterns: `await screen.findBy(...)`, `waitFor(() => ...)`.

---

*Testing analysis: 2026-03-03*
