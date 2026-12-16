# Lab 3 Report — Requirements Evidence

Team: PSI-project-manager · Repository: `PSI-project-manager/projectmanagementapp` · Status as of 2026-12-16 (`main` at `8e9b9ec`)

Seven of the ten requirements are met. CI gating, the PR history and the demo video each have a gap that can be fixed before the presentation (see [Gaps and actions](#gaps-and-actions)).

## Summary

| # | Requirement | Status | Main evidence |
| - | ----------- | ------ | ------------- |
| 1 | Demo video, 4–6 min, public | Check by hand | YouTube link in `README.md` |
| 2 | Application in a stable state | Met | All CI workflows green on `main`; 254 backend tests pass |
| 3 | Value proposition articulated | Met | `docs/value-proposition.md` |
| 4 | Application solves the defined problem | Met | Implemented user stories match the problem statement |
| 5 | Unit + integration test coverage ≥ 80% | Met | 88.2% line, 86.2% branch (backend) |
| 6 | EF migrations, run automatically | Met | `Database.Migrate()` on startup |
| 7 | CI gates each PR: tests + 1 extra gate | Partial | 3 workflows run on PRs, but no status check is actually required to merge |
| 8 | Live metrics / monitoring | Met | OpenTelemetry → Grafana (`grafana/otel-lgtm`), `/api/health` |
| 9 | PRs with descriptions; ≥ 3 authored + ≥ 3 reviewed per member | Mostly met | Counts met by all 4 members; 8 PRs have no real description |
| 10 | Uniform coding style | Met | CSharpier (backend), ESLint (frontend), both in CI |

## 1. Demo video

- `README.md` links to [youtube.com/watch?v=HsrMe1SJy3E](https://www.youtube.com/watch?v=HsrMe1SJy3E).
- The thumbnail image of that link still uses the placeholder `https://img.youtube.com/vi/VIDEO_ID/hqdefault.jpg`, so it shows as a broken image on GitHub.
- To confirm by hand: the video is public or unlisted, runs 4 to 6 minutes, and shows the features plus key architecture and design decisions.

## 2. Stable state

- The last runs on `main` (`8e9b9ec`, 2026-12-16) of all three workflows passed: Backend tests, Format check, Lint check.
- PR #141 "stable state" fixed the bugs found in manual testing: malformed token redirect, 404 page, login error messages, stale CSV import report, admin-only buttons hidden for contributors.
- Local run on 2026-12-16 of `backend/coverage.sh`: all tests pass (254 `[Fact]`/`[Theory]` methods).
- The whole stack starts with `docker compose -f compose.dev.yaml up -V` (backend, frontend, Postgres, Grafana).

## 3. Value proposition

[`value-proposition.md`](value-proposition.md) states the problem, target users, solution, key benefits, a comparison with Jira-class tools, and an elevator pitch:

> For small teams and beginners who find full-featured trackers overwhelming, our app is a lightweight issue tracker that keeps work organized by project and shows each person only what they have access to, with no setup needed.

Weak spot: the benefit "No setup for users. The app is hosted" still carries a `TODO: add the link to the hosted version`, and the roadmap at the end of the same file lists hosted deployment as planned. Either deploy it or reword that benefit.

## 4. Problem solved

The problem is that trackers are overwhelming and access is unclear. Each part of the solution is implemented:

| Problem point | Feature that addresses it | Where |
| ------------- | ------------------------- | ----- |
| Too much setup | A short project → item flow with no workflow configuration | `ProjectsController`, `ItemsController` |
| Unclear who sees what | Roles (Admin / Contributor), per-project membership, 404 for items outside your projects | JWT roles, `[Authorize(Roles=…)]`, service-level membership checks |
| Inconsistent data | Admin-defined item types and statuses | `ItemTypesController`, `StatusesController` |
| Hard migration from other tools | CSV bulk import with a per-row report | `ItemImportController`, `ItemImportService` |

The demo should walk through these four points in this order so the link from problem to feature is explicit.

## 5. Test coverage

Measured on 2026-12-16 with `backend/coverage.sh` (Microsoft Code Coverage + ReportGenerator):

| Metric | Coverage |
| ------ | -------- |
| Line | 88.2% |
| Branch | 86.2% (150 of 174) |
| Method | 90.2% (436 of 483) |

- **Unit tests:** `backend/tests/Api.Tests/Services`, `Validators`, `Controllers`, `Imports`, run against an EF Core InMemory context (`Support/TestDb.cs`).
- **Integration tests:** `backend/tests/Api.Tests/Integration`, run the real HTTP pipeline (`WebApplicationFactory` in `Integration/Infrastructure/ApiFactory.cs`) against a real PostgreSQL started by Testcontainers.
- **Excluded from coverage:** generated EF migrations, source-generated OpenAPI code, the dev-only `DevDataSeeder`, and auto-properties (`tests/Api.Tests/coverlet.runsettings`, class filters in `coverage.sh`). Be ready to justify these.
- **Limits:** coverage is backend only; the frontend has no tests. Coverage is measured locally, not in CI.

## 6. Entity Framework migrations

- The schema is code-first: entities in `backend/src/Api/Models`, `AppDbContext` in `backend/src/Api/Data`.
- Migrations live in `backend/src/Api/Data/Migrations` (`20261103093050_InitialCreate`).
- They run automatically on startup: `Program.cs` calls `Database.Migrate()` before the dev seed.
- The integration tests apply the same migrations to the Testcontainers database (`ApiFactory.cs`, `MigrateAsync()`), so every CI run checks that the migrations apply cleanly to Postgres.
- Caveat: the startup migration runs only when `ASPNETCORE_ENVIRONMENT=Development`. This is the only environment the app runs in today.
- `dotnet-ef` is pinned in `backend/dotnet-tools.json`; the README documents `dotnet ef migrations add <Name>`.

## 7. CI pipeline

Three GitHub Actions workflows run on every pull request:

| Workflow | Job (check name) | What it gates |
| -------- | ---------------- | ------------- |
| `.github/workflows/test.yml` | `dotnet-test` | Build + all backend unit and integration tests |
| `.github/workflows/format.yml` | `csharpier` | Backend formatting (CSharpier) |
| `.github/workflows/lint.yml` | `eslint` | Frontend lint (ESLint) |

Repository rulesets (Settings → Rules):

- **"Require approval to push"** (active, default branch): changes go through a PR with 1 approving review; no force pushes.
- **"Require formatting to merge"** (active): requires the `csharpier` and `eslint` checks.

Gaps that make this requirement only partly met:

1. The "Require formatting to merge" ruleset has an empty list of target branches, so it applies to no branch. A PR with failing checks can still be merged.
2. `dotnet-test` is not in the required checks at all. The requirement asks for an automated test gate.
3. `test.yml` only runs for PRs that touch `backend/**`. If `dotnet-test` becomes required as it is, frontend-only PRs will wait forever for a check that never starts.

Fix: target the default branch in that ruleset, add `dotnet-test` to its required checks, and drop the `paths` filter from the `pull_request` trigger in `test.yml`.

## 8. Live metrics and monitoring

- **OpenTelemetry metrics** in `backend/src/Api/Program.cs`: `AddOpenTelemetry().WithMetrics(...)` with ASP.NET Core instrumentation (request rate, duration, status codes), runtime instrumentation (GC, memory, thread pool) and the `Npgsql` meter (DB connections, command duration). Exported with `UseOtlpExporter()`.
- **Backend for the data:** the `grafana` service in `compose.dev.yaml` (`grafana/otel-lgtm`, UI on `http://localhost:3000`). The API sends to `http://grafana:4317` every 5 s (`OTEL_METRIC_EXPORT_INTERVAL=5000`).
- **Health check:** `GET /api/health`, which also checks the database connection (`AddHealthChecks().AddDbContextCheck<AppDbContext>()`).
- **Demo traffic:** `scripts/generate-traffic.sh` sends a mix of successful and 400/401/403/404 requests so the dashboards show live data during the presentation.
- Only metrics are exported, no traces or logs. The requirement accepts "metrics or monitoring", so this is enough.

## 9. Pull requests and reviews

60 PRs merged and 6 closed as of 2026-12-16. Each member authored at least 3 merged PRs and reviewed at least 3 teammates' PRs.

| Member | Merged PRs authored | PRs reviewed with written comments | PRs approved without comments |
| ------ | ------------------: | ---------------------------------: | ----------------------------: |
| PijusRan | 22 | 15 | 11 |
| azuolasma (also `azumawin`) | 15 | 7 | 5 |
| justas2006 | 12 | 4 | 3 |
| AndriusSurvila | 11 | 17 | 8 |

Counted from `gh pr list --state all`, own reviews excluded. `azumawin` is the second account of the same member (see the Lab 1 report). The lab 1 rule counts a review only if it has meaningful comments; justas2006 is closest to that limit with 4.

Gaps:

- **8 merged PRs with no real description:** #140 (2026-12-13, "Add CSV item import to the items page"), #67, #66, #64 ("fixes #57"), #38, #28, #21, #1. GitHub allows editing a PR description after merge, so these can still be filled in.
- **6 merged PRs with no review from a teammate:** #1, #4, #21, #22, #23, #24, all from 2026-09-09 to 2026-09-16. The approval ruleset has been active since 2026-09-24; every PR merged since then has a teammate review.

## 10. Uniform coding style

- **Backend:** CSharpier 1.3.0, pinned in `backend/dotnet-tools.json` so everyone formats the same way; checked by the `csharpier` CI job. Recent commits such as `649e6d3 Csharpier` show it is in use.
- **Frontend:** ESLint (`frontend/eslint.config.js`) with the JS, typescript-eslint, React Hooks and React Refresh recommended rules; checked by the `eslint` CI job.
- **Structure:** the same pattern in every backend feature (Controller → Service → `AppDbContext`, DTOs + FluentValidation validators), described in [`architecture.md`](architecture.md).
- Limit: the frontend has lint rules but no formatter (no Prettier), so whitespace and quote style there are not enforced.

## Gaps and actions

Ordered by how likely they are to cost points:

- [ ] Make CI actually gate PRs: target the default branch in the "Require formatting to merge" ruleset, add `dotnet-test` to its required checks, and remove the `paths` filter from `test.yml`'s `pull_request` trigger (requirement 7).
- [ ] Add descriptions to PRs #140, #67, #66, #64, #38, #28, #21 and #1 (requirement 9).
- [ ] Confirm the video is public and 4 to 6 minutes long, and fix the `VIDEO_ID` placeholder in the README thumbnail (requirement 1).
- [ ] Resolve the "hosted" claim in `value-proposition.md`: deploy and add the link, or reword the benefit (requirement 3).
- [ ] Optional: add Prettier to the frontend, run coverage in CI, and export traces next to metrics.
