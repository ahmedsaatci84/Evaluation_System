# Evaluation System

A bilingual (Arabic / English) system for training centres: manage professors, courses, locations,
participants and training sessions, collect 15-question participant evaluations (1–10 scale), and
get dashboards and PDF reports.

Built with **NestJS + Angular + MySQL**.

| Part | Tech | Folder |
|---|---|---|
| API | NestJS 12 (ESM), TypeORM, MySQL, JWT auth, Swagger | `apps/backend/` |
| Web app | Angular 21 (standalone, zoneless), Bootstrap 5, RTL support | `apps/frontend/` |
| Database | MySQL 8.4 (Docker) or any local MySQL ≥ 8.0.16 | |
| AI assistant (optional) | Ollama, `llama3.2` | |

API documentation: Swagger UI at `/api/docs` once the API is running.

---

## Run with Docker (recommended)

Requires Docker Desktop (or Docker Engine with Compose v2).

```bash
cp .env.docker.example .env.docker     # Windows: copy .env.docker.example .env.docker
# edit .env.docker: set the passwords and generate both JWT secrets
docker compose up -d --build
```

On Windows, `scripts\run_docker.bat` does the same through a small menu (start, stop, rebuild,
logs, pull the Ollama model).

Open **http://localhost:8080** and log in with `ADMIN_USERNAME` / `ADMIN_PASSWORD` from `.env.docker`.

| Container | What it does | Host port |
|---|---|---|
| `frontend` | nginx: serves the Angular app and proxies `/api` to the backend | 8080 |
| `backend` | NestJS API. On start it runs migrations, then creates the first admin if none exists | (internal) |
| `mysql` | MySQL 8.4, data in the `mysql_data` volume | 3307 |

Optional extras:

```bash
docker compose --profile ai up -d              # + Ollama for the AI assistant
docker compose exec ollama ollama pull llama3.2   # first time only: download the model

docker compose --profile tools up -d           # + phpMyAdmin on http://localhost:5050
```

Host ports can be changed with `APP_HOST_PORT`, `MYSQL_HOST_PORT` and `PHPMYADMIN_HOST_PORT` (set
them in your shell or in a root `.env`).

Useful commands:

```bash
docker compose logs -f backend      # API logs (look here for startup or migration errors)
docker compose down                 # stop (data is kept)
docker compose down -v              # stop AND delete the database, backups and models
```

Backups created from the app are stored in the `backups` volume.

---

## Run locally for development

Requires Node.js 22 and a running MySQL (8.0.16 or newer).

> npm installs in this repo need `--legacy-peer-deps` (a peer-dependency conflict in the test
> tooling makes plain `npm install` fail).

### 1. Backend

```bash
cd apps/backend
npm install --legacy-peer-deps
cp .env.example .env        # set DB_*, JWT secrets and ADMIN_PASSWORD
```

Create an empty database matching `DB_NAME` (`CREATE DATABASE evaluation_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`), then:

```bash
npm run migration:run       # create the tables
npm run seed:admin          # create the first admin (only if none exists)
npm run start:dev           # API on http://localhost:3000/api, docs on /api/docs
```

For backups, the MySQL client tools `mysqldump` and `mysql` must be on `PATH`.

### 2. Frontend

```bash
cd apps/frontend
npm install --legacy-peer-deps
npm start                   # http://localhost:4200, talks to http://localhost:3000/api
```

`CORS_ORIGINS` in `apps/backend/.env` must include `http://localhost:4200`.

### Backend scripts

| Command | Purpose |
|---|---|
| `npm run start:dev` | API with auto-reload |
| `npm run build` / `npm run start:prod` | Production build / run |
| `npm run migration:run` / `migration:revert` / `migration:show` | Database migrations |
| `npm run migration:generate` | Generate a migration from entity changes |
| `npm run seed:admin` | Create the first admin from `ADMIN_*` settings |
| `npm run import:participants -- <file.csv> [--encoding=windows-1256] [--header] [--update]` | Bulk-import participants from CSV (the legacy list: `../../data/participants.csv --encoding=windows-1256`) |
| `npm test` | Unit tests (Vitest) |

---

## Roles

| Role | Access |
|---|---|
| Guest | Dashboard, submit evaluations, AI assistant, own profile. **Every new registration starts here** |
| User | Everything a guest can, plus view/create/edit all records, contact inbox, PDF reports |
| Admin | Everything, plus delete, user management, system settings (maintenance mode), backups |

Admins change roles under **Users**.

## Project layout

```
apps/
  backend/              NestJS API
    src/config/         environment validation (zod)
    src/database/       data source, snake_case naming, migrations
    src/common/         guards, filters, interceptors, shared utils
    src/modules/        auth, users, professors, courses, locations, participants,
                        training, evaluations, contacts, dashboard, reports, backup, system, ai
    src/i18n/           en / ar API messages
    src/scripts/        seed-admin, import-participants
  frontend/             Angular app
    src/app/core/       models, services, interceptors, guards, i18n (en/ar)
    src/app/layout/     header / sidebar shell
    src/app/features/   one folder per screen
    src/app/shared/     list/form base classes, pagination, confirm dialog
    nginx.conf          production web server config used by the Docker image
data/                   participants.csv: legacy participant list (Windows-1256, no header)
scripts/                run_docker.bat (Windows Docker launcher)
docker-compose.yml      mysql + backend + frontend [+ ollama, phpmyadmin]
.env.docker.example     settings template for Docker
```
