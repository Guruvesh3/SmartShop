import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const CustomTooltip = ({ active, payload }) => {
  if (active && payload?.length) {
    return (
      <div style={{ background: "#1E293B", border: "1px solid rgba(99,102,241,0.3)", borderRadius: 8, padding: "8px 12px" }}>
        <p style={{ color: "#94A3B8", fontSize: 11, margin: 0 }}>{payload[0]?.payload?.date}</p>
        <p style={{ color: "#6366F1", fontWeight: 700, fontSize: 14, margin: "2px 0 0" }}>
          ${payload[0]?.value?.toFixed(2)}
        </p>
      </div>
    );
  }
  return null;
};

export default function PriceHistoryChart({ data }) {
  if (!data || data.length === 0) return null;
  const minPrice = Math.min(...data.map(d => d.price));
  const maxPrice = Math.max(...data.map(d => d.price));
  const padding = (maxPrice - minPrice) * 0.1 || 5;

  const chartData = data.map(d => ({
    ...d,
    name: new Date(d.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
  }));

  return (
    <ResponsiveContainer width="100%" height={200}>
      <AreaChart data={chartData} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="priceGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#6366F1" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#6366F1" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
        <XAxis
          dataKey="name"
          tick={{ fill: "#64748B", fontSize: 10 }}
          tickLine={false}
          axisLine={false}
          interval={Math.floor(chartData.length / 6)}
        />
        <YAxis
          domain={[minPrice - padding, maxPrice + padding]}
          tick={{ fill: "#64748B", fontSize: 10 }}
          tickLine={false}
          axisLine={false}
          tickFormatter={v => `$${v.toFixed(0)}`}
          width={55}
        />
        <Tooltip content={<CustomTooltip />} />
        <Area
          type="monotone"
          dataKey="price"
          stroke="#6366F1"
          strokeWidth={2}
          fill="url(#priceGrad)"
          dot={false}
          activeDot={{ r: 4, fill: "#6366F1", stroke: "#fff", strokeWidth: 2 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
