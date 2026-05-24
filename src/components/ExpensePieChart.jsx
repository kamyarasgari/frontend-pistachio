import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatToman } from "../utils/money.js";

const COLORS = [
  "#0f766e",
  "#0369a1",
  "#7c3aed",
  "#c2410c",
  "#b45309",
  "#be123c",
  "#4d7c0f",
  "#475569",
];

function buildChartData(rows) {
  return rows
    .filter((r) => Number(r.total) > 0)
    .map((r) => ({
      name: r.category_name,
      value: Number(r.total),
    }));
}

function renderTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  return (
    <div className="chart-tooltip">
      <strong>{p.name}</strong>
      <div>{formatToman(p.value)}</div>
    </div>
  );
}

function renderLabel({ name, percent }) {
  const pct = (percent * 100).toFixed(0);
  return `${name} (${pct}٪)`;
}

export default function ExpensePieChart({ title, rows, emptyMessage }) {
  const data = buildChartData(rows || []);

  return (
    <div className="chart-card">
      <h3 className="chart-title">{title}</h3>
      {data.length === 0 ? (
        <p className="muted chart-empty">{emptyMessage || "داده‌ای برای نمودار نیست."}</p>
      ) : (
        <div className="chart-box" dir="ltr">
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={95}
                label={renderLabel}
                labelLine
              >
                {data.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={renderTooltip} />
              <Legend formatter={(value) => <span dir="rtl">{value}</span>} />
            </PieChart>
          </ResponsiveContainer>
          <p className="chart-foot muted">جمع نمودار: {formatToman(data.reduce((s, d) => s + d.value, 0))}</p>
        </div>
      )}
    </div>
  );
}
