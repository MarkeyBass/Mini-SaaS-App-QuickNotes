# QuickNotes Frontend (Vite + React + Tailwind + shadcn/ui)

Simple UI for login/register and managing notes against the QuickNotes API.

## Setup
1) Copy env: `cp .env.example .env` and update `VITE_API_URL` if needed.
2) Install deps:
```bash
npm install
```
3) Run dev server:
```bash
npm run dev
```

## Docker
- Multi-stage build served by nginx (see `frontend/Dockerfile`).
- In docker-compose the `web` service serves the built frontend at `http://localhost:3000` and proxies `/api` to the API instances.

## Features
- Login (JWT stored in `localStorage`) and optional register.
- Dashboard: list, filter by tags (`/notes/search`), create, edit, delete notes.
- UI stack: Tailwind, shadcn-style components, Radix Dialog, lucide icons, sonner toasts.
