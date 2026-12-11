import { useMemo } from 'react'
import { useFilters } from './useFilters'
import { useDashboardData, type SaleRow } from './useDashboardData'
import { gatewaysOf, type Gateway, type GatewayFilter } from '@/lib/gateways'
import { flowOfSale, type Flow } from '@/lib/events'

/** Venda recuperada listada em "Vendas Recuperadas" */
export interface LeadRow {
  id:           string
  date:         string
  name:         string
  number:       string
  email:        string
  product:      string
  kit:          number | null
  gateway:      Gateway
  flow:         Flow
  /** sequence_step bruto (SMS_AC_01, SMS_RC_02...) ou '' quando não identificado */
  sequenceStep: string
  value:        number
}

const PER_PAGE = 8

const toLead = (s: SaleRow): LeadRow => ({
  id:           s.id,
  date:         s.createdAt,
  name:         s.name || '—',
  number:       s.number || '—',
  email:        s.email || '—',
  product:      s.product || '—',
  kit:          s.kit,
  gateway:      s.gateway,
  flow:         flowOfSale(s.sequenceStep),
  sequenceStep: s.sequenceStep,
  value:        s.value,
})

/** Lista paginada das vendas recuperadas; a aba local se soma ao filtro global de gateway */
export function useLeads(tab: GatewayFilter, search: string, page: number) {
  const { gateway } = useFilters()
  const { data, loading } = useDashboardData()

  const all = useMemo(() => {
    const global = new Set<Gateway>(gatewaysOf(gateway))
    const local  = new Set<Gateway>(gatewaysOf(tab))
    const term   = search.trim().toLowerCase()
    return data.sales
      .filter((s) => s.recovered && global.has(s.gateway) && local.has(s.gateway))
      .filter((s) =>
        !term ||
        s.email.toLowerCase().includes(term) ||
        s.number.includes(term) ||
        s.name.toLowerCase().includes(term),
      )
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .map(toLead)
  }, [data, gateway, tab, search])

  const totalPages = Math.max(1, Math.ceil(all.length / PER_PAGE))
  const rows = all.slice((page - 1) * PER_PAGE, page * PER_PAGE)

  return { rows, totalPages, loading }
}
