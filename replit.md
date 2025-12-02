# Kalari School Management System

## Overview

Kalari School is a comprehensive student management system designed for small to medium-sized educational institutions, specifically martial arts schools. The application provides complete student lifecycle management including registration, fee tracking, payment processing via QR codes, and automated parent communication through WhatsApp notifications. Built with a focus on data clarity and workflow efficiency, the system supports role-based access control for administrators, accountants, and viewers.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Build System**
- React 18+ with TypeScript for type-safe component development
- Vite as the build tool and development server with HMR support
- Wouter for lightweight client-side routing (no React Router dependency)
- TanStack Query (React Query) for server state management and caching

**UI Component System**
- shadcn/ui component library built on Radix UI primitives
- Tailwind CSS for utility-first styling with custom design tokens
- Design system follows Material Design and Ant Design patterns prioritizing administrative workflows
- Custom theme system supporting light/dark modes via CSS variables
- Component variants managed through class-variance-authority (CVA)

**State Management Strategy**
- Server state: TanStack Query with optimistic updates and cache invalidation
- Form state: React Hook Form with Zod schema validation
- UI state: React context (theme, sidebar state) with localStorage persistence
- No global state management library (Redux/Zustand) - component composition preferred

**Routing Structure**
- Public routes: `/` (landing), `/register` (student self-registration)
- Protected admin routes: `/admin/*` with authentication middleware
- Admin dashboard at `/admin` with nested routes for students, fees, settings
- Layout component wraps all admin routes providing consistent navigation

### Backend Architecture

**Server Framework**
- Express.js with TypeScript in ESNext module format
- HTTP server created via Node's native `http.createServer` for WebSocket compatibility
- Middleware stack: JSON body parsing, URL encoding, CORS, rate limiting, session management

**Authentication & Authorization**
- Replit Auth integration using OpenID Connect (OIDC) strategy
- Passport.js for authentication middleware with custom strategies
- Session-based authentication with PostgreSQL session store (connect-pg-simple)
- Role-based access control: admin, accountant, viewer roles
- Session TTL: 7 days with secure, httpOnly cookies

**Role-Based Access Control (RBAC)**
- Three roles: admin, accountant, viewer
- `isAuthenticated`: Basic authentication check (any authenticated user)
- `canWrite`: Allows admin and accountant roles to perform create/update operations
- `isAdminOnly`: Restricts to admin role only (delete operations, settings changes)
- Permission matrix:
  - Read operations (GET): All authenticated users
  - Create/Update (POST/PUT): Admin and accountant only
  - Delete operations: Admin only
  - Settings updates: Admin only

**API Design**
- RESTful endpoints under `/api` namespace
- File upload handling via Multer with disk storage (5MB image limit)
- Request logging middleware tracking method, path, status, and duration
- Error handling with structured JSON responses
- Raw body buffering for webhook verification (Stripe, payment gateways)

**Database Layer (Drizzle ORM)**
- Neon serverless PostgreSQL as the primary database
- Drizzle ORM with schema-first approach in `shared/schema.ts`
- Connection pooling via @neondatabase/serverless with WebSocket support
- Database-first relationships with Drizzle relations API
- Schema versioning through migrations in `./migrations` directory

**Data Models**
- Users: Authentication, roles, profile information
- Students: Core student data with photo uploads, contact details, enrollment info
- Fee Plans: Configurable admission and monthly fee structures
- Student Fees: Monthly fee assignments linked to students and plans
- Transactions: Payment records with status tracking and QR code generation
- Notifications: WhatsApp message queue with delivery status
- Settings: Application-wide configuration (school info, payment settings)
- Sessions: Postgres-backed session storage for authentication

**Business Logic Patterns**
- Storage interface abstraction (`IStorage`) separating data access from routes
- Reusable validation schemas shared between client and server
- Transaction-based payment processing with idempotency
- Async notification dispatch with pluggable WhatsApp adapter architecture

### External Dependencies

**Database & Storage**
- Neon Serverless PostgreSQL (hosted)
- Local file system for image uploads (development) - S3-ready architecture
- Session storage in PostgreSQL via `connect-pg-simple`

**Authentication**
- Replit Auth (OpenID Connect provider)
- ISSUER_URL: `https://replit.com/oidc` (configurable)

**Payment Integration**
- QR code generation via `qrcode` library
- Mock payment gateway structure with webhook support
- Stripe SDK included for production payment processing (not currently active)
- Transaction logging with status states: pending, completed, failed

**Communication Services**
- WhatsApp Business API integration (adapter pattern)
- Twilio fallback support for SMS/WhatsApp
- Mock notification adapter for development/testing
- Notification queue with retry logic

**Third-Party Libraries**
- Image processing: Multer for uploads, file validation
- Data export: json2csv for CSV generation of pending fees
- Date handling: date-fns for consistent date formatting
- Security: express-rate-limit, helmet-style security headers
- Excel export: xlsx library for student data exports

**Build & Development Tools**
- ESBuild for server bundling with allowlist optimization (reduces cold starts)
- Vite plugins: runtime error overlay, Replit cartographer, dev banner
- TypeScript strict mode with path aliases (@/, @shared/, @assets/)
- PostCSS with Tailwind and Autoprefixer

**Monitoring & Logging**
- Custom Express logging middleware with timestamp formatting
- Console-based logging (production environments should add external service)
- Request/response duration tracking

## Key Architectural Decisions

**Monorepo Structure**
The codebase uses a unified monorepo with shared types and schemas between client and server, reducing duplication and ensuring type safety across the full stack. The `shared/` directory contains Drizzle schemas and Zod validators consumed by both frontend and backend.

**Session-Based Auth Over JWT**
Chose PostgreSQL-backed sessions over JWT tokens for better security (immediate revocation capability), compatibility with Replit Auth flow, and simplified token refresh logic. Sessions stored in database with 7-day TTL allow tracking active users.

**File Upload Strategy**
Local disk storage for development simplicity with clean separation allowing S3/cloud storage migration. Multer configuration centralizes file validation (type, size limits) and generates collision-free filenames using timestamps and random suffixes.

**Component Library Choice**
shadcn/ui selected over pre-built component libraries (Material-UI, Ant Design) for maximum customization while maintaining accessibility through Radix primitives. Components copied into project allow modification without library version constraints.

**ORM Selection: Drizzle**
Drizzle ORM chosen for type-safe database queries with minimal runtime overhead, better TypeScript inference than Prisma, and direct SQL-like syntax. Schema-first design with automatic Zod schema generation maintains validation consistency.

**Payment Architecture**
Payment QR codes generated per student per month, creating unique payment identifiers. Mock payment adapter pattern allows easy swapping between payment providers (Stripe, Razorpay, etc.) without business logic changes. Webhooks verify payment completion before updating fee status.

**Notification System**
Asynchronous notification queue decouples message sending from user actions. Pluggable adapter pattern supports multiple WhatsApp providers (Business API, Twilio) and enables mock implementations for testing. Notifications stored with delivery status for audit trails.

**Build Optimization**
Server dependencies bundled using allowlist approach - frequently-used packages bundled to reduce filesystem syscalls and improve cold start performance on serverless platforms. Client assets built separately through Vite for optimal code splitting.