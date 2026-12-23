# Placement Intelligence

**PESCE Insight Nexus** is a placement intelligence and alumni resource platform. It brings company research, placement insights, semantic discovery, and interview-preparation resources together in a web application backed by an AI research service.

The repository contains a React/TypeScript frontend, a FastAPI and LangGraph backend, and Docker Compose configuration for running the application locally.

## What it does

- **Explore company intelligence** through dashboard views and interactive company relationship visualizations.
- **Research companies with AI agents** using a LangGraph workflow and configurable model and web-search providers.
- **Discover interview resources** and submit links or preparation material through the resource hub.
- **Run the application as a multi-service stack** with Docker Compose, Nginx, and a shared generated-output volume.

## Technology

| Area | Technologies |
| --- | --- |
| Frontend | React, TypeScript, Vite, TanStack Router, TanStack Query, Tailwind CSS |
| Backend | Python, FastAPI, LangGraph, LangChain, Pydantic |
| Data and integrations | Supabase, PostgreSQL, optional LLM and web-search providers |
| Delivery | Docker, Docker Compose, Nginx, Jenkins pipeline |

## Repository layout

```text
.
├── Lango/Lango/Langraph/              # FastAPI service and LangGraph workflow
├── pesce-insight-nexus-main/
│   └── pesce-insight-nexus-main/       # React application
├── scripts/                            # Local PowerShell helpers
├── tests/                              # Project tests and validation utilities
├── Dockerfile.backend
├── Dockerfile.frontend
├── docker-compose.yml
├── docker-compose.override.yml
├── Jenkinsfile
└── nginx.conf
```

Jenkins runtime state, credentials, local environment files, and build artifacts are local-only and should not be committed.

## Run with Docker Compose

### Prerequisites

- Docker Desktop with Docker Compose v2
- API credentials for whichever optional model, search, or database integrations you enable

### Configure environment

The backend Compose service reads `Lango/Lango/Langraph/.env`. Create that file from the checked-in example and fill in only the values required by your setup:

```powershell
Copy-Item Lango\Lango\Langraph\.env.example Lango\Lango\Langraph\.env
```

The frontend build accepts the `VITE_SUPABASE_*` settings defined in `docker-compose.yml`. Provide them through your local Compose environment or an untracked root `.env` file. Never put real credentials in `.env.example`, source files, screenshots, logs, or commits.

### Start the stack

From the repository root:

```powershell
docker compose up --build -d
docker compose ps
docker compose logs -f
```

The frontend is published at `http://localhost:3000`; the backend is published at `http://localhost:8001`. Stop the services with:

```powershell
docker compose down
```

Generated backend output is stored in the named `output_data` volume and shared with the frontend container.

## Run services locally

### Backend

```powershell
Set-Location Lango\Lango\Langraph
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8001
```

Configure the backend environment file before starting the service. See `Lango/Lango/Langraph/.env.example` for the supported variable names.

### Frontend

```powershell
Set-Location pesce-insight-nexus-main\pesce-insight-nexus-main
npm install
npm run dev
```

The frontend package also provides `npm run build` and `npm run lint`.

## Configuration and security

- Keep all `.env` files and real credentials out of Git. The repository ignores common environment, key, certificate, and local Jenkins files.
- Use the `.env.example` files only for variable names and safe placeholder values.
- Rotate credentials immediately if they have ever been committed or shared; deleting a file in a later commit does not remove it from Git history.
- Keep local Jenkins home data, credentials, downloaded binaries, dependencies, and build outputs out of Git.
- Company research and validation datasets are project assets and are retained in this repository.

## Project history

This project was developed collaboratively. This repository is a clean snapshot for continued development and does not include the original Git history.

## Development notes

- The frontend uses file-based TanStack routing; generated route-tree files should be updated through the project tooling rather than edited by hand.
- The Compose override enables the backend development server's reload behavior.
- `PROJECT_CONTEXT.md` contains a longer architecture and workflow guide.

## Contributing

Keep changes focused and run the relevant frontend or backend checks before opening a pull request. Never publish secrets in issues, logs, screenshots, or sample configuration.

## License

No license is currently specified. Unless a license is added, all rights remain with the project owners and reuse is not automatically granted.
