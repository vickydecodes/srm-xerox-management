import React from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useApi } from "@/core/contexts/api.context";
import { notify as toast } from '@/core/contexts/toast.context';
import LowStockAlert from "./low-stock-alert";
import {
  IconBuildingCommunity,
  IconUsers,
  IconReceipt,
  IconCoin,
  IconClipboardList,
  IconBoxSeam,
} from "@tabler/icons-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  BarChart,
  Bar,
  PieChart,
  Pie,
} from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent
} from "@/components/ui/chart";

const chartConfig = {
  Revenue: {
    label: "Revenue",
    color: "var(--primary)",
  },
  amount: {
    label: "Amount",
    color: "var(--primary)",
  },
  "No Data": {
    label: "No data",
    color: "var(--muted)",
  },
  Count: {
    label: "Quantity sold",
    color: "var(--primary)",
  },
  UPI: {
    label: "UPI",
    color: "var(--chart-1)",
  },
  CASH: {
    label: "CASH",
    color: "var(--chart-2)",
  },
  CARD: {
    label: "CARD",
    color: "var(--chart-3)",
  },
  CREDIT: {
    label: "CREDIT",
    color: "var(--chart-4)",
  },
};

export default function StaffDashboard({ data, refreshData }) {
  const navigate = useNavigate();
  const stats = data?.stats || {};
  const recentBills = data?.recentBills || [];
  const monthlyRevenue = data?.monthlyRevenue || [];
  const paymentMethods = data?.paymentMethods || [];
  const topItems = data?.topItems || [];

  const currencyFormatter = (val) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(val);

  const kpisMain = [
    {
      title: "My Total Revenue",
      value: currencyFormatter(stats.totalRevenue || 0),
      description: "Revenue from paid transactions",
      icon: <IconCoin className="w-8 h-8 text-primary opacity-80" />,
    },
    {
      title: "Total Bills Billed",
      value: stats.totalBills || 0,
      description: "Invoices processed by you in the selected range",
      icon: <IconReceipt className="w-8 h-8 text-primary opacity-80" />,
    },
    {
      title: "Paid Invoices",
      value: stats.totalPaidBills || 0,
      description: "Invoices marked as paid in the selected range",
      icon: <IconClipboardList className="w-8 h-8 text-emerald-500 opacity-80" />,
    },
  ];

  const quickActions = [
    { title: "Products", icon: <IconBoxSeam className="w-5 h-5" />, path: "/staff/product" },
    { title: "Services", icon: <IconClipboardList className="w-5 h-5" />, path: "/staff/services" },
    { title: "View Bills", icon: <IconReceipt className="w-5 h-5" />, path: "/staff/bill" },
    { title: "View Orders", icon: <IconClipboardList className="w-5 h-5" />, path: "/staff/order" },
  ];

  // Data preps
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const trendData = monthlyRevenue.length > 0 
    ? monthlyRevenue.map(m => ({ name: `${monthNames[m.month - 1]} ${m.year}`, Revenue: m.revenue }))
    : [{ name: "No Data", Revenue: 0 }];

  const paymentPieData = paymentMethods.length > 0
    ? paymentMethods.map(m => ({
        name: m.method, amount: m.amount, count: m.count,
        fill: `var(--color-${m.method})`,
      }))
    : [{ name: "No Data", amount: 1, fill: "hsl(var(--muted))" }];

  const topItemsData = topItems.map((item) => ({
    name: item._id,
    Count: item.count,
    Revenue: item.revenue,
  }));

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-500">
      {/* Quick Actions Bar - Minimalist */}
      <div className="flex flex-wrap items-center gap-2">
        {quickActions.map((act, i) => (
          <Button
            key={i}
            variant="outline"
            size="sm"
            onClick={() => navigate(act.path)}
            className="flex items-center gap-2 text-xs font-medium h-8 border-border/60 shadow-none text-muted-foreground hover:text-foreground"
          >
            {React.cloneElement(act.icon, { className: "w-3.5 h-3.5" })}
            {act.title}
          </Button>
        ))}
      </div>

      {/* Main KPIs - Vercel Style Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
        {kpisMain.map((kpi, i) => (
          <div key={i} className="flex flex-col p-5 bg-card border border-border/60 rounded-lg shadow-sm">
            <div className="flex items-center justify-between pb-2">
              <span className="text-sm font-medium text-muted-foreground">{kpi.title}</span>
              {React.cloneElement(kpi.icon, { className: "w-4 h-4 text-muted-foreground/50" })}
            </div>
            <div className="flex flex-col gap-1">
              <h3 className="text-2xl font-bold text-foreground tracking-tight">{kpi.value}</h3>
              <p className="text-xs text-muted-foreground">{kpi.description}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Analytics Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
        
        {/* Panels are ordered into two rows: stock/invoices, then charts. */}
        <div className="contents">
          
          {/* Revenue Area Chart */}
          <div className="order-3 flex min-w-0 flex-col rounded-lg border border-border/60 bg-card p-6 shadow-sm">
            <div className="mb-5 space-y-1">
              <h3 className="text-sm font-medium text-foreground">My Collection Trajectory</h3>
              <p className="text-xs text-muted-foreground">My individual sales performance.</p>
            </div>
            <div className="h-[250px] w-full">
              <ChartContainer config={chartConfig} className="h-full w-full">
                <AreaChart data={trendData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--color-Revenue)" stopOpacity={0.2}/>
                      <stop offset="100%" stopColor="var(--color-Revenue)" stopOpacity={0.0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" opacity={0.4} />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{fontSize: 12, fill: "var(--muted-foreground)"}} />
                  <YAxis tickFormatter={val => `₹${val}`} tickLine={false} axisLine={false} tick={{fontSize: 12, fill: "var(--muted-foreground)"}} />
                  <ChartTooltip content={<ChartTooltipContent formatter={(value) => currencyFormatter(value)} />} />
                  <Area type="monotone" dataKey="Revenue" stroke="var(--color-Revenue)" strokeWidth={2} fillOpacity={1} fill="url(#colorRev)" />
                </AreaChart>
              </ChartContainer>
            </div>
          </div>

          <div className="order-1 min-w-0">
            <LowStockAlert inventoryPath="/staff/inventory" />
          </div>

          {/* Recent Invoices Table */}
          <div className="order-2 flex min-w-0 flex-col overflow-hidden rounded-lg border border-border/60 bg-card shadow-sm">
            <div className="p-5 border-b border-border/60 flex items-center justify-between">
              <div className="space-y-1">
                <h3 className="text-sm font-medium text-foreground">Recent Invoices I Generated</h3>
                <p className="text-xs text-muted-foreground">Latest checkout logs by me.</p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border/60 text-xs text-muted-foreground">
                    <th className="font-medium py-3 px-5">Invoice</th>
                    <th className="font-medium py-3 px-5">Method</th>
                    <th className="font-medium py-3 px-5">Total</th>
                    <th className="font-medium py-3 px-5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentBills.slice(0, 5).map((b, idx) => (
                    <tr key={b._id} className={`${idx !== recentBills.length - 1 ? 'border-b border-border/40' : ''} hover:bg-muted/30 transition-colors`}>
                      <td className="py-3 px-5 font-medium">{b.code}</td>
                      <td className="py-3 px-5 text-xs text-muted-foreground">{b.paymentMethod || "N/A"}</td>
                      <td className="py-3 px-5 font-medium">{currencyFormatter(b.total)}</td>
                      <td className="py-3 px-5 text-right">
                        <Badge variant="outline" className={`text-[10px] font-medium px-2 py-0 h-5 rounded-md ${
                          b.status === "PAID" ? "text-emerald-600 border-emerald-200 bg-emerald-50" :
                          b.status === "UNPAID" ? "text-amber-600 border-amber-200 bg-amber-50" :
                          "text-red-600 border-red-200 bg-red-50"
                        }`}>
                          {b.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {recentBills.length === 0 && <div className="p-8 text-center text-sm text-muted-foreground">No recent invoices logged.</div>}
            </div>
          </div>
        </div>

        <div className="contents">
          
          <div className="order-4 flex min-w-0 flex-col rounded-lg border border-border/60 bg-card p-6 shadow-sm">
            <div className="mb-5 space-y-1">
              <h3 className="text-sm font-medium text-foreground">Top Items</h3>
              <p className="text-xs text-muted-foreground">Your best-selling items by quantity.</p>
            </div>
            <div
              className="w-full"
              style={{ height: Math.max(240, topItemsData.length * 48 + 16) }}
            >
              {topItemsData.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                  No items sold.
                </div>
              ) : (
                <ChartContainer config={chartConfig} className="h-full w-full">
                  <BarChart
                    data={topItemsData}
                    layout="vertical"
                    margin={{ top: 8, right: 8, left: 12, bottom: 8 }}
                    barCategoryGap="35%"
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      horizontal={true}
                      vertical={false}
                      stroke="var(--border)"
                      opacity={0.3}
                    />
                    <XAxis type="number" hide />
                    <YAxis
                      dataKey="name"
                      type="category"
                      tickLine={false}
                      axisLine={false}
                      width={90}
                      tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="Count" fill="var(--color-Count)" radius={[0, 3, 3, 0]} maxBarSize={20} />
                  </BarChart>
                </ChartContainer>
              )}
            </div>
          </div>

          {/* Method Donut Chart */}
          <div className="order-5 flex min-w-0 flex-col rounded-lg border border-border/60 bg-card p-6 shadow-sm">
            <div className="mb-5 space-y-1">
              <h3 className="text-sm font-medium text-foreground">My Payment Methods</h3>
              <p className="text-xs text-muted-foreground">Paid invoice value by payment method.</p>
            </div>
            <div className="flex-1 flex flex-col justify-center h-[200px]">
              <ChartContainer config={chartConfig} className="h-full w-full">
                <PieChart>
                  <Pie data={paymentPieData} cx="50%" cy="50%" innerRadius={50} outerRadius={70} paddingAngle={2} dataKey="amount" stroke="none" />
                  <ChartTooltip content={<ChartTooltipContent formatter={(value) => currencyFormatter(value)} />} />
                  <ChartLegend content={<ChartLegendContent nameKey="name" />} />
                </PieChart>
              </ChartContainer>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
