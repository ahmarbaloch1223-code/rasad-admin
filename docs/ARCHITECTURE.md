# Architecture

## Runtime model

The dashboard uses Next.js App Router and React Server Components by default. Interactive components explicitly use `"use client"`.

## Service boundary

All data access goes through typed interfaces in `src/services`. The implementation may initially be a mock service backed by typed fixtures and MSW-style handlers. Replacing the implementation does not require feature components to change.

## Data flow

- Server routes render layouts and static shell data.
- TanStack Query owns remote and mock data state.
- Zustand owns transient UI state such as sidebar, command palette, saved local preferences, and view options.
- React Hook Form plus Zod owns form state and validation.
- URL search parameters own shareable filters and pagination.

## Module structure

Each module follows `features/<module>/{components,hooks,services,schemas,types}` where complexity requires it. Shared primitives remain in `components`.

## Theme and locale

`next-themes` controls light, dark, and system themes. `next-intl` message resources are structured for English and future Urdu/RTL support.

## Performance

Heavy charts and editors should be dynamically imported. Route loading and error boundaries should be added by module. Images use Next.js optimization where available.
