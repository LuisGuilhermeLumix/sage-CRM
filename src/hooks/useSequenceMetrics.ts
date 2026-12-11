import { useMemo } from 'react'
import { useFilters } from './useFilters'
import { useDashboardData, type DashboardData } from './useDashboardData'
import { gatewaysOf, type Gateway } from '@/lib/gateways'
import { FLOWS, FLOW_SHORT, STEPS, parseStep, stepKey, type Flow } from '@/lib/events'

export interface SequenceRow {
  key:       string
  label:     string
  /** null = vendas recuperadas sem mensagem identificada */
  flow:      Flow | null
  /** null = não há disparo para comparar */
  disparos:  number | null
  vendas:    number
  /** vendas ÷ disparos × 100; null quando não há disparo para comparar */
  conversao: number | null
  receita:   number
  kit1:      number
  kit2:      number
}

const UNKNOWN_KEY = 'UNKNOWN'

/** Linhas da tabela "Desempenho por mensagem": 3 SMS de carrinho + 3 SMS de cartão recusado */
export function computeSequenceRows(data: DashboardData, gateways: Gateway[]): SequenceRow[] {
  const map = new Map<string, SequenceRow>()

  FLOWS.forEach((flow) => {
    STEPS.forEach((step) => {
      const key = stepKey(flow, step)
      map.set(key, {
        key,
        label: `${FLOW_SHORT[flow]} · SMS ${step}`,
        flow,
        disparos: gateways.reduce((acc, g) => acc + data.disparos[g][flow][step], 0),
        vendas: 0, conversao: 0, receita: 0, kit1: 0, kit2: 0,
      })
    })
  })

  const scope = new Set<Gateway>(gateways)
  data.sales.forEach((s) => {
    if (!s.recovered || !scope.has(s.gateway)) return
    const parsed = parseStep(s.sequenceStep)
    const key = parsed ? stepKey(parsed.flow, parsed.step) : UNKNOWN_KEY

    let row = map.get(key)
    if (!row) {
      // Venda de SMS cujo source não bate com nenhuma mensagem da sequência
      row = {
        key, label: 'Sem identificação', flow: null,
        disparos: null, vendas: 0, conversao: null, receita: 0, kit1: 0, kit2: 0,
      }
      map.set(key, row)
    }
    row.vendas++
    row.receita += s.value
    if (s.kit === 1) row.kit1++
    else if (s.kit === 2) row.kit2++
  })

  const rows = Array.from(map.values())
  rows.forEach((r) => {
    if (r.disparos !== null) r.conversao = r.disparos > 0 ? (r.vendas / r.disparos) * 100 : 0
  })
  return rows
}

/** Linha de maior receita; null se nenhuma tem receita */
export function topRevenueKey(rows: SequenceRow[]): string | null {
  let key: string | null = null
  let max = 0
  rows.forEach((r) => {
    if (r.receita > max) {
      max = r.receita
      key = r.key
    }
  })
  return key
}

export function useSequenceMetrics() {
  const { gateway } = useFilters()
  const { data, loading, error } = useDashboardData()
  const rows = useMemo(() => computeSequenceRows(data, gatewaysOf(gateway)), [data, gateway])
  return { rows, loading, error }
}
