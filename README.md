<div align="center">

# 🏛️ CivicLens

**AI-Powered Civic Hazard Reporting Platform**

*Empowering citizens to document, triage, and escalate local infrastructure issues with the power of Gemini AI*

[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)](https://reactjs.org)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-336791?logo=postgresql&logoColor=white)](https://postgresql.org)
[![Gemini AI](https://img.shields.io/badge/Gemini-AI%20Triage-4285F4?logo=google&logoColor=white)](https://ai.google.dev)
[![Leaflet](https://img.shields.io/badge/Leaflet-Maps-199900?logo=leaflet&logoColor=white)](https://leafletjs.com)

</div>

---

## 📋 Table of Contents

- [Overview](#overview)
- [Feature Breakdown](#feature-breakdown)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Reference](#api-reference)

---

## Overview

CivicLens is a full-stack civic issue reporting application that allows citizens to submit real-world hazard reports — potholes, broken streetlights, sanitation issues, electrical faults — with rich media evidence. Each report is triaged by **Gemini 1.5 Flash AI** which validates the media, classifies the department, computes a blended severity score, and optionally dispatches verified reports to Twitter/X for public accountability.

---

## Feature Breakdown

### 🧑‍💻 User Dashboard (`/user/dashboard`)

The primary citizen-facing interface with 4 tabs:

#### Dashboard Tab
- Live feed of all submitted civic reports fetched from PostgreSQL
- Issue cards showing: status badge, date, title, description preview, AI category tag, and attached image
- Real-time statistics bar: **Total Reported**, **Pending Actions**, **Resolved Issues**
- Notifications dropdown showing system activity

#### Report Issue Tab — 4-Step Enhanced Form
Powered by **Vibe_codeing** integration:

| Step | Component | Description |
|------|-----------|-------------|
| 1 | **MediaCapture** | HTML5 camera capture (live preview → snapshot) + audio voice note recorder (WebM) |
| 2 | **FileUpload** | Drag-and-drop image upload fallback with visual preview |
| 3 | **SeveritySlider** | Citizen severity self-rating (1–5) with color-coded labels |
| 4 | **LocationPicker** | GPS geolocation capture with interactive Leaflet.js map and coordinate display |

Form fields: Issue title, description, phone, email, email notification opt-in

#### Profile Tab
- Displays Clerk user profile (name, email) fetched from the auth provider

#### Settings Tab
- Dark mode toggle (persisted via system preference)

---

### 🤖 AI Triage Pipeline (`POST /api/issues`)

Every new report passes through a **3-stage backend pipeline**:

1. **Media Upload** — `multer.memoryStorage()` accepts `file` (image) + `audio` (voice note) as in-memory buffers
2. **Gemini 1.5 Flash AI Triage** — Multimodal analysis of text + image + audio:
   - Spam / toxic / gibberish detection → auto-reject
   - Hazard media validation (rejects selfies, irrelevant images)
   - Department classification: `road_infrastructure`, `sanitation_and_waste`, `water_and_sewage`, `electrical_and_lighting`, `other`
   - AI Severity Score (1–5) + **Blended Severity** = `(AI × 0.6) + (Citizen × 0.4)`
   - AI-generated incident summary
3. **Cloudinary Upload** — Buffer streamed directly to Cloudinary via `upload_stream` (no disk writes)
4. **PostgreSQL Insert** — Full triage metadata, location, GPS coordinates stored as JSONB

#### AI Rejection Logic
- Content flagged as spam/toxic → `400` with reasoning
- Image does not depict a valid civic hazard → `400` with rejection reason
- Graceful fallback if `GEMINI_API_KEY` is missing (simulated response)

---

### 🐦 Twitter / X Dispatch (Optional)
- After successful DB insert, posts a formatted tweet with the attached image
- Controlled by `ENABLE_TWITTER_DISPATCH=true` environment variable
- Tweet includes: category, blended severity score, AI summary, `#CivicLens` hashtags
- Fully optional — disabled by default, safe to run without Twitter credentials

---

### 🛡️ Admin Dashboard (`/admin/dashboard`)
- Separate admin panel with full issue management
- Status management: **Pending → In Progress → Resolved / Rejected**
- Priority and category display
- One-click status update via `PATCH /api/issues/:id/status`
- Dark mode support

---

### 🔐 Authentication (Clerk)
- Email OTP login via Clerk (`useSignIn`, `email_code` strategy)
- Google OAuth and GitHub OAuth social login
- Profile setup flow (`ProfileSetup.jsx`) with Clerk user sync
- JWT-based session management with `verifyToken` middleware for protected routes
- Clerk `PrivateRoute` component for frontend route guarding

---

### 🛡️ Backend Security Stack
| Layer | Implementation |
|-------|---------------|
| **CORS** | Whitelisted origins (localhost + Vercel) with credentials |
| **Helmet** | HTTP security headers |
| **CSRF Protection** | `csurf` cookie-based tokens via `csrfProtection` middleware |
| **XSS Sanitization** | Global `xssSanitizer` middleware on all incoming request bodies |
| **Rate Limiting** | `express-rate-limit`: 100 requests / 15 minutes per IP |
| **Input Validation** | `express-validator` + `zod` schemas |
| **Password Hashing** | `bcrypt` / `bcryptjs` |
| **JWT Auth** | `jsonwebtoken` with `verifyToken` + `isAdmin` middleware |

---

### ⚡ Performance & Scalability
- **Node.js Cluster Mode** — spawns one worker per CPU core; dead workers are automatically restarted
- **Memory-based file handling** — `multer.memoryStorage()` eliminates disk I/O bottleneck
- **Cloudinary stream upload** — buffers piped directly without temp files

---

### 📊 Swagger API Documentation
- Auto-generated OpenAPI 3.0 docs via `swagger-jsdoc`
- Interactive UI at `/api-docs` (Swagger UI Express)

---

### 📧 Email Notifications
- `nodemailer` integration for automated emails
- Triggered on: issue submission confirmation, status update changes
- Opt-in per-report via `notifyByEmail` checkbox

---

### 🗺️ Maps & Location
- **Leaflet.js** + **React-Leaflet** for interactive map display
- Imperative `getCoordinates()` ref API for async GPS resolution before form submission
- GPS coordinates stored in `gemini_triage_metadata` JSONB alongside location text

---

### 📱 Additional UI Components
| Component | Purpose |
|-----------|---------|
| `ScenarioCard.jsx` | Civic scenario simulation cards |
| `SimulatorResult.jsx` | Simulation outcome display with PDF export (`jsPDF`) |
| `DownloadPageQRCode.jsx` | QR code download page for mobile app |
| `MinimalBG.jsx` | Animated minimal background |
| `ProfileCompletionBanner.jsx` | Banner prompting users to complete their profile |
| `Error404.jsx` | Custom 404 page |
| `ServerError.jsx` | Custom 500 page |
| `ScrollToTop.jsx` | Floating scroll-to-top button |
| `DarkModeToggle.jsx` | Persistent dark mode toggle |

---

### 🧪 Testing
- **Vitest** — frontend unit testing
- **Cypress** — end-to-end testing (`cypress:open`, `cypress:run`)
- **Jest + Supertest** — backend API integration tests
- **React Testing Library** — component testing

---

## Tech Stack

### Frontend
| Technology | Version | Use |
|-----------|---------|-----|
| React | 18 | UI framework |
| React Router DOM | 7 | Client-side routing |
| Tailwind CSS | 3 | Utility-first styling |
| Framer Motion | 12 | Page transitions & animations |
| Leaflet / React-Leaflet | 1.9 / 4.2 | Interactive maps |
| Clerk | 5 | Authentication & user management |
| Axios | 1.11 | HTTP client |
| Recharts | 3 | Data visualization |
| jsPDF | 3 | PDF report export |
| Lucide React | 0.5 | Icon library |
| react-hot-toast | 2.5 | Toast notifications |
| Three.js | 0.177 | 3D effects |
| AOS | 2.3 | Scroll animations |

### Backend
| Technology | Version | Use |
|-----------|---------|-----|
| Node.js + Express | 5.1 | API server |
| PostgreSQL + pg | 8.16 | Primary database |
| Gemini 1.5 Flash | @google/generative-ai | AI triage & hazard validation |
| Cloudinary | 2.7 | Image CDN & storage |
| Multer | 2.0 | Multipart file handling |
| Twitter API v2 | 1.29 | Social media dispatch |
| Nodemailer | 7 | Email notifications |
| JWT | 9 | Token-based auth |
| Helmet | 8 | HTTP security headers |
| csurf | 1.11 | CSRF protection |
| express-rate-limit | 7.5 | Rate limiting |
| Swagger UI Express | 5 | API documentation |
| Nodemon | 3.1 | Dev hot-reload |

---

## Project Structure

```
CivicLens/
├── src/                          # React frontend
│   ├── Pages/
│   │   ├── UserDashboard.jsx     # Main citizen interface (4 tabs)
│   │   ├── AdminDashboard.jsx    # Admin issue management panel
│   │   └── Auth/
│   │       ├── Login.jsx         # Clerk email OTP + OAuth login
│   │       ├── Signup.jsx        # Clerk signup
│   │       └── ProfileSetup.jsx  # Post-signup profile wizard
│   ├── components/
│   │   ├── report/
│   │   │   ├── MediaCapture.jsx  # Camera + audio recorder
│   │   │   ├── FileUpload.jsx    # Drag-and-drop image upload
│   │   │   ├── SeveritySlider.jsx # Severity rating widget
│   │   │   └── LocationPicker.jsx # GPS + Leaflet map
│   │   ├── Navbar.jsx
│   │   ├── Footer.jsx
│   │   ├── PrivateRoute.jsx      # Clerk auth guard
│   │   ├── DarkModeToggle.jsx
│   │   ├── ScenarioCard.jsx
│   │   ├── SimulatorResult.jsx
│   │   └── ...
│   ├── utils/
│   │   └── csrfManager.js        # CSRF token fetch + inject helper
│   └── App.jsx                   # Routes: /, /user/dashboard, /admin/dashboard
│
├── backend/                      # Express API server
│   ├── server.js                 # Entry: cluster, middleware, routes
│   ├── controllers/
│   │   ├── issues.js             # Full issue CRUD + AI triage + Twitter dispatch
│   │   ├── authController.js     # JWT login/register
│   │   ├── profileControllers.js # User profile CRUD
│   │   └── contributor.js        # GitHub contributors fetch + cache
│   ├── routes/
│   │   ├── issues.js             # POST / · PATCH /:id/status · GET · DELETE
│   │   ├── auth.js               # POST /login · /register
│   │   ├── profileRoutes.js      # GET/PATCH /profile
│   │   └── contributions.js      # GET /contributors
│   ├── middlewares/
│   │   ├── multer.middleware.js  # Disk + memory upload handlers
│   │   ├── csrfProtection.js     # CSRF cookie tokens
│   │   ├── xssSanitizer.js       # Request body XSS scrubbing
│   │   ├── validate.js           # verifyToken + isAdmin guards
│   │   └── errorHandler.js       # Global Express error handler
│   ├── utils/
│   │   ├── cloudinary.js         # uploadOnCloudinary + uploadFromBuffer
│   │   ├── sendEmail.js          # Nodemailer wrapper
│   │   └── asyncHandler.js       # Async error wrapper
│   ├── db/
│   │   └── init.js               # PostgreSQL table creation + migrations
│   └── config/
│       ├── db.js                 # pg Pool connection
│       └── swagger.js            # OpenAPI 3.0 spec config
│
├── public/                       # Static assets
└── Vibe_codeing/                 # Original Vibe integration source (reference)
```

---

## Getting Started

### Prerequisites
- Node.js ≥ 18
- PostgreSQL ≥ 14
- A Cloudinary account (free tier works)
- A Gemini API key (free at [ai.google.dev](https://ai.google.dev))

### 1. Clone & Install

```bash
git clone https://github.com/your-org/CivicLens.git
cd CivicLens

# Frontend
npm install

# Backend
cd backend
npm install
```

### 2. Configure Environment

```bash
# Copy and fill in the template
cp backend/.env.example backend/.env
```

See [Environment Variables](#environment-variables) below.

### 3. Run

```bash
# Terminal 1 – Frontend (port 3000)
npm start

# Terminal 2 – Backend (port 5000)
cd backend
npm run dev
```

Navigate to **http://localhost:3000**

---

## Environment Variables

Create `backend/.env` from the example:

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/civiclens

# Auth
JWT_SECRET=your_jwt_secret_here

# Cloudinary (image storage)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Gemini AI (hazard triage)
GEMINI_API_KEY=your_gemini_api_key

# Twitter/X Dispatch (optional — set to true to enable)
ENABLE_TWITTER_DISPATCH=false
TWITTER_API_KEY=
TWITTER_API_SECRET=
TWITTER_ACCESS_TOKEN=
TWITTER_ACCESS_SECRET=
```

> **Note:** The app works without `GEMINI_API_KEY` (simulated triage) and without Twitter credentials (`ENABLE_TWITTER_DISPATCH=false`).

---

## API Reference

Interactive docs available at **http://localhost:5000/api-docs**

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/issues` | None | List all issues |
| `POST` | `/api/issues` | None | Submit new report (multipart: `file`, `audio`, `severity`, `latitude`, `longitude`) |
| `PATCH` | `/api/issues/:id/status` | Admin JWT | Update issue status |
| `GET` | `/api/issues/:id` | None | Get single issue |
| `DELETE` | `/api/issues/:id` | Admin JWT | Delete issue |
| `POST` | `/api/auth/login` | None | JWT login |
| `POST` | `/api/auth/register` | None | Register user |
| `GET` | `/api/profile` | JWT | Get user profile |
| `PATCH` | `/api/profile` | JWT | Update profile |
| `GET` | `/api/contributors` | None | GitHub contributors (cached 1hr) |
| `GET` | `/api/csrf-token` | None | Fetch CSRF token |
| `GET` | `/api-docs` | None | Swagger UI |

---

## Database Schema

```sql
-- Issues table (key columns)
CREATE TABLE issues (
  id                    SERIAL PRIMARY KEY,
  title                 VARCHAR(255) NOT NULL,
  description           TEXT NOT NULL,
  location              VARCHAR(255),         -- Human-readable location string
  category              VARCHAR(50),          -- AI-classified department
  status                VARCHAR(20) DEFAULT 'Pending',
  image_url             VARCHAR(500),         -- Cloudinary CDN URL
  phone                 VARCHAR(20),
  email                 VARCHAR(100),
  notify_by_email       BOOLEAN DEFAULT FALSE,
  severity              INTEGER DEFAULT 1,    -- Blended AI+Citizen severity (1-5)
  summary               TEXT,                 -- AI-generated incident summary
  gemini_triage_metadata JSONB,              -- Full AI output + GPS coords + audio flag
  created_at            TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

<div align="center">

Built with ❤️ for civic transparency and community accountability.

**[Report an Issue](https://github.com/your-org/CivicLens/issues)** · **[Contribute](contributing.md)** · **[Security](Security.md)**

</div>
