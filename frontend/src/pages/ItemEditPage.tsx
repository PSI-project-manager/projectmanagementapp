import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { Item, UpdateItemInput } from '../types/item'
import type { ItemType } from '../types/itemType'
import type { Status } from '../types/status'
import { isForbidden } from '../services/apiClient'
import PermissionDeniedPage from './PermissionDeniedPage'
import { getItem, updateItem } from '../features/items/itemsApi'
import { listItemTypes } from '../features/itemTypes/itemTypesApi'
import { listStatuses } from '../features/statuses/statusesApi'
import { ItemEditForm } from '../features/items/ItemEditForm'

export default function ItemEditPage() {
  const { id } = useParams()
  const itemId = id && /^\d+$/.test(id) ? Number(id) : null

  const [item, setItem] = useState<Item | null>(null)
  const [itemTypes, setItemTypes] = useState<ItemType[]>([])
  const [statuses, setStatuses] = useState<Status[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [forbidden, setForbidden] = useState(false)

  useEffect(() => {
    if (itemId === null) return
    let cancelled = false
    // The backend answers 404 for a missing item and for one in a project the user
    // can't access, so both end up in loadError.
    Promise.all([getItem(itemId), listItemTypes(), listStatuses()])
      .then(([itemData, typeData, statusData]) => {
        if (!cancelled) {
          setItem(itemData)
          setItemTypes(typeData)
          setStatuses(statusData)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          if (isForbidden(err)) {
            setForbidden(true)
          } else {
            setLoadError(err instanceof Error ? err.message : 'Failed to load the item.')
          }
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [itemId])

  const handleSave = async (values: UpdateItemInput) => {
    if (!item) return
    const updated = await updateItem(item.id, values)
    // the update response doesn't carry the project name, so keep the one we already had
    setItem({ ...updated, projectName: updated.projectName ?? item.projectName })
  }

  if (itemId === null) {
    return (
      <p className="item-form-error" role="alert">
        Invalid item id.
      </p>
    )
  }

  if (loading) {
    return <p>Loading...</p>
  }

  if (forbidden) {
    return <PermissionDeniedPage />
  }

  const backTo = item ? `/items?projectId=${item.projectId}` : '/items'

  return (
    <section className="items-page">
      <h2>Edit item</h2>
      <p>
        <Link to={backTo}>Back to items</Link>
      </p>
      {loadError && (
        <p className="item-form-error" role="alert">
          {loadError}
        </p>
      )}
      {item && (
        <ItemEditForm
          item={item}
          itemTypes={itemTypes}
          statuses={statuses}
          onSubmit={handleSave}
        />
      )}
    </section>
  )
}