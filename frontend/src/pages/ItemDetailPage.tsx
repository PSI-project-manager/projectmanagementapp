import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { Item } from '../types/item'
import { isForbidden } from '../services/apiClient'
import { getItem } from '../features/items/itemsApi'
import PermissionDeniedPage from './PermissionDeniedPage'

// The result of one item request, tagged with the id it belongs to.
// "Loading" is derived by comparing this tag with the current id, so the
// effect below never has to call setState synchronously.
interface ItemResult {
  id: number
  item: Item | null
  error: string | null
  forbidden: boolean
}

export default function ItemDetailPage() {
  const { id: rawId } = useParams()
  const id = rawId && /^\d+$/.test(rawId) ? Number(rawId) : null
  const [result, setResult] = useState<ItemResult | null>(null)

  useEffect(() => {
    if (id === null) return
    let cancelled = false
    getItem(id)
      .then((item) => {
        if (!cancelled) setResult({ id, item, error: null, forbidden: false })
      })
      .catch((err) => {
        if (!cancelled) {
          setResult({
            id,
            item: null,
            error: err instanceof Error ? err.message : 'Failed to load item.',
            forbidden: isForbidden(err),
          })
        }
      })
    return () => {
      cancelled = true
    }
  }, [id])

  if (id === null) {
    return (
      <section className="items-page">
        <p className="item-form-error" role="alert">
          Invalid item id.
        </p>
        <Link className="link-button" to="/items">
          Back to items
        </Link>
      </section>
    )
  }

  const current = result?.id === id ? result : null

  if (!current) {
    return <p>Loading item...</p>
  }

  if (current.forbidden) {
    return <PermissionDeniedPage />
  }

  // The backend answers 404 both for a missing item and for an item in a project
  // the user has no access to, so the same message is shown in both cases.
  if (current.error || !current.item) {
    return (
      <section className="items-page">
        <p className="item-form-error" role="alert">
          {current.error ?? 'Item not found.'}
        </p>
        <Link className="link-button" to="/items">
          Back to items
        </Link>
      </section>
    )
  }

  const item = current.item

  return (
    <section className="items-page">
      <h2>{item.title}</h2>
      <dl className="item-details">
        <div className="item-details-row">
          <dt>Description</dt>
          <dd>{item.description || '—'}</dd>
        </div>
        <div className="item-details-row">
          <dt>Project</dt>
          <dd>{item.projectName ?? `Project #${item.projectId}`}</dd>
        </div>
        <div className="item-details-row">
          <dt>Type</dt>
          <dd>{item.itemTypeName ?? `Type #${item.itemTypeId}`}</dd>
        </div>
        <div className="item-details-row">
          <dt>Status</dt>
          <dd>
            <span className="item-type-badge">
              {item.statusName ?? `Status #${item.statusId}`}
            </span>
          </dd>
        </div>
      </dl>
      <Link className="link-button" to={`/items?projectId=${item.projectId}`}>
        Back to project items
      </Link>
    </section>
  )
}