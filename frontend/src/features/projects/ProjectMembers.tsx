import type { ChangeEvent } from 'react'
import type { User } from '../../types/user'

interface ProjectMembersProps {
  members: User[]
  /** Users who can still be added - the caller filters the current members out. */
  candidates: User[]
  onAdd: (userId: number) => void
  onRemove: (user: User) => void
  busy?: boolean
}

export function ProjectMembers({ members, candidates, onAdd, onRemove, busy }: ProjectMembersProps) {
  // Controlled on '' like RoleEditor, so the select snaps back to its placeholder
  // after a pick and the same user can be re-added once removed.
  const handleAdd = (event: ChangeEvent<HTMLSelectElement>) => {
    const userId = event.target.value
    if (userId) {
      onAdd(Number(userId))
    }
  }

  return (
    <div className="project-members">
      <div className="project-form-field">
        <label htmlFor="project-member-add">Give a user access</label>
        <select
          id="project-member-add"
          value=""
          onChange={handleAdd}
          disabled={busy || candidates.length === 0}
        >
          <option value="">
            {candidates.length === 0 ? 'Everyone already has access' : 'Add a user...'}
          </option>
          {candidates.map((user) => (
            <option key={user.id} value={user.id}>
              {user.fullName} ({user.email})
            </option>
          ))}
        </select>
      </div>

      {members.length === 0 ? (
        <p className="user-list-empty">
          No one has access yet. Admins reach every project, but a contributor only sees the
          projects they are added to.
        </p>
      ) : (
        <ul className="user-list">
          {members.map((member) => (
            <li key={member.id} className="user-list-item">
              <div className="user-list-identity">
                <span className="user-list-name">
                  {member.fullName}
                  {!member.isActive && <span className="user-badge">Inactive</span>}
                </span>
                <span className="user-list-email">{member.email}</span>
              </div>
              <div className="user-list-actions">
                <button
                  type="button"
                  onClick={() => onRemove(member)}
                  disabled={busy}
                  aria-label={`Remove ${member.fullName} from the project`}
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
