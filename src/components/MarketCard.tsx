interface MarketCardProps {
  symbol: string;
  name: string;
  price: string;
  change: string;
  changePercent: string;
  up: boolean;
}

const MarketCard = ({ symbol, name, price, change, changePercent, up }: MarketCardProps) => {
  return (
    <div className={`indicator-card ${up ? "glow-green" : "glow-red"}`}>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">{symbol}</span>
        <span className={`data-value rounded px-1.5 py-0.5 text-xs ${up ? "bg-up/15 text-up" : "bg-down/15 text-down"}`}>
          {changePercent}
        </span>
      </div>
      <div className="text-sm text-muted-foreground">{name}</div>
      <div className="data-value mt-1 text-2xl font-bold">{price}</div>
      <div className={`data-value mt-1 text-sm ${up ? "text-up" : "text-down"}`}>{change}</div>
    </div>
  );
};

export default MarketCard;
