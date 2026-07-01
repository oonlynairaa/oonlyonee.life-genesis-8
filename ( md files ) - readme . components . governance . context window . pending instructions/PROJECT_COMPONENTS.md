# Project Components

This document serves as a high-level inventory of every major component used throughout the OonlyOneLife project. It is intended as a navigation reference rather than technical documentation.

---

## Context Archive

**Purpose**
Stores sequential context checkpoints used to preserve project knowledge across AI sessions.

**Location**
`readme - components - governance - context window/oonlifee context archive/`

**Maintained by**
Claude Code

---

## Source Code

**Purpose**
Primary application source code.

**Location(s)**

* Local development copy:

  * `C:\oonlynairaa - pc\oonlyonee.life`
* GitHub repository:

  * `https://github.com/oonlynairaa/oonlyonee.life` (private)

**Notes**
Frontend app: `artifacts/maths-practice` (React + Vite). Backend skeleton: `artifacts/api-server`. Shared libraries: `lib/*`.

---

## Claude OneLife Governance

**Purpose**
Master governance command set that defines Claude's behaviour, development workflow, architectural principles, documentation standards, and interaction philosophy.

**Location**
`readme - components - governance - context window/claude governance command set/`
Current version file: `claude oonelife governance command set version 1.txt`

*(Versioned — newer versions sit alongside as v2, v3, …)*

**Maintained by**
Codex

**Notes**
Managed separately from the application source so it can evolve independently. It lives inside the project tree but is owned by Codex — treat it as part of the project, do not edit it directly.

---

## Documentation

**Purpose**
Persistent project documentation.

**Location**
`readme - components - governance - context window/` (inside the project root)

**Contents**

* README — design philosophy + change log (`readme - components - governance - context window/README.md`)
* Project Components — this inventory (`readme - components - governance - context window/PROJECT_COMPONENTS.md`)
* UX Philosophy — captured in the README's design-philosophy section
* Architecture — captured in the README's architecture section
* ADRs — not yet used
* Context Archive — `oonlife context archive/`

---

## Version Control

**Purpose**
Track project history and changes.

**Provider**
Git / GitHub

**Repository**
`https://github.com/oonlynairaa/oonlyonee.life` (private)

---

## Hosting

**Purpose**
Production deployment.

**Current Provider**
Not yet selected.

**Future**
Record the VPS or hosting platform once deployment begins (e.g. OVH / IONOS / Railway / Vercel). Domain: `oonlyonee.life`.

---

## Backend API

**Purpose**
Central application API.

**Location**
`artifacts/api-server` (Express skeleton — currently `/healthz` only)

**Status**
Planned / scaffolded. Not required for the app to run today.

**Hosting**
To be recorded when deployed.

---

## Database

**Purpose**
Primary application data store.

**Status**
To be decided. Drizzle ORM schema scaffolded in `lib/db`; app currently persists to browser `localStorage`.

---

## External Integrations

Record third-party services used by the application.

**Current**
None wired in.

**Potential / examples**

* OpenAI
* Claude
* Google APIs
* Spotify
* YouTube
* Others as added

---

## Development Environment

Primary tools used during development.

* Claude Code
* Codex
* ChatGPT
* VS Code
* Git
* Node 24 + pnpm
* Vite dev server (`http://localhost:5000`)

---

## Build & Deployment

Record where builds are produced and how they are deployed.

**Build**
`pnpm` workspace build (Vite for the frontend, esbuild for the api-server). Not yet wired to a deploy pipeline.

**Deployment**
To be defined when hosting is chosen.

---

## Future Infrastructure

Record future additions such as:

* VPS
* Domains (`oonlyonee.life`)
* CDN
* Storage
* Monitoring
* Analytics
* Authentication provider
