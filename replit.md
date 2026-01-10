# Navigator - AI-Powered Career Guidance Platform

## Overview

Navigator is an AI-powered career guidance web application that helps users identify skill gaps and create personalized learning roadmaps. Users complete an onboarding questionnaire about their background, interests, and learning preferences, then receive AI-generated career path recommendations with actionable milestones and practice quizzes.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state, local React state for UI
- **Styling**: Tailwind CSS with shadcn/ui component library (New York style)
- **Animations**: Framer Motion for page transitions and micro-interactions
- **Charts**: Recharts for data visualization (skill gaps, progress tracking)
- **Forms**: React Hook Form with Zod validation via @hookform/resolvers

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript (ES Modules)
- **Build Tool**: Vite for frontend, esbuild for server bundling
- **API Pattern**: RESTful endpoints defined in `shared/routes.ts` with Zod schemas for type-safe request/response validation

### Data Storage
- **Database**: PostgreSQL via Drizzle ORM
- **Schema Location**: `shared/schema.ts` contains all table definitions
- **Migrations**: Drizzle Kit with `db:push` command
- **Key Tables**:
  - `users` and `sessions` (authentication)
  - `profiles` (user questionnaire data)
  - `careerPaths` (AI-generated career recommendations)
  - `milestones` (roadmap steps for each career path)
  - `quizResults` (practice assessment results)
  - `conversations` and `messages` (chat history)

### Authentication
- **Provider**: Replit Auth via OpenID Connect
- **Session Storage**: PostgreSQL-backed sessions using `connect-pg-simple`
- **Implementation**: Passport.js with custom OIDC strategy in `server/replit_integrations/auth/`

### AI Integration
- **Provider**: Google Gemini via Replit AI Integrations
- **Models Used**: 
  - `gemini-2.5-flash` for fast text generation (career paths, quizzes)
  - `gemini-2.5-flash-image` for image generation
- **Client Setup**: Configured in `server/replit_integrations/image/client.ts` with Replit's AI Integrations base URL
- **Batch Processing**: Utility in `server/replit_integrations/batch/` for rate-limited concurrent AI requests

### Project Structure
```
├── client/src/           # React frontend
│   ├── components/       # UI components (shadcn/ui)
│   ├── pages/           # Route pages (landing, onboarding, dashboard, roadmap)
│   ├── hooks/           # Custom hooks (use-auth, use-profile, use-career)
│   └── lib/             # Utilities (queryClient, utils)
├── server/              # Express backend
│   ├── replit_integrations/  # Auth, chat, image, batch modules
│   ├── routes.ts        # API route handlers
│   ├── storage.ts       # Database operations
│   └── db.ts           # Drizzle database connection
├── shared/              # Shared types and schemas
│   ├── schema.ts        # Drizzle table definitions
│   ├── routes.ts        # API route contracts with Zod
│   └── models/          # Auth and chat models
└── migrations/          # Database migrations
```

## External Dependencies

### Database
- PostgreSQL database (connection via `DATABASE_URL` environment variable)
- Drizzle ORM for type-safe queries and schema management

### AI Services
- Replit AI Integrations (Gemini-compatible API)
- Environment variables: `AI_INTEGRATIONS_GEMINI_API_KEY`, `AI_INTEGRATIONS_GEMINI_BASE_URL`

### Authentication
- Replit OpenID Connect provider
- Environment variables: `ISSUER_URL`, `REPL_ID`, `SESSION_SECRET`

### Third-Party Libraries
- `@google/genai` - Gemini AI client
- `@tanstack/react-query` - Server state management
- `framer-motion` - Animation library
- `recharts` - Data visualization
- `react-hook-form` + `zod` - Form handling and validation
- `passport` + `openid-client` - Authentication
- `connect-pg-simple` - PostgreSQL session store