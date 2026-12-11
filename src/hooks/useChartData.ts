import { useMemo } from 'react'
import { useFilters } from './useFilters'
import { useDashboardData, type DashboardData } from './useDashboardData'
import { utcToLocalDateStr, getDaysInRange } from '@/lib/dates'
import { gatewaysOf, type Gateway } from '@/lib/gateways'

/** Vendas recuperadas de um dia, por gateway (quantidade e valor) */
export interface ChartPoint {
  date:             string
  shopify:          number
  pagamerican:      number
  shopifyValue:     number
  pagamericanValue: number
}

export function computeChartPoints(data: DashboardData, dateFrom: string, dateTo: string): ChartPoint[] {
  const days = getDaysInRange(dateFrom, dateTo)
  const map: Record<string, ChartPoint> = {}
  const empty = (date: string): ChartPoint => ({ date, shopify: 0, pagamerican: 0, shopifyValue: 0, pagamericanValue: 0 })
  days.forEach((d) => { map[d] = empty(d) })

  data.sales.forEach((s) => {
    if (!s.recovered) return
    const day = utcToLocalDateStr(s.createdAt)
    if (!map[day]) return
    map[day][s.gateway]++
    map[day][`${s.gateway}Value`] += s.value
  })

  return days.map((d) => map[d])
}

export function useChartData() {
  const { dateFrom, dateTo, gateway } = useFilters()
  const { data, loading } = useDashboardData()
  const points = useMemo(() => computeChartPoints(data, dateFrom, dateTo), [data, dateFrom, dateTo])
  // Séries plotadas conforme o filtro de gateway
  const active: Gateway[] = gatewaysOf(gateway)
  return { data: points, loading, active }
}
