# Justice Intake frontend

Next.js web app for reporting harm, managing evidence, and coordinating human review with staff and assigned lawyers. Each deployment uses its own identity, backend, and legal resources.

## Run locally

Use Node.js 24 and the pnpm version declared in `package.json`.

```sh
pnpm install --frozen-lockfile
cp .env.example .env.local
pnpm dev
```

Start the matching FastAPI backend on port 8000. The example frontend configuration points to `http://127.0.0.1:8000`. For an independent deployment, set `ADABA_API_URL` to your own backend and `ADABA_FRONTEND_ORIGIN` to your public frontend origin. Keep provider credentials server-side. The shared and private knowledge libraries require credentials and library IDs from your own provider account.

Before accepting reports, replace the placeholder Privacy Policy and Terms of Use under `src/app/(public)/` with those approved for your deployment. Use fictional data during setup and testing.

```sh
pnpm test
pnpm build
```

See [LICENSE](LICENSE) for the software license and [BRANDING.md](BRANDING.md) for the attribution and branding terms.
