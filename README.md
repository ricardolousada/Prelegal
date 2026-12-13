# Prelegal

Draft legal agreements from Common Paper templates. This project is in progress and is expected to be completed by 2026-12-19.

## Running

Requires Docker. Copy `.env.example` to `.env` and fill in the keys, then:

| OS      | Start                            | Stop                            |
|---------|----------------------------------|---------------------------------|
| macOS   | `scripts/start-mac.sh`           | `scripts/stop-mac.sh`           |
| Linux   | `scripts/start-linux.sh`         | `scripts/stop-linux.sh`         |
| Windows | `scripts/start-windows.ps1`      | `scripts/stop-windows.ps1`      |

The app is served at http://localhost:8000. The SQLite database is temporary and is recreated every time the app starts.

Sign-in is a placeholder for now: any name and email are accepted and kept only in the browser.

## Development

- `frontend/`: Next.js, exported as static files (`npm run build` writes `frontend/out`). Tests: `npm test`, browser tests: `npm run test:e2e` (first run `npx playwright install chromium`; set `E2E_BASE_URL=http://localhost:8000` to test the running container), lint: `npm run lint`.
- `backend/`: FastAPI (uv project) serving `/api/*` and the frontend build. Tests: `uv run pytest`, lint: `uv run ruff check .`, types: `uv run mypy app tests`. Run locally with `uv run uvicorn app.main:app --reload` after building the frontend.

## License

See [LICENSE](LICENSE).
