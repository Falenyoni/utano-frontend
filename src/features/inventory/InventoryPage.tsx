import { localDateISO } from '@/shared/lib/dates/localDate'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { useAddStockItem, useAdjustStock, useReceiveStock, useStockItems, useUpdateStockItem, useBulkRepriceStockItems } from './useInventory'
import { getStockItems, type AddStockItemRequest, type StockItemSummary, type BulkRepriceRequest } from './inventoryApi'
import { InventoryImportModal } from './InventoryImportModal'
import { useAuth } from '@/shared/lib/auth/AuthContext'

function today() {
  return localDateISO()
}

function exportLowStockPdf(items: StockItemSummary[]) {
  if (!items.length) return
  const doc = new jsPDF()
  doc.setFontSize(16)
  doc.text('Low Stock Alert', 14, 18)
  doc.setFontSize(9)
  doc.setTextColor(120)
  doc.text(`${items.length} items below reorder level · ${today()}`, 14, 26)
  doc.setTextColor(0)

  autoTable(doc, {
    startY: 32,
    head: [['Item', 'Category', 'On Hand', 'Reorder Level']],
    body: items.map((item) => [
      item.name,
      item.category,
      `${item.quantityOnHand} ${item.unit}`,
      `${item.reorderLevel} ${item.unit}`,
    ]),
    columnStyles: { 2: { halign: 'right' }, 3: { halign: 'right' } },
    styles: { fontSize: 9 },
  })

  doc.save(`low-stock-${today()}.pdf`)
}

const CATEGORIES = ['Medication', 'Consumable', 'Equipment', 'Laboratory', 'Other']

const categoryColor: Record<string, string> = {
  Medication: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
  Consumable: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
  Equipment: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
  Laboratory: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
  Other: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400',
}

