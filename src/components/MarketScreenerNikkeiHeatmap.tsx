import { ResponsiveContainer, Tooltip, Treemap } from "recharts";
import {
  useMarketScreenerHeatmap,
  type MarketScreenerHeatmapMarketConfig,
  type MarketScreenerHeatmapSector,
} from "@/hooks/useMarketScreenerNikkeiHeatmap.ts";

const formatMarketCap = (value: number) => {
  if (value >= 1_000_000_000_000) {
    return `${(value / 1_000_000_000_000).toFixed(2)}T`;
  }

  return `${(value / 1_000_000_000).toFixed(0)}B`;
};

const getHeatColor = (change: number, maxAbsChange: number) => {
  const safeMax = maxAbsChange || 1;
  const intensity = Math.min(Math.abs(change) / safeMax, 1);

  if (change >= 0) {
    return `hsla(142, 72%, ${26 + intensity * 22}%, 0.92)`;
  }

  return `hsla(0, 72%, ${28 + intensity * 20}%, 0.92)`;
};

const TreemapNode = ({
  x,
  y,
  width,
  height,
  name,
  colorValue,
  share,
  maxAbsChange,
}: {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  name?: string;
  colorValue?: number;
  share?: number;
  maxAbsChange: number;
}) => {
  if (
    x === undefined ||
    y === undefined ||
    width === undefined ||
    height === undefined ||
    width < 8 ||
    height < 8
  ) {
    return null;
  }

  const fill = getHeatColor(colorValue ?? 0, maxAbsChange);
  const canShowFullLabel = width > 120 && height > 72;
  const canShowCompactLabel = width > 72 && height > 42;

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={8}
        ry={8}
        fill={fill}
        stroke="hsla(220, 16%, 18%, 0.95)"
        strokeWidth={2}
      />
      {canShowCompactLabel && (
        <text x={x + 10} y={y + 20} fill="white" fontSize={12} fontWeight={700}>
          {name}
        </text>
      )}
      {canShowFullLabel && (
        <>
          <text x={x + 10} y={y + 40} fill="white" fontSize={18} fontWeight={800}>
            {(colorValue ?? 0) > 0 ? "+" : ""}
            {(colorValue ?? 0).toFixed(2)}%
          </text>
          <text x={x + 10} y={y + 58} fill="rgba(255,255,255,0.8)" fontSize={11}>
            {share?.toFixed(1)}% of mapped cap
          </text>
        </>
      )}
    </g>
  );
};

const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: Array<{ payload: MarketScreenerHeatmapSector }> }) => {
  if (!active || !payload?.length) {
    return null;
  }

  const sector = payload[0]?.payload;
  if (!sector) {
    return null;
  }

  return (
    <div className="rounded-md border border-border bg-card px-3 py-2 text-xs shadow-lg">
      <div className="font-semibold text-foreground">{sector.name}</div>
      <div className="mt-1 text-muted-foreground">
        Change:{" "}
        <span className={sector.colorValue >= 0 ? "text-up" : "text-down"}>
          {sector.colorValue >= 0 ? "+" : ""}
          {sector.colorValue.toFixed(2)}%
        </span>
      </div>
      <div className="text-muted-foreground">Market cap: {formatMarketCap(sector.value)}</div>
      <div className="text-muted-foreground">Weight: {sector.share.toFixed(1)}%</div>
      {sector.topStocks.length > 0 && (
        <div className="mt-2 border-t border-border pt-2">
          <div className="mb-1 text-[11px] font-medium text-foreground">Top stocks</div>
          {sector.topStocks.map((stock) => (
            <div key={`${sector.id}-${stock.mnemo}`} className="flex items-center justify-between gap-3 text-[11px]">
              <span className="truncate text-muted-foreground">
                {stock.mnemo} {stock.name}
              </span>
              <span className={stock.colorValue >= 0 ? "text-up" : "text-down"}>
                {stock.colorValue >= 0 ? "+" : ""}
                {stock.colorValue.toFixed(2)}%
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

interface MarketScreenerHeatmapProps {
  market: MarketScreenerHeatmapMarketConfig & {
    label: string;
  };
}

const MarketScreenerNikkeiHeatmap = ({ market }: MarketScreenerHeatmapProps) => {
  const { data, isLoading, isError, error } = useMarketScreenerHeatmap(market);
  const sectors = data ?? [];
  const maxAbsChange = Math.max(...sectors.map((sector) => Math.abs(sector.colorValue)), 1);

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center rounded-lg bg-muted/20 text-sm text-muted-foreground">
        Loading {market.label} sector heatmap...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 rounded-lg border border-border bg-muted/10 px-6 text-center">
        <p className="text-sm text-muted-foreground">
          Failed to load MarketScreener {market.label} heatmap.
        </p>
        <p className="text-xs text-destructive">{error instanceof Error ? error.message : "Unknown error"}</p>
        <a
          href={market.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-primary hover:underline"
        >
          Open source page
        </a>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>Source: MarketScreener {market.label} async heatmap</span>
        <a
          href={market.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary hover:underline"
        >
          Open source
        </a>
      </div>

      <div className="h-[360px] rounded-lg border border-border/70 bg-background/40 p-2">
        <ResponsiveContainer width="100%" height="100%">
          <Treemap
            data={sectors}
            dataKey="value"
            stroke="transparent"
            isAnimationActive={false}
            content={<TreemapNode maxAbsChange={maxAbsChange} />}
          >
            <Tooltip content={<CustomTooltip />} />
          </Treemap>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {sectors.slice(0, 6).map((sector) => (
          <div
            key={sector.id}
            className="rounded-md border border-border bg-background/60 px-3 py-2 text-xs"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="font-medium text-foreground">{sector.name}</span>
              <span className={sector.colorValue >= 0 ? "text-up" : "text-down"}>
                {sector.colorValue >= 0 ? "+" : ""}
                {sector.colorValue.toFixed(2)}%
              </span>
            </div>
            <div className="mt-1 text-muted-foreground">
              {formatMarketCap(sector.value)} / {sector.share.toFixed(1)}%
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MarketScreenerNikkeiHeatmap;
