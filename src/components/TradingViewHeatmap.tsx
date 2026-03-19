import { useEffect, useState } from "react";
import HankyungHeatmap from "@/components/HankyungHeatmap.tsx";
import MarketScreenerNikkeiHeatmap from "@/components/MarketScreenerNikkeiHeatmap.tsx";
import { useLazyMount } from "@/hooks/useLazyMount.ts";
import { mountTradingViewWidget } from "@/lib/tradingview.ts";

const markets = [
  { label: "S&P 500", dataSource: "SPX500", grouping: "sector", provider: "tradingview", queryKey: "", codezb: "", sourceUrl: "" },
  {
    label: "KOSPI",
    dataSource: "AllKR",
    grouping: "sector",
    provider: "hankyung",
    queryKey: "kospi",
    codezb: "",
    symbol: "KOSPI",
    sourceUrl: "https://markets.hankyung.com/marketmap/kospi",
  },
  {
    label: "KOSDAQ",
    dataSource: "KOSDAQ",
    grouping: "sector",
    provider: "hankyung",
    queryKey: "kosdaq",
    codezb: "",
    symbol: "KOSDAQ",
    sourceUrl: "https://markets.hankyung.com/marketmap/kosdaq",
  },
  {
    label: "NIKKEI 225",
    dataSource: "NIKKEI225",
    grouping: "sector",
    provider: "marketscreener",
    queryKey: "nikkei-225",
    codezb: "4987",
    symbol: "",
    sourceUrl: "https://www.marketscreener.com/quote/index/NIKKEI-225-4987/heatmap/",
  },
  { label: "DAX", dataSource: "DAX", grouping: "sector", provider: "tradingview", queryKey: "", codezb: "", symbol: "", sourceUrl: "" },
  {
    label: "FTSE 100",
    dataSource: "FTSE100",
    grouping: "sector",
    provider: "marketscreener",
    queryKey: "ftse-100",
    codezb: "7392",
    symbol: "",
    sourceUrl: "https://www.marketscreener.com/quote/index/FTSE-100-7392/heatmap/",
  },
];

const TradingViewHeatmap = () => {
  const heatmapHeight = 460;
  const { ref: containerRef, shouldLoad } = useLazyMount<HTMLDivElement>();
  const [selected, setSelected] = useState(0);
  const activeMarket = markets[selected];

  useEffect(() => {
    if (!containerRef.current) return;

    if (activeMarket.provider !== "tradingview") {
      containerRef.current.innerHTML = "";
      return;
    }

    if (!shouldLoad) return;

    mountTradingViewWidget(
      containerRef.current,
      "https://s3.tradingview.com/external-embedding/embed-widget-stock-heatmap.js",
      {
        exchanges: [],
        dataSource: activeMarket.dataSource,
        grouping: activeMarket.grouping,
        blockSize: "market_cap_basic",
        blockColor: "change",
        locale: "kr",
        symbolUrl: "",
        colorTheme: "dark",
        hasTopBar: false,
        isDataSet498Enabled: false,
        isZoomEnabled: true,
        hasSymbolTooltip: true,
        isMonoSize: false,
        width: "100%",
        height: heatmapHeight,
      },
    );
  }, [activeMarket, shouldLoad, containerRef]);

  return (
    <div className="indicator-card">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="section-title">
          <span>Heatmap</span>
          {"\uC139\uD130 \uD788\uD2B8\uB9F5"}
        </h3>
        <div className="flex items-center gap-1">
          {markets.map((market, index) => (
            <button
              key={market.label}
              onClick={() => setSelected(index)}
              className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
                selected === index
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted/50 text-muted-foreground hover:text-foreground"
              }`}
            >
              {market.label}
            </button>
          ))}
        </div>
      </div>

      {activeMarket.provider === "marketscreener" ? (
        <div
          key={`marketscreener-${activeMarket.label}`}
          style={{ height: heatmapHeight }}
          className="overflow-hidden rounded-lg"
        >
          <MarketScreenerNikkeiHeatmap market={activeMarket} />
        </div>
      ) : activeMarket.provider === "hankyung" ? (
        <div
          key={`hankyung-${activeMarket.label}`}
          style={{ height: heatmapHeight }}
          className="overflow-hidden rounded-lg"
        >
          <HankyungHeatmap market={activeMarket} />
        </div>
      ) : (
        <div
          key={`tradingview-${activeMarket.label}`}
          ref={containerRef}
          style={{ height: heatmapHeight }}
          className="overflow-hidden rounded-lg"
        >
          {!shouldLoad && (
            <div className="flex h-full items-center justify-center bg-muted/20 text-sm text-muted-foreground">
              Loading heatmap...
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default TradingViewHeatmap;
