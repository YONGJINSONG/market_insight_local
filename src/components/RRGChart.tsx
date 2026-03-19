import { useState } from "react";
import {
  CartesianGrid,
  Cell,
  ComposedChart,
  Label,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Key, Loader2, RefreshCw } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import TradingViewWidget from "@/components/TradingViewWidget.tsx";
import { useRRGData, type Sector } from "@/hooks/useRRGData.ts";

const fallbackSectors: Sector[] = [
  {
    name: "\uAE30\uC220",
    symbol: "XLK",
    trail: [
      { rsRatio: 101.8, rsMomentum: 100.5 },
      { rsRatio: 102.0, rsMomentum: 100.7 },
      { rsRatio: 102.1, rsMomentum: 100.9 },
      { rsRatio: 102.3, rsMomentum: 101.0 },
      { rsRatio: 102.5, rsMomentum: 101.2 },
    ],
  },
  {
    name: "\uD5EC\uC2A4\uCF00\uC5B4",
    symbol: "XLV",
    trail: [
      { rsRatio: 100.2, rsMomentum: 100.0 },
      { rsRatio: 100.0, rsMomentum: 100.2 },
      { rsRatio: 99.9, rsMomentum: 100.4 },
      { rsRatio: 99.8, rsMomentum: 100.6 },
      { rsRatio: 99.8, rsMomentum: 100.8 },
    ],
  },
  {
    name: "\uAE08\uC735",
    symbol: "XLF",
    trail: [
      { rsRatio: 101.8, rsMomentum: 100.2 },
      { rsRatio: 101.6, rsMomentum: 100.0 },
      { rsRatio: 101.5, rsMomentum: 99.8 },
      { rsRatio: 101.4, rsMomentum: 99.6 },
      { rsRatio: 101.3, rsMomentum: 99.5 },
    ],
  },
  {
    name: "\uC5D0\uB108\uC9C0",
    symbol: "XLE",
    trail: [
      { rsRatio: 97.8, rsMomentum: 99.0 },
      { rsRatio: 97.6, rsMomentum: 98.7 },
      { rsRatio: 97.5, rsMomentum: 98.5 },
      { rsRatio: 97.3, rsMomentum: 98.3 },
      { rsRatio: 97.2, rsMomentum: 98.1 },
    ],
  },
  {
    name: "\uC18C\uBE44\uC7AC(\uACBD\uAE30)",
    symbol: "XLY",
    trail: [
      { rsRatio: 100.2, rsMomentum: 101.0 },
      { rsRatio: 100.4, rsMomentum: 101.3 },
      { rsRatio: 100.5, rsMomentum: 101.5 },
      { rsRatio: 100.6, rsMomentum: 101.8 },
      { rsRatio: 100.8, rsMomentum: 102.0 },
    ],
  },
  {
    name: "\uC18C\uBE44\uC7AC(\uD544\uC218)",
    symbol: "XLP",
    trail: [
      { rsRatio: 99.0, rsMomentum: 100.5 },
      { rsRatio: 98.8, rsMomentum: 100.8 },
      { rsRatio: 98.7, rsMomentum: 101.0 },
      { rsRatio: 98.6, rsMomentum: 101.3 },
      { rsRatio: 98.5, rsMomentum: 101.5 },
    ],
  },
  {
    name: "\uC0B0\uC5C5\uC7AC",
    symbol: "XLI",
    trail: [
      { rsRatio: 101.4, rsMomentum: 99.8 },
      { rsRatio: 101.3, rsMomentum: 99.6 },
      { rsRatio: 101.2, rsMomentum: 99.4 },
      { rsRatio: 101.1, rsMomentum: 99.2 },
      { rsRatio: 101.0, rsMomentum: 99.0 },
    ],
  },
  {
    name: "\uC18C\uC7AC",
    symbol: "XLB",
    trail: [
      { rsRatio: 97.2, rsMomentum: 99.8 },
      { rsRatio: 97.4, rsMomentum: 100.0 },
      { rsRatio: 97.5, rsMomentum: 100.2 },
      { rsRatio: 97.6, rsMomentum: 100.3 },
      { rsRatio: 97.8, rsMomentum: 100.5 },
    ],
  },
  {
    name: "\uC720\uD2F8\uB9AC\uD2F0",
    symbol: "XLU",
    trail: [
      { rsRatio: 96.8, rsMomentum: 99.8 },
      { rsRatio: 96.7, rsMomentum: 99.6 },
      { rsRatio: 96.6, rsMomentum: 99.5 },
      { rsRatio: 96.6, rsMomentum: 99.3 },
      { rsRatio: 96.5, rsMomentum: 99.2 },
    ],
  },
  {
    name: "\uBD80\uB3D9\uC0B0",
    symbol: "XLRE",
    trail: [
      { rsRatio: 96.5, rsMomentum: 100.8 },
      { rsRatio: 96.6, rsMomentum: 101.0 },
      { rsRatio: 96.7, rsMomentum: 101.2 },
      { rsRatio: 96.8, rsMomentum: 101.5 },
      { rsRatio: 97.0, rsMomentum: 101.8 },
    ],
  },
  {
    name: "\uD1B5\uC2E0",
    symbol: "XLC",
    trail: [
      { rsRatio: 102.5, rsMomentum: 100.8 },
      { rsRatio: 102.6, rsMomentum: 100.5 },
      { rsRatio: 102.7, rsMomentum: 100.3 },
      { rsRatio: 102.8, rsMomentum: 100.1 },
      { rsRatio: 103.0, rsMomentum: 100.0 },
    ],
  },
];

