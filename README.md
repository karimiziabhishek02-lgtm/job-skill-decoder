# Job Skill Decoder

Paste any job or internship description and get a plain-English summary, technical vs. soft skills, simplified qualifications, the top 3 skills to learn first, and a checklist with a live progress bar. Built for Hack Day 2026 (Challenge 05) with React, Vite, Tailwind CSS and the Google Gemini API (`gemini-2.5-flash`).

## Setup

1. Install [Node.js](https://nodejs.org) 18 or newer.
2. Get a free API key at https://aistudio.google.com/apikey
3. In this folder:

```bash
npm install
cp .env.example .env     # Windows: copy .env.example .env
# open .env and set VITE_GEMINI_API_KEY=your_real_key
npm run dev
```

4. Open the URL printed in the terminal (usually http://localhost:5173).

## Build for deployment

```bash
npm run build   # output in dist/
```

Deploy `dist/` to Firebase Hosting or Vercel. Set `VITE_GEMINI_API_KEY` as an environment variable on the host.

## Notes

- The API call runs in the browser, so the key is visible to anyone using the site. Fine for a demo; restrict the key in Google AI Studio, or move the call behind a small server for production.
- Checklist progress and the last analysis are saved in `localStorage`.
