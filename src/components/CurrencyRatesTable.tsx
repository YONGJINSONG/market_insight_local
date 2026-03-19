const currencies = [
  { pair: "EUR/USD", price: "1.1616", change: "+0.08%", up: true },
  { pair: "USD/JPY", price: "157.76", change: "+0.13%", up: true },
  { pair: "USD/KRW", price: "1,483.21", change: "+0.06%", up: true },
  { pair: "USD/CNY", price: "6.8965", change: "+0.09%", up: true },
  { pair: "USD/CAD", price: "1.3557", change: "-0.80%", up: false },
  { pair: "AUD/JPY", price: "110.90", change: "+0.45%", up: true },
];

const CurrencyRatesTable = () => {
  return (
    <div className="indicator-card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="section-title">
          <span>💱</span> 주요 환율
        </h3>
        <span className="text-xs text-muted-foreground">출처: Investing.com</span>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {currencies.map((c) => (
          <div key={c.pair} className="rounded-md bg-secondary/50 p-3 border border-border/50">
            <div className="text-xs text-muted-foreground mb-1">{c.pair}</div>
            <div className="data-value text-lg font-semibold">{c.price}</div>
            <div className={`data-value text-xs mt-1 ${c.up ? "text-up" : "text-down"}`}>
              {c.change}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CurrencyRatesTable;
