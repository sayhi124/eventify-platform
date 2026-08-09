# Eventify Platform

Eventify is a full-stack event community platform connecting organizers, sponsors, and participants. It combines event discovery and social engagement with organization workflows, sponsorship proposals, feedback, notifications, chat, and administrative tools.

![Eventify landing page](docs/images/landing-page.png)

## Highlights

- Discover, create, update, and join events
- Publish event posts with images, likes, comments, and sharing
- Manage organizer teams and participant lists
- Connect sponsors with events through proposals, contracts, and reports
- Chat through event-based groups and receive notifications
- Collect event and platform feedback
- Manage users, sponsor verification, moderation, and analytics
- Authenticate users with role-based JWT security

## Product tour

### Community feed

The personalized feed combines event posts, trending events, profiles, reactions, comments, sharing, and feedback.

![Eventify community feed](docs/images/community-feed.png)

### Event experience

Event pages bring together participation, organizer information, sponsors, event details, and the related social feed.

![Eventify event details](docs/images/event-details.png)

## Technology

| Area | Stack |
| --- | --- |
| Frontend | Next.js 15, React 19, TypeScript, Tailwind CSS, Radix UI |
| Backend | Java 17, Spring Boot 3.4, Spring Security, Spring Data JPA |
| Database | MySQL |
| Authentication | JSON Web Tokens (JWT) |
| Tooling | Maven, npm/pnpm |

## Repository layout

```text
eventify-platform/
├── backend/       # Spring Boot REST API
├── eventify-landing (4)/ # Next.js web application
├── docs/images/   # README screenshots
└── .env.example   # Required configuration template
```

## Prerequisites

- Node.js 20 or newer
- npm 10 or newer (pnpm is also supported)
- Java 17
- MySQL 8

## Local setup

### 1. Configure the environment

Copy `.env.example` to `.env`, then replace the placeholder values. Never commit `.env`.

The JWT secret must be at least 32 characters. Admin seeding is optional; it only runs when both `EVENTIFY_ADMIN_EMAIL` and `EVENTIFY_ADMIN_PASSWORD` are set.

In PowerShell, load the backend variables for the current terminal:

```powershell
$env:DB_URL = "jdbc:mysql://localhost:3306/event?createDatabaseIfNotExist=true&useUnicode=true&serverTimezone=UTC"
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = "your-mysql-password"
$env:JWT_SECRET = "replace-with-a-random-secret-of-at-least-32-characters"
```

### 2. Start the backend

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

The API starts at `http://localhost:9090/event`.

### 3. Start the frontend

Open another terminal:

```powershell
cd "eventify-landing (4)"
npm install
npm run dev
```

Open `http://localhost:3000`.

## Verification

```powershell
cd "eventify-landing (4)"
npm run build

cd ..\backend
.\mvnw.cmd test
```

Backend integration tests require MySQL and the environment variables above.

## API overview

The backend exposes REST endpoints for authentication, users, events, posts, comments, organizers, sponsors, sponsorship requests, images, messages, groups, notifications, and feedback. The API is served under `/event`, with most resources under `/event/api`.

## Security notes

- Database credentials, the JWT signing key, and optional seeded-admin credentials are supplied through environment variables.
- Local `.env` files, runtime uploads, build artifacts, original archives, and preserved legacy Git metadata are excluded from version control.
- Rotate any credentials previously used in local configuration before deploying the application.

## License

This repository does not currently declare an open-source license. All rights are reserved unless a license is added by the project owner.
