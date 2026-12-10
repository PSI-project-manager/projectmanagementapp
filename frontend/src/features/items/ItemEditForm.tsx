import { useState, type FormEvent } from 'react'
import type { CreateItemInput, Item } from '../../types/item'
import type { ItemType } from '../../types/itemType'
import type { Status } from '../../types/status'

interface ItemEditFormProps {
  item: Item
  itemTypes: ItemType[]
  statuses: Status[]
  onSubmit: (values: CreateItemInput) => Promise<void>
}

type FieldErrors = Partial<Record<'title' | 'description' | 'itemTypeId' | 'statusId', string>>

export function ItemEditForm({ item, itemTypes, statuses, onSubmit }: ItemEditFormProps) {
  const [title, setTitle] = useState(item.title)
  const [description, setDescription] = useState(item.description ?? '')
  const [itemTypeId, setItemTypeId] = useState(String(item.itemTypeId))
  const [statusId, setStatusId] = useState(String(item.statusId))
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Inactive types/statuses can't be newly assigned, but the one the item already has stays
  // visible so the form doesn't silently switch it.
  const selectableTypes = itemTypes.filter((t) => t.isActive || t.id === item.itemTypeId)
  const selectableStatuses = statuses.filter((s) => s.isActive || s.id === item.statusId)

  const validate = (): FieldErrors => {
    const errors: FieldErrors = {}
    if (!title.trim()) errors.title = 'Title is required.'
    if (!description.trim()) errors.description = 'Description is required.'
    if (!itemTypeId) errors.itemTypeId = 'Item type is required.'
    if (!statusId) errors.statusId = 'Status is required.'
    return errors
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setSaved(false)

    const errors = validate()
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      return // blocked: nothing is sent to the backend
    }

    setSubmitting(true)
    try {
      // the backend checks the project itself; we just send the one the item has
      await onSubmit({
        title,
        description,
        projectId: item.projectId,
        itemTypeId: Number(itemTypeId),
        statusId: Number(statusId),
      })
      setSaved(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="item-form">
      <div className="item-form-field">
        <label htmlFor="item-project">Project</label>
        <input id="item-project" value={item.projectName ?? `Project #${item.projectId}`} disabled />
      </div>
      <div className="item-form-field">
        <label htmlFor="item-title">Title</label>
        <input
          id="item-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={200}
        />
        {fieldErrors.title && <p className="item-form-error">{fieldErrors.title}</p>}
      </div>
      <div className="item-form-field">
        <label htmlFor="item-description">Description</label>
        <textarea
          id="item-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
        {fieldErrors.description && <p className="item-form-error">{fieldErrors.description}</p>}
      </div>
      <div className="item-form-field">
        <label htmlFor="item-type">Type</label>
        <select
          id="item-type"
          value={itemTypeId}
          onChange={(event) => setItemTypeId(event.target.value)}
        >
          <option value="">Select a type</option>
          {selectableTypes.map((itemType) => (
            <option key={itemType.id} value={itemType.id}>
              {itemType.name}
              {itemType.isActive ? '' : ' (inactive)'}
            </option>
          ))}
        </select>
        {fieldErrors.itemTypeId && <p className="item-form-error">{fieldErrors.itemTypeId}</p>}
      </div>
      <div className="item-form-field">
        <label htmlFor="item-status">Status</label>
        <select
          id="item-status"
          value={statusId}
          onChange={(event) => setStatusId(event.target.value)}
        >
          <option value="">Select a status</option>
          {selectableStatuses.map((status) => (
            <option key={status.id} value={status.id}>
              {status.name}
              {status.isActive ? '' : ' (inactive)'}
            </option>
          ))}
        </select>
        {fieldErrors.statusId && <p className="item-form-error">{fieldErrors.statusId}</p>}
      </div>
      {error && (
        <p className="item-form-error" role="alert">
          {error}
        </p>
      )}
      {saved && <p role="status">Item saved.</p>}
      <div className="item-form-actions">
        <button type="submit" disabled={submitting}>
          Save changes
        </button>
      </div>
    </form>
  )
}