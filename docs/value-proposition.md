# Value proposition

## Problem

Small teams track work in chats, spreadsheets and ad-hoc lists. Tasks get lost,
nobody knows who is allowed to see what, and full-featured trackers like Jira
are heavy to set up for a team of a few people.

## Target users

- **Admins** (team leads, project owners): set up users, roles, projects,
  item types and statuses, and control who sees what.
- **Contributors** (team members): create and browse work items in the
  projects they belong to.

## Solution

A lightweight issue tracker with project-scoped access control. Work is
organized into projects; every item has a type and a status; users only see
the projects they were given access to.

## Key benefits

- **Simple setup.** One `docker compose up` brings up the whole stack with
  seeded demo accounts.
- **Access control built in.** Roles (Admin / Contributor) and per-project
  membership. Items of projects you don't belong to are not visible, and the
  API answers 404 so existing ids don't leak.
- **Consistent data.** Admins define item types and statuses, so items are
  categorized the same way across projects.
- **Fast migration.** Bulk import of items from CSV with a per-row report of
  what was created and what failed and why.
- **Open API.** Everything the UI does goes through a documented REST API
  (OpenAPI / Scalar), so it can be integrated with other tools.

## How we differ

| | Spreadsheets / chats | Jira-class tools | This app |
| --- | --- | --- | --- |
| Setup effort | none | high | low |
| Per-project access control | no | yes | yes |
| Structured types and statuses | no | yes | yes |
| Fits a small team's needs | partly | overkill | yes |

## Elevator pitch

For small teams that outgrew spreadsheets but don't need Jira, our app is a
lightweight issue tracker that keeps work organized by project and shows each
person only what they have access to, with minimal setup.

## Status and roadmap

- Available: login, users and roles, projects, item types, statuses,
  item creation, item list and details, CSV import.
- Planned: item editing, project membership management in the UI, filters,
  search, status board.
