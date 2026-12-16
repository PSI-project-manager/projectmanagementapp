import { Link } from 'react-router-dom'
import type { Project } from '../../types/project'
import { hasRole } from '../../services/session'

interface ProjectListProps {
  projects: Project[]
  onEdit: (project: Project) => void
}

export function ProjectList({ projects, onEdit }: ProjectListProps) {
  // Managing access is admin-only on the backend, so the link is hidden otherwise.
  const canManageAccess = hasRole('Admin')

  if (projects.length === 0) {
    return <p className="project-list-empty">No projects to show. Projects you have access to will appear here.</p>
  }

  return (
    <ul className="project-list">
      {projects.map((project) => (
        <li key={project.id} className="project-list-item">
          <div>
            <h3>{project.name}</h3>
            {project.description && <p>{project.description}</p>}
          </div>
          <div className="project-list-actions">
            <Link className="link-button" to={`/items?projectId=${project.id}`}>
              Items
            </Link>
            {canManageAccess && (
              <Link className="link-button" to={`/admin/projects/${project.id}/members`}>
                Access
              </Link>
            )}
            {canManageAccess && (
              <button type="button" onClick={() => onEdit(project)}>
                Edit
              </button>
            )}
          </div>
        </li>
      ))}
    </ul>
  )
}
