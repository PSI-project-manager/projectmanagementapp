import { useRef, useState } from 'react'
import type { ImportReport } from '../../types/item'
import { importItems } from './importApi'

interface ItemImportProps {
  projectId: number
  /** Called after an import finished, so the item list can be reloaded. */
  onImported: () => void
}

export function ItemImport({ projectId, onImported }: ItemImportProps) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [report, setReport] = useState<ImportReport | null>(null)

  const handleUpload = async () => {
    if (!file) return
    setBusy(true)
    setError(null)
    setReport(null)
    try {
      const result = await importItems(projectId, file)
      setReport(result)
      onImported()
      setFile(null)
      if (fileInput.current) fileInput.current.value = ''
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="import-panel">
      <h3>Import items from CSV</h3>
      <p className="import-hint">
        Columns: title, itemTypeId, statusId, description. The first line is a header.
      </p>

      <div className="import-controls">
        <input
          ref={fileInput}
          type="file"
          accept=".csv,text/csv"
          aria-label="CSV file"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />
        <button type="button" onClick={handleUpload} disabled={!file || busy}>
          {busy ? 'Importing...' : 'Import'}
        </button>
      </div>

      {error && (
        <p className="item-form-error" role="alert">
          {error}
        </p>
      )}

      {report && (
        <div className="import-report" role="status">
          <p>
            {report.total} {report.total === 1 ? 'row' : 'rows'}: {report.created} created,{' '}
            {report.failed} failed
          </p>
          {report.rows.length > 0 && (
            <table>
              <thead>
                <tr>
                  <th>Line</th>
                  <th>Result</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {report.rows.map((row) => (
                  <tr key={row.line} className={row.outcome === 'Failed' ? 'import-failed' : ''}>
                    <td>{row.line}</td>
                    <td>{row.outcome}</td>
                    <td>{row.error ?? row.title}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </section>
  )
}