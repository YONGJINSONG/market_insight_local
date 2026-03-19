import BondYieldsTable from "@/components/BondYieldsTable.tsx";
import CurrencyRatesTable from "@/components/CurrencyRatesTable.tsx";
import EconomicCalendar from "@/components/EconomicCalendar.tsx";
import EconomicIndicators from "@/components/EconomicIndicators.tsx";
import FearGreedGauge from "@/components/FearGreedGauge.tsx";
import KrxVkospiChart from "@/components/KrxVkospiChart.tsx";
import MacroRegimeDetector from "@/components/MacroRegimeDetector.tsx";
import MarketBreadthAnalyzer from "@/components/MarketBreadthAnalyzer.tsx";
import MarketCard from "@/components/MarketCard.tsx";
import RealTimeNews from "@/components/RealTimeNews.tsx";
import RRGChart from "@/components/RRGChart.tsx";
import ShippingIndices from "@/components/ShippingIndices.tsx";
import TradingViewHeatmap from "@/components/TradingViewHeatmap.tsx";
import TradingViewTicker from "@/components/TradingViewTicker.tsx";
import TradingViewWidget from "@/components/TradingViewWidget.tsx";
import USTreasuryCharts from "@/components/USTreasuryCharts.tsx";
import VixIndicator from "@/components/VixIndicator.tsx";
import YahooFuturesChart from "@/components/YahooFuturesChart.tsx";
import YieldCurveChart from "@/components/YieldCurveChart.tsx";
import { useCryptoFearGreedData, useFearGreedData } from "@/hooks/useFearGreedData.ts";
import { useMarketOverviewData } from "@/hooks/useMarketOverviewData.ts";

const agriculturalCharts = [
  {
    title: "\uC625\uC218\uC218",
    subtitle: "Corn futures",
    symbol: "ZC=F",
    sourceUrl: "https://finance.yahoo.com/quote/ZC=F/",
  },
  {
    title: "\uB300\uB450",
    subtitle: "Soybean futures",
    symbol: "ZS=F",
    sourceUrl: "https://finance.yahoo.com/quote/ZS=F/",
  },
  {
    title: "\uC18C\uB9E5 (\uBC00)",
    subtitle: "Wheat futures",
    symbol: "ZW=F",
    sourceUrl: "https://finance.yahoo.com/quote/ZW=F/",
  },
  {
    title: "\uB3C8\uC721",
    subtitle: "Lean Hogs futures",
    symbol: "HE=F",
    sourceUrl: "https://finance.yahoo.com/quote/HE=F/",
  },
];

