# Sikumon AI – test app (Phase 1)

A Hebrew, iPad-first web app (PWA) for a market test: students see summaries of their recorded lessons with a formula sheet and a short quiz, and can save summaries they wrote themselves (saved as is, without AI).

**Status:** prototype. Lessons are no longer recorded on the website; recordings made earlier stay on the device (IndexedDB).

## Files
- `index.html`, `styles.css` – app shell and design
- `app.js` – screens (onboarding, record, recordings, summary, quiz, feedback, profile)
- `recorder.js` – engine for recordings made earlier (new recording is closed)
- `notes.js` – handwriting engine (Apple Pencil pressure, pen/marker/eraser, undo, pages, image pages, export to PNG)
- `study.js` – summaries (imported pack from Drive), quizzes with history, retry-wrong, mixed review and self-made quizzes
- `ai.js` – "ask the lesson" chat and "explain more": the built-in Clearly assistant (through our server), or the student's own AI key
- `planner.js` – semester calendar (lessons / deadlines / exams), in-app inbox and weekly digest
- `demo-data.js` – sample summary, quiz and onboarding questions
- `sw.js`, `manifest.webmanifest`, `icons/` – install to home screen

## Run locally
`python -m http.server 8765` in this folder, then open http://localhost:8765. The microphone needs https or localhost.
