# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

### Development
- `npm run dev` - Start development server on Next.js default port
- `npm run build` - Build production application
- `npm start` - Start production server (uses $PORT env var for Heroku deployment)
- `npm run lint` - Run ESLint with Next.js configuration

### Testing
No test framework is currently configured in this project.

## Architecture Overview

This is a Next.js 15 frontend application for "Globoo RH" - a Human Resources management system. The application uses the App Router and Server Actions extensively.

### Key Technologies
- **Framework**: Next.js 15 with App Router and React 19
- **Styling**: Tailwind CSS v4 with shadcn/ui components
- **UI Library**: Radix UI primitives with custom components
- **Authentication**: Cookie-based JWT authentication with automatic validation
- **State Management**: React hooks and Server Actions (no external state library)
- **HTTP Client**: Axios with separate client/server service configurations
- **Backend Integration**: Proxied API calls to Heroku-hosted backend via rewrites

### Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── auth/login/         # Authentication pages
│   └── pages/             # Main application pages (dashboard, timesheet, etc.)
├── components/            # React components
│   ├── ui/               # shadcn/ui components and custom UI elements
│   ├── auth/             # Authentication wrapper and providers
│   ├── layout/sidebar/   # Navigation sidebar
│   ├── pages/            # Page-specific components
│   └── LockScreen/       # Idle timeout and security features
├── lib/                  # Core utilities and services
│   ├── auth/             # Authentication helpers
│   ├── cookieClient/     # Client-side cookie management
│   ├── cookieServer/     # Server-side cookie management
│   └── timeSheet/        # TimeSheet-specific utilities and caching
├── servers/              # Server Actions organized by domain
├── services/             # API service configurations (client/server)
├── types/                # TypeScript type definitions organized by domain
├── hooks/                # Custom React hooks
├── constants/            # Application constants
├── middlewares/          # Authentication and other middlewares
└── utils/                # General utilities (theme, PDF export)
```

### Authentication System
- Cookie-based JWT authentication using `session` and `refreshToken` cookies
- Automatic token validation on protected routes
- `ProtectedLayout` component wraps all authenticated pages
- Idle timeout with lock screen functionality
- Server-side and client-side token validation utilities

### API Integration
- Backend API proxied through Next.js rewrites to avoid CORS
- Separate service configurations for client (`src/services/client/`) and server (`src/services/server/`)
- Server Actions organized by domain in `src/servers/` directory
- API calls timeout after 120 seconds

### Component Architecture
- shadcn/ui component library with "new-york" style
- Custom UI components in `src/components/ui/`
- Page-specific components organized under `src/components/pages/`
- Responsive sidebar with three states: open, closed, hidden

### Development Notes
- Uses TypeScript with strict mode enabled
- ESLint configured with Next.js and TypeScript rules
- Tailwind CSS with CSS variables and custom theming
- Application supports Portuguese (pt-BR) locale
- Heroku deployment configured with standalone output
- Server Actions body size limit increased to 50MB for file uploads

### Key Features
- **Time Management**: TimeSheet tracking with worker management
- **Support System**: Ticket system with notifications
- **Document Management**: Invoice, benefit, and document handling  
- **Worker Management**: Employee data and visitor tracking
- **Dashboard**: Analytics and reporting features
- **Multi-theme Support**: Light/dark theme switching

## Important Considerations

- The application expects a backend API at the URL specified in `NEXT_PUBLIC_API_URL`
- Authentication state is managed through cookies, not localStorage
- All API calls are proxied through Next.js to the backend at `globoo-manager-backend-0bb233b58216.herokuapp.com`
- The application includes security headers and CORS handling
- PDF export functionality is available for reports and documents