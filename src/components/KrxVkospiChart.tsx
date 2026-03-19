import { useState } from "react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart.tsx";
import {
  KrxVkospiRange,
  useKrxVkospiChart,
} from "@/hooks/useKrxVkospiChart.ts";

type KrxVkospiChartProps = {
  height?: number;
};

const RANGE_OPTIONS: Array<{ value: KrxVkospiRange; label: string }> = [
  { value: "1mo", label: "1M" },
  { value: "3mo", label: "3M" },
  { value: "6mo", label: "6M" },
  { value: "1y", label: "1Y" },
];

const chartConfig = {
  close: {
    label: "VKOSPI",
    color: "hsl(var(--primary))",
  },
};

const formatPoint = (value: number | null) => {
  if (value == null || Number.isNaN(value)) {
    return "--";
  }

  return new Intl.NumberFormat("ko-KR", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }).format(value);
};

const formatDate = (value: string | null) => {
  if (!value) {
    return "--";
  }

  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
};

const KrxVkospiChart = ({ height = 430 }: KrxVkospiChartProps) => {
  const [range, setRange] = useState<KrxVkospiRange>("1y");
  const { data, change, isLoading, isError, error } = useKrxVkospiChart(range);
  const isUp = (change?.value ?? 0) >= 0;

  return (
    <div className="indicator-card">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="section-title text-base">VKOSPI</h3>
            <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
              KSVKOSPI
            </span>
          </div>
          <p className="text-sm text-muted-foreground">Volatility index of KOSPI200</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {RANGE_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setRange(option.value)}
              className={`rounded-md border px-2.5 py-1 font-medium transition-colors ${
                range === option.value
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-secondary text-muted-foreground hover:border-primary/40 hover:text-foreground"
              }`}
            >
              {option.label}
            </button>
          ))}
          <a
            href={data?.sourceUrl ?? "https://eindex.krx.co.kr/"}
            target="_blank"
            rel="noreferrer"
            className="rounded-md border border-border px-2.5 py-1 text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
          >
            Open source
          </a>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <div className="rounded-md border border-border bg-background/40 p-3">
          <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Last</p>
          <p className="mt-1 data-value text-2xl font-semibold">
            {formatPoint(data?.latestPrice ?? null)} pt
          </p>
        </div>
        <div className="rounded-md border border-border bg-background/40 p-3">
          <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Change 1D</p>
          <p className={`mt-1 data-value text-2xl font-semibold ${isUp ? "text-primary" : "text-destructive"}`}>
            {change ? `${isUp ? "+" : "-"}${Math.abs(change.percent).toFixed(2)}%` : "--"}
          </p>
        </div>
        <div className="rounded-md border border-border bg-background/40 p-3">
          <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">As of</p>
          <p className="mt-1 data-value text-2xl font-semibold">
            {formatDate(data?.lastUpdated ?? null)}
          </p>
        </div>
      </div>

      {isLoading ? (
        <div
          className="flex items-center justify-center rounded-md border border-border bg-background/30 text-sm text-muted-foreground"
          style={{ height }}
        >
          KRX VKOSPI data loading...
        </div>
      ) : null}

      {!isLoading && isError ? (
        <div
          className="flex items-center justify-center rounded-md border border-destructive/40 bg-destructive/10 px-4 text-center text-sm text-destructive"
          style={{ height }}
        >
          {error ?? "KRX VKOSPI data could not be loaded."}
        </div>
      ) : null}

      {!isLoading && !isError && data ? (
        <ChartContainer config={chartConfig} style={{ height }} className="w-full">
          <AreaChart data={data.points} margin={{ top: 12, right: 12, bottom: 0, left: -12 }}>
            <defs>
              <linearGradient id="krx-vkospi" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.35} />
                <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={24} />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={72}
              tickFormatter={(value: number) => value.toFixed(0)}
              domain={["dataMin", "dataMax"]}
            />
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  labelKey="label"
                  formatter={(value) => [
                    `${formatPoint(typeof value === "number" ? value : null)} pt`,
                    "VKOSPI",
                  ]}
                />
              }
            />
            <Area
              type="monotone"
              dataKey="close"
              stroke="var(--color-close)"
              strokeWidth={2}
              fill="url(#krx-vkospi)"
              fillOpacity={1}
            />
          </AreaChart>
        </ChartContainer>
      ) : null}

      <div className="mt-3 flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>Source: KRX Indices</span>
        <span>20-minute delayed</span>
      </div>
    </div>
  );
};

export default KrxVkospiChart;
