import type { CreateProjectInput, Project, UpdateProjectInput } from '../../types/project'
import type { User } from '../../types/user'
import { parse, parseEmpty } from '../../services/apiClient'

const BASE_URL = '/api/projects'

function headers(): HeadersInit {
  const token = localStorage.getItem('token')
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

// The backend only returns the projects the logged-in user is authorized for
// (admins get all of them), so no filtering is needed here.
export async function listProjects(): Promise<Project[]> {
  const response = await fetch(BASE_URL, { headers: headers() })
  return parse<Project[]>(response)
}

export async function createProject(input: CreateProjectInput): Promise<Project> {
  const createdByUserId = Number(localStorage.getItem('userId'))
  const response = await fetch(BASE_URL, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ ...input, createdByUserId }),
  })
  return parse<Project>(response)
}

export async function updateProject(id: number, input: UpdateProjectInput): Promise<Project> {
  const response = await fetch(`${BASE_URL}/${id}`, {
    method: 'PUT',
    headers: headers(),
    body: JSON.stringify(input),
  })
  return parse<Project>(response)
}

// --- project access (US-06) ------------------------------------------------
// All three endpoints below are Admin-only on the backend; a contributor gets a
// 403 with an empty body, which ProjectMembersPage turns into the denied page.

export async function listProjectUsers(projectId: number): Promise<User[]> {
  const response = await fetch(`${BASE_URL}/${projectId}/users`, { headers: headers() })
  return parse<User[]>(response)
}

/** Grants the user access to the project. Answers 204, so there is no body to read. */
export async function addProjectUser(projectId: number, userId: number): Promise<void> {
  const response = await fetch(`${BASE_URL}/${projectId}/users`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ userId }),
  })
  return parseEmpty(response)
}

/** Revokes access. The backend is idempotent here - removing a non-member is not an error. */
export async function removeProjectUser(projectId: number, userId: number): Promise<void> {
  const response = await fetch(`${BASE_URL}/${projectId}/users/${userId}`, {
    method: 'DELETE',
    headers: headers(),
  })
  return parseEmpty(response)
}
