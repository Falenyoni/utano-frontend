import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { finalizeStockTake, getStockTake, getStockTakes, recordStockTakeCount, startStockTake } from './stockTakesApi'

export function useStockTakes() {
  return useQuery({ queryKey: ['stock-takes'], queryFn: getStockTakes })
}

export function useStockTake(id: string) {
  return useQuery({ queryKey: ['stock-take', id], queryFn: () => getStockTake(id), enabled: !!id })
}

export function useStartStockTake() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ category, notes }: { category: string | null; notes: string | null }) =>
      startStockTake(category, notes),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['stock-takes'] }),
  })
}

export function useRecordStockTakeCount(stockTakeId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ stockItemId, countedQuantity }: { stockItemId: string; countedQuantity: number }) =>
      recordStockTakeCount(stockTakeId, stockItemId, countedQuantity),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['stock-take', stockTakeId] }),
  })
}

export function useFinalizeStockTake() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => finalizeStockTake(id),
    onSuccess: (_result, id) => {
      qc.invalidateQueries({ queryKey: ['stock-take', id] })
      qc.invalidateQueries({ queryKey: ['stock-takes'] })
      qc.invalidateQueries({ queryKey: ['stock-items'] })
    },
  })
}
