// Gateway de origem de cada linha do CRM (coluna `gateway`): a Sage vende 50/50 por Shopify e PagAmerican.
export const GATEWAYS = ['shopify', 'pagamerican'] as const
export type Gateway = (typeof GATEWAYS)[number]

export type GatewayFilter = 'Todos' | Gateway

export const GATEWAY_LABELS: Record<Gateway, string> = {
  shopify: 'Shopify',
  pagamerican: 'PagAmerican',
}

export const GATEWAY_COLORS: Record<Gateway, string> = {
  shopify: '#80d7f8',
  pagamerican: '#e65ff5',
}

export function toGateway(value: string | null | undefined): Gateway | null {
  return value === 'shopify' || value === 'pagamerican' ? value : null
}

/** Gateways que entram na conta para o filtro escolhido */
export function gatewaysOf(filter: GatewayFilter): Gateway[] {
  return filter === 'Todos' ? [...GATEWAYS] : [filter]
}