const sectorColors: Record<string, string> = {
  XLK: "hsl(142, 76%, 56%)",
  XLV: "hsl(199, 89%, 58%)",
  XLF: "hsl(280, 75%, 62%)",
  XLE: "hsl(0, 84%, 60%)",
  XLY: "hsl(330, 85%, 60%)",
  XLP: "hsl(45, 93%, 57%)",
  XLI: "hsl(25, 88%, 58%)",
  XLB: "hsl(180, 75%, 50%)",
  XLU: "hsl(270, 60%, 65%)",
  XLRE: "hsl(160, 70%, 50%)",
  XLC: "hsl(210, 80%, 60%)",
};

const quadrantColors: Record<string, string> = {
  leading: "hsl(142, 76%, 46%)",
  improving: "hsl(199, 89%, 48%)",
  lagging: "hsl(0, 84%, 60%)",
  weakening: "hsl(45, 93%, 47%)",
};

const quadrantLabels: Record<string, string> = {
  leading: "Leading",
  improving: "Improving",
  lagging: "Lagging",
  weakening: "Weakening",
};

const sectorTradingViewSymbols: Record<string, string> = {
  XLK: "AMEX:XLK",
  XLV: "AMEX:XLV",
  XLF: "AMEX:XLF",
  XLE: "AMEX:XLE",
  XLY: "AMEX:XLY",
  XLP: "AMEX:XLP",
  XLI: "AMEX:XLI",
  XLB: "AMEX:XLB",
  XLU: "AMEX:XLU",
  XLRE: "AMEX:XLRE",
  XLC: "AMEX:XLC",
};

type ScatterDatum = {
  rsRatio: number;
  rsMomentum: number;
  name: string;
  symbol: string;
  trail: Sector["trail"];
  sectorRef: Sector;
};

const getQuadrant = (rsRatio: number, rsMomentum: number) => {
  if (rsRatio >= 100 && rsMomentum >= 100) return "leading";
  if (rsRatio < 100 && rsMomentum >= 100) return "improving";
  if (rsRatio < 100 && rsMomentum < 100) return "lagging";
  return "weakening";
};

const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: Array<{ payload: ScatterDatum }> }) => {
  if (!active || !payload?.length) return null;
  const datum = payload[0]?.payload;
  if (!datum?.name) return null;

  const latest = datum.trail[datum.trail.length - 1];
  const quadrant = getQuadrant(latest.rsRatio, latest.rsMomentum);

  return (
    <div className="rounded-md border border-border bg-card px-3 py-2 text-xs shadow-lg">
      <div className="font-semibold text-foreground">
        {datum.name} ({datum.symbol})
      </div>
      <div className="mt-1 text-muted-foreground">
        RS-Ratio: <span className="font-mono text-foreground">{latest.rsRatio.toFixed(1)}</span>
      </div>
      <div className="text-muted-foreground">
        RS-Momentum: <span className="font-mono text-foreground">{latest.rsMomentum.toFixed(1)}</span>
      </div>
      <div className="mt-1" style={{ color: quadrantColors[quadrant] }}>
        {quadrantLabels[quadrant]}
      </div>
      <div className="mt-1 text-[10px] text-muted-foreground">5-period relative rotation trail</div>
    </div>
  );
};

