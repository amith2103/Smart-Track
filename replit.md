# LifeTracker

## Overview

LifeTracker is a personal productivity web application for tracking daily expenses and habits. Users can log expenses by category, track habit completion with daily check-ins, and view aggregate statistics on a dashboard. The app uses a modern React frontend with a Node.js/Express backend, PostgreSQL database, and Drizzle ORM.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight client-side routing)
- **State Management**: TanStack React Query for server state caching and synchronization
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming (violet/indigo color palette)
- **Build Tool**: Vite with hot module replacement

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript compiled with tsx
- **API Design**: RESTful endpoints defined in `shared/routes.ts` with Zod schemas for validation
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **Session Handling**: connect-pg-simple for PostgreSQL session storage (available but sessions not currently used)

### Data Layer
- **Database**: PostgreSQL (connection via `DATABASE_URL` environment variable)
- **Schema Location**: `shared/schema.ts` defines all tables using Drizzle's pgTable
- **Tables**:
  - `expenses`: id, amount (integer in cents), category, note, date
  - `habits`: id, name, createdAt
  - `habitCheckins`: id, habitId (foreign key), checkinDate
- **Migrations**: Drizzle Kit with `db:push` command for schema synchronization

### Shared Code
- The `shared/` directory contains code used by both frontend and backend
- `shared/schema.ts`: Database schema and Zod insert schemas with type exports
- `shared/routes.ts`: API route definitions with input/output schemas for type-safe API calls

### Build System
- Development: `npm run dev` runs tsx with Vite dev server
- Production: `npm run build` uses esbuild for server bundling and Vite for client
- Output: Server bundle goes to `dist/index.cjs`, client assets to `dist/public`

### Key Design Decisions
- **Cents for Currency**: Expense amounts stored as integers (cents) to avoid floating-point issues
- **Type-Safe API**: Route definitions with Zod schemas shared between client and server ensure consistency
- **Optimistic Updates**: Frontend uses React Query mutations with cache invalidation for responsive UX
- **Component Architecture**: Reusable layout with mobile bottom nav and desktop sidebar

## External Dependencies

### Database
- **PostgreSQL**: Primary data store, requires `DATABASE_URL` environment variable

### NPM Packages (Key Dependencies)
- **drizzle-orm / drizzle-kit**: Database ORM and migration tooling
- **@tanstack/react-query**: Async state management
- **zod / drizzle-zod**: Schema validation and type generation
- **date-fns**: Date formatting and manipulation
- **Radix UI**: Accessible UI primitives (dialog, select, tabs, etc.)
- **tailwindcss**: Utility-first CSS framework

### Development Tools
- **Vite**: Frontend build tool with React plugin
- **tsx**: TypeScript execution for development
- **esbuild**: Production bundling for server code