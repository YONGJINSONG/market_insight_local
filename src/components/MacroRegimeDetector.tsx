import { cn } from "@/lib/utils";
import { useMacroRegimeDetector } from "@/hooks/useMacroRegimeDetector.ts";

const REGIME_TONE = {
  Concentration: "text-amber-300 border-amber-400/30 bg-amber-500/10",
  Broadening: "text-emerald-300 border-emerald-400/30 bg-emerald-500/10",
  Contraction: "text-rose-300 border-rose-400/30 bg-rose-500/10",
  Inflationary: "text-orange-300 border-orange-400/30 bg-orange-500/10",
  Transitional: "text-sky-300 border-sky-400/30 bg-sky-500/10",
} as const;

const STATUS_TONE = {
  bullish: "border-emerald-400/30 bg-emerald-500/10 text-emerald-300",
  bearish: "border-rose-400/30 bg-rose-500/10 text-rose-300",
  neutral: "border-border bg-secondary/40 text-muted-foreground",
} as const;

const STATUS_LABEL = {
  bullish: "Risk-on",
  bearish: "Risk-off",
  neutral: "Mixed",
} as const;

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

const MacroRegimeDetector = () => {
  const { data, summary, isLoading, isError, error } = useMacroRegimeDetector();

  return (
    <div className="indicator-card p-4">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="section-title text-base">Macro Regime Detector</h3>
            {data ? (
              <span
                className={cn(
                  "rounded-full border px-2.5 py-1 text-xs font-semibold",
                  REGIME_TONE[data.regime]
                )}
              >
                {data.regime}
              </span>
            ) : null}
          </div>
          <p className="text-sm text-muted-foreground">
            Inspired by the linked macro-regime-detector methodology across breadth, curve, credit, beta, duration, and consumer leadership.
          </p>
        </div>

        <a
          href="https://github.com/tradermonty/claude-trading-skills/tree/main/skills/macro-regime-detector"
          target="_blank"
          rel="noreferrer"
          className="rounded-md border border-border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
        >
          Open source
        </a>
      </div>

      {isLoading ? (
        <div className="flex h-40 items-center justify-center rounded-md border border-border bg-background/30 text-sm text-muted-foreground">
          Macro regime data loading...
        </div>
      ) : null}

      {!isLoading && isError ? (
        <div className="flex h-40 items-center justify-center rounded-md border border-destructive/40 bg-destructive/10 px-4 text-center text-sm text-destructive">
          {error ?? "Macro regime data could not be loaded."}
        </div>
      ) : null}

      {!isLoading && !isError && data && summary ? (
        <>
          <div className="mb-3 grid grid-cols-1 gap-2 md:grid-cols-4">
            <div className="rounded-md border border-border bg-background/40 p-2.5 md:col-span-2">
              <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Current Regime</p>
              <p className="mt-1 text-2xl font-semibold">{data.regime}</p>
              <p className="mt-1.5 text-sm text-muted-foreground">{data.description}</p>
            </div>
            <div className="rounded-md border border-border bg-background/40 p-2.5">
              <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Confidence</p>
              <p className="mt-1 data-value text-2xl font-semibold">{data.confidence}%</p>
              <p className="mt-1.5 text-xs text-muted-foreground">Bullish {summary.bullish} / Bearish {summary.bearish}</p>
            </div>
            <div className="rounded-md border border-border bg-background/40 p-2.5">
              <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">As of</p>
              <p className="mt-1 data-value text-2xl font-semibold">{formatDate(data.updatedAt)}</p>
              <p className="mt-1.5 text-xs text-muted-foreground">Yahoo Finance + FRED</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-3">
            {data.indicators.map((indicator) => (
              <div key={indicator.key} className="rounded-md border border-border bg-background/30 p-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-foreground">{indicator.label}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{indicator.detail}</p>
                  </div>
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-[11px] font-medium",
                      STATUS_TONE[indicator.status]
                    )}
                  >
                    {STATUS_LABEL[indicator.status]}
                  </span>
                </div>
                <div className="mt-2.5 flex items-end justify-between gap-3">
                  <span className="data-value text-2xl font-semibold">{indicator.metric}</span>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
};

export default MacroRegimeDetector;
