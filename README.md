# Rasad Admin

Rasad Admin is a frontend-only operations dashboard for a Pakistan-based grocery and retail ordering business.

## Tech stack

- Next.js App Router and React 19
- TypeScript strict mode
- Tailwind CSS
- Radix UI primitives
- TanStack Query and Table
- Zustand
- React Hook Form and Zod
- Recharts and date-fns
- Lucide icons
- next-themes and next-intl
- Typed mock service boundary

## Prerequisites

- Node.js 24 or newer
- npm 11 or newer

## Setup

```bash
cd rasad-admin
cp .env.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000`.

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
npm run lint:fix
npm run typecheck
npm run format
npm test
```

## Project structure

`src/app` contains routes and layouts. `src/components` contains reusable UI and layout primitives. `src/features` contains module-specific components, forms, hooks, schemas, services, and types. `src/services` is the replaceable API boundary. `src/mocks` contains fixtures and request handlers. `docs` contains architecture and design documentation.

## Conventions

- Keep components server-side unless interaction requires client state.
- Keep files near 250 lines or less and separate responsibilities.
- Never introduce `any`.
- Use design tokens and shared primitives documented in `docs/DESIGN_SYSTEM.md`.
- Use URL state for shareable list filters.
- Use Zod for form validation and inline field errors.

## Account security

Admins can update their profile name and change their password from **My profile**. Password changes require the current password and revoke other active admin sessions; the current session remains active.

The sign-in page uses a locally stored grocery-produce photograph sourced from [Unsplash](https://images.unsplash.com/photo-1542838132-92c53300491e), with a dark overlay to keep the heading readable.

## Adding a module

1. Add its route under `src/app/(dashboard)/`.
2. Add module types, schemas, fixtures, hooks, and components under `src/features/<module>`.
3. Extend typed services in `src/services`.
4. Add navigation and translation entries.
5. Add loading, empty, error, and success states.

## Replacing the mock API

Implement `ApiService` in `src/services` and update the exported service implementation. Feature components import the service interface rather than mock fixtures or HTTP details.
