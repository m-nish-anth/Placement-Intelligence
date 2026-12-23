# PESCE Insight Nexus - Comprehensive Project Context & Developer Guide

## 1. Executive Summary & Vision
The **PESCE Insight Nexus** is an advanced Intelligence Placement Network and Alumni Resource Hub. It serves as a unified ecosystem for parsing, rendering, and clustering company placement data, analyzing predictive innovation metrics, semantic similarities between organizations, and crowdsourcing interview prep materials from the alumni network.

This project is built as a **Progressive Web App (PWA)** backed by an **Agentic AI Pipeline**, utilizing a resilient microservices architecture containerized via Docker and orchestrated through a Jenkins Declarative CI/CD pipeline. The core objective is to provide actionable intelligence to students and placement coordinators through interactive 3D visualizations, LLM-driven research, and crowdsourced technical resources.

---

## 2. Comprehensive Technology Stack

### 2.1 Frontend (Client-Side PWA)
*   **Core Framework:** React 19 + TypeScript.
*   **Bundler:** Vite (extremely fast Hot Module Replacement).
*   **Routing:** TanStack Router (`@tanstack/react-router`) with file-based routing and auto-generated route trees for strict type safety.
*   **State & Data Fetching:** TanStack Query (`@tanstack/react-query` v5) for caching, invalidation, and server state synchronization.
*   **Styling & UI Components:** 
    *   TailwindCSS v4 for utility-first styling.
    *   Radix UI Primitives (via `shadcn/ui`) for accessible, unstyled foundational components.
    *   Framer Motion for fluid micro-interactions and route transitions.
*   **Forms & Validation:** `react-hook-form` paired with `zod` for strict client-side schema validation.
*   **Visualizations:** 
    *   `react-force-graph-3d` / `react-force-graph-2d` for rendering complex WebGL semantic clustering graphs.
    *   `recharts` for 2D charts and data metrics.

### 2.2 Backend (AI & Microservices)
*   **Core Framework:** Python 3.11 with FastAPI (high performance, ASGI) and Uvicorn.
*   **AI Orchestration:** LangGraph and LangChain. The backend leverages a cyclic graph architecture to orchestrate multiple LLM agents for deep-dive research.
*   **LLM Integrations:** Support for OpenAI, Google GenAI, Groq APIs, Cerebras, and NVIDIA endpoints.
*   **Tools & Utilities:** 
    *   Tavily API for agentic web search.
    *   `pandas`, `scikit-learn`, `numpy` for data processing and vector manipulation.
*   **Validation:** `Pydantic` v2 for strict request/response schema enforcement.

### 2.3 Infrastructure, Database & DevOps
*   **Containerization:** Docker & Docker Compose (v2).
*   **Web Server / Proxy:** Nginx (Alpine). Acts as a static file server for the built PWA and a reverse proxy for the FastAPI backend (`/api/*` routes).
*   **Database:** Supabase (PostgreSQL). Stores both relational application data (like Alumni resources) and vector embeddings (`pgvector`) for semantic search.
*   **CI/CD:** Jenkins Declarative Pipeline (Windows Agent) automating linting, testing, Docker image building, Docker Hub publishing, and local restarts.

---

## 3. System Architecture & Data Flow

The architecture strictly follows the Backend-for-Frontend (BFF) and Microservices patterns.

1.  **Frontend Container (Port 3000):** The Vite-built React application is served via Nginx. It communicates:
    *   Directly with the FastAPI backend via `/api/v1/*` for AI analytics, URL verification, and graph rendering data.
    *   Directly with Supabase for specific client-side subscriptions (if enabled).
2.  **Backend Container (Port 8001):** The FastAPI application runs the LangGraph AI pipeline. It exposes RESTful endpoints under `/v1/analytics`, `/v1/agent`, and `/v1/resources`.
3.  **Reverse Proxying:** Nginx intercepts requests to `http://localhost:3000/api/` and rewrites them to `http://backend:8001/`. This bypasses CORS issues entirely in production.
4.  **Shared Volumes:** A named Docker volume (`pesce_output_data`) is shared between the backend and frontend containers. When the backend AI agents generate static JSON reports, they save them to `/app/output`. Nginx maps this to `/usr/share/nginx/html/output/`, serving the JSON instantly to the client with heavy cache-control headers.

