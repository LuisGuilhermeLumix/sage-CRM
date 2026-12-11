import { useMemo } from 'react'
import { useFilters } from './useFilters'
import { useDashboardData, type DashboardData } from './useDashboardData'
import { GATEWAYS, gatewaysOf, type Gateway } from '@/lib/gateways'
import { COMMISSION_RATE, FLOWS, STEPS, flowOfSale, type Flow } from '@/lib/events'

/** Total + quebra por fluxo (carrinho abandonado | cartão recusado) */
export interface FlowSplit {
  total: number
  AC:    number
  RC:    number
}

export interface DashboardMetrics {
  leads:             FlowSplit // leads cadastrados
  disparosFeitos:    FlowSplit // SMS enviados
  vendasRecuperadas: FlowSplit // vendas com source de SMS (sem upsell)
  taxaConversao:     FlowSplit // vendas recuperadas ÷ leads (%)
  ticketMedio:       FlowSplit // valor recuperado ÷ vendas recuperadas
  valorRecuperado:   FlowSplit
  comissaoLumix:     number    // 15% do valor recuperado
  faturamentoFront:  number    // vendas do front + upsells
  vendasFront:       number
  upsellFront:       number    // parte do faturamento do front que é upsell
  recuperacaoFront:  FlowSplit // valor recuperado ÷ faturamento do front (%)
}

const zeroSplit = (): FlowSplit => ({ total: 0, AC: 0, RC: 0 })

/** Calcula os cards para um conjunto de gateways */
export function computeMetrics(data: DashboardData, gateways: Gateway[]): DashboardMetrics {
  const leads    = zeroSplit()
  const disparos = zeroSplit()
  const vendas   = zeroSplit()
  const valor    = zeroSplit()
  let front = 0
  let vendasFront = 0
  let upsellFront = 0

  gateways.forEach((g) => {
    FLOWS.forEach((f) => {
      leads[f] += data.leads[g][f]
      STEPS.forEach((s) => { disparos[f] += data.disparos[g][f][s] })
    })
  })
  leads.total    = leads.AC + leads.RC
  disparos.total = disparos.AC + disparos.RC

  const scope = new Set<Gateway>(gateways)
  data.sales.forEach((s) => {
    if (!scope.has(s.gateway)) return
    if (s.recovered) {
      const flow: Flow = flowOfSale(s.sequenceStep)
      vendas[flow]++
      valor[flow] += s.value
    } else {
      front += s.value
      vendasFront++
      if (s.upsell) upsellFront += s.value
    }
  })
  vendas.total = vendas.AC + vendas.RC
  valor.total  = valor.AC + valor.RC

  const pct = (a: number, b: number) => (b > 0 ? (a / b) * 100 : 0)
  const div = (a: number, b: number) => (b > 0 ? a / b : 0)

  return {
    leads,
    disparosFeitos:    disparos,
    vendasRecuperadas: vendas,
    valorRecuperado:   valor,
    taxaConversao: { total: pct(vendas.total, leads.total), AC: pct(vendas.AC, leads.AC), RC: pct(vendas.RC, leads.RC) },
    ticketMedio:   { total: div(valor.total, vendas.total), AC: div(valor.AC, vendas.AC), RC: div(valor.RC, vendas.RC) },
    comissaoLumix: valor.total * COMMISSION_RATE,
    faturamentoFront: front,
    vendasFront,
    upsellFront,
    recuperacaoFront: { total: pct(valor.total, front), AC: pct(valor.AC, front), RC: pct(valor.RC, front) },
  }
}

export function useMetrics() {
  const { gateway } = useFilters()
  const { data, loading, error } = useDashboardData()

  // metrics = números do filtro atual; byGateway = cada gateway sozinho (metades dos cards)
  const metrics = useMemo(() => computeMetrics(data, gatewaysOf(gateway)), [data, gateway])
  const byGateway = useMemo(
    () => Object.fromEntries(GATEWAYS.map((g) => [g, computeMetrics(data, [g])])) as Record<Gateway, DashboardMetrics>,
    [data],
  )

  return { metrics, byGateway, loading, error }
}
