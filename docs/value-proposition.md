# Value proposition

## Problem

Many issue trackers are overwhelming for beginners and small teams: they come
with complex workflows, dozens of settings and a lot of setup before the first
task can be tracked. On top of that, it is often unclear who is allowed to see
and change what.

## Target users

- **Team leads** who need to organize a small team's work, set up projects and
  control who has access to them.
- **Small team developers** who need a simple place to create and follow work
  items in the projects they take part in.

## Solution

A lightweight issue tracker with project-scoped access control. Work is
organized into projects; every item has a type and a status; users only see
the projects they were given access to.

## Key benefits

- **No setup for users.** The app is hosted, so a team can start working right
  after getting an account. <!-- TODO: add the link to the hosted version -->
- **Access control built in.** Roles (Admin / Contributor) and per-project
  membership. Items of projects you don't belong to are not visible, and the
  API answers 404 so existing ids don't leak.
- **Consistent data.** Admins define item types and statuses, so items are
  categorized the same way across projects.
- **Fast migration.** Bulk import of items from CSV (via the API) with a
  per-row report of what was created and what failed and why.
- **Open API.** Everything the UI does goes through a documented REST API
  (OpenAPI / Scalar), so it can be integrated with other tools.

## How we differ

| | Jira-class tools | This app |
| --- | --- | --- |
| Setup effort | high | low |
| Learning curve for beginners | steep | gentle |
| Per-project access control | yes | yes |
| Structured types and statuses | yes | yes |
| Fits a small team's needs | overkill | yes |

## Elevator pitch

For small teams and beginners who find full-featured trackers overwhelming,
our app is a lightweight issue tracker that keeps work organized by project
and shows each person only what they have access to, with no setup needed.

## Status and roadmap

- Available: login, users and roles, projects, item types, statuses,
  item creation, item list and details, CSV import.
- Planned: item editing, project membership management in the UI, hosted
  deployment.




## The project is being developed by Software Systems Engineering students at Vilnius University:

- Edvinas Averlingis
- Gabija Janušauskaitė
- Edgar Dainarovič
- Artūras Sereika
