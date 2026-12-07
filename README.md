# SocialSim — AI Social Skills Simulator

> An interactive, voice-enabled conversational roleplay platform that helps users practice high-stakes communication, confidence, active listening, small talk, and conflict resolution with dynamic AI personas and calibrated executive coaching.

---

## Key Features

- **5 Core Social Skill Tracks**: Practice **Communication**, **Confidence**, **Active Listening**, **Small Talk**, and **Conflict Handling**, each tracked with dynamic mastery scores (`0–100%`).
- **Dynamic AI Scenario Generation**: Generates 3 fresh, non-cliché scenarios per skill (*Warm-Up*, *Core Target*, *High Stakes*) tailored to your historical performance, with strict perspective separation between **your role** and **the AI conversation partner**.
- **3-Tier Adaptive Difficulty**: Choose **Easy** (supportive), **Medium** (realistic workplace/social pacing), or **Hard** (skeptical, busy, or defensive).
- **Voice-First Roleplay**:
  - **Speech-to-Text (STT)** via browser `Web Speech API` (`SpeechRecognition`) for hands-free spoken replies.
  - **Text-to-Speech (TTS)** via **ElevenLabs** (`eleven_turbo_v2_5`) mapped to character-specific voice IDs with an in-memory **MD5 audio cache** for instant playback and reduced API usage.
- **Calibrated AI Evaluation & Anti-Inflation Guard**:
  - Scores completed sessions (`0.0–10.0`) across multiple sub-skills with qualitative feedback (*What You Did Well*, *Areas to Improve*, and *Better Responses* in **Casual**, **Confident**, and **Friendly** styles).
  - Programmatic validation prevents polite LLM score inflation on low-effort or single-turn dead-end sessions.
- **Progress Analytics & Gamification**:
  - Real-time calculation of average score, consecutive-day practice streaks, and total practice minutes.
  - Interactive SVG score progression chart, 6 dynamic milestone badges, confidence highlights, and personalized AI growth recommendations.
- **Offline / Heuristic Resilience**: Includes fallback scenario pools, heuristic persona replies, algorithmic scoring, and frontend offline fallbacks so the app remains functional even without external API keys.

---

## Tech Stack

### Frontend (`src/`)
- **React 18** + **TypeScript** + **Vite**
- **TanStack Router** (file-system routing via `src/routeTree.gen.ts`)
- **Zustand** (`auth-store.ts`, `simulation-store.ts`)
- **TailwindCSS** (custom dark obsidian `#030014` glassmorphism theme)
- **Web Speech API** (browser Speech-to-Text)
- **Lucide React** & **Sonner** (icons and toast notifications)

### Backend (`backend/`)
- **FastAPI** + **Uvicorn** + **Pydantic**
- **SQLite** (`backend/socialsim.db`) with 5 relational tables (`users`, `scenarios`, `sessions`, `messages`, `evaluations`)
- **OpenRouter API** (`openai/gpt-4o-mini` default) for scenario generation, in-character dialogue, and evaluation reports
- **ElevenLabs API** (`eleven_turbo_v2_5` default) for character voice synthesis
- **PyJWT** + **bcrypt** for stateless JWT authentication (`HS256`)

---

## Architecture Overview

```text
+-------------------------------------------------------------------+
|                     Frontend (React + Vite)                       |
|  - 5-Step Practice Funnel: Skill -> Scenario -> Difficulty ->     |
|    Live Voice/Text Session -> AI Evaluation Results               |
|  - Progress Analytics, History Transcripts, Settings              |
+---------------------------+---------------------------------------+
                            |  HTTP /api/* (Vite proxy in dev,
                            |  served directly by FastAPI in prod)
                            v
+-------------------------------------------------------------------+
|                     Backend (FastAPI :8000)                       |
|  - Routers: auth, skills, scenarios, simulation, history,         |
|    progress, voice                                                |
|  - ai_service.py  -> OpenRouter LLM + calibrated scoring guards   |
|  - voice_service.py -> ElevenLabs TTS + MD5 in-memory cache       |
|  - database.py    -> SQLite persistence (5 tables)                |
+-------------------------------------------------------------------+
```

---

## Project Structure

