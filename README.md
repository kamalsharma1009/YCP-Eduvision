# YCP EduVision

YCP EduVision is a full-stack, multi-role EdTech SaaS platform unifying four integrated academic modules:
1. **College Management System** — Departments, courses, subjects, class schedules, student rosters, attendance/progress tracking, academic records, and announcements.
2. **AI-Powered Handwritten Answer Evaluation** — JPG/PNG/PDF answer sheet upload, OCR extraction, Groq/OpenAI-compatible rubric evaluation, and mandatory teacher review & grade publishing.
3. **Online Coding Examination Platform** — Monaco Editor IDE supporting C, C++, Java, and Python via OnlineCompiler.io, with sample & hidden test cases, custom stdin, timers, and autosave.
4. **Student Marketplace** — Campus peer-to-peer exchange for textbooks, calculators, and study notes with image uploads, price/category filters, wishlist, reporting, and admin moderation.

---

## Architecture

- **`frontend/`**: React 18, Vite, Tailwind CSS (Light / Dark / System theme system), Lucide Icons, React Router (lazy-loaded heavy routes), TanStack Query, Recharts, Monaco Editor.
- **`backend/`**: Node.js, Express.js, Prisma ORM, PostgreSQL, JWT + Rotating Refresh Tokens, Zod validation, Helmet, CORS, Rate Limiting, Multer.
- **`ai-service/`**: Python FastAPI, configurable OCR (`tesseract` or `demo`), configurable LLM (`groq`, `openai`, `openai-compatible`, or `demo`).

---

## Local Development Setup

### 1. Start PostgreSQL
```bash
docker compose up -d
```

### 2. Backend Setup (`backend/`)
```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
npm run dev
```

### 3. AI Service Setup (`ai-service/`)
```bash
cd ai-service
cp .env.example .env
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 4. Frontend Setup (`frontend/`)
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Open `http://localhost:5173`.

---

## External API Configuration

### OnlineCompiler.io (`backend/.env`)
```env
CODE_EXECUTION_PROVIDER=onlinecompiler
ONLINECOMPILER_API_KEY=your_onlinecompiler_api_key
ONLINECOMPILER_API_URL=https://api.onlinecompiler.io/api/run-code-sync/
CODING_DEMO_MODE=false
```
Supported compilers: `C` (`gcc-15`), `CPP` (`g++-15`), `JAVA` (`openjdk-25`), `PYTHON` (`python-3.14`).

### Groq LLM (`ai-service/.env` & `backend/.env`)
In `ai-service/.env`:
```env
LLM_PROVIDER=groq
LLM_API_KEY=your_groq_api_key
LLM_MODEL=openai/gpt-oss-120b
LLM_BASE_URL=https://api.groq.com/openai/v1
```
And in `backend/.env`, set `AI_DEMO_MODE=false`.

### Windows Tesseract OCR Setup (`ai-service/.env`)
1. Install Tesseract OCR for Windows (e.g. UB Mannheim installer) to `C:\Program Files\Tesseract-OCR\tesseract.exe`.
2. In `ai-service/.env`, set:
   ```env
   OCR_PROVIDER=tesseract
   TESSERACT_CMD=C:\Program Files\Tesseract-OCR\tesseract.exe
   ```
   *(Leave `OCR_PROVIDER=demo` if Tesseract is not installed locally.)*

---

## Local Development Demo Credentials
*(Seeded by `npm run prisma:seed` for local development only)*
- **Student**: `student@ycpeduvision.edu` / `Password@123`
- **Teacher**: `teacher@ycpeduvision.edu` / `Password@123`
- **Admin**: `admin@ycpeduvision.edu` / `Password@123`

---

## Troubleshooting & Known Limitations
- **Env changes not taking effect**: Restart the Node.js or Uvicorn process after modifying `.env`.
- **Marketplace Payments**: Payments and physical handovers are intentionally off-platform in v1 and arranged directly between students on campus.
- **PDF OCR**: `pytesseract` handles JPG/PNG directly; PDF OCR requires `poppler`/`pdf2image` or a cloud OCR provider.
