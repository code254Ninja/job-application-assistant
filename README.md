# Job Application Assistant

AI-powered job application assistant for Senior Software and Data Engineering roles.

## Features

- **Dashboard** — Track application progress with daily goals and stats
- **Job Search** — Find and browse job listings for senior engineering roles
- **Auto Apply** — AI-powered bulk application with tailored resumes and cover letters
- **Resume Management** — Upload, parse, and manage resumes (PDF, DOCX, TXT)
- **AI Tailoring** — Claude-powered resume tailoring, cover letter generation, and match scoring
- **Application Tracking** — Full lifecycle tracking from pending to offer

## Tech Stack

- **Frontend:** React, Vite, TailwindCSS, React Query, React Router
- **Backend:** Node.js, Express, SQLite (better-sqlite3)
- **AI:** Anthropic Claude API

## Getting Started

```bash
# Install all dependencies
npm run install:all

# Set up environment variables
cp server/.env.example server/.env
# Edit server/.env with your Anthropic API key

# Start development servers
npm run dev
```

- Client runs on http://localhost:5173
- Server runs on http://localhost:3002

## Project Structure

```
├── client/          # React frontend
│   └── src/
│       ├── api/     # API client
│       ├── components/  # Shared components
│       └── pages/   # Route pages
├── server/          # Express backend
│   └── src/
│       ├── db/      # Database initialization
│       └── routes/  # API routes
└── package.json     # Root scripts
```
