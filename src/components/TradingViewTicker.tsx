import { useEffect, useRef } from "react";
import { mountTradingViewWidget } from "@/lib/tradingview.ts";

type TickerSymbol = {
  proName: string;
  description: string;
};

interface TradingViewTickerProps {
  symbols?: TickerSymbol[];
}

const defaultSymbols: TickerSymbol[] = [
  { proName: "FOREXCOM:SPXUSD", description: "S&P 500" },
  { proName: "FOREXCOM:NSXUSD", description: "NASDAQ 100" },
  { proName: "TVC:DJI", description: "Dow Jones" },
  { proName: "FX_IDC:EURUSD", description: "EUR/USD" },
  { proName: "BITSTAMP:BTCUSD", description: "BTC/USD" },
  { proName: "FX_IDC:USDKRW", description: "USD/KRW" },
  { proName: "TVC:GOLD", description: "Gold" },
  { proName: "TVC:DXY", description: "DXY" },
  { proName: "TVC:USOIL", description: "WTI" },
  { proName: "TVC:VIX", description: "VIX" },
];

const TradingViewTicker = ({ symbols }: TradingViewTickerProps) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    mountTradingViewWidget(
      containerRef.current,
      "https://s3.tradingview.com/external-embedding/embed-widget-ticker-tape.js",
      {
        symbols: symbols ?? defaultSymbols,
        showSymbolLogo: true,
        isTransparent: true,
        displayMode: "adaptive",
        colorTheme: "dark",
        locale: "kr",
      },
    );
  }, [symbols]);

  return <div ref={containerRef} className="border-b border-border" />;
};

export default TradingViewTicker;

