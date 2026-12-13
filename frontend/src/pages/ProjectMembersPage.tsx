import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { isForbidden } from '../services/apiClient'
import PermissionDeniedPage from './PermissionDeniedPage'
import type { Project } from '../types/project'
import type { User } from '../types/user'
import {
  addProjectUser,
  listProjectUsers,
  listProjects,
  removeProjectUser,
} from '../features/projects/projectsApi'
import { listUsers } from '../features/users/usersApi'
import { ProjectMembers } from '../features/projects/ProjectMembers'

/**
 * Project access screen (US-06). Admin-only: lists the users who can reach a
 * project and lets an admin grant or revoke that access. Membership is what
 * ProjectService filters both the project list and the project's items by, so
 * this is how a contributor gets to see a project at all.
 */
export default function ProjectMembersPage() {
  const { projectId: rawProjectId } = useParams()
  const projectId = rawProjectId && /^\d+$/.test(rawProjectId) ? Number(rawProjectId) : null

  const [project, setProject] = useState<Project | null>(null)
  const [members, setMembers] = useState<User[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [forbidden, setForbidden] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    // A non-numeric id is handled below as a render-time case, so the effect has
    // nothing to fetch and never calls setState synchronously.
    if (projectId === null) return

    let cancelled = false
    // The project itself comes from the list an admin can already see - there is no
    // GET /api/projects/{id} endpoint, and the name is only needed for the heading.
    // Only active users are offered: a deactivated account cannot log in anyway.
    Promise.all([listProjects(), listProjectUsers(projectId), listUsers({ activeOnly: true })])
      .then(([projects, projectMembers, allUsers]) => {
        if (cancelled) return
        setProject(projects.find((candidate) => candidate.id === projectId) ?? null)
        setMembers(projectMembers)
        setUsers(allUsers)
      })
      .catch((err) => {
        if (cancelled) return
        // a 403 means the account lacks the role, not that the request was bad
        if (isForbidden(err)) {
          setForbidden(true)
        } else {
          setLoadError(err instanceof Error ? err.message : 'Failed to load project access.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [projectId])

  const reloadMembers = async () => {
    if (projectId === null) return
    setMembers(await listProjectUsers(projectId))
  }

  const handleAdd = async (userId: number) => {
    if (projectId === null) return
    setActionError(null)
    setBusy(true)
    try {
      await addProjectUser(projectId, userId)
      await reloadMembers()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  const handleRemove = async (user: User) => {
    if (projectId === null) return
    setActionError(null)
    setBusy(true)
    try {
      await removeProjectUser(projectId, user.id)
      await reloadMembers()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  const errorMessage = projectId === null ? 'That is not a valid project id.' : loadError

  if (errorMessage) {
    return (
      <section className="project-members-page">
        <p className="project-form-error" role="alert">
          {errorMessage}
        </p>
        <Link className="link-button" to="/projects">
          Back to projects
        </Link>
      </section>
    )
  }

  if (loading) {
    return <p>Loading project access...</p>
  }

  if (forbidden) {
    return <PermissionDeniedPage />
  }

  const memberIds = new Set(members.map((member) => member.id))
  const candidates = users.filter((user) => !memberIds.has(user.id))

  return (
    <section className="project-members-page">
      <h2>Project access</h2>
      <p className="project-members-subtitle">
        {project ? project.name : `Project #${projectId}`}
      </p>
      {actionError && (
        <p className="project-form-error" role="alert">
          {actionError}
        </p>
      )}
      <ProjectMembers
        members={members}
        candidates={candidates}
        onAdd={handleAdd}
        onRemove={handleRemove}
        busy={busy}
      />
      <div className="project-members-nav">
        <Link className="link-button" to="/projects">
          Back to projects
        </Link>
      </div>
    </section>
  )
}
