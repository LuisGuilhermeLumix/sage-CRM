import { useState } from "react";
import { ChevronLeft, ChevronRight, Inbox, Search } from "lucide-react";
import { useLeads, LeadRow } from "@/hooks/useLeads";
import { GATEWAYS, GATEWAY_COLORS, GATEWAY_LABELS, type Gateway, type GatewayFilter } from "@/lib/gateways";
import { FLOW_COLORS, FLOW_SHORT, type Flow } from "@/lib/events";
import { formatCurrency, formatDateLong, formatSequenceStep } from "@/lib/format";

const HEADERS = ["Data", "Nome", "Telefone", "Email", "Produto", "Kit", "Gateway", "Mensagem", "Valor", "Origem"];

const TABS: { value: GatewayFilter; label: string }[] = [
  { value: "Todos", label: "Todos" },
  ...GATEWAYS.map((g) => ({ value: g as GatewayFilter, label: GATEWAY_LABELS[g] })),
];

export function LeadsTable() {
  const [tab, setTab] = useState<GatewayFilter>("Todos");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const { rows: pageData, totalPages, loading } = useLeads(tab, search, page);

  return (
    <div className="surface-panel p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 className="text-sm font-semibold text-white">Vendas Recuperadas</h2>
        <div className="relative">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#444]"
          />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Buscar por nome, email ou telefone..."
            className="h-9 w-72 rounded-lg bg-[#0a0a0a] border border-[#1e1e1e] pl-9 pr-3 text-sm text-white placeholder-[#444] focus:border-[#80d7f8] transition-colors"
          />
        </div>
      </div>

      <div className="flex items-center gap-1 border-b border-[#141414] mb-1">
        {TABS.map((t) => (
          <button
            key={t.value}
            onClick={() => {
              setTab(t.value);
              setPage(1);
            }}
            className={[
              "relative py-2 mr-5 text-sm transition-colors",
              tab === t.value ? "text-white" : "text-[#555] hover:text-[#999]",
            ].join(" ")}
          >
            {t.label}
            {tab === t.value && (
              <span className="absolute -bottom-px left-0 right-0 h-[2px] bg-[#80d7f8]" />
            )}
          </button>
        ))}
      </div>

      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-[#0a0a0a]">
              {HEADERS.map((h) => (
                <th
                  key={h}
                  className="text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-[#555] px-4 py-3"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <tr key={i} className="border-b border-[#0f0f0f]">
                  {HEADERS.map((h) => (
                    <td key={h} className="px-4 py-3.5">
                      <div className="h-4 rounded animate-pulse bg-white/[0.04]" />
                    </td>
                  ))}
                </tr>
              ))
            ) : pageData.length === 0 ? (
              <tr>
                <td colSpan={HEADERS.length} className="py-16 text-center">
                  <Inbox size={48} className="mx-auto text-[#333] mb-3" />
                  <div className="text-sm text-[#444]">Nenhuma venda recuperada no período</div>
                </td>
              </tr>
            ) : (
              pageData.map((lead) => <LeadRowItem key={lead.id} lead={lead} />)
            )}
          </tbody>
        </table>
      </div>

      {/* Cards mobile */}
      <div className="flex md:hidden flex-col divide-y divide-[#0f0f0f]">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="p-4 space-y-2">
              <div className="h-4 w-48 rounded animate-pulse bg-white/[0.04]" />
              <div className="h-3 w-32 rounded animate-pulse bg-white/[0.03]" />
              <div className="h-3 w-24 rounded animate-pulse bg-white/[0.03]" />
            </div>
          ))
        ) : pageData.length === 0 ? (
          <div className="py-16 text-center">
            <Inbox size={40} className="mx-auto text-[#333] mb-3" />
            <div className="text-sm text-[#444]">Nenhuma venda recuperada no período</div>
          </div>
        ) : (
          pageData.map((lead) => (
            <div key={lead.id} className="p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-medium text-white truncate">{lead.name}</span>
                <GatewayBadge gateway={lead.gateway} />
              </div>
              <div className="text-xs text-[#888] font-mono truncate">{lead.email}</div>
              <div className="text-xs text-[#666]">{lead.product}</div>
              <div className="text-xs text-[#666]">
                Mensagem: <span className="text-[#aaa]">{formatSequenceStep(lead.sequenceStep)}</span>
                {" · "}
                Kit: <span className="text-[#aaa]">{lead.kit ?? "—"}</span>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-[#555]">{formatDateLong(lead.date)}</span>
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-semibold text-white">
                    {formatCurrency(lead.value)}
                  </span>
                  <FlowBadge flow={lead.flow} />
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="flex items-center justify-end gap-3 mt-4 pt-3">
        <span className="text-xs text-[#555]">
          Página {page} de {totalPages}
        </span>
        <PageBtn
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          disabled={page === 1}
        >
          <ChevronLeft size={14} />
        </PageBtn>
        <PageBtn
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          disabled={page === totalPages}
        >
          <ChevronRight size={14} />
        </PageBtn>
      </div>
    </div>
  );
}

function LeadRowItem({ lead }: { lead: LeadRow }) {
  return (
    <tr className="border-b border-[#0f0f0f] hover:bg-white/[0.015] transition-colors">
      <td className="px-4 py-3.5 text-[#888] text-xs whitespace-nowrap">
        {formatDateLong(lead.date)}
      </td>
      <td className="px-4 py-3.5 text-[#ddd]">{lead.name}</td>
      <td className="px-4 py-3.5 text-[#aaa] font-mono text-xs">{lead.number}</td>
      <td className="px-4 py-3.5 text-[#ddd]">{lead.email}</td>
      <td className="px-4 py-3.5 text-[#aaa]">{lead.product}</td>
      <td className="px-4 py-3.5 text-[#aaa]">{lead.kit ?? "—"}</td>
      <td className="px-4 py-3.5">
        <GatewayBadge gateway={lead.gateway} />
      </td>
      <td className="px-4 py-3.5 text-[#aaa] whitespace-nowrap">
        {formatSequenceStep(lead.sequenceStep)}
      </td>
      <td className="px-4 py-3.5 text-white font-medium">
        {formatCurrency(lead.value)}
      </td>
      <td className="px-4 py-3.5">
        <FlowBadge flow={lead.flow} />
      </td>
    </tr>
  );
}

export function GatewayBadge({ gateway }: { gateway: Gateway }) {
  const color = GATEWAY_COLORS[gateway];
  return (
    <span
      className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap"
      style={{ backgroundColor: `${color}1a`, color }}
    >
      {GATEWAY_LABELS[gateway]}
    </span>
  );
}

/** Origem da venda recuperada: sequência de carrinho abandonado ou de cartão recusado */
function FlowBadge({ flow }: { flow: Flow }) {
  const color = FLOW_COLORS[flow];
  return (
    <span
      className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap"
      style={{ backgroundColor: `${color}1a`, color }}
    >
      {FLOW_SHORT[flow]}
    </span>
  );
}

function PageBtn({
  children,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="h-8 w-8 flex items-center justify-center rounded-md bg-[#111] border border-[#1e1e1e] text-[#888] transition-colors hover:border-[#80d7f8] hover:text-[#80d7f8] disabled:opacity-40 disabled:hover:border-[#1e1e1e] disabled:hover:text-[#888] disabled:cursor-not-allowed"
    >
      {children}
    </button>
  );
}
