# My Desh Civic

A civic issue reporting platform for India. Citizens report problems — potholes,
broken streetlights, drainage, sewage, garbage, water supply — with photo/video
evidence and a GPS pin. Officials triage and resolve them through a department
dashboard. Every status change is logged in a permanent, citizen-visible audit
trail, and citizens can upvote issues they've noticed too, to help departments
prioritize.

Two portals, one backend:
- **`frontend/citizen`** — mobile-first. Report an issue, browse nearby issues, track your reports.
- **`frontend/admin`** — desktop-first. Department queue, stats, status updates with mandatory resolution proof.
- **`backend`** — Node.js + Express + MongoDB API serving both.

Login on both portals is mobile number + OTP only (no passwords). Aadhaar-based
verification is deliberately deferred — see the note at the bottom.

## Quick start (run all three locally)

You'll need: Node.js 18+, and a MongoDB connection (either install MongoDB
locally, or create a free cluster at mongodb.com/atlas and use its connection
string — Atlas is the faster path if you don't want to install MongoDB).

You'll also want a free Cloudinary account for photo/video uploads to actually
work (complaints can still be created without it, but media won't upload
without real credentials).

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env
# edit .env: set MONGODB_URI, JWT_SECRET, and Cloudinary credentials
npm run seed                # creates the 4 departments
npm run create-admin -- 9876543210 "Your Name" Roads Chennai   # provisions your first official
npm run dev                  # starts on http://localhost:5000
```

In development, OTPs aren't actually sent via SMS — they're printed straight
to the backend's terminal output, so you can copy them during testing.

### 2. Citizen portal
```bash
cd frontend/citizen
npm install
cp .env.example .env
npm run dev                  # starts on http://localhost:5500
```
Open `http://localhost:5500`, enter any valid 10-digit Indian mobile number,
and grab the OTP from the backend terminal.

### 3. Admin portal
```bash
cd frontend/admin
npm install
cp .env.example .env
npm run dev                  # starts on http://localhost:5501
```
Open `http://localhost:5501` and log in using the mobile number you passed to
`create-admin` above. Any other number will be correctly rejected — this
portal is officials-only.

All three ports (5000 / 5500 / 5501) are fixed in config specifically so CORS
works out of the box; don't change one without updating the others (backend
`.env`'s `CLIENT_URL_CITIZEN` / `CLIENT_URL_ADMIN`, and each frontend's
`vite.config.js`).

## Project structure
```
my-desh-civic/
├── backend/              Express API - see backend/README.md for full API reference
├── frontend/
│   ├── citizen/          React, mobile-first
│   └── admin/            React, desktop-first
```

## What's deliberately not in v1

- **Real Aadhaar eKYC.** This requires UIDAI AUA/KUA licensing, which isn't
  realistically obtainable for an individual or early-stage project. The data
  model has a reserved, unused field for a future verified-token integration,
  but no raw Aadhaar number is ever collected or stored. Mobile OTP is the
  identity layer for now — it's not as strong as Aadhaar, but it's a real,
  workable anti-duplicate-account mechanism today.
- **Self-service admin signup.** Officials are provisioned by whoever controls
  the database, via `npm run create-admin`. There's no path for a citizen
  account to become an admin account through the app itself — that's an
  intentional security boundary, not a missing feature.
- **Production SMS.** Wired for MSG91/Twilio but ships in "log to console"
  mode until you add real credentials — see `backend/src/utils/smsService.js`.

## Before deploying anywhere real

This was built and verified by compiling, syntax-checking, and booting all
three apps — but without a live database connection in the build environment,
so it has **not** been click-tested end-to-end with real data yet. Before you
trust this as production-ready:
1. Run all three locally per the steps above and walk through the full flow
   yourself: report an issue, see it in the admin queue, resolve it, see the
   update reflected in the citizen's tracking view.
2. Swap in real Cloudinary and SMS provider credentials and test uploads/OTP
   delivery for real.
3. Review `backend/README.md`'s security notes section.
