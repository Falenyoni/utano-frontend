import { apiFetch } from '@/shared/lib/api/apiFetch'

export interface StockTakeLine {
  stockItemId: string
  stockItemName: string
  expectedQuantity: number
  countedQuantity: number | null
  variance: number | null
  unitCostSnapshot: number
}

export interface StockTake {
  id: string
  category: string | null
  status: 'InProgress' | 'Completed'
  startedByName: string
  completedByName: string | null
  notes: string | null
  startedAt: string
  completedAt: string | null
  totalVarianceValue: number | null
  lines: StockTakeLine[]
}

export interface StockTakeSummary {
  id: string
  category: string | null
  status: 'InProgress' | 'Completed'
  startedByName: string
  completedByName: string | null
  startedAt: string
  completedAt: string | null
  totalVarianceValue: number | null
  lineCount: number
}

export async function startStockTake(category: string | null, notes: string | null): Promise<StockTake> {
  const res = await apiFetch('/api/inventory/stock-takes', {
    method: 'POST',
    body: JSON.stringify({ category, notes }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => null)
    throw new Error(err?.detail ?? 'Failed to start stock take')
  }
  return res.json()
}

export async function getStockTakes(): Promise<StockTakeSummary[]> {
  const res = await apiFetch('/api/inventory/stock-takes', { method: 'GET' })
  if (!res.ok) throw new Error('Failed to fetch stock takes')
  return res.json()
}

export async function getStockTake(id: string): Promise<StockTake> {
  const res = await apiFetch(`/api/inventory/stock-takes/${id}`, { method: 'GET' })
  if (!res.ok) throw new Error('Failed to fetch stock take')
  return res.json()
}

export async function recordStockTakeCount(stockTakeId: string, stockItemId: string, countedQuantity: number): Promise<void> {
  const res = await apiFetch(`/api/inventory/stock-takes/${stockTakeId}/lines/${stockItemId}`, {
    method: 'PUT',
    body: JSON.stringify({ countedQuantity }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => null)
    throw new Error(err?.detail ?? 'Failed to record count')
  }
}

export async function finalizeStockTake(id: string): Promise<StockTake> {
  const res = await apiFetch(`/api/inventory/stock-takes/${id}/finalize`, { method: 'POST' })
  if (!res.ok) {
    const err = await res.json().catch(() => null)
    throw new Error(err?.detail ?? 'Failed to finalize stock take')
  }
  return res.json()
}
