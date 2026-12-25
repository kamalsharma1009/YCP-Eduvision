# YCP EduVision

YCP EduVision is a production-quality, integrated educational SaaS platform unifying four academic modules:
1. **College Management** (departments, courses, subjects, classes, enrollments, academic records, announcements)
2. **AI Handwritten Answer Evaluation** (JPG/PNG/PDF upload, FastAPI OCR extraction, LLM rubric comparison, mandatory teacher approval & publishing)
3. **Online Coding Examination** (Monaco Editor IDE, C/C++/Java/Python, Judge0 isolated execution, hidden test cases, timed exams & autosave)
4. **Student Marketplace** (campus-only peer exchange for books, calculators & notes, wishlist, reporting & admin moderation)

## Architecture

- **Frontend (`/frontend`)**: React 18, Vite, Tailwind CSS, Lucide Icons, React Router, TanStack Query, Recharts, Monaco Editor
- **Backend (`/backend`)**: Node.js, Express.js, Prisma ORM, PostgreSQL, JWT + Refresh Token Rotation, Zod validation, Helmet, Rate Limiting
- **AI Service (`/ai-service`)**: Python FastAPI, configurable OCR (`tesseract` or `demo`), configurable LLM (`openai`-compatible or `demo`)

## Local Development Setup

### 1. Start PostgreSQL
```bash
docker compose up -d
```

### 2. Configure & Start Backend
```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
npm run dev
```

### 3. Configure & Start Python AI Service
```bash
cd ai-service
cp .env.example .env
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 4. Configure & Start Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`.

## Local Development Demo Credentials
*(Created by `npm run prisma:seed` for local development only)*

- **Student**: `student@ycpeduvision.edu` / `Password@123`
- **Teacher**: `teacher@ycpeduvision.edu` / `Password@123`
- **Admin**: `admin@ycpeduvision.edu` / `Password@123`

## Demo Mode Notice
When external credentials (`JUDGE0_API_KEY`, `LLM_API_KEY`, or `Tesseract`) are not configured, `AI_DEMO_MODE=true` and `CODING_DEMO_MODE=true` provide clearly labelled demo responses (`Demo Mode` badges in UI and `isDemoMode: true` in API responses). Set both to `false` in production when connecting live providers.

## Deployment
- **Frontend (Vercel)**: Import `/frontend`, build command `npm run build`, output `dist`, set `VITE_API_URL` to your Render backend URL. `vercel.json` handles SPA routing.
- **Backend (Render)**: Use `backend/render.yaml` with `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `FRONTEND_URL`, `AI_SERVICE_URL`, and `JUDGE0_API_KEY`.
- **AI Service (Render / Railway)**: Deploy `/ai-service` with `uvicorn main:app --host 0.0.0.0 --port $PORT`.
