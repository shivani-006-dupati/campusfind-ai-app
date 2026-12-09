# CampusFind AI — Smart Campus Lost and Found Management System

**Tagline:** Lost Something? Let AI Help You Find It.

CampusFind AI is a full-stack web application built with React, Tailwind CSS, Express.js, Firebase Authentication, Cloud Firestore, and the Google Gemini API (`@google/genai`).

## Architecture Overview

- **Frontend:** React 19 + TypeScript + Tailwind CSS v4 with 10 role-aware views (`Landing`, `Student/Admin Auth`, `Student Dashboard`, `Report Lost Item`, `Report Found Item`, `Browse Items`, `AI Match Results`, `Ownership Claims`, `Admin Dashboard`, `Admin Claim Management`).
- **Backend (`server.ts`):** Express.js server handling `/api/health`, authenticated image uploads (`/api/uploads`), and server-side Gemini AI endpoints (`/api/ai/match`, `/api/ai/analyze-item`) verified via Firebase ID tokens.
- **Database & Security (`firestore.rules`):** Cloud Firestore with isolated PII collections (`item_contacts`, `users`), role-based access control (`admins`), strict schema validation (`firebase-blueprint.json`), and atomic write batches.

## Environment Variables

Copy `.env.example` to `.env` for local development or configure secrets in Google Cloud Run:

| Variable | Required | Description |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Yes | Server-side Google Gemini API key (never exposed to browser) |
| `APP_URL` | Optional | Hosted application URL |
| `PORT` | Optional | HTTP port (`3000` local, `8080` default in Cloud Run) |
| `NODE_ENV` | Production | Set to `production` in Cloud Run |

## Firebase & Gemini Setup

1. Ensure `firebase-applet-config.json` contains your provisioned Firebase project configuration (`projectId`, `apiKey`, `authDomain`, `firestoreDatabaseId`, `storageBucket`).
2. Enable **Google Sign-In** in Firebase Authentication.
3. Deploy Firestore security rules:
   ```bash
   npx eslint firestore.rules
   firebase deploy --only firestore:rules
   ```
4. Set `GEMINI_API_KEY` in your server environment or Google Cloud Secret Manager.

## Local Development & Testing

```bash
npm install
npm run dev      # Starts Express + Vite dev server on http://localhost:3000
npm run lint     # TypeScript typecheck
npm test         # Run automated Vitest test suite
npm run build    # Build production frontend bundle into dist/
```

## Deploying to Google Cloud Run

```bash
gcloud run deploy campusfind-ai \
  --source . \
  --region asia-northeast1 \
  --allow-unauthenticated \
  --set-env-vars="NODE_ENV=production" \
  --set-secrets="GEMINI_API_KEY=GEMINI_API_KEY:latest"
```

Verify container readiness using the built-in health check endpoint:

```text
GET /api/health -> 200 OK { "status": "ok", "service": "campusfind-ai" }
```
