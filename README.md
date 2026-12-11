# Sage CRM — Lumix Recovery Dashboard

Dashboard de recuperação de vendas por SMS da Sage (produto Hellfire, marca MantoMan), com os números
divididos por gateway: Shopify e PagAmerican.

Stack: React 19 · TanStack Router · Tailwind 4 · Supabase · Recharts · Vite

---

## Desenvolvimento local

```bash
npm install
cp .env.example .env   # preencher com as credenciais do Supabase (projeto REC)
npm run dev
```

Variáveis de ambiente necessárias (ver `.env.example`):

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

> `VITE_*` são embutidas no bundle em tempo de build — precisam estar disponíveis no momento do `npm run build`.

---

## Deploy no EasyPanel (VPS)

O projeto inclui `Dockerfile` multi-stage (build Node + runtime nginx servindo o SPA) e `nginx.conf` com fallback para `index.html`.

1. No EasyPanel, criar um novo **App** → tipo **Dockerfile**.
2. Conectar o repositório `LuisGuilhermeLumix/sage-CRM`.
3. Em **Build Settings**, configurar os **Build Args**:
   - `VITE_SUPABASE_URL` = URL do projeto Supabase
   - `VITE_SUPABASE_ANON_KEY` = anon key do projeto Supabase
4. Porta interna exposta pelo container: **80**.
5. Salvar → Deploy.

---

## Dados

Tudo vem da tabela `sage_ecommerce_eua_CRM` (Supabase REC), preenchida pelos workflows do n8n. Cada linha é:

| Tipo    | `Event`                                               | Observação                                                        |
|---------|-------------------------------------------------------|-------------------------------------------------------------------|
| Lead    | `abandoned_cart` / `refused_card`                     | lead cadastrado (um por telefone)                                 |
| Disparo | `abandoned_cart_0N_SMS` / `refused_card_0N_SMS`       | SMS enviado (N = 1 a 3)                                           |
| Venda   | `order_paid`                                          | `utm_source` = `SMS` (recuperada) ou `FRONT`; `upsell` fica no front |

Colunas usadas: `gateway` (`shopify` / `pagamerican`), `kit` (1 = oferta de $119, 2 = oferta de $189,90),
`($)`, `sequence_step` (`SMS_AC_01`, `SMS_RC_02`...), `upsell`.

Regras dos cards:

- **Vendas / Valor Recuperado**: `order_paid` com `utm_source = 'SMS'` e `upsell = false`.
- **Faturamento do Front**: todas as outras vendas aprovadas (front + upsells).
- **Comissão Lumix**: 15% do valor recuperado (`COMMISSION_RATE` em `src/lib/events.ts`).
- **Taxa de Conversão**: vendas recuperadas ÷ leads.
- Com o filtro **Gateway: Todos**, cada card mostra o total em cima e uma metade por gateway embaixo.

## Estrutura principal

```
src/
├── components/      # Sidebar, AppLayout, MetricCard (card dividido), tabelas, gráfico
├── hooks/           # useAuth, useFilters, useDashboardData (carga única), useMetrics, useSequenceMetrics, useChartData, useLeads
├── lib/             # supabase client, gateways, events (regras da tabela), dates, format
├── routes/          # login, dashboard (TanStack Router file-based)
└── styles.css       # Tailwind + tokens de design
```