---

## 4. Database Schema Documentation (Supabase)

### Table: `resources`
Stores crowdsourced interview preparation materials submitted by the alumni network.
*   `id` (uuid, primary key): Auto-generated unique identifier.
*   `alumni_id` (uuid, foreign key): Links the submission to a user in `auth.users`.
*   `company_id` (uuid, nullable): Optional foreign key to a `companies` table if the resource targets a specific organization.
*   `resource_type` (text): Enumerated string `IN ('leetcode', 'github', 'article', 'custom_question')`.
*   `url` (text, nullable): The hyperlink to the external resource.
*   `description` (text): Context, explanation, or the actual text of the interview question.
*   `created_at` (timestamptz): Defaults to `now()`.

*(Note: The backend gracefully falls back to an in-memory `MOCK_DB` pre-populated with LeetCode and System Design data if the `resources` table is not found in Supabase).*

---

## 5. Detailed Directory Structure

### Root Workspace
*   `docker-compose.yml`: Defines the `frontend` and `backend` services, the `pesce-net` bridge network, and the `output_data` volume.
*   `Dockerfile.frontend`: Multi-stage build. Uses `node:20-alpine` to run `npm run build`, then copies the `dist/` folder into an `nginx:alpine` image.
*   `Dockerfile.backend`: Uses `python:3.11-slim`, installs system dependencies (build-essential, curl), installs pip requirements, and copies the `Lango/` directory.
*   `nginx.conf`: Custom Nginx configuration handling gzip compression, security headers, SPA fallbacks (`try_files`), and the `/api/` reverse proxy.
*   `Jenkinsfile`: The CI/CD pipeline definition.

### Organized Support Directories
*   `scripts/`: Contains standalone PowerShell scripts (`start-all.ps1`, `monitor_build.ps1`, etc.) for managing the dev environment.
*   `tests/`: Contains Python and JavaScript experimental test scripts and scratchpads.
*   `jenkins_local/`: Stores the heavy, non-source-code local CI/CD binaries (`jenkins.war`, `jenkins-cli.jar`).

### Export Archives
*   `PES_Source_Code_Only.zip`: A pristine, ultra-lightweight compression of the application source code (excluding `node_modules`, Jenkins binaries, and git history), perfect for team sharing.
*   `PES_Project_Clean_Full.zip`: A larger archive including uncommitted experimental files.

### Frontend: `pesce-insight-nexus-main/pesce-insight-nexus-main/`
*   `src/routes/`: TanStack Router file-based routing.
    *   `__root.tsx`: The root layout containing the navigation sidebar and global providers (QueryClient, Toaster).
    *   `_dashboard.tsx`: Layout wrapper for authenticated dashboard routes.
    *   `_dashboard/intelligence.tsx`: Semantic clustering hub (3D Force Graphs).
    *   `_dashboard/interview-prep.tsx`: The Alumni Resource Hub. Includes the submission form and data grid.
*   `src/components/`: Reusable, modular UI components.
    *   `ResourceDataGrid.tsx`: Displays filtered resources using Framer Motion animations.
    *   `ResourceSubmissionForm.tsx`: React Hook Form integrating Zod schema validation for adding new links.
*   `src/services/`: Axios/Fetch wrapper functions.
    *   `resourceService.ts`: Handles GET and POST requests to `/api/v1/resources`.
*   `src/routeTree.gen.ts`: Auto-generated routing manifest. **Do not edit manually**. Run `npm run dev` to regenerate.

### Backend: `Lango/Lango/Langraph/`
*   `app/main.py`: Entry point. Initializes FastAPI, configures CORS, and includes routers.
*   `app/routes/`:
    *   `resources.py`: Endpoints for fetching and adding alumni resources. Includes URL verification logic and mock database fallbacks.
    *   `analytics.py`: Endpoints triggering data clustering and formatting.
*   `app/nodes/`: The independent steps of the AI pipeline.
    *   `url_verification_node.py`: A lightweight agent that validates user-submitted URLs by actually fetching the page and ensuring it resolves.
    *   `phase1_search.py` -> `phase5_validate_golden.py`: The intensive LangGraph research pipeline.
