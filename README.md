# ResumeBuilderAI 3.0

<div align="center">

**A Next.js career-document workspace for resume editing, ATS-oriented analysis, cover-letter drafting, job tracking, and interview preparation.**

[![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=1f2937)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

</div>

---

## Table of Contents

- [Overview](#overview)
- [Implemented Features](#implemented-features)
- [Technology Stack](#technology-stack)
- [System Design](#system-design)
- [UML Use Case Diagram](#uml-use-case-diagram)
- [Application Structure](#application-structure)
- [Routes](#routes)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Available Scripts](#available-scripts)
- [Persistence and Integrations](#persistence-and-integrations)
- [Security Notes](#security-notes)
- [Testing](#testing)
- [Page performance](#page-performance)
- [Deployment](#deployment)
- [Known Limitations](#known-limitations)
- [Contributing](#contributing)
- [Documentation](#documentation)
- [Maintainer](#maintainer)
- [License](#license)

---

## Overview

ResumeBuilderAI 3.0 is a browser-based Next.js application for creating and managing career documents. The repository includes a live resume editor, template previews, ATS-oriented checks, cover-letter tools, job tracking, interview-preparation views, portfolio UI, authentication flows, and optional Firebase, MongoDB, and Gemini integrations.

The project uses a mix of browser-side state, local fallback behavior, and external services. Not every feature is cloud-backed or enabled in a fresh local setup.

> ATS and AI results are guidance only. They do not guarantee that a resume will pass every ATS or improve hiring outcomes.

---

## Implemented Features

### Resume workspace

- Three-panel resume editing and live canvas preview
- A4 and US Letter page-size controls
- Template registry with 18 template IDs
- Theme, font, size, spacing, and margin controls
- Reorderable resume sections
- Undo and redo controls
- Resume JSON download
- Resume text export
- Browser print/PDF workflow
- Resume version snapshots in the document model
- Structured experience, education, skills, projects, certifications, languages, awards, volunteering, publications, and custom sections

### Student toolkit

- Education-first resume starter in the signed-in workspace with empty experience and projects sections.
- Project bullet builder for coursework, clubs, volunteering, and independent projects. Drafts use the student's own actions, methods, and verifiable outcomes.
- Internship posting brief with source lines and follow-up questions for graduation and enrollment, work authorization, dates and availability, location, deadlines, pay, and application materials. A field with no detected line stays unknown.

### ATS-oriented analysis

- Public role check compares pasted resume text with user-selected keywords and shows the first supporting line for each match. Results report exact coverage for the selected terms.
- The public checker and student tools run in the tab with no account or API call. Their input is discarded on refresh.

- Keyword comparison against a pasted job description
- Matched and missing keyword lists
- Skills, quantified-impact, readability, and title/summary checks
- Actionable optimization recommendations
- Heuristic score calculation in `lib/ats-optimizer.ts`
- The workspace checker uses BM25 to rank résumé entries against a target posting and displays the supporting text and terms.

The score is based on repository-defined rules and should not be presented as a verified hiring-system result.

### AI-assisted writing

- Server-side Gemini generation with verified Firebase sign-in in `/api/ai/resume`
- Resume summary, bullet, tailored-resume, and cover-letter operations
- Local fallback responses when Gemini is not configured or a request fails
- Candidate and job text stays in a JSON data block separate from model instructions

Availability and result quality depend on a valid `GEMINI_API_KEY` and provider connectivity.

### Import and parsing

- LinkedIn-export text parsing
- LinkedIn account connection through the configured Firebase OIDC provider
- PDF and DOCX parsing utilities
- Review/diff-oriented import UI

The LinkedIn connection uses the signed-in member’s OIDC profile data. Review name, email, and headline if supplied. Import work, education, and skills from a supported export.

### Career tools

- Cover-letter editor
- Job-application tracker
- Career path finder ranks the local role catalogue with TF-IDF cosine similarity, weights project evidence more heavily than education, and shows exact source quotes for resume skill candidates.
- Mock interview offers three questions in behavioral or project mode, typed answers, feedback, follow-ups, revision, and a recap. The STAR reference examples remain available below it.
- Both coaching tools default to browser-only practice. Firebase users can opt in to send the fields shown in the tool to Gemini. The app keeps coaching inputs and results in the current view and does not store them in the workspace database.
- Career-intelligence panel
- Media-library UI
- JSON data export
- Portfolio and cover-page UI

Some dashboard modules are implemented as local UI/state experiences. Availability of persistent data depends on authentication and service configuration.

### Public portfolio route

The repository includes `/p/[slug]`. The current route derives display content from the slug and the initial demo resume; it does not currently read a user-specific portfolio record in the public route.

---

## Technology Stack

| Area | Technology |
| --- | --- |
| Framework | Next.js 15 App Router |
| UI | React 19 |
| Language | TypeScript 5.9 |
| Styling | Tailwind CSS 4 |
| Animation | Motion |
| Icons | Lucide React |
| AI provider | Google Gemini via `@google/genai` |
| Authentication | Firebase Authentication |
| Cloud documents | Cloud Firestore |
| Optional database | MongoDB Atlas via `mongodb` |
| Testing | Node.js test runner with `tsx --test` |
| Deployment | Standalone Next.js build prepared for Render |

---

## System Design

```mermaid
flowchart LR
    Visitor["Visitor or student"]
    Member["Signed-in applicant"]

    subgraph Browser["Browser"]
        Public["Public landing, role check, student toolkit"]
        Evidence["Local term matching and posting review"]
        Workspace["Workspace, resume editor, full ATS checker"]
        LocalCoaching["Local career and interview coaching"]
        Export["Browser PDF and text export"]
        Storage["Per-user browser document storage"]
    end

    subgraph Render["Next.js on Render"]
        Pages["Prerendered public and workspace shells"]
        AI["AI writing and coaching APIs"]
        Sync["Authenticated database sync API"]
    end

    Auth["Firebase Authentication"]
    Firestore["Cloud Firestore"]
    Mongo["MongoDB Atlas, optional"]
    Gemini["Gemini, optional"]

    Visitor --> Public
    Member --> Workspace
    Pages --> Public
    Pages --> Workspace
    Public --> Evidence
    Workspace --> LocalCoaching
    Workspace --> Export
    Workspace --> Storage
    Workspace --> Auth
    Workspace --> Firestore
    Workspace -->|"Firebase ID token"| AI
    Workspace -->|"Firebase ID token"| Sync
    Sync --> Mongo
    AI --> Gemini
```

- The public checker and toolkit ship as prerendered pages. React runs the checks and draft composition in memory after the page loads.
- The workspace authenticates in the browser. It loads the editor and dashboard tools on demand, and loads file parsers when an applicant selects a file.
- Workspace documents use user-scoped browser storage and Cloud Firestore where configured. The optional MongoDB API validates Firebase credentials before syncing.
- The full workspace checker uses the local resume heuristic. Explicit AI writing actions call the Next.js API, which can use Gemini or its local fallback.
- Resume export runs in the browser. The public portfolio route renders a demo document using the requested slug.

## UML Use Case Diagram

```mermaid
flowchart LR
    Visitor["«actor»<br/>Visitor"]
    Student["«actor»<br/>Student applicant"]
    Member["«actor»<br/>Signed-in applicant"]

    subgraph System["ResumeBuilderAI 3.0"]
        Browse(["Browse resume templates"])
        Check(["Check role keywords and evidence"])
        Draft(["Draft a project bullet"])
        Review(["Review an internship posting"])
        SignIn(["Sign in"])
        Start(["Start an education-first resume"])
        Edit(["Edit and save a resume"])
        Audit(["Check a saved or uploaded resume"])
        Export(["Export resume"])
        Track(["Track a job application"])
        Paths(["Find career paths and resume skills"])
        Interview(["Practice a mock interview"])
    end

    Visitor --- Browse
    Visitor --- Check
    Visitor --- SignIn
    Student --- Check
    Student --- Draft
    Student --- Review
    Student --- SignIn
    Student --- Start
    Member --- Start
    Member --- Edit
    Member --- Audit
    Member --- Export
    Member --- Track
    Member --- Paths
    Member --- Interview
```

Starting a saved student resume, editing workspace documents, and running the full workspace checker require sign-in. Visitors can use the role check, bullet builder, and posting brief directly.

---

## Application Structure

```text
ResumeBuilderAI3.0/
├── app/
│   ├── api/
│   │   ├── ai/resume/
│   │   ├── auth/record/
│   │   ├── db/health/
│   │   ├── db/sync/
│   │   ├── health/
│   │   └── rea-insights/
│   ├── ats-checker/
│   ├── career-map/
│   ├── cover-letter/
│   ├── dashboard/
│   ├── interview-prep/
│   ├── p/[slug]/
│   ├── student-toolkit/
│   └── templates/
├── components/
│   ├── dashboard/
│   ├── marketing/
│   └── public/
├── lib/
│   ├── application-evidence.ts
│   ├── ats-optimizer.ts
│   ├── ai-bullet-rewriter.ts
│   ├── auth-service.ts
│   ├── firebase.ts
│   ├── firestore-service.ts
│   ├── linkedin-parser.ts
│   ├── mongodb.ts
│   ├── pdf-print-engine.ts
│   ├── resume-engine.ts
│   ├── security-utils.ts
│   └── self-healing-engine.ts
├── docs/
├── scripts/
├── firestore.rules
├── render.yaml
├── package.json
└── .env.example
```

---

## Routes

### Pages

| Route | Purpose |
| --- | --- |
| `/` | Landing page |
| `/dashboard` | Sign-in and career workspace |
| `/dashboard?tab=editor` | Resume editor with an education-first student starter |
| `/dashboard?tab=ats-checker` | Full workspace checker for saved and uploaded resumes |
| `/ats-checker` | Public browser-only role keyword check with source lines |
| `/student-toolkit` | Project bullet builder and internship posting brief |
| `/career-map` | Job board and application tracker |
| `/career-planner` | Career path finder and evidence-backed resume skills |
| `/cover-letter` | Cover-letter interface |
| `/interview-prep` | Interactive mock interview and STAR examples |
| `/p/[slug]` | Slug-based portfolio page |
| `/templates` | Template showcase |

### API routes

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Basic process liveness response |
| `GET` | `/api/db/health` | MongoDB configuration and connection status |
| `GET`/`POST` | `/api/db/sync` | Authenticated MongoDB read/write operations |
| `POST` | `/api/ai/resume` | Verified Gemini writing operations with deterministic fallback |
| `POST` | `/api/ai/coach` | Authenticated career planning, interview questions, and interview feedback |
| `POST` | `/api/auth/record` | Optional MongoDB authentication-event recording |
| `GET` | `/api/rea-insights` | Security audit and repository feature payload |

API behavior may return `503`, `200` degraded responses, or fallback results depending on environment configuration.

---

## Getting Started

### Prerequisites

- Node.js `24.x`
- npm `10` or newer
- A modern browser

The Node.js version is declared in `.node-version` and `package.json`.

### Install and run locally

```bash
git clone https://github.com/abhijit869/ResumeBuilderAI3.0.git
cd ResumeBuilderAI3.0
npm ci
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

External credentials are not required to inspect the local UI or run its local fallback behavior. Configuring Firebase, MongoDB, or Gemini changes which features and persistence paths are available.

---

## Environment Variables

Create `.env.local` from `.env.example`.

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Server-only Gemini credential |
| `GEMINI_MODEL` | Optional override for the Gemini model ID |
| `APP_URL` | Sets a canonical application URL |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `MONGODB_DB_NAME` | MongoDB database name |
| `NEXT_PUBLIC_FIREBASE_EMAIL_AUTH_ENABLED` | Enables the Firebase email/password authentication path |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Firebase project override |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Firebase app override |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Firebase web API key override |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Firebase Auth domain override |
| `NEXT_PUBLIC_FIREBASE_LINKEDIN_PROVIDER_ID` | Firebase OIDC provider ID for LinkedIn. Defaults to `oidc.linkedin`. |
| `NEXT_PUBLIC_FIREBASE_DATABASE_ID` | Firestore database ID override |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Firebase Storage bucket override |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Firebase messaging sender override |
| `NEXT_PUBLIC_FIREBASE_OAUTH_CLIENT_ID` | Firebase OAuth client override |
| `FIREBASE_AUTH_API_KEY` | Optional server-side Identity Toolkit API key |
| `DISABLE_HMR` | Disables Next.js HMR when set to `true` |

Never commit `.env.local` or place secrets in variables prefixed with `NEXT_PUBLIC_`.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript type checking |
| `npm test` | Run unit and utility tests |
| `npm run test:routes` | Check routes against a running server |
| `npm run test:api` | Run API verification scripts |
| `npm run db:seed` | Run the MongoDB seed script |
| `npm run db:health` | Call the local MongoDB health route |
| `npm run build:render` | Build and prepare standalone Render output |
| `npm run clean` | Remove `.next` |

---

## Persistence and Integrations

### Firebase

The repository initializes Firebase Authentication and Firestore. `firestore.rules` contains default-deny rules and UID ownership checks for user, resume, cover-letter, and job documents.

Firebase project credentials, authorized domains, provider configuration, and deployed rules are required for the corresponding cloud features.

### MongoDB

`lib/mongodb.ts` provides a cached MongoDB client and `lib/services/mongodb-service.ts` contains database operations. The sync route supports authenticated user, resume, and cover-letter synchronization.

MongoDB is optional. `/api/db/sync` and `/api/db/health` return not-configured or unavailable responses when the integration is absent or inaccessible.

### Local fallback

When Firebase email authentication is disabled, email accounts are explicitly device-only. Existing device-only users can check **Open an existing device-only workspace on this browser** in the sign-in form of a Firebase-enabled build. Legacy password digests upgrade to randomly salted Web Crypto PBKDF2-SHA256 after successful sign-in. Device-only profiles have no cloud authorization.

---

## Security Notes

The repository includes several security-oriented implementations:

- Default-deny Firestore rules
- UID ownership checks
- Firestore field and identifier validation
- HTML escaping utilities
- External URL validation
- Bounded JSON request bodies for AI, database sync, and authentication recording
- Firebase ID-token verification for Gemini calls, with per-account and per-process generation limits
- JSON-delimited model inputs and server-side validation of coaching output
- Response headers for content-type sniffing, referrers, browser permissions, and API caching
- Status-only database health responses
- Randomly salted PBKDF2-SHA256 for new and migrated device-only credentials

These measures do not establish a guarantee of complete production security. Before deploying sensitive information, review Firebase rules and provider settings, MongoDB network access and database permissions, server environment-variable handling, logs, OAuth domains, and third-party provider requirements.

The repository also contains UI copy such as account deletion and permanent purge controls. Confirm the implementation and provider behavior before representing those controls as complete GDPR/CCPA or cross-provider deletion features.

---

## Testing

Run the standard local checks:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

The test suite includes TypeScript test files under `lib/`, including resume, ATS, parsing, authentication, MongoDB, and security utility tests.

Route checks require a running server:

```bash
BASE_URL=http://localhost:3000 npm run test:routes
BASE_URL=http://localhost:3000 npm run test:api
```

---

## Page performance

This comparison uses the "First Load JS" column from local Next.js 15.5.29 production builds of the upstream baseline and the updated branch with Node 24.

| Route | Before | After |
| --- | ---: | ---: |
| Landing page `/` | 429 kB | 107 kB |
| Public ATS checker `/ats-checker` | 429 kB | 110 kB |
| Workspace entry `/dashboard` | 429 kB | 316 kB |
| Student toolkit `/student-toolkit` | New | 111 kB |

The public pages are prerendered, and the landing page does not load the workspace bundle. Workspace panels, dialogs, and file parsers load when needed. The dashboard figure measures the initial entry page. Signed-in views load additional JavaScript after authentication.

---

## Deployment

`render.yaml` defines a Node.js Render web service with:

- `npm ci --include=dev`
- `npm run build:render`
- `node .next/standalone/server.js`
- `/api/health` health check
- Environment placeholders for Gemini and MongoDB

Deployment prerequisites:

1. Set `GEMINI_API_KEY` if Gemini is required.
2. Set `MONGODB_URI` and `MONGODB_DB_NAME` if MongoDB is required.
3. Configure Firebase credentials and authorized domains if Firebase is used.
4. Deploy `firestore.rules` to the Firebase project.
5. Set `APP_URL` to the deployed canonical URL if needed.
6. Initialise indexes for a fresh MongoDB deployment using `npm run db:seed -- --indexes-only`.
7. Verify `/api/health`, authentication, persistence, and every integration that is enabled.

See `docs/render-deployment.md` and `docs/render-verification.md`.

---

## Known Limitations

- The public role checker counts literal terms. It can miss synonyms, translations, and phrases that span line breaks.
- The internship posting brief looks for common wording. Applicants should confirm eligibility, pay, and dates with the employer.
- The workspace ATS score is a local estimate of resume content and structure. Employer systems can score and parse documents differently.
- Gemini features require external credentials and are time-bounded in the API route.
- LinkedIn OIDC provides basic fields. Import employment, education, and skills from supported profile exports.
- Public portfolio pages are currently route/demo-based rather than backed by verified per-user publishing.
- MongoDB and Firestore integrations have different implementation coverage.
- Browser print/PDF output can vary between browsers.
- Import accuracy depends on source-document structure.
- AI output must be reviewed for factual accuracy and original wording. Local career suggestions use a limited role catalogue and the interview fallback uses a simple rubric.
- Test coverage and production verification are limited to the repository's implemented checks.

---

## Contributing

```bash
git checkout -b feature/your-feature
npm run typecheck
npm run lint
npm test
npm run build
git commit -m "Add: concise feature description"
git push origin feature/your-feature
```

Contributions should preserve existing behavior, avoid unrelated changes, and include focused tests for new behavior.

Never commit API keys, database credentials, `.env.local`, or private data.

---

## Documentation

| Document | Description |
| --- | --- |
| `docs/architecture.md` | Architecture notes |
| `docs/feature-matrix.md` | Repository feature matrix |
| `docs/api-integrations.md` | External integration notes |
| `docs/database-schema.md` | Database model notes |
| `docs/security-checklist.md` | Security checklist |
| `docs/qa-report.md` | QA documentation |
| `docs/render-deployment.md` | Render deployment guide |
| `docs/render-verification.md` | Render verification guide |
| `docs/final-release-audit.md` | Release-audit notes |

The repository documentation may contain design goals or audit claims that require independent verification. The implementation and tests in the repository should take precedence.

---

## Maintainer

**Abhijit Biswas**

- GitHub: [@abhijit869](https://github.com/abhijit869)
- Repository: [ResumeBuilderAI3.0](https://github.com/abhijit869/ResumeBuilderAI3.0)

---

## License

No license file is currently included in the repository. A license should be added before redistributing the project under a specific open-source or proprietary license.
