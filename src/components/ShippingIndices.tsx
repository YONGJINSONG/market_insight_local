import { useEffect } from "react";
import { useLazyMount } from "@/hooks/useLazyMount.ts";
import { mountTradingViewWidget } from "@/lib/tradingview.ts";

const ShippingIndices = () => {
  const { ref: containerRef, shouldLoad } = useLazyMount<HTMLDivElement>();

  useEffect(() => {
    if (!containerRef.current || !shouldLoad) return;
    mountTradingViewWidget(
      containerRef.current,
      "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js",
      {
        autosize: true,
        symbol: "INDEX:BDI",
        interval: "D",
        timezone: "Asia/Seoul",
        theme: "dark",
        style: "1",
        locale: "kr",
        hide_top_toolbar: true,
        hide_legend: true,
        allow_symbol_change: false,
        save_image: false,
        withdateranges: false,
        hide_side_toolbar: true,
        range: "12M",
        backgroundColor: "rgba(0, 0, 0, 0)",
        gridColor: "rgba(255, 255, 255, 0.04)",
      },
    );
  }, [shouldLoad, containerRef]);

  return (
    <div className="indicator-card min-h-[305px]">
      <div className="flex items-center justify-between mb-3">
        <h3 className="section-title text-base">Baltic Dry Index (BDI)</h3>
      </div>
      <div ref={containerRef} className="rounded-lg overflow-hidden" style={{ height: 258 }}>
        {!shouldLoad && (
          <div className="flex h-full items-center justify-center bg-muted/20 text-sm text-muted-foreground">
            李⑦듃 濡쒕뵫 ?湲?以?          </div>
        )}
      </div>
    </div>
  );
};

export default ShippingIndices;