const SectorChartDialog = ({
  symbol,
  name,
  open,
  onClose,
}: {
  symbol: string;
  name: string;
  open: boolean;
  onClose: (open: boolean) => void;
}) => {
  const tradingViewSymbol = sectorTradingViewSymbols[symbol] ?? symbol;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="z-[100] w-[96vw] max-w-5xl border-border bg-card">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">
            {name} ({symbol}) detail chart
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            TradingView chart for the selected sector ETF.
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-[640px]">
          <TradingViewWidget
            key={tradingViewSymbol}
            symbol={tradingViewSymbol}
            height={640}
            enableLazyLoad={false}
            compact={false}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
};

const RRGChart = () => {
  const [selectedSector, setSelectedSector] = useState<Sector | null>(null);
  const [showApiSetup, setShowApiSetup] = useState(false);

  const { sectors: liveSectors, loading, error, lastUpdated, fetchData } = useRRGData();

  const displaySectors = liveSectors.length > 0 ? liveSectors : fallbackSectors;
  const isLive = liveSectors.length > 0;

  const allPoints = displaySectors.flatMap((sector) => sector.trail);
  const maxXDistance = Math.max(...allPoints.map((point) => Math.abs(point.rsRatio - 100)));
  const maxYDistance = Math.max(...allPoints.map((point) => Math.abs(point.rsMomentum - 100)));
  const domainPadding = 1.5;
  const xSpan = Math.max(2.5, Math.ceil(maxXDistance + domainPadding));
  const ySpan = Math.max(2.5, Math.ceil(maxYDistance + domainPadding));
  const xMin = 100 - xSpan;
  const xMax = 100 + xSpan;
  const yMin = 100 - ySpan;
  const yMax = 100 + ySpan;

  return (
    <div className="indicator-card">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="section-title text-base">
          <span>RRG</span>
          {"\uC139\uD130 \uB85C\uD14C\uC774\uC158"}
          {isLive ? (
            <span className="ml-2 rounded bg-green-500/20 px-1.5 py-0.5 text-[10px] font-normal text-green-400">LIVE</span>
          ) : (
            <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-[10px] font-normal text-muted-foreground">SAMPLE</span>
          )}
        </h3>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-3 text-[10px]">
            {Object.entries(quadrantLabels).map(([key, label]) => (
              <span key={key} style={{ color: quadrantColors[key] }}>
                {label}
              </span>
            ))}
          </div>

          <button
            onClick={() => setShowApiSetup((prev) => !prev)}
            className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
            title="Server API setup"
          >
            <Key className="h-3.5 w-3.5" />
          </button>

          <button
            onClick={fetchData}
            disabled={loading}
            className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground disabled:opacity-50"
            title="Refresh data"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {showApiSetup && (
        <div className="mb-4 rounded-lg border border-border bg-muted/30 p-3">
          <p className="mb-2 text-xs text-muted-foreground">
            Live RRG data is now loaded from the server endpoint <span className="font-mono text-foreground">/api/rrg.php</span>.
          </p>
          <p className="mb-2 text-xs text-muted-foreground">
            Configure the Alpha Vantage key with <span className="font-mono text-foreground">ALPHA_VANTAGE_API_KEY</span> or
            <span className="font-mono text-foreground"> ALPHA_VANTAGE_KEY </span>, or create
            <span className="font-mono text-foreground"> public/api/rrg-config.php </span>
            with one of those key names for local dev and PHP hosting.
          </p>
          <p className="text-xs text-muted-foreground">
            In local development, Vite now serves this endpoint through middleware. In production, keep using the PHP endpoint, and note that the first uncached request can still be slow on the Alpha Vantage free tier.
          </p>
        </div>
      )}

      {loading && (
        <div className="mb-2 flex items-center justify-center gap-2 py-2 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Loading sector data from the server API. The first uncached request can be slow on the free tier.</span>
        </div>
      )}

      {error && <div className="mb-2 rounded bg-destructive/10 px-3 py-2 text-xs text-destructive">{error}</div>}

      {!isLive && (
        <div className="mb-3 rounded bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
          Sample data is being shown. Check the RRG API key or the local/prod server endpoint configuration to load live sector rotation data.
        </div>
      )}

      <div className="relative" style={{ height: 400 }}>
        <svg className="pointer-events-none absolute inset-0 z-10 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          <rect x="50" y="0" width="50" height="50" fill="hsla(142, 76%, 46%, 0.04)" />
          <rect x="0" y="0" width="50" height="50" fill="hsla(199, 89%, 48%, 0.04)" />
          <rect x="0" y="50" width="50" height="50" fill="hsla(0, 84%, 60%, 0.04)" />
          <rect x="50" y="50" width="50" height="50" fill="hsla(45, 93%, 47%, 0.04)" />
        </svg>

        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart margin={{ top: 20, right: 30, bottom: 30, left: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
            <XAxis
              type="number"
              dataKey="rsRatio"
              domain={[xMin, xMax]}
              tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
              tickLine={false}
            >
              <Label value="RS-Ratio" position="bottom" offset={5} style={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
            </XAxis>
            <YAxis
              type="number"
              dataKey="rsMomentum"
              domain={[yMin, yMax]}
              tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
              tickLine={false}
            >
              <Label value="RS-Momentum" angle={-90} position="left" offset={0} style={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
            </YAxis>
            <ReferenceLine x={100} stroke="hsl(var(--muted-foreground))" strokeDasharray="4 4" opacity={0.6} />
            <ReferenceLine y={100} stroke="hsl(var(--muted-foreground))" strokeDasharray="4 4" opacity={0.6} />
            <Tooltip content={<CustomTooltip />} />

            {displaySectors.map((sector) => {
              const color = sectorColors[sector.symbol] || "hsl(var(--primary))";

              return (
                <Scatter
                  key={sector.symbol}
                  name={sector.name}
                  data={sector.trail.map((point) => ({
                    ...point,
                    name: sector.name,
                    symbol: sector.symbol,
                    trail: sector.trail,
                    sectorRef: sector,
                  }))}
                  line={{ stroke: color, strokeWidth: 1.5, strokeOpacity: 0.5 }}
                  lineType="joint"
                  onClick={(data: { payload?: ScatterDatum }) => {
                    if (data?.payload?.sectorRef) {
                      setSelectedSector(data.payload.sectorRef);
                    }
                  }}
                  cursor="pointer"
                >
                  {sector.trail.map((_, index) => {
                    const isLatest = index === sector.trail.length - 1;

                    return (
                      <Cell
                        key={index}
                        fill={color}
                        fillOpacity={isLatest ? 1 : 0.15 + index * 0.15}
                        stroke={isLatest ? color : "transparent"}
                        strokeWidth={isLatest ? 2 : 0}
                        r={isLatest ? 7 : 3}
                      />
                    );
                  })}
                </Scatter>
              );
            })}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-3 flex flex-wrap justify-center gap-2">
        {displaySectors.map((sector) => {
          const color = sectorColors[sector.symbol] || "hsl(var(--primary))";

          return (
            <button
              key={sector.symbol}
              onClick={() => setSelectedSector(sector)}
              className="cursor-pointer rounded px-1.5 py-0.5 font-mono text-[10px] transition-opacity hover:opacity-80"
              style={{ color, backgroundColor: `${color}15` }}
            >
              {sector.symbol} {sector.name}
            </button>
          );
        })}
      </div>

      <div className="mt-2 flex items-center justify-center gap-2">
        <p className="text-center text-[10px] text-muted-foreground">
          Click the latest point or any sector pill below to open the detailed chart.
        </p>
        {lastUpdated && (
          <span className="text-[10px] text-muted-foreground">
            Last updated: {lastUpdated.toLocaleTimeString("ko-KR")}
          </span>
        )}
      </div>

      {selectedSector && (
        <SectorChartDialog
          symbol={selectedSector.symbol}
          name={selectedSector.name}
          open={Boolean(selectedSector)}
          onClose={(open) => {
            if (!open) {
              setSelectedSector(null);
            }
          }}
        />
      )}
    </div>
  );
};

export default RRGChart;
