import { useState } from 'react'
import { useParams, Link } from 'react-router'
import { useStockTake, useRecordStockTakeCount, useFinalizeStockTake } from './useStockTakes'
import { useAuth } from '@/shared/lib/auth/AuthContext'
import type { StockTakeLine } from './stockTakesApi'

function formatCurrency(v: number) {
  return new Intl.NumberFormat('en-ZW', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(v)
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function CountInput({ line, onSave }: { line: StockTakeLine; onSave: (qty: number) => void }) {
  const [value, setValue] = useState(line.countedQuantity?.toString() ?? '')

  function commit() {
    const qty = Number(value)
    if (value !== '' && !Number.isNaN(qty) && qty !== line.countedQuantity) {
      onSave(qty)
    }
  }

  return (
    <input
      type="number"
      min={0}
      step="0.01"
      value={value}
      placeholder="Not counted"
      onChange={(e) => setValue(e.target.value)}
      onBlur={commit}
      className="w-28 border border-gray-300 dark:border-gray-700 rounded-md px-2 py-1 text-sm text-right bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-300"
    />
  )
}

export function StockTakeDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { hasPermission } = useAuth()
  const canManage = hasPermission('inventory.manage')

  const { data: stockTake, isLoading, error } = useStockTake(id!)
  const recordCountMutation = useRecordStockTakeCount(id!)
  const finalizeMutation = useFinalizeStockTake()
  const [finalizeError, setFinalizeError] = useState('')

  if (isLoading) return <div className="p-6 text-sm text-gray-500 dark:text-gray-400">Loading...</div>
  if (error || !stockTake) return <div className="p-6 text-sm text-red-600 dark:text-red-400">Failed to load stock take.</div>

  const isInProgress = stockTake.status === 'InProgress'
  const countedCount = stockTake.lines.filter((l) => l.countedQuantity !== null).length

  function handleFinalize() {
    if (!id) return
    const uncounted = stockTake!.lines.length - countedCount
    const message = uncounted > 0
      ? `${uncounted} item(s) haven't been counted and will keep their current stock level. Finalize anyway?`
      : 'Finalize this stock take? This will adjust stock levels for every item with a variance.'
    if (!window.confirm(message)) return

    setFinalizeError('')
    finalizeMutation.mutate(id, { onError: (err) => setFinalizeError(err.message) })
  }

  return (
    <div className="p-6 space-y-4 max-w-4xl">
      <div>
        <Link to="/inventory/stock-takes" className="text-sm text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300">
          ← Stock Takes
        </Link>
        <div className="flex items-center justify-between mt-1">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              {stockTake.category ?? 'Whole Inventory'} Stock Take
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
              Started {formatDateTime(stockTake.startedAt)} by {stockTake.startedByName}
              {stockTake.completedAt && <> · Completed {formatDateTime(stockTake.completedAt)} by {stockTake.completedByName}</>}
            </p>
            {stockTake.notes && <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{stockTake.notes}</p>}
          </div>
          <span className={`inline-block px-2.5 py-1 rounded text-xs font-medium ${
            stockTake.status === 'Completed'
              ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
              : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300'
          }`}>
            {stockTake.status === 'Completed' ? 'Completed' : 'In Progress'}
          </span>
        </div>
      </div>

      <p className="text-xs text-gray-500 dark:text-gray-400">
        {countedCount} of {stockTake.lines.length} items counted
        {stockTake.totalVarianceValue != null && (
          <> · Net variance: <span className={stockTake.totalVarianceValue < 0 ? 'text-red-600 dark:text-red-400' : stockTake.totalVarianceValue > 0 ? 'text-green-600 dark:text-green-400' : ''}>{formatCurrency(stockTake.totalVarianceValue)}</span></>
        )}
      </p>

      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-400 text-left">
              <th className="px-4 py-3 font-medium">Item</th>
              <th className="px-4 py-3 font-medium text-right">Expected</th>
              <th className="px-4 py-3 font-medium text-right">Counted</th>
              <th className="px-4 py-3 font-medium text-right">Variance</th>
              <th className="px-4 py-3 font-medium text-right">Value Impact</th>
            </tr>
          </thead>
          <tbody>
            {stockTake.lines.map((line) => (
              <tr key={line.stockItemId} className="border-b border-gray-100 dark:border-gray-800 last:border-0">
                <td className="px-4 py-2 text-gray-900 dark:text-gray-100">{line.stockItemName}</td>
                <td className="px-4 py-2 text-right text-gray-600 dark:text-gray-400">{line.expectedQuantity}</td>
                <td className="px-4 py-2 text-right">
                  {isInProgress && canManage ? (
                    <CountInput
                      line={line}
                      onSave={(qty) => recordCountMutation.mutate({ stockItemId: line.stockItemId, countedQuantity: qty })}
                    />
                  ) : (
                    <span className="text-gray-600 dark:text-gray-400">{line.countedQuantity ?? '—'}</span>
                  )}
                </td>
                <td className="px-4 py-2 text-right">
                  {line.variance != null ? (
                    <span className={line.variance < 0 ? 'text-red-600 dark:text-red-400' : line.variance > 0 ? 'text-green-600 dark:text-green-400' : 'text-gray-500 dark:text-gray-400'}>
                      {line.variance > 0 ? '+' : ''}{line.variance}
                    </span>
                  ) : (
                    <span className="text-gray-400">—</span>
                  )}
                </td>
                <td className="px-4 py-2 text-right text-gray-500 dark:text-gray-400">
                  {line.variance != null ? formatCurrency(line.variance * line.unitCostSnapshot) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {finalizeError && <p className="text-sm text-red-600 dark:text-red-400">{finalizeError}</p>}

      {isInProgress && canManage && (
        <div className="flex justify-end">
          <button
            onClick={handleFinalize}
            disabled={finalizeMutation.isPending}
            className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-60"
          >
            {finalizeMutation.isPending ? 'Finalizing...' : 'Finalize Stock Take'}
          </button>
        </div>
      )}
    </div>
  )
}