*   `app/models/`: Pydantic definitions (e.g., `ResourceCreate`, `GoldenRecord`).
*   `.env`: Environment variables (API keys, Supabase URLs).

---

## 6. The LangGraph AI Pipeline

The research backend uses `LangGraph` to create a resilient, self-healing state machine. When a deep-dive research task is requested, the system navigates these nodes:

1.  **Search Node**: Uses Tavily to scour the web for unstructured context regarding a target company.
2.  **Research Node (Parallel)**: Spawns multiple sub-agents to simultaneously investigate financials, tech stacks, and recent news.
3.  **Validation Node**: Cross-references the data to ensure accuracy and resolve conflicting information.
4.  **Consolidation Node**: Merges all verified data into a structured JSON schema.
5.  **Golden Validation Node**: A powerful LLM reviews the final output against a strict "Golden Schema." 
    *   *Self-Healing Mechanism:* If the output fails validation, the state graph routes back to the Research Node with error context, allowing the agent to dynamically fix its mistakes. It attempts up to 3 retries before returning the best available result.

---

## 7. CI/CD Pipeline (Jenkins Declarative)

The `Jenkinsfile` automates the entire testing and deployment lifecycle.
**Critical Stages:**
1.  **Lint Frontend**: Runs `npx tsc --noEmit` to catch TypeScript errors. If `routeTree.gen.ts` is outdated or components have type mismatches, the build fails here.
2.  **Build Docker Images**: Executes `docker build` for both frontend and backend using `--no-cache` to ensure immutability and pull fresh dependencies.
3.  **Test Backend**: Spins up the backend image in an isolated network and runs unit tests (e.g., `python test_schema.py`).
4.  **Smoke Test**: Uses curl/wget to hit the `/health` endpoint of the built backend image.
5.  **Push to Registry**: Tags images with the Jenkins `BUILD_NUMBER` and pushes to Docker Hub (`jashwanthd/pesce-frontend`, etc.).
6.  **Deploy**: Automatically runs `docker compose up -d` on the host to seamlessly replace the running containers with the new versions without downtime.

---

## 8. Environment Variables Guide

Your `.env` files contain sensitive keys. **Never commit them to version control.**

*   **LLM API Keys**: `OPENAI_API_KEY`, `GROQ_API_KEY`, `MISTRAL_API_KEY` (Used by LangChain).
*   **Tools**: `TAVILY_API_KEY` (For web search).
*   **Supabase**: `SUPABASE_URL`, `SUPABASE_KEY` (Required in backend for DB connections). `VITE_SUPABASE_INTELLIGENCE_URL` (Required in frontend `Dockerfile.frontend` build args).
*   **LangSmith**: `LANGCHAIN_TRACING_V2=true`, `LANGCHAIN_API_KEY` (Enables visual debugging of the AI agents in LangSmith dashboard).

---

## 9. Local Development & Deployment Workflows

### Rebuilding Containers (Production-like)
Whenever you modify Python code, Dockerfiles, or Nginx configs, you must rebuild the containers:
```powershell
cd C:\Users\mnish\Projects\PES placement PWA

# Rebuild everything
docker compose up --build -d

# Rebuild ONLY the backend (faster if frontend hasn't changed)
docker compose up --build -d backend

# Follow logs to debug issues
docker logs -f pesce-backend
docker logs -f pesce-frontend
```

### Rapid Frontend Iteration (Vite HMR)
To avoid rebuilding Docker images for every CSS or React change:
1.  Ensure the backend container is running (`docker compose up -d backend`).
2.  Open a terminal in the frontend directory: `cd pesce-insight-nexus-main\pesce-insight-nexus-main`
3.  Start the Vite dev server: `npm run dev`
4.  Open `http://localhost:8080`. Changes will hot-reload instantly.
5.  *(Important)*: If you add new routes via TanStack Router, the Vite server will automatically update `routeTree.gen.ts`. You **must** commit this updated file to Git so the Jenkins `tsc` step passes.

### Cleaning Up Disk Space
Docker cache will eventually consume massive disk space. Run this periodically:
```powershell
docker system prune -a --volumes
```
*(Warning: The next `docker compose build` will be slow as it re-downloads base images).*
