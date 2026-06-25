# My Desh Civic — Backend API

Node.js + Express + MongoDB backend for the civic issue reporting platform.

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
```bash
cp .env.example .env
```

Required values:
- `MONGODB_URI` — local MongoDB or a free MongoDB Atlas cluster connection string
- `JWT_SECRET` — a long random string (e.g. `openssl rand -hex 32`)
- `CLOUDINARY_*` — free tier credentials from [cloudinary.com](https://cloudinary.com) (needed for photo/video uploads)
- `MSG91_*` / Twilio credentials — only needed in production; in development, OTPs are printed to the server console instead of sent by SMS (see `src/utils/smsService.js`)

### 3. Seed departments
```bash
npm run seed
```
Creates the four department records (Roads, Electricity, Water Supply, Sanitation) that complaints auto-route to.

### 4. Provision at least one admin account
Admin accounts are never created through the API — only via this CLI script, run directly against your database:
```bash
npm run create-admin -- 9876543210 "Priya Kumar" Roads Chennai
```
Arguments: `<mobileNumber> <name> <departmentName> [city]`. That mobile number can then log in to the **admin portal** via OTP, same as any citizen would on the citizen portal — the difference is purely the `role` stored on their account.

## Running

```bash
npm run dev     # development, with hot reload
npm start       # production
```

Health check: `GET /api/health`

## API reference

### Auth
| Method | Path | Notes |
|---|---|---|
| POST | `/api/auth/request-otp` | `{ mobileNumber }` → sends OTP, rate-limited to 3/15min per number |
| POST | `/api/auth/verify-otp` | `{ mobileNumber, otp, name? }` → `{ token, user }`. Creates a citizen account on first verification; never creates an admin |

### Complaints (all require `Authorization: Bearer <token>`)
| Method | Path | Access | Notes |
|---|---|---|---|
| POST | `/api/complaints` | citizen | multipart form: `category, title, description, latitude, longitude, address?, ward?, media[]` |
| GET | `/api/complaints/nearby` | citizen | query: `lat, lng, radiusKm?, status?, category?` — public feed for upvoting |
| GET | `/api/complaints/mine` | citizen | own complaints with full status history |
| GET | `/api/complaints/:id` | owner / dept admin / superadmin | full detail incl. timeline |
| POST | `/api/complaints/:id/upvote` | citizen | blocked on own complaints; DB-enforced one vote per person |
| DELETE | `/api/complaints/:id/upvote` | citizen | removes your upvote |
| GET | `/api/complaints/department-queue` | admin/superadmin | dashboard stats + queue, scoped to caller's department |
| POST | `/api/complaints/upload-proof` | admin/superadmin | multipart `media[]` → `{ urls }`, used before resolving |
| PATCH | `/api/complaints/:id/status` | admin/superadmin | `{ status, note?, resolutionProofUrls? }`; resolving requires proof URLs |

## Security notes

- OTPs are bcrypt-hashed at rest; only the hash is stored, never the plain code
- OTP requests are rate-limited per mobile number; a baseline rate limiter also covers the whole API
- Expired OTPs are auto-deleted via a MongoDB TTL index — no cleanup job needed
- Wrong OTP attempts are tracked per code; 5 wrong tries invalidates it
- Admin JWTs expire in 8 hours; citizen JWTs are long-lived for convenience
- Admin accounts can only be created via `npm run create-admin`, never through any HTTP endpoint
- File uploads are validated server-side (type + size + count) regardless of client-side checks, and are streamed to Cloudinary without ever touching local disk
- The Aadhaar field on `User` is reserved but intentionally never stores a raw Aadhaar number — only a future verified-token reference from a licensed eKYC provider

## Database models

- **User** — citizens and officials, role-based (`citizen` / `admin` / `superadmin`)
- **Department** — Roads, Electricity, Water Supply, Sanitation; maps complaint categories to officials
- **Complaint** — full lifecycle with GeoJSON location, media, append-only status history, upvote count
- **Upvote** — one row per (user, complaint), unique-indexed
- **Otp** — short-lived, hashed, TTL auto-expiring
