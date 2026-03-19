import { useEffect } from "react";
import { useLazyMount } from "@/hooks/useLazyMount.ts";
import { mountTradingViewWidget } from "@/lib/tradingview.ts";

const EconomicCalendar = () => {
  const { ref: containerRef, shouldLoad } = useLazyMount<HTMLDivElement>();

  useEffect(() => {
    if (!containerRef.current || !shouldLoad) return;
    mountTradingViewWidget(
      containerRef.current,
      "https://s3.tradingview.com/external-embedding/embed-widget-events.js",
      {
        colorTheme: "dark",
        isTransparent: true,
        width: "100%",
        height: "400",
        locale: "kr",
        importanceFilter: "-1,0,1",
        countryFilter: "us,kr,jp,cn,de,gb",
      },
    );
  }, [shouldLoad, containerRef]);

  return (
    <div className="indicator-card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="section-title">
          <span>?뱟</span> 寃쎌젣 罹섎┛??        </h3>
        <span className="text-xs text-muted-foreground">異쒖쿂: TradingView</span>
      </div>
      <div ref={containerRef} style={{ height: 400 }} className="rounded-lg overflow-hidden">
        {!shouldLoad && (
          <div className="flex h-full items-center justify-center bg-muted/20 text-sm text-muted-foreground">
            罹섎┛??濡쒕뵫 ?湲?以?          </div>
        )}
      </div>
    </div>
  );
};

export default EconomicCalendar;

