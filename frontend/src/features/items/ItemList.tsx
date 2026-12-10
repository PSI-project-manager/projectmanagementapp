import { Link } from 'react-router-dom'
import type { Item } from '../../types/item'
import type { ItemType } from '../../types/itemType'

interface ItemListProps {
  items: Item[]
  itemTypes?: ItemType[]
}

export function ItemList({ items, itemTypes = [] }: ItemListProps) {
  if (items.length === 0) {
    return <p className="item-list-empty">No items in this project yet.</p>
  }

  const typeName = (item: Item) =>
    item.itemTypeName ??
    itemTypes.find((t) => t.id === item.itemTypeId)?.name ??
    `Type #${item.itemTypeId}`

  const statusName = (item: Item) => item.statusName ?? `Status #${item.statusId}`

  return (
    <ul className="item-list">
      {items.map((item) => (
        <li key={item.id} className="item-list-item">
          <h3>
            <Link to={`/items/${item.id}`}>{item.title}</Link>
          </h3>
          <div className="item-list-meta">
            <span>{typeName(item)}</span>
            <span className="item-type-badge">{statusName(item)}</span>
          </div>
          {item.description && <p>{item.description}</p>}
          <Link className="link-button" to={`/items/${item.id}/edit`}>
            Edit
          </Link>
        </li>
      ))}
    </ul>
  )
}