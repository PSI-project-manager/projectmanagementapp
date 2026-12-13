import type { ImportReport } from '../../types/item'
import { parse } from '../../services/apiClient'

/**
 * Sends a CSV file (title,itemTypeId,statusId,description - first line is the
 * header) to POST /api/projects/{id}/items/import. The backend creates every
 * valid row and reports each failed one with its line number, so a 200 can
 * still contain failures.
 */
export async function importItems(projectId: number, file: File): Promise<ImportReport> {
  const token = localStorage.getItem('token')
  const response = await fetch(`/api/projects/${projectId}/items/import`, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/csv',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: file,
  })
  return parse<ImportReport>(response)
}