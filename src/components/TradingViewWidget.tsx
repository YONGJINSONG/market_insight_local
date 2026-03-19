import { useEffect } from "react";
import { useLazyMount } from "@/hooks/useLazyMount.ts";
import { mountTradingViewWidget } from "@/lib/tradingview.ts";

interface TradingViewWidgetProps {
  symbol: string;
  height?: number;
  interval?: string;
  theme?: string;
  enableLazyLoad?: boolean;
  compact?: boolean;
}

const TradingViewWidget = ({
  symbol,
  height = 430,
  interval = "D",
  theme = "dark",
  enableLazyLoad = true,
  compact = true,
}: TradingViewWidgetProps) => {
  const { ref: containerRef, shouldLoad } = useLazyMount<HTMLDivElement>({
    enabled: enableLazyLoad,
  });

  useEffect(() => {
    if (!containerRef.current || !shouldLoad) return;
    mountTradingViewWidget(
      containerRef.current,
      "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js",
      {
        autosize: true,
        symbol,
        interval,
        timezone: "Asia/Seoul",
        theme,
        style: "1",
        locale: "kr",
        hide_top_toolbar: compact,
        hide_legend: compact,
        allow_symbol_change: !compact,
        save_image: false,
        withdateranges: !compact,
        hide_side_toolbar: compact,
        calendar: false,
        backgroundColor: "rgba(0, 0, 0, 0)",
        gridColor: "rgba(255, 255, 255, 0.04)",
      },
    );
  }, [symbol, height, interval, theme, shouldLoad, containerRef]);

  return (
    <div
      ref={containerRef}
      style={{ height }}
      className="rounded-lg overflow-hidden"
    >
      {!shouldLoad && (
        <div className="flex h-full items-center justify-center bg-muted/20 text-sm text-muted-foreground">
          李⑦듃 濡쒕뵫 ?湲?以?        </div>
      )}
    </div>
  );
};

export default TradingViewWidget;

