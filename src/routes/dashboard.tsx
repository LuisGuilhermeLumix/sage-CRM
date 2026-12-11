import { createFileRoute } from "@tanstack/react-router";
import {
  Send,
  TrendingUp,
  Target,
  Receipt,
  DollarSign,
  Wallet,
  BadgeDollarSign,
  Banknote,
  Users,
} from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { MetricCard, type BreakdownItem, type SplitHalf } from "@/components/MetricCard";
import { SequenceTable } from "@/components/SequenceTable";
import { RecoveryChart } from "@/components/RecoveryChart";
import { LeadsTable } from "@/components/LeadsTable";
import { useMetrics, type DashboardMetrics, type FlowSplit } from "@/hooks/useMetrics";
import { useFilters } from "@/hooks/useFilters";
import { formatCurrency, formatCurrencyShort, formatNumber, formatPercent } from "@/lib/format";
import { GATEWAYS, GATEWAY_LABELS } from "@/lib/gateways";
import { COMMISSION_RATE, FLOW_COLORS, FLOW_LABELS, FLOW_SHORT } from "@/lib/events";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Lumix - Sage" },
      { name: "description", content: "Métricas de recuperação de vendas da Sage em tempo real." },
    ],
  }),
  component: DashboardPage,
});

/** Detalhamento por fluxo: carrinho abandonado e cartão recusado */
const flowBreakdown = (values: FlowSplit, fmt: (v: number) => string): BreakdownItem[] => [
  { label: FLOW_LABELS.AC, shortLabel: FLOW_SHORT.AC, code: "AC", color: FLOW_COLORS.AC, value: fmt(values.AC) },
  { label: FLOW_LABELS.RC, shortLabel: FLOW_SHORT.RC, code: "RC", color: FLOW_COLORS.RC, value: fmt(values.RC) },
];

const pct1 = (v: number) => formatPercent(v, 1);
const pct2 = (v: number) => formatPercent(v, 2);
const commissionPct = `${Math.round(COMMISSION_RATE * 100)}%`;

function DashboardPage() {
  const { metrics: m, byGateway, loading } = useMetrics();
  const { gateway } = useFilters();

  // Com "Gateway: Todos", cada card mostra o total em cima e uma metade por gateway embaixo.
  // Com um gateway escolhido no filtro, os números já são só dele e o card volta ao detalhamento único.
  const dividir = gateway === "Todos";
  const split = (
    value: (x: DashboardMetrics) => string,
    breakdown?: (x: DashboardMetrics) => BreakdownItem[],
  ): SplitHalf[] | undefined =>
    dividir
      ? GATEWAYS.map((g) => ({
          label: GATEWAY_LABELS[g],
          value: value(byGateway[g]),
          breakdown: breakdown?.(byGateway[g]),
        }))
      : undefined;

  return (
    <AppLayout title="Dashboard">
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 auto-rows-fr">
          <MetricCard
            label="Leads"
            icon={Users}
            loading={loading}
            value={formatNumber(m.leads.total)}
            breakdown={flowBreakdown(m.leads, formatNumber)}
            split={split(
              (x) => formatNumber(x.leads.total),
              (x) => flowBreakdown(x.leads, formatNumber),
            )}
          />
          <MetricCard
            label="Disparos Feitos"
            icon={Send}
            loading={loading}
            value={formatNumber(m.disparosFeitos.total)}
            breakdown={flowBreakdown(m.disparosFeitos, formatNumber)}
            split={split(
              (x) => formatNumber(x.disparosFeitos.total),
              (x) => flowBreakdown(x.disparosFeitos, formatNumber),
            )}
          />
          <MetricCard
            label="Vendas Recuperadas"
            icon={TrendingUp}
            variant="success"
            loading={loading}
            value={formatNumber(m.vendasRecuperadas.total)}
            breakdown={flowBreakdown(m.vendasRecuperadas, formatNumber)}
            split={split(
              (x) => formatNumber(x.vendasRecuperadas.total),
              (x) => flowBreakdown(x.vendasRecuperadas, formatNumber),
            )}
          />
          <MetricCard
            label="Taxa de Conversão"
            icon={Target}
            variant="brand"
            loading={loading}
            value={pct1(m.taxaConversao.total)}
            breakdown={flowBreakdown(m.taxaConversao, pct1)}
            split={split(
              (x) => pct1(x.taxaConversao.total),
              (x) => flowBreakdown(x.taxaConversao, pct1),
            )}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5 gap-4 auto-rows-fr">
          <MetricCard
            label="Ticket Médio"
            icon={Receipt}
            loading={loading}
            value={formatCurrency(m.ticketMedio.total)}
            breakdown={flowBreakdown(m.ticketMedio, formatCurrency)}
            split={split(
              (x) => formatCurrency(x.ticketMedio.total),
              (x) => flowBreakdown(x.ticketMedio, formatCurrency),
            )}
          />
          <MetricCard
            label="Valor Recuperado"
            icon={BadgeDollarSign}
            variant="success"
            loading={loading}
            value={formatCurrency(m.valorRecuperado.total)}
            breakdown={flowBreakdown(m.valorRecuperado, formatCurrency)}
            split={split(
              (x) => formatCurrency(x.valorRecuperado.total),
              (x) => flowBreakdown(x.valorRecuperado, formatCurrency),
            )}
          />
          <MetricCard
            label="Faturamento do Front"
            icon={Banknote}
            variant="brand"
            loading={loading}
            value={formatCurrency(m.faturamentoFront)}
            subInfo={`${formatNumber(m.vendasFront)} vendas sem SMS, com ${formatCurrencyShort(m.upsellFront)} de upsell`}
            split={split((x) => formatCurrency(x.faturamentoFront))}
          />
          <MetricCard
            label="Comissão Lumix"
            icon={DollarSign}
            variant="brand2"
            loading={loading}
            value={formatCurrency(m.comissaoLumix)}
            subInfo={`${commissionPct} sobre o valor recuperado por SMS`}
            split={split((x) => formatCurrency(x.comissaoLumix))}
          />
          <MetricCard
            label="Recuperação sobre o Front"
            icon={Wallet}
            variant="brand2"
            loading={loading}
            value={pct2(m.recuperacaoFront.total)}
            subInfo="Valor recuperado ÷ faturamento do front"
            breakdown={flowBreakdown(m.recuperacaoFront, pct2)}
            split={split(
              (x) => pct2(x.recuperacaoFront.total),
              (x) => flowBreakdown(x.recuperacaoFront, pct2),
            )}
          />
        </div>

        <SequenceTable />
        <RecoveryChart />
        <LeadsTable />
      </div>
    </AppLayout>
  );
}
