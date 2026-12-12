# Prelegal frontend

Next.js app for creating a Mutual NDA. The user fills in a form, sees the agreement update live, and downloads it as a PDF. The Standard Terms are read from `../templates/Mutual-NDA.md` at build time.

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # Vitest unit tests
npm run lint
npm run build
```
