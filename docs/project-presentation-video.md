## Demo video

https://www.youtube.com/watch?v=HsrMe1SJy3E

A short walkthrough of the application and its main features.

## What the video shows

- Starting the app with Docker Compose (backend, frontend, PostgreSQL) and the API docs in Scalar.
- Logging in as an administrator (JWT authentication with Admin and Contributor roles).
- Administration: creating a user and assigning a role, creating item types and statuses.
- Creating a project and adding a user to it.
- Logging in as a contributor: only the projects the user belongs to are visible, items can be created and edited, and admin-only actions are not available.
- CSV import of items with a per-row report (created and failed rows with the reason).

## What the video does not show

- The source code.
- The automated tests.

Both are available in this repository: the backend is in `backend/src` and `backend/tests`, and the frontend is in `frontend/src`.
