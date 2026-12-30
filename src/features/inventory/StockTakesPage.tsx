import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useStockTakes, useStartStockTake } from './useStockTakes'
import { useAuth } from '@/shared/lib/auth/AuthContext'

const CATEGORIES = ['Medication', 'Consumable', 'Equipment', 'Laboratory', 'Other']

const inputCls =
  'w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-300'

function formatCurrency(v: number) {
  return new Intl.NumberFormat('en-ZW', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(v)
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

export function StockTakesPage() {
  const { hasPermission } = useAuth()
  const canManage = hasPermission('inventory.manage')
  const navigate = useNavigate()

  const [showStart, setShowStart] = useState(false)
  const [scope, setScope] = useState('') // '' = whole inventory
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')

  const { data: stockTakes, isLoading } = useStockTakes()
  const startMutation = useStartStockTake()

  function handleStart(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    startMutation.mutate(
      { category: scope || null, notes: notes || null },
      {
        onSuccess: (result) => navigate(`/inventory/stock-takes/${result.id}`),
        onError: (err) => setError(err.message),
      },
    )
  }

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Stock Takes</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Physical count reconciliation sessions</p>
        </div>
        {canManage && (
          <button
            onClick={() => { setShowStart(true); setError(''); setScope(''); setNotes('') }}
            className="utano-primary text-white px-4 py-2 rounded-lg text-sm font-medium utano-primary-hover"
          >
            + Start Stock Take
          </button>
        )}
      </div>

      {isLoading && <p className="text-sm text-gray-400">Loading...</p>}

      {stockTakes && stockTakes.length === 0 && (
        <p className="text-sm text-gray-400">No stock takes yet.</p>
      )}

      {stockTakes && stockTakes.length > 0 && (
        <div className="utano-table-frame bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-x-auto">
          <table aria-label="Stock takes" className="utano-record-table w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-400 text-left">
                <th scope="col" className="px-4 py-3 font-medium">Started</th>
                <th scope="col" className="px-4 py-3 font-medium">Scope</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
                <th scope="col" className="px-4 py-3 font-medium">Started By</th>
                <th scope="col" className="px-4 py-3 font-medium text-right">Items</th>
                <th scope="col" className="px-4 py-3 font-medium text-right">Net Variance</th>
              </tr>
            </thead>
            <tbody>
              {stockTakes.map((st) => (
                <tr
                  key={st.id}
                  onClick={() => navigate(`/inventory/stock-takes/${st.id}`)}
                  className="border-b border-gray-100 dark:border-gray-800 last:border-0 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800"
                >
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{formatDate(st.startedAt)}</td>
                  <td className="px-4 py-3 text-gray-900 dark:text-gray-100">{st.category ?? 'Whole Inventory'}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                      st.status === 'Completed'
                        ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                        : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300'
                    }`}>
                      {st.status === 'Completed' ? 'Completed' : 'In Progress'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{st.startedByName}</td>
                  <td className="px-4 py-3 text-right text-gray-600 dark:text-gray-400">{st.lineCount}</td>
                  <td className="px-4 py-3 text-right">
                    {st.totalVarianceValue != null ? (
                      <span className={st.totalVarianceValue < 0 ? 'text-red-600 dark:text-red-400' : st.totalVarianceValue > 0 ? 'text-green-600 dark:text-green-400' : 'text-gray-500 dark:text-gray-400'}>
                        {formatCurrency(st.totalVarianceValue)}
                      </span>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showStart && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl p-6 w-full max-w-sm">
            <h2 className="text-lg font-semibold mb-1 text-gray-900 dark:text-gray-100">Start Stock Take</h2>
            <p className="text-xs text-gray-400 dark:text-gray-500 mb-4">Snapshots the current on-hand quantity for every active item in scope</p>
            <form onSubmit={handleStart} className="space-y-3">
              <div>
                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Scope</label>
                <select value={scope} onChange={(e) => setScope(e.target.value)} className={inputCls}>
                  <option value="">Whole Inventory</option>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Notes (optional)</label>
                <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className={`${inputCls} resize-none`} />
              </div>
              {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
              <div className="flex gap-3 justify-end pt-2">
                <button type="button" onClick={() => setShowStart(false)}
                  className="px-4 py-2 text-sm border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800">
                  Cancel
                </button>
                <button type="submit" disabled={startMutation.isPending}
                  className="px-4 py-2 text-sm utano-primary text-white rounded-lg utano-primary-hover disabled:opacity-60">
                  {startMutation.isPending ? 'Starting...' : 'Start'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
