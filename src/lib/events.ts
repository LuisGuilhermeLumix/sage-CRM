// Tabela base do CRM e regras de leitura das linhas da Sage.
//
// Cada linha de `sage_ecommerce_eua_CRM` é uma destas três coisas:
//   lead     → Event = 'abandoned_cart' | 'refused_card'              (lead cadastrado pelo n8n)
//   disparo  → Event = 'abandoned_cart_0N_SMS' | 'refused_card_0N_SMS' (SMS enviado)
//   venda    → Event = 'order_paid'  (utm_source = 'SMS' recuperada | 'FRONT'; upsell = true fica fora da recuperação)
export const CRM_TABLE = 'sage_ecommerce_eua_CRM'

/** Comissão da Lumix sobre o valor recuperado */
export const COMMISSION_RATE = 0.15

/** Fluxo de recuperação: AC = carrinho abandonado, RC = cartão recusado */
export const FLOWS = ['AC', 'RC'] as const
export type Flow = (typeof FLOWS)[number]

export const FLOW_LABELS: Record<Flow, string> = {
  AC: 'Carr. Abandonado',
  RC: 'Cartão Recusado',
}

export const FLOW_SHORT: Record<Flow, string> = {
  AC: 'Carrinho',
  RC: 'Cartão',
}

export const FLOW_COLORS: Record<Flow, string> = {
  AC: '#a855f7',
  RC: '#f97316',
}

/** Event da linha de lead de cada fluxo */
export const FLOW_LEAD_EVENT: Record<Flow, string> = {
  AC: 'abandoned_cart',
  RC: 'refused_card',
}

/** Sequência de SMS de cada fluxo */
export const STEPS = ['01', '02', '03'] as const
export type Step = (typeof STEPS)[number]

/** Event do disparo: abandoned_cart_01_SMS, refused_card_02_SMS... */
export const dispatchEvent = (flow: Flow, step: Step) => `${FLOW_LEAD_EVENT[flow]}_${step}_SMS`

/** sequence_step da venda gerada por aquele disparo: SMS_AC_01, SMS_RC_02... */
export const stepKey = (flow: Flow, step: Step) => `SMS_${flow}_${step}`

/**
 * Lê o sequence_step de uma venda recuperada.
 * SMS_AC_01 → { flow: 'AC', step: '01' }. Fora do padrão → null (a venda entra como "Sem identificação").
 */
export function parseStep(sequenceStep: string | null | undefined): { flow: Flow; step: Step } | null {
  const m = String(sequenceStep ?? '').trim().toUpperCase().match(/^SMS_(AC|RC)_(\d+)/)
  if (!m) return null
  const step = m[2].padStart(2, '0')
  if (!(STEPS as readonly string[]).includes(step)) return null
  return { flow: m[1] as Flow, step: step as Step }
}

/** Fluxo de uma venda recuperada. Sem sequence_step reconhecível conta como carrinho abandonado. */
export function flowOfSale(sequenceStep: string | null | undefined): Flow {
  return String(sequenceStep ?? '').trim().toUpperCase().startsWith('SMS_RC') ? 'RC' : 'AC'
}

/** "$119" / "$189.90" → número */
export function parseDollar(val: unknown): number {
  if (val === null || val === undefined || val === '') return 0
  const n = parseFloat(String(val).replace(/[^0-9.]/g, ''))
  return isNaN(n) ? 0 : n
}
