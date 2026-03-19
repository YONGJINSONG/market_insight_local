import { useState } from "react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart.tsx";
import {
  YahooChartRange,
  useYahooFuturesChart,
} from "@/hooks/useYahooFuturesChart.ts";

type YahooFuturesChartProps = {
  symbol: string;
  title: string;
  subtitle: string;
  sourceUrl: string;
  height?: number;
  compact?: boolean;
  sourceName?: string;
  emptyExchangeLabel?: string;
};

const RANGE_OPTIONS: Array<{ value: YahooChartRange; label: string }> = [
  { value: "1mo", label: "1M" },
  { value: "3mo", label: "3M" },
  { value: "6mo", label: "6M" },
  { value: "1y", label: "1Y" },
];

const chartConfig = {
  close: {
    label: "Close",
    color: "hsl(var(--primary))",
  },
};

const formatPrice = (value: number | null, currency: string) => {
  if (value == null || Number.isNaN(value)) {
    return "--";
  }

  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }).format(value) + ` ${currency}`;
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

const YahooFuturesChart = ({
  symbol,
  title,
  subtitle,
  sourceUrl,
  height = 350,
  compact = false,
  sourceName = "Yahoo Finance",
  emptyExchangeLabel = "Delayed market data",
}: YahooFuturesChartProps) => {
  const [range, setRange] = useState<YahooChartRange>("6mo");
  const { data, change, isLoading, isError, error } = useYahooFuturesChart(symbol, range);
  const isUp = (change?.value ?? 0) >= 0;

  return (
    <div className={`indicator-card ${compact ? "p-3" : ""}`}>
      <div className={`flex flex-wrap items-start justify-between gap-3 ${compact ? "mb-3" : "mb-4"}`}>
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="section-title text-base">{title}</h3>
            <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
              {symbol}
            </span>
          </div>
          <p className={`${compact ? "text-xs" : "text-sm"} text-muted-foreground`}>{subtitle}</p>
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
            href={sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="rounded-md border border-border px-2.5 py-1 text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
          >
            Open source
          </a>
        </div>
      </div>

      <div className={`grid grid-cols-1 gap-2 sm:grid-cols-3 ${compact ? "mb-3" : "mb-4"}`}>
        <div className={`rounded-md border border-border bg-background/40 ${compact ? "p-2.5" : "p-3"}`}>
          <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Last</p>
          <p className={`mt-1 data-value font-semibold ${compact ? "text-xl" : "text-2xl"}`}>
            {formatPrice(data?.latestPrice ?? null, data?.currency ?? "USD")}
          </p>
        </div>
        <div className={`rounded-md border border-border bg-background/40 ${compact ? "p-2.5" : "p-3"}`}>
          <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Change 1D</p>
          <p className={`mt-1 data-value font-semibold ${compact ? "text-xl" : "text-2xl"} ${isUp ? "text-primary" : "text-destructive"}`}>
            {change
              ? `${isUp ? "+" : ""}${change.percent.toFixed(2)}%`
              : "--"}
          </p>
        </div>
        <div className={`rounded-md border border-border bg-background/40 ${compact ? "p-2.5" : "p-3"}`}>
          <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">As of</p>
          <p className={`mt-1 data-value font-semibold ${compact ? "text-xl" : "text-2xl"}`}>
            {formatDate(data?.lastUpdated ?? null)}
          </p>
        </div>
      </div>

      {isLoading ? (
        <div
          className="flex items-center justify-center rounded-md border border-border bg-background/30 text-sm text-muted-foreground"
          style={{ height }}
        >
          Yahoo Finance data loading...
        </div>
      ) : null}

      {!isLoading && isError ? (
        <div
          className="flex items-center justify-center rounded-md border border-destructive/40 bg-destructive/10 px-4 text-center text-sm text-destructive"
          style={{ height }}
        >
          {error ?? "Yahoo Finance data could not be loaded."}
        </div>
      ) : null}

      {!isLoading && !isError && data ? (
        <ChartContainer config={chartConfig} style={{ height }} className="w-full">
          <AreaChart data={data.points} margin={{ top: 12, right: 12, bottom: 0, left: -12 }}>
            <defs>
              <linearGradient id={`yahoo-futures-${symbol}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.35} />
                <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              minTickGap={24}
            />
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
                    formatPrice(typeof value === "number" ? value : null, data.currency),
                    "Close",
                  ]}
                />
              }
            />
            <Area
              type="monotone"
              dataKey="close"
              stroke="var(--color-close)"
              strokeWidth={2}
              fill={`url(#yahoo-futures-${symbol})`}
              fillOpacity={1}
            />
          </AreaChart>
        </ChartContainer>
      ) : null}

      <div className={`flex items-center justify-between gap-3 text-xs text-muted-foreground ${compact ? "mt-2" : "mt-3"}`}>
        <span>Source: {sourceName}</span>
        <span>{data?.exchangeName ?? emptyExchangeLabel}</span>
      </div>
    </div>
  );
};

export default YahooFuturesChart;
