import { useState } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";

type CountryData = {
  label: string;
  flag: string;
  maturities: { term: string; months: number; yield: number }[];
  color: string;
};

const countries: CountryData[] = [
  {
    label: "미국", flag: "🇺🇸", color: "hsl(199, 89%, 48%)",
    maturities: [
      { term: "3M", months: 3, yield: 4.32 },
      { term: "6M", months: 6, yield: 4.25 },
      { term: "1Y", months: 12, yield: 3.55 },
      { term: "2Y", months: 24, yield: 3.56 },
      { term: "5Y", months: 60, yield: 3.72 },
      { term: "10Y", months: 120, yield: 4.15 },
      { term: "30Y", months: 360, yield: 4.76 },
    ],
  },
  {
    label: "한국", flag: "🇰🇷", color: "hsl(142, 76%, 46%)",
    maturities: [
      { term: "3M", months: 3, yield: 2.72 },
      { term: "6M", months: 6, yield: 2.78 },
      { term: "1Y", months: 12, yield: 2.83 },
      { term: "2Y", months: 24, yield: 2.99 },
      { term: "5Y", months: 60, yield: 3.47 },
      { term: "10Y", months: 120, yield: 3.62 },
      { term: "30Y", months: 360, yield: 3.52 },
    ],
  },
  {
    label: "일본", flag: "🇯🇵", color: "hsl(45, 93%, 47%)",
    maturities: [
      { term: "3M", months: 3, yield: 0.38 },
      { term: "6M", months: 6, yield: 0.58 },
      { term: "1Y", months: 12, yield: 0.99 },
      { term: "2Y", months: 24, yield: 1.24 },
      { term: "5Y", months: 60, yield: 1.62 },
      { term: "10Y", months: 120, yield: 2.17 },
      { term: "30Y", months: 360, yield: 3.42 },
    ],
  },
  {
    label: "독일", flag: "🇩🇪", color: "hsl(280, 70%, 55%)",
    maturities: [
      { term: "3M", months: 3, yield: 2.05 },
      { term: "6M", months: 6, yield: 2.08 },
      { term: "1Y", months: 12, yield: 2.14 },
      { term: "2Y", months: 24, yield: 2.31 },
      { term: "5Y", months: 60, yield: 2.53 },
      { term: "10Y", months: 120, yield: 2.86 },
      { term: "30Y", months: 360, yield: 3.43 },
    ],
  },
];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border rounded-md px-3 py-2 text-xs shadow-lg">
      <div className="font-semibold text-foreground mb-1">{label}</div>
      {payload.map((p: any) => (
        <div key={p.dataKey} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
          <span className="text-muted-foreground">{p.name}:</span>
          <span className="text-foreground font-mono">{p.value.toFixed(2)}%</span>
        </div>
      ))}
    </div>
  );
};

const YieldCurveChart = () => {
  const [selected, setSelected] = useState<Set<number>>(new Set([0, 1]));

  const toggle = (idx: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) {
        if (next.size > 1) next.delete(idx);
      } else {
        next.add(idx);
      }
      return next;
    });
  };

  // Build chart data from selected countries
  const terms = countries[0].maturities.map((m) => m.term);
  const chartData = terms.map((term, i) => {
    const point: any = { term };
    countries.forEach((c, ci) => {
      if (selected.has(ci)) {
        point[c.label] = c.maturities[i].yield;
      }
    });
    return point;
  });

  return (
    <div className="indicator-card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="section-title text-base">
          <span>📐</span> 수익률 곡선 (Yield Curve)
        </h3>
        <div className="flex items-center gap-1">
          {countries.map((c, i) => (
            <button
              key={c.label}
              onClick={() => toggle(i)}
              className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
                selected.has(i)
                  ? "text-primary-foreground"
                  : "bg-muted/30 text-muted-foreground hover:text-foreground"
              }`}
              style={selected.has(i) ? { backgroundColor: c.color } : undefined}
            >
              {c.flag} {c.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ height: 300 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 10, right: 20, bottom: 20, left: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
            <XAxis
              dataKey="term"
              tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
              tickLine={false}
              axisLine={{ stroke: "hsl(var(--border))" }}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
              tickLine={false}
              axisLine={{ stroke: "hsl(var(--border))" }}
              domain={["auto", "auto"]}
              tickFormatter={(v) => `${v}%`}
            />
            <Tooltip content={<CustomTooltip />} />
            {countries.map((c, i) =>
              selected.has(i) ? (
                <Line
                  key={c.label}
                  type="monotone"
                  dataKey={c.label}
                  name={`${c.flag} ${c.label}`}
                  stroke={c.color}
                  strokeWidth={2}
                  dot={{ r: 4, fill: c.color, strokeWidth: 0 }}
                  activeDot={{ r: 6, strokeWidth: 2, stroke: "hsl(var(--background))" }}
                />
              ) : null
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>

      <p className="text-center text-[10px] text-muted-foreground mt-2">
        만기별 수익률 비교 · 국가 버튼을 클릭하여 표시/숨기기
      </p>
    </div>
  );
};

export default YieldCurveChart;