```text
.
├── backend/
│   ├── routers/
│   │   ├── auth.py            # Register, login, JWT /me
│   │   ├── skills.py          # Skill catalog & live mastery calculation
│   │   ├── scenarios.py       # Scenario listing & AI generation
│   │   ├── simulation.py      # Start session, chat turns, end & evaluate
│   │   ├── history.py         # Past sessions & full transcript details
│   │   ├── progress.py        # Streaks, badges, charts, AI recommendations
│   │   └── voice.py           # /api/voice/tts MP3 audio streaming
│   ├── ai_service.py          # OpenRouter prompts, scoring rubric, fallbacks
│   ├── voice_service.py       # ElevenLabs client & MD5 audio cache
│   ├── auth.py                # bcrypt password hashing & JWT helpers
│   ├── config.py              # Environment variable configuration
│   ├── database.py            # SQLite schema initialization & seed data
│   ├── main.py                # FastAPI app, CORS, SPA static file serving
│   ├── models.py              # Pydantic request/response schemas
│   ├── requirements.txt       # Python dependencies
│   └── .env.example           # Backend environment variable template
├── src/
│   ├── lib/
│   │   ├── api.ts             # Centralized API client with offline fallback
│   │   ├── auth-store.ts      # Zustand auth state & token storage
│   │   ├── simulation-store.ts# Zustand active simulation state
│   │   └── mock-data.ts       # Shared TypeScript types & fallback data
│   └── routes/
│       ├── __root.tsx         # Persistent sidebar & app layout
│       ├── index.tsx          # Dashboard
│       ├── progress.tsx       # Analytics, badges & score chart
│       ├── history.tsx        # Session archive & transcript modal
│       ├── settings.tsx       # Difficulty defaults & local cache controls
│       ├── login.tsx / register.tsx
│       └── practice/          # skill.tsx, scenario.tsx, difficulty.tsx,
│                              # session.tsx, results.tsx
├── API.md                     # Detailed API endpoint reference
├── render.yaml                # Render all-in-one deployment blueprint
├── vercel.json                # Vercel SPA rewrite configuration
├── Procfile                   # Process startup command for cloud hosts
└── .env.example               # Root environment variable template
```

---

## Local Setup & Running

### Prerequisites
- **Node.js** 18+ and **npm**
- **Python** 3.10+
- Optional API keys for full AI & Voice features:
  - [OpenRouter API Key](https://openrouter.ai/keys) (falls back to built-in heuristics if omitted)
  - [ElevenLabs API Key](https://elevenlabs.io) (optional for character TTS audio)

### 1. Clone the Repository
```bash
git clone https://github.com/chaitanya-3006/AI-Social-Skills-Simulator.git
cd AI-Social-Skills-Simulator
```

### 2. Configure Backend Environment
```bash
cp backend/.env.example backend/.env
```
Edit `backend/.env` and set your keys:
```env
JWT_SECRET_KEY=your-secure-random-secret
OPENROUTER_API_KEY=sk-or-v1-...
OPENROUTER_MODEL=openai/gpt-4o-mini
ELEVENLABS_API_KEY=your_elevenlabs_api_key
ELEVENLABS_MODEL=eleven_turbo_v2_5
```

### 3. Start the Backend Server
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
The API will be available at `http://localhost:8000` (interactive Swagger docs at `http://localhost:8000/docs`).

### 4. Start the Frontend Development Server
In a new terminal from the project root:
```bash
npm install
npm run dev
```
Open `http://localhost:5173` in your browser. Vite automatically proxies `/api/*` requests to `http://localhost:8000`.

### Default Seeded Demo User
`backend/database.py` initializes a pre-seeded demo account on first startup:
- **Email**: `chaitanya@example.com`
- **Password**: `password`

---

## API Overview

Full request/response schemas are documented in [`API.md`](./API.md) and served live at `/docs`.

| Category | Endpoints |
| :--- | :--- |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| **Skills & Scenarios** | `GET /api/skills`, `GET /api/skills/{skill_id}`, `GET /api/scenarios`, `POST /api/scenarios/generate` |
| **Simulation** | `POST /api/simulation/start`, `POST /api/chat`, `POST /api/simulation/end`, `GET /api/evaluation/{session_id}` |
| **History & Progress** | `GET /api/history`, `GET /api/history/{session_id}`, `GET /api/progress` |
| **Voice TTS** | `GET /api/voice/tts`, `POST /api/voice/tts` |
| **Health** | `GET /api/health` |

---

## Deployment

### Option 1: All-in-One Deployment on Render (Recommended)
`backend/main.py` automatically serves the compiled `dist/` frontend SPA alongside the FastAPI `/api/*` routes.
1. Create a new **Blueprint** or **Web Service** on [Render](https://render.com) pointing to this repository (`render.yaml` is pre-configured).
2. Add your secret environment variables in the Render dashboard (`OPENROUTER_API_KEY`, `ELEVENLABS_API_KEY`, `JWT_SECRET_KEY`).

### Option 2: Split Deployment (Vercel Frontend + Render/Railway Backend)
- **Backend**: Deploy `backend/` using `Procfile` (`uvicorn main:app --host 0.0.0.0 --port $PORT`) and configure `CORS_ORIGINS`.
- **Frontend**: Deploy root to [Vercel](https://vercel.com) (`vercel.json` handles SPA routing) and set `VITE_API_URL` to your deployed backend URL.

---

## Security Notes

- Never commit `.env`, `backend/.env`, or `backend/socialsim.db` to source control (all are excluded via `.gitignore`).
- Always configure production secrets (`OPENROUTER_API_KEY`, `ELEVENLABS_API_KEY`, `JWT_SECRET_KEY`) directly through your hosting provider's environment variable settings.
