# Smart Resume Screener

Smart Resume Screener is a lightweight web application that allows recruiters to paste a job description and upload multiple resumes (in PDF or plain text format) to automatically evaluate and rank candidates. Using the Groq API (Llama 3.3), it parses resumes, extracts core fields, and rates candidate-job matches on a 1–10 scale.

## Tech Stack
- **Backend**: Node.js + Express
- **LLM**: Groq Cloud API (`llama-3.3-70b-versatile`)
- **Parser**: `pdf-parse` (local PDF extraction)
- **Database**: Zero-dependency file-based storage
- **Frontend**: Single-page UI (Tailwind CSS CDN + Vanilla JS)

## Setup & Run

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure environment**:
   Copy `.env.example` to `.env` and add your `GROQ_API_KEY`:
   ```bash
   cp .env.example .env
   ```
3. **Generate sample data**:
   ```bash
   node sample-data/generate_samples.js
   ```
4. **Start the application**:
   ```bash
   npm start
   ```
5. **Open browser**:
   Navigate to [http://localhost:3000](http://localhost:3000)

## Project Structure
- `server/index.js` - Express backend server
- `server/db/db.js` - Simple JSON-based database helper
- `server/services/resumeParser.js` - Local PDF/TXT text extraction and regex parser
- `server/services/matcher.js` - Groq AI screening & evaluation coordinator
- `server/prompts/promptTemplates.js` - Versioned LLM prompts
- `public/index.html` - Premium responsive Tailwind dashboard UI
- `public/app.js` - Frontend logic, file uploads, and results rendering
- `sample-data/` - Pre-seeded JDs and resumes (TXT, PDF) for demoing
