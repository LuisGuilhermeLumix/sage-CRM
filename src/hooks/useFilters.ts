import { create } from 'zustand'
import { todayStr, daysAgoStr, firstOfMonthStr } from '@/lib/dates'
import type { GatewayFilter } from '@/lib/gateways'

export type RangeKey = 'hoje' | 'ontem' | '7d' | 'mes' | 'custom'

interface FiltersState {
  dateFrom:    string
  dateTo:      string
  /** 'Todos' = Shopify + PagAmerican (cards divididos); um gateway = só os números dele */
  gateway:     GatewayFilter
  activeRange: RangeKey
  setGateway:  (v: GatewayFilter) => void
  setRange:    (key: Exclude<RangeKey, 'custom'>) => void
  applyCustom: (from: string, to: string) => void
}

export const useFilters = create<FiltersState>((set) => ({
  dateFrom:    firstOfMonthStr(),
  dateTo:      todayStr(),
  gateway:     'Todos',
  activeRange: 'mes',

  setGateway: (v) => set({ gateway: v }),

  applyCustom: (from, to) => set({
    dateFrom:    from,
    dateTo:      to,
    activeRange: 'custom',
  }),

  setRange: (key) => {
    let from: string
    let to: string = todayStr()

    if (key === 'hoje') {
      from = todayStr()
    } else if (key === 'ontem') {
      from = daysAgoStr(1)
      to   = daysAgoStr(1)
    } else if (key === '7d') {
      from = daysAgoStr(6) // 6 dias atrás + hoje = 7 dias
    } else {
      // 'mes'
      from = firstOfMonthStr()
    }

    set({ dateFrom: from, dateTo: to, activeRange: key })
  },
}))
