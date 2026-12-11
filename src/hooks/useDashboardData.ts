import { useEffect } from 'react'
import { create } from 'zustand'
import { supabase } from '@/lib/supabase'
import { useFilters } from './useFilters'
import { startOfDayUTC, endOfDayUTC } from '@/lib/dates'
import { GATEWAYS, toGateway, type Gateway } from '@/lib/gateways'
import { CRM_TABLE, FLOWS, FLOW_LEAD_EVENT, STEPS, dispatchEvent, parseDollar, type Flow, type Step } from '@/lib/events'

/** Venda aprovada (Event = order_paid) */
export interface SaleRow {
  id:           string
  createdAt:    string
  name:         string
  number:       string
  email:        string
  product:      string
  kit:          number | null
  value:        number
  gateway:      Gateway
  /** true = venda atribuída ao SMS (utm_source = 'SMS') e que não é upsell */
  recovered:    boolean
  upsell:       boolean
  sequenceStep: string
}

export type FlowCounts = Record<Flow, number>

export interface DashboardData {
  /** Leads cadastrados no período, por gateway e fluxo */
  leads:    Record<Gateway, FlowCounts>
  /** SMS enviados no período, por gateway, fluxo e mensagem */
  disparos: Record<Gateway, Record<Flow, Record<Step, number>>>
  /** Todas as vendas aprovadas do período (front, upsell e recuperadas) */
  sales:    SaleRow[]
}

const emptyData = (): DashboardData => ({
  leads: { shopify: { AC: 0, RC: 0 }, pagamerican: { AC: 0, RC: 0 } },
  disparos: {
    shopify:     { AC: { '01': 0, '02': 0, '03': 0 }, RC: { '01': 0, '02': 0, '03': 0 } },
    pagamerican: { AC: { '01': 0, '02': 0, '03': 0 }, RC: { '01': 0, '02': 0, '03': 0 } },
  },
  sales: [],
})

const SALE_COLUMNS = 'id, created_at, name, number, email, product, kit, "($)", gateway, utm_source, upsell, sequence_step'
const PAGE = 1000

/**
 * Busca todas as vendas do período. O Supabase devolve no máximo um lote por chamada,
 * então a 1ª chamada traz o total e o restante vem em páginas, em paralelo.
 */
async function fetchSales(from: string, to: string): Promise<SaleRow[]> {
  const query = () =>
    supabase
      .from(CRM_TABLE)
      .select(SALE_COLUMNS, { count: 'exact' })
      .gte('created_at', from).lte('created_at', to)
      .eq('Event', 'order_paid')
      .order('id', { ascending: false })

  const first = await query().range(0, PAGE - 1)
  if (first.error) throw first.error

  const raw: any[] = [...(first.data ?? [])]
  const total = first.count ?? raw.length
  const size  = raw.length

  if (size > 0 && total > size) {
    const pages = Math.ceil((total - size) / size)
    const rest = await Promise.all(
      Array.from({ length: pages }, (_, i) => query().range(size * (i + 1), size * (i + 2) - 1)),
    )
    rest.forEach((r) => {
      if (r.error) throw r.error
      raw.push(...(r.data ?? []))
    })
  }

  const seen = new Set<string>()
  const sales: SaleRow[] = []
  raw.forEach((r) => {
    const gateway = toGateway(r.gateway)
    const id = String(r.id)
    if (!gateway || seen.has(id)) return
    seen.add(id)
    const upsell = r.upsell === true
    sales.push({
      id,
      createdAt:    r.created_at,
      name:         r.name ?? '',
      number:       r.number ?? '',
      email:        r.email ?? '',
      product:      r.product ?? '',
      kit:          r.kit === null || r.kit === undefined ? null : Number(r.kit),
      value:        parseDollar(r['($)']),
      gateway,
      upsell,
      recovered:    !upsell && String(r.utm_source ?? '').toUpperCase() === 'SMS',
      sequenceStep: r.sequence_step ?? '',
    })
  })
  return sales
}

/** Contagem exata de linhas de um Event para um gateway (sem trazer as linhas) */
async function countEvent(from: string, to: string, gateway: Gateway, event: string): Promise<number> {
  const { count, error } = await supabase
    .from(CRM_TABLE)
    .select('id', { count: 'exact', head: true })
    .gte('created_at', from).lte('created_at', to)
    .eq('gateway', gateway)
    .eq('Event', event)
  if (error) throw error
  return count ?? 0
}

export async function loadDashboardData(dateFrom: string, dateTo: string): Promise<DashboardData> {
  const from = startOfDayUTC(dateFrom)
  const to   = endOfDayUTC(dateTo)
  const data = emptyData()

  const jobs: Promise<void>[] = []
  GATEWAYS.forEach((g) => {
    FLOWS.forEach((f) => {
      jobs.push(countEvent(from, to, g, FLOW_LEAD_EVENT[f]).then((n) => { data.leads[g][f] = n }))
      STEPS.forEach((s) => {
        jobs.push(countEvent(from, to, g, dispatchEvent(f, s)).then((n) => { data.disparos[g][f][s] = n }))
      })
    })
  })

  const [sales] = await Promise.all([fetchSales(from, to), ...jobs])
  data.sales = sales
  return data
}

interface DataState {
  key:     string
  data:    DashboardData
  loading: boolean
  error:   string | null
  load:    (dateFrom: string, dateTo: string) => Promise<void>
}

// Um carregamento só por período, compartilhado por cards, tabela de mensagens, gráfico e lista de vendas.
// O filtro de gateway é aplicado em memória, sem nova consulta.
const useDataStore = create<DataState>((set, get) => ({
  key:     '',
  data:    emptyData(),
  loading: true,
  error:   null,

  load: async (dateFrom, dateTo) => {
    const key = `${dateFrom}|${dateTo}`
    if (get().key === key) return
    set({ key, loading: true, error: null })
    try {
      const data = await loadDashboardData(dateFrom, dateTo)
      if (get().key === key) set({ data, loading: false })
    } catch (e: any) {
      if (get().key === key) set({ data: emptyData(), loading: false, error: e?.message ?? 'Erro ao buscar dados' })
    }
  },
}))

export function useDashboardData() {
  const { dateFrom, dateTo } = useFilters()
  const { data, loading, error, load } = useDataStore()

  useEffect(() => {
    load(dateFrom, dateTo)
  }, [dateFrom, dateTo, load])

  return { data, loading, error }
}
