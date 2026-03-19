import { cn } from "@/lib/utils";
import { useMarketBreadthAnalyzer } from "@/hooks/useMarketBreadthAnalyzer.ts";

const STATUS_TONE = {
  Strong: "border-emerald-400/30 bg-emerald-500/10 text-emerald-300",
  Improving: "border-sky-400/30 bg-sky-500/10 text-sky-300",
  Neutral: "border-border bg-secondary/40 text-muted-foreground",
  Weak: "border-rose-400/30 bg-rose-500/10 text-rose-300",
} as const;

const formatPercent = (value: number) => `${(value * 100).toFixed(1)}%`;

const formatDate = (value: string | null) => {
  if (!value) {
    return "--";
  }

  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(`${value}T00:00:00+09:00`));
};

const SignalPill = ({ active, label }: { active: boolean; label: string }) => {
  return (
    <span
      className={cn(
        "rounded-full border px-2 py-0.5 text-[11px] font-medium",
        active
          ? "border-primary/40 bg-primary/10 text-primary"
          : "border-border bg-secondary/40 text-muted-foreground"
      )}
    >
      {label}
    </span>
  );
};

const MarketBreadthAnalyzer = () => {
  const { data, score, isLoading, isError, error } = useMarketBreadthAnalyzer();

  return (
    <div className="indicator-card p-4">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="section-title text-base">Market Breadth Analyzer</h3>
            {data ? (
              <span className={cn("rounded-full border px-2.5 py-1 text-xs font-semibold", STATUS_TONE[data.status])}>
                {data.status}
              </span>
            ) : null}
          </div>
          <p className="text-sm text-muted-foreground">
            TraderMonty breadth model using 200MA and 50MA participation breadth plus short-term moving averages.
          </p>
        </div>

        <a
          href="https://github.com/tradermonty/claude-trading-skills/tree/main/skills/market-breadth-analyzer"
          target="_blank"
          rel="noreferrer"
          className="rounded-md border border-border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
        >
          Open source
        </a>
      </div>

      {isLoading ? (
        <div className="flex h-40 items-center justify-center rounded-md border border-border bg-background/30 text-sm text-muted-foreground">
          Market breadth data loading...
        </div>
      ) : null}

      {!isLoading && isError ? (
        <div className="flex h-40 items-center justify-center rounded-md border border-destructive/40 bg-destructive/10 px-4 text-center text-sm text-destructive">
          {error ?? "Market breadth data could not be loaded."}
        </div>
      ) : null}

      {!isLoading && !isError && data && score != null ? (
        <>
          <div className="mb-3 grid grid-cols-1 gap-2 md:grid-cols-4">
            <div className="rounded-md border border-border bg-background/40 p-2.5 md:col-span-2">
              <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Breadth Score</p>
              <div className="mt-1.5 flex items-end gap-3">
                <p className="data-value text-3xl font-semibold">{score}</p>
                <p className="pb-1 text-sm text-muted-foreground">/ 100</p>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary/50">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${score}%` }}
                />
              </div>
            </div>
            <div className="rounded-md border border-border bg-background/40 p-2.5">
              <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">As of</p>
              <p className="mt-1 data-value text-2xl font-semibold">{formatDate(data.date)}</p>
              <p className="mt-1.5 text-xs text-muted-foreground">Public breadth dataset</p>
            </div>
            <div className="rounded-md border border-border bg-background/40 p-2.5">
              <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Analysis Window</p>
              <p className="mt-1 text-sm font-medium text-foreground">{formatDate(data.analysisStart)}</p>
              <p className="mt-1 text-sm text-muted-foreground">to {formatDate(data.analysisEnd)}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-md border border-border bg-background/30 p-2.5">
              <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Breadth 200MA</p>
              <p className="mt-1 data-value text-2xl font-semibold">{formatPercent(data.breadth200)}</p>
              <p className="mt-1.5 text-xs text-muted-foreground">Trend {data.trend200 > 0 ? "Up" : "Flat / Down"}</p>
            </div>
            <div className="rounded-md border border-border bg-background/30 p-2.5">
              <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Breadth 8MA</p>
              <p className="mt-1 data-value text-2xl font-semibold">{formatPercent(data.breadth8)}</p>
              <p className="mt-1.5 text-xs text-muted-foreground">Short-term breadth pulse</p>
            </div>
            <div className="rounded-md border border-border bg-background/30 p-2.5">
              <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Breadth 50MA</p>
              <p className="mt-1 data-value text-2xl font-semibold">{formatPercent(data.breadth50)}</p>
              <p className="mt-1.5 text-xs text-muted-foreground">Trend {data.trend50 > 0 ? "Up" : "Flat / Down"}</p>
            </div>
            <div className="rounded-md border border-border bg-background/30 p-2.5">
              <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Breadth 50 8MA</p>
              <p className="mt-1 data-value text-2xl font-semibold">{formatPercent(data.breadth50Short)}</p>
              <p className="mt-1.5 text-xs text-muted-foreground">Intermediate pulse</p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <SignalPill active={data.bearishSignal} label="Bearish Signal 200" />
            <SignalPill active={data.bearishSignal50} label="Bearish Signal 50" />
            <SignalPill active={data.isPeak} label="Peak 200MA" />
            <SignalPill active={data.isTrough} label="Trough 200MA" />
            <SignalPill active={data.isTroughBelow04} label="8MA < 0.4 Trough" />
            <SignalPill active={data.isPeak50} label="Peak 50MA" />
            <SignalPill active={data.isTrough50} label="Trough 50MA" />
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="rounded-md border border-border bg-background/30 p-2.5">
              <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Average Peak Level</p>
              <p className="mt-1 data-value text-2xl font-semibold">
                {data.averagePeaks200 != null ? formatPercent(data.averagePeaks200) : "--"}
              </p>
            </div>
            <div className="rounded-md border border-border bg-background/30 p-2.5">
              <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Average Trough Level</p>
              <p className="mt-1 data-value text-2xl font-semibold">
                {data.averageTroughs200 != null ? formatPercent(data.averageTroughs200) : "--"}
              </p>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
};

export default MarketBreadthAnalyzer;
