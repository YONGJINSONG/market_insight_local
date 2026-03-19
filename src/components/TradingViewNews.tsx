import { useEffect, useRef } from "react";
import { mountTradingViewWidget } from "@/lib/tradingview.ts";

const TradingViewNews = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    mountTradingViewWidget(
      containerRef.current,
      "https://s3.tradingview.com/external-embedding/embed-widget-timeline.js",
      {
        feedMode: "market",
        market: "stock",
        isTransparent: true,
        displayMode: "adaptive",
        width: "100%",
        height: 180,
        colorTheme: "dark",
        locale: "kr",
      },
    );
  }, []);

  return (
    <div
      ref={containerRef}
      className="tradingview-widget-container border-b border-border"
      style={{ minHeight: 180 }}
    />
  );
};

export default TradingViewNews;