function formatCurrency(v: number) {
  return new Intl.NumberFormat('en-ZW', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(v)
}

const inputCls =
  'w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-300'

const blankItem: AddStockItemRequest = {
  name: '', sku: '', description: '', category: 'Medication',
  unit: 'Units', sellingPrice: 0, costPrice: 0, reorderLevel: 0,
}

export function InventoryPage() {
  const { hasPermission } = useAuth()
  const canManage = hasPermission('inventory.manage')
  const [searchParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [lowStockOnly, setLowStockOnly] = useState(searchParams.get('lowStock') === '1')
  const [page, setPage] = useState(1)
  const [showAdd, setShowAdd] = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [form, setForm] = useState<AddStockItemRequest>(blankItem)
  const qc = useQueryClient()
  const [addError, setAddError] = useState('')

  const [receiveId, setReceiveId] = useState<string | null>(null)
  const [receiveQty, setReceiveQty] = useState('')
  const [receiveCost, setReceiveCost] = useState('')
  const [receiveNotes, setReceiveNotes] = useState('')

  const [adjustId, setAdjustId] = useState<string | null>(null)
  const [adjustQty, setAdjustQty] = useState('')
  const [adjustNotes, setAdjustNotes] = useState('')

  const [editItem, setEditItem] = useState<StockItemSummary | null>(null)
  const [editForm, setEditForm] = useState<AddStockItemRequest>(blankItem)

  const [addMarkupPercent, setAddMarkupPercent] = useState('')
  const [editMarkupPercent, setEditMarkupPercent] = useState('')

  const [showBulkReprice, setShowBulkReprice] = useState(false)
  const [bulkForm, setBulkForm] = useState<BulkRepriceRequest>({
    category: 'Medication', target: 'SellingPrice', adjustmentType: 'Percent', value: 0,
  })
  const [bulkError, setBulkError] = useState('')
  const [bulkSuccess, setBulkSuccess] = useState('')

  const { data, isLoading } = useStockItems({ search, category, lowStockOnly, activeOnly: true, page, pageSize: 20 })
  const addMutation = useAddStockItem()
  const receiveMutation = useReceiveStock()
  const adjustMutation = useAdjustStock()
  const updateMutation = useUpdateStockItem()
  const bulkRepriceMutation = useBulkRepriceStockItems()

  function applyMarkup(costPrice: number, markupPercent: string, setSellingPrice: (v: number) => void) {
    const markup = Number(markupPercent)
    if (!markupPercent || Number.isNaN(markup)) return
    setSellingPrice(Math.round(costPrice * (1 + markup / 100) * 100) / 100)
  }

  function handleBulkReprice(e: React.FormEvent) {
    e.preventDefault()
    setBulkError('')
    setBulkSuccess('')
    if (!bulkForm.value) { setBulkError('Enter a non-zero adjustment value'); return }
    bulkRepriceMutation.mutate(bulkForm, {
      onSuccess: (result) => setBulkSuccess(`Updated ${result.itemsUpdated} item(s).`),
      onError: (err) => setBulkError(err.message),
    })
  }

  const items = data?.data ?? []
  const lowStockCount = items.filter((i) => i.isLowStock).length

  const [exportingLowStock, setExportingLowStock] = useState(false)
  async function handleExportLowStock() {
    setExportingLowStock(true)
    try {
      const result = await getStockItems({ lowStockOnly: true, activeOnly: true, pageSize: 100 })
      exportLowStockPdf(result.data)
    } finally {
      setExportingLowStock(false)
    }
  }

  function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    setAddError('')
    if (!form.name.trim()) { setAddError('Name is required'); return }
    addMutation.mutate(form, {
      onSuccess: () => { setShowAdd(false); setForm(blankItem) },
      onError: (err) => setAddError(err.message),
    })
  }

  function handleReceive(e: React.FormEvent) {
    e.preventDefault()
    if (!receiveId) return
    const qty = Number(receiveQty)
    if (!qty || qty <= 0) return
    receiveMutation.mutate(
      { id: receiveId, quantity: qty, unitCost: receiveCost ? Number(receiveCost) : undefined, notes: receiveNotes || undefined },
      { onSuccess: () => { setReceiveId(null); setReceiveQty(''); setReceiveCost(''); setReceiveNotes('') } },
    )
  }

  function handleAdjust(e: React.FormEvent) {
    e.preventDefault()
    if (!adjustId) return
    const qty = Number(adjustQty)
    if (qty === 0) return
    adjustMutation.mutate(
      { id: adjustId, quantity: qty, notes: adjustNotes || undefined },
      { onSuccess: () => { setAdjustId(null); setAdjustQty(''); setAdjustNotes('') } },
    )
  }

  function openEdit(item: StockItemSummary) {
    setEditItem(item)
    setEditMarkupPercent('')
    setEditForm({
      name: item.name,
      sku: item.sku ?? '',
      description: '',
      category: item.category,
      unit: item.unit,
      sellingPrice: item.sellingPrice,
      costPrice: item.costPrice,
      reorderLevel: item.reorderLevel,
    })
  }

  function handleEdit(e: React.FormEvent) {
    e.preventDefault()
    if (!editItem) return
    updateMutation.mutate(
      { id: editItem.id, ...editForm },
      { onSuccess: () => setEditItem(null) },
    )
  }

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Inventory</h1>
          {lowStockCount > 0 && (
            <p className="text-sm text-orange-600 dark:text-orange-400 mt-0.5">
              {lowStockCount} item{lowStockCount > 1 ? 's' : ''} low on stock
            </p>
          )}
        </div>
        {canManage && (
          <div className="flex items-center gap-2">
            <Link
              to="/inventory/stock-takes"
              className="px-4 py-2 text-sm font-medium rounded-lg border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              Stock Takes
            </Link>
            <button
              onClick={() => { setShowBulkReprice(true); setBulkError(''); setBulkSuccess('') }}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              Bulk Reprice
            </button>
            <button
              onClick={() => setShowImport(true)}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              ↑ Import
            </button>
            <button
              onClick={() => { setShowAdd(true); setAddError(''); setAddMarkupPercent('') }}
              className="utano-primary text-white px-4 py-2 rounded-lg text-sm font-medium utano-primary-hover"
            >
              + Add Item
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="Search name or SKU..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          className="border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm w-56 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-300"
        />
        <select
          value={category}
          onChange={(e) => { setCategory(e.target.value); setPage(1) }}
          className="border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-300"
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
          <input type="checkbox" checked={lowStockOnly} onChange={(e) => { setLowStockOnly(e.target.checked); setPage(1) }}
            className="rounded border-gray-300 dark:border-gray-600" />
          Low stock only
        </label>
        {lowStockOnly && (
          <button
            onClick={handleExportLowStock}
            disabled={exportingLowStock}
            className="text-sm border border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-400 rounded-lg px-3 py-2 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50"
          >
            {exportingLowStock ? 'Exporting...' : '↓ Export PDF'}
          </button>
        )}
      </div>

      <div className="utano-table-frame bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-x-auto">
        <table aria-label="Inventory items" className="utano-record-table w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-400 text-left">
              <th scope="col" className="px-4 py-3 font-medium">Name</th>
              <th scope="col" className="px-4 py-3 font-medium">SKU</th>
              <th scope="col" className="px-4 py-3 font-medium">Category</th>
              <th scope="col" className="px-4 py-3 font-medium">Unit</th>
              <th scope="col" className="px-4 py-3 font-medium text-right">In Stock</th>
              <th scope="col" className="px-4 py-3 font-medium text-right">Selling Price</th>
              <th scope="col" className="px-4 py-3 font-medium text-right">Cost Price</th>
              <th scope="col" className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400 dark:text-gray-500">Loading...</td></tr>
            )}
            {!isLoading && items.length === 0 && (
              <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400 dark:text-gray-500">No items found</td></tr>
            )}
            {items.map((item) => (
              <tr key={item.id} className="border-b border-gray-100 dark:border-gray-800 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-800">
                <td className="px-4 py-3">
                  <Link to={`/inventory/${item.id}`} className="font-medium text-blue-600 dark:text-blue-400 hover:underline">
                    {item.name}
                  </Link>
                  {item.isLowStock && (
                    <span className="ml-2 text-xs bg-orange-100 dark:bg-orange-900 text-orange-700 dark:text-orange-300 px-1.5 py-0.5 rounded">Low</span>
                  )}
                </td>
                <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{item.sku ?? '—'}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${categoryColor[item.category] ?? categoryColor.Other}`}>
                    {item.category}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{item.unit}</td>
                <td className={`px-4 py-3 text-right font-medium ${item.isLowStock ? 'text-orange-600 dark:text-orange-400' : 'text-gray-800 dark:text-gray-200'}`}>
                  {item.quantityOnHand}
                </td>
                <td className="px-4 py-3 text-right text-gray-900 dark:text-gray-100">{formatCurrency(item.sellingPrice)}</td>
                <td className="px-4 py-3 text-right text-gray-500 dark:text-gray-400">{formatCurrency(item.costPrice)}</td>
                <td className="px-4 py-3">
                  {canManage && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => { setReceiveId(item.id); setReceiveQty(''); setReceiveCost(''); setReceiveNotes('') }}
                        className="text-xs px-2 py-1 bg-green-50 dark:bg-green-950 text-green-700 dark:text-green-300 rounded hover:bg-green-100 dark:hover:bg-green-900 border border-green-200 dark:border-green-800"
                      >
                        Receive
                      </button>
                      <button
                        onClick={() => { setAdjustId(item.id); setAdjustQty(''); setAdjustNotes('') }}
                        className="text-xs px-2 py-1 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700"
                      >
                        Adjust
                      </button>
                      <button
                        onClick={() => openEdit(item)}
                        className="text-xs px-2 py-1 bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 rounded hover:bg-blue-100 dark:hover:bg-blue-900 border border-blue-200 dark:border-blue-800"
                      >
                        Edit
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
          <span>Page {data.page} of {data.totalPages} ({data.totalCount} items)</span>
          <div className="flex gap-2">
            <button disabled={!data.hasPreviousPage} onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1 border border-gray-300 dark:border-gray-700 rounded disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-800">
              Prev
            </button>
            <button disabled={!data.hasNextPage} onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1 border border-gray-300 dark:border-gray-700 rounded disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-800">
              Next
            </button>
          </div>
        </div>
      )}

      {showImport && (
        <InventoryImportModal
          onClose={() => setShowImport(false)}
          onDone={() => { qc.invalidateQueries({ queryKey: ['stock-items'] }); setShowImport(false) }}
        />
      )}

      {/* Add Item Modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">Add Stock Item</h2>
            <form onSubmit={handleAdd} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Name *</label>
                  <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">SKU</label>
                  <input value={form.sku ?? ''} onChange={(e) => setForm({ ...form, sku: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Unit</label>
                  <input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Category</label>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputCls}>
                    {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Reorder Level</label>
                  <input type="number" min={0} value={form.reorderLevel}
                    onChange={(e) => setForm({ ...form, reorderLevel: Number(e.target.value) })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Selling Price (USD)</label>
                  <input type="number" min={0} step="0.01" value={form.sellingPrice}
                    onChange={(e) => setForm({ ...form, sellingPrice: Number(e.target.value) })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Cost Price (USD)</label>
                  <input type="number" min={0} step="0.01" value={form.costPrice}
                    onChange={(e) => setForm({ ...form, costPrice: Number(e.target.value) })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Target Markup % (optional)</label>
                  <input type="number" step="0.1" value={addMarkupPercent} placeholder="e.g. 30"
                    onChange={(e) => {
                      setAddMarkupPercent(e.target.value)
                      applyMarkup(form.costPrice, e.target.value, (v) => setForm((f) => ({ ...f, sellingPrice: v })))
                    }} className={inputCls} />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Description</label>
                  <textarea value={form.description ?? ''} rows={2}
                    onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputCls} />
                </div>
              </div>
              {addError && <p className="text-red-500 dark:text-red-400 text-sm">{addError}</p>}
              <div className="flex gap-3 justify-end pt-2">
                <button type="button" onClick={() => setShowAdd(false)}
                  className="px-4 py-2 text-sm border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800">
                  Cancel
                </button>
                <button type="submit" disabled={addMutation.isPending}
                  className="px-4 py-2 text-sm utano-primary text-white rounded-lg utano-primary-hover disabled:opacity-60">
                  {addMutation.isPending ? 'Saving...' : 'Add Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Receive Stock Modal */}
      {receiveId && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl p-6 w-full max-w-sm">
            <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">Receive Stock</h2>
            <form onSubmit={handleReceive} className="space-y-3">
              <div>
                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Quantity Received *</label>
                <input type="number" min={1} value={receiveQty} onChange={(e) => setReceiveQty(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Unit Cost (USD)</label>
                <input type="number" min={0} step="0.01" value={receiveCost} onChange={(e) => setReceiveCost(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Notes</label>
                <input value={receiveNotes} onChange={(e) => setReceiveNotes(e.target.value)} className={inputCls} />
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <button type="button" onClick={() => setReceiveId(null)}
                  className="px-4 py-2 text-sm border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800">
                  Cancel
                </button>
                <button type="submit" disabled={receiveMutation.isPending}
                  className="px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-60">
                  {receiveMutation.isPending ? 'Saving...' : 'Confirm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Item Modal */}
      {editItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Edit Item</h2>
            <form onSubmit={handleEdit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Name *</label>
                  <input value={editForm.name} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} required className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">SKU</label>
                  <input value={editForm.sku ?? ''} onChange={(e) => setEditForm((f) => ({ ...f, sku: e.target.value }))} className={inputCls} />
                </div>
              </div>
              <div>
                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Description</label>
                <textarea value={editForm.description ?? ''} onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))} rows={2} className={`${inputCls} resize-none`} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Category *</label>
                  <select value={editForm.category} onChange={(e) => setEditForm((f) => ({ ...f, category: e.target.value }))} className={inputCls}>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Unit *</label>
                  <input value={editForm.unit} onChange={(e) => setEditForm((f) => ({ ...f, unit: e.target.value }))} required className={inputCls} placeholder="e.g. Tablets, ml, Units" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Selling Price *</label>
                  <input type="number" min={0} step="0.01" value={editForm.sellingPrice} onChange={(e) => setEditForm((f) => ({ ...f, sellingPrice: Number(e.target.value) }))} required className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Cost Price</label>
                  <input type="number" min={0} step="0.01" value={editForm.costPrice} onChange={(e) => setEditForm((f) => ({ ...f, costPrice: Number(e.target.value) }))} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Reorder Level</label>
                  <input type="number" min={0} value={editForm.reorderLevel} onChange={(e) => setEditForm((f) => ({ ...f, reorderLevel: Number(e.target.value) }))} className={inputCls} />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Target Markup % (optional)</label>
                  <input type="number" step="0.1" value={editMarkupPercent} placeholder="e.g. 30"
                    onChange={(e) => {
                      setEditMarkupPercent(e.target.value)
                      applyMarkup(editForm.costPrice, e.target.value, (v) => setEditForm((f) => ({ ...f, sellingPrice: v })))
                    }} className={inputCls} />
                </div>
              </div>
              {updateMutation.isError && (
                <p className="text-sm text-red-600 dark:text-red-400">{String(updateMutation.error)}</p>
              )}
              <div className="flex gap-3 justify-end pt-2">
                <button type="button" onClick={() => setEditItem(null)}
                  className="px-4 py-2 text-sm border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800">
                  Cancel
                </button>
                <button type="submit" disabled={updateMutation.isPending}
                  className="px-4 py-2 text-sm utano-primary text-white rounded-lg utano-primary-hover disabled:opacity-60">
                  {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Reprice Modal */}
      {showBulkReprice && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl p-6 w-full max-w-sm">
            <h2 className="text-lg font-semibold mb-1 text-gray-900 dark:text-gray-100">Bulk Reprice</h2>
            <p className="text-xs text-gray-400 dark:text-gray-500 mb-4">Apply a price change across every active item in a category</p>
            <form onSubmit={handleBulkReprice} className="space-y-3">
              <div>
                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Category</label>
                <select value={bulkForm.category} onChange={(e) => setBulkForm((f) => ({ ...f, category: e.target.value }))} className={inputCls}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Apply To</label>
                <select value={bulkForm.target} onChange={(e) => setBulkForm((f) => ({ ...f, target: e.target.value as BulkRepriceRequest['target'] }))} className={inputCls}>
                  <option value="SellingPrice">Selling Price</option>
                  <option value="CostPrice">Cost Price</option>
                  <option value="Both">Both</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Adjustment</label>
                  <select value={bulkForm.adjustmentType} onChange={(e) => setBulkForm((f) => ({ ...f, adjustmentType: e.target.value as BulkRepriceRequest['adjustmentType'] }))} className={inputCls}>
                    <option value="Percent">Percent (%)</option>
                    <option value="Fixed">Fixed Amount (USD)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Value</label>
                  <input type="number" step="0.01" value={bulkForm.value || ''} placeholder="e.g. 5 or -10"
                    onChange={(e) => setBulkForm((f) => ({ ...f, value: Number(e.target.value) }))} className={inputCls} />
                </div>
              </div>
              <p className="text-xs text-gray-400 dark:text-gray-500">
                Positive increases, negative decreases. E.g. Percent + 5 raises prices 5%.
              </p>
              {bulkError && <p className="text-sm text-red-600 dark:text-red-400">{bulkError}</p>}
              {bulkSuccess && <p className="text-sm text-green-600 dark:text-green-400">{bulkSuccess}</p>}
              <div className="flex gap-3 justify-end pt-2">
                <button type="button" onClick={() => setShowBulkReprice(false)}
                  className="px-4 py-2 text-sm border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800">
                  Close
                </button>
                <button type="submit" disabled={bulkRepriceMutation.isPending}
                  className="px-4 py-2 text-sm utano-primary text-white rounded-lg utano-primary-hover disabled:opacity-60">
                  {bulkRepriceMutation.isPending ? 'Applying...' : 'Apply'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Adjust Stock Modal */}
      {adjustId && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl p-6 w-full max-w-sm">
            <h2 className="text-lg font-semibold mb-1 text-gray-900 dark:text-gray-100">Adjust Stock</h2>
            <p className="text-xs text-gray-400 dark:text-gray-500 mb-4">Positive to add, negative to remove</p>
            <form onSubmit={handleAdjust} className="space-y-3">
              <div>
                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Quantity Adjustment *</label>
                <input type="number" value={adjustQty} onChange={(e) => setAdjustQty(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Reason / Notes *</label>
                <input value={adjustNotes} onChange={(e) => setAdjustNotes(e.target.value)} className={inputCls} />
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <button type="button" onClick={() => setAdjustId(null)}
                  className="px-4 py-2 text-sm border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800">
                  Cancel
                </button>
                <button type="submit" disabled={adjustMutation.isPending}
                  className="px-4 py-2 text-sm utano-primary text-white rounded-lg utano-primary-hover disabled:opacity-60">
                  {adjustMutation.isPending ? 'Saving...' : 'Adjust'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