const Index = () => {
  const { data: fearGreedData } = useFearGreedData();
  const { data: cryptoFearGreedData } = useCryptoFearGreedData();
  const { cards: marketOverview, vixValue, vixSourceName } = useMarketOverviewData();

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary">
              <span className="text-sm font-bold text-primary-foreground">M</span>
            </div>
            <h1 className="text-xl font-bold tracking-tight">
              Market <span className="text-primary">Pulse</span>
            </h1>
          </div>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="data-value">
              {new Date().toLocaleDateString("ko-KR", {
                year: "numeric",
                month: "long",
                day: "numeric",
                weekday: "short",
              })}
            </span>
            <div className="flex items-center gap-1.5">
              <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-up" />
              <span>{"\uC2E4\uC2DC\uAC04"}</span>
            </div>
          </div>
        </div>
      </header>

      <RealTimeNews />
      <TradingViewTicker />

      <main className="mx-auto max-w-[1600px] space-y-6 px-4 py-6">
        <section>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
            {marketOverview.map((market) => (
              <MarketCard key={market.symbol} {...market} />
            ))}
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <FearGreedGauge
            value={fearGreedData?.value ?? 50}
            label={fearGreedData?.label ?? "Loading..."}
            title="CNN Fear & Greed Index"
            source="CNN"
          />
          <FearGreedGauge
            value={cryptoFearGreedData?.value ?? 50}
            label={cryptoFearGreedData?.label ?? "Loading..."}
            title="Crypto Fear & Greed"
            source="Alternative.me"
          />
          <VixIndicator value={vixValue} source={vixSourceName} />
        </section>

        <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <MacroRegimeDetector />
          <MarketBreadthAnalyzer />
        </section>

        <section>
          <RRGChart />
        </section>

        <section>
          <TradingViewHeatmap />
        </section>

        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <USTreasuryCharts />
          <YahooFuturesChart
            title={"\uB2EC\uB7EC \uC778\uB371\uC2A4 (DXY)"}
            subtitle="US Dollar Index"
            symbol="DX-Y.NYB"
            sourceUrl="https://finance.yahoo.com/quote/DX-Y.NYB/"
            sourceName="Yahoo Finance"
            emptyExchangeLabel="Delayed index data"
            height={315}
          />
        </section>

        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <YieldCurveChart />
          <BondYieldsTable />
        </section>

        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <CurrencyRatesTable />
          <div className="indicator-card">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="section-title text-base">{"WTI \uC6D0\uC720"}</h3>
            </div>
            <TradingViewWidget symbol="TVC:USOIL" height={430} />
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <YahooFuturesChart
            title={"VIX \uC9C0\uC218"}
            subtitle="CBOE Volatility Index"
            symbol="^VIX"
            sourceUrl="https://finance.yahoo.com/quote/%5EVIX/"
            sourceName="Yahoo Finance"
            emptyExchangeLabel="Delayed index data"
            height={175}
          />
          <KrxVkospiChart height={215} />
        </section>

        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="indicator-card">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="section-title text-base">{"\uD558\uC774\uC77C\uB4DC \uC2A4\uD504\uB808\uB4DC (FRED)"}</h3>
            </div>
            <img
              src="https://fred.stlouisfed.org/graph/fredgraph.png?g=1Ms2O&height=490"
              alt="High Yield Bond Spread"
              className="w-full rounded-md"
              loading="lazy"
            />
          </div>
          <div className="indicator-card">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="section-title text-base">{"\uC7A5\uB2E8\uAE30 \uAE08\uB9AC\uCC28 (Yield Curve)"}</h3>
            </div>
            <img
              src="https://fred.stlouisfed.org/graph/fredgraph.png?g=1MHKb&height=490"
              alt="Yield Curve Spread"
              className="w-full rounded-md"
              loading="lazy"
            />
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="indicator-card">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="section-title text-base">{"M2 \uD1B5\uD654\uB7C9"}</h3>
              <span className="text-xs text-muted-foreground">{"\uCD9C\uCC98: FRED"}</span>
            </div>
            <img
              src="https://fred.stlouisfed.org/graph/fredgraph.png?g=1MDv5&height=490"
              alt="M2 Money Supply"
              className="w-full rounded-md"
              loading="lazy"
            />
          </div>
          <div className="indicator-card">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="section-title text-base">{"M2 \uD1B5\uD654\uC720\uD1B5\uC18D\uB3C4"}</h3>
              <span className="text-xs text-muted-foreground">{"\uCD9C\uCC98: FRED"}</span>
            </div>
            <img
              src="https://fred.stlouisfed.org/graph/fredgraph.png?g=1MHKs&height=490"
              alt="M2 Velocity"
              className="w-full rounded-md"
              loading="lazy"
            />
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="indicator-card min-h-[305px]">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="section-title text-base">{"FED \uAE30\uC900\uAE08\uB9AC"}</h3>
            </div>
            <TradingViewWidget symbol="FRED:FEDFUNDS" height={258} />
          </div>
          <ShippingIndices />
        </section>

        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {agriculturalCharts.map((chart) => (
            <YahooFuturesChart key={chart.symbol} {...chart} height={175} compact />
          ))}
        </section>

        <section>
          <EconomicIndicators />
        </section>

        <section>
          <EconomicCalendar />
        </section>

        <footer className="border-t border-border pb-8 pt-6 text-center text-xs text-muted-foreground">
          <p>{"Market Pulse \uAE00\uB85C\uBC8C \uC2DC\uC7A5 \uBAA8\uB2C8\uD130\uB9C1 \uB300\uC2DC\uBCF4\uB4DC"}</p>
          <p className="mt-1">{"\uB370\uC774\uD130 \uCD9C\uCC98: TradingView, Yahoo Finance, FRED, KRX Indices, Investing.com, CNN Business, Alternative.me"}</p>
          <p className="mt-1">{"\uBCF8 \uD398\uC774\uC9C0\uC758 \uC815\uBCF4\uB294 \uD22C\uC790 \uC870\uC5B8\uC774 \uC544\uB2C8\uBA70 \uCC38\uACE0\uC6A9\uC73C\uB85C\uB9CC \uC0AC\uC6A9\uD558\uC2DC\uAE30 \uBC14\uB78D\uB2C8\uB2E4."}</p>
        </footer>
      </main>
    </div>
  );
};

export default Index;
