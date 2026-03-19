import { ResponsiveContainer, Tooltip, Treemap } from "recharts";
import {
  useHankyungHeatmap,
  type HankyungHeatmapMarketConfig,
  type HankyungHeatmapSector,
  type HankyungHeatmapStock,
} from "@/hooks/useHankyungHeatmap.ts";

const formatMarketCap = (value: number) => {
  if (value >= 1_000_000_000_000) {
    return `${(value / 1_000_000_000_000).toFixed(2)}T`;
  }

  return `${(value / 1_000_000_000).toFixed(0)}B`;
};

const formatSnapshotDate = (value: string | null) => {
  if (!value || value.length !== 8) {
    return "Date unavailable";
  }

  return `${value.slice(0, 4)}.${value.slice(4, 6)}.${value.slice(6, 8)}`;
};

const formatPrice = (value?: string) => {
  if (!value) {
    return "N/A";
  }

  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? `${numericValue.toLocaleString("ko-KR")} KRW` : value;
};

const formatVolume = (value?: string) => {
  if (!value) {
    return "N/A";
  }

  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue.toLocaleString("ko-KR") : value;
};

const TreemapNode = ({
  x,
  y,
  width,
  height,
  name,
  children,
  fill,
  mnemo,
  colorValue,
}: {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  name?: string;
  children?: HankyungHeatmapStock[];
  fill?: string;
  mnemo?: string;
  colorValue?: number;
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

  const isSector = Array.isArray(children);

  if (isSector) {
    const canShowLabel = width > 88 && height > 30;

    return (
      <g>
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          rx={10}
          ry={10}
          fill="hsla(220, 20%, 12%, 0.42)"
          stroke="hsla(220, 18%, 62%, 0.55)"
          strokeWidth={1.5}
        />
        {canShowLabel && (
          <text x={x + 10} y={y + 18} fill="rgba(255,255,255,0.86)" fontSize={11} fontWeight={700}>
            {name}
          </text>
        )}
      </g>
    );
  }

  const canShowFullLabel = width > 110 && height > 58;
  const canShowCompactLabel = width > 64 && height > 26;

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={6}
        ry={6}
        fill={fill ?? "#4b87ff"}
        stroke="rgba(15, 23, 42, 0.78)"
        strokeWidth={1}
      />
      {canShowCompactLabel && (
        <text x={x + 8} y={y + 18} fill="white" fontSize={11} fontWeight={700}>
          {name}
        </text>
      )}
      {canShowFullLabel && (
        <>
          <text x={x + 8} y={y + 35} fill="rgba(255,255,255,0.82)" fontSize={10} fontWeight={600}>
            {mnemo}
          </text>
          <text x={x + 8} y={y + 54} fill="white" fontSize={15} fontWeight={800}>
            {(colorValue ?? 0) > 0 ? "+" : ""}
            {(colorValue ?? 0).toFixed(2)}%
          </text>
        </>
      )}
    </g>
  );
};

const CustomTooltip = ({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: HankyungHeatmapSector | HankyungHeatmapStock }>;
}) => {
  if (!active || !payload?.length) {
    return null;
  }

  const node = payload[0]?.payload;
  if (!node) {
    return null;
  }

  if (Array.isArray((node as HankyungHeatmapSector).children)) {
    const sector = node as HankyungHeatmapSector;

    return (
      <div className="rounded-md border border-border bg-card px-3 py-2 text-xs shadow-lg">
        <div className="font-semibold text-foreground">{sector.name}</div>
        <div className="mt-1 text-muted-foreground">
          Change 1D:{" "}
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
  }

  const stock = node as HankyungHeatmapStock;

  return (
    <div className="rounded-md border border-border bg-card px-3 py-2 text-xs shadow-lg">
      <div className="font-semibold text-foreground">
        {stock.mnemo} {stock.name}
      </div>
      <div className="mt-1 text-muted-foreground">
        Change 1D:{" "}
        <span className={stock.colorValue >= 0 ? "text-up" : "text-down"}>
          {stock.colorValue >= 0 ? "+" : ""}
          {stock.colorValue.toFixed(2)}%
        </span>
      </div>
      <div className="text-muted-foreground">Market cap: {formatMarketCap(stock.value)}</div>
      <div className="text-muted-foreground">Close: {formatPrice(stock.close)}</div>
      <div className="text-muted-foreground">Volume: {formatVolume(stock.volume)}</div>
    </div>
  );
};

interface HankyungHeatmapProps {
  market: HankyungHeatmapMarketConfig & {
    label: string;
  };
}

const HankyungHeatmap = ({ market }: HankyungHeatmapProps) => {
  const { data, isLoading, isError, error } = useHankyungHeatmap(market);
  const sectors = data?.sectors ?? [];
  const snapshotDate = data?.snapshotDate ?? null;
  const changePeriodLabel = data?.changePeriodLabel ?? "1D";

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
          Failed to load Hankyung {market.label} heatmap.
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
        <span>Source: Hankyung {market.label} market map</span>
        <a
          href={market.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary hover:underline"
        >
          Open source
        </a>
      </div>

      <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>As of {formatSnapshotDate(snapshotDate)}</span>
        <span>Change {changePeriodLabel}</span>
      </div>

      <div className="h-[360px] rounded-lg border border-border/70 bg-background/40 p-2">
        <ResponsiveContainer width="100%" height="100%">
          <Treemap
            data={sectors}
            dataKey="value"
            stroke="transparent"
            isAnimationActive={false}
            content={<TreemapNode />}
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

export default HankyungHeatmap;
